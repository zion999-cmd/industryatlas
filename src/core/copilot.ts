import type { AtlasIndex } from './atlas'
import { cachedViewNodeIds, entityName, pickViewForNode, viewContains } from './atlas'
import { atlasReducer, type AtlasAction, type AtlasState } from './state'
import { buildKnowledgeBrief } from './retrieval'
import type { EntityId, PathId, ViewId } from './types'

/** Copilot 只能用这些结构化操作控制地图，不能修改知识数据。 */
export type CopilotOp =
  | { op: 'focus_node'; nodeId: EntityId }
  | { op: 'highlight_nodes'; nodeIds: EntityId[]; label?: string }
  | { op: 'expand_neighbors'; nodeId: EntityId; depth?: number }
  | { op: 'switch_view'; viewId: ViewId }
  | { op: 'show_path'; pathId: PathId }
  | { op: 'compare_nodes'; nodeIds: EntityId[] }

export const COPILOT_OP_NAMES = [
  'focus_node',
  'highlight_nodes',
  'expand_neighbors',
  'switch_view',
  'show_path',
  'compare_nodes',
] as const

export const MAX_HIGHLIGHT = 12
export const MAX_COMPARE = 4

export type OpValidation =
  | { ok: true; op: CopilotOp; description: string }
  | { ok: false; reason: string; raw: unknown }

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'string' && x.length > 0)

/**
 * 客户端校验：拒绝未知节点、未知视图、未知路径与非法参数。
 * 校验通过的 op 才会被应用到地图状态。
 */
export function validateOp(atlas: AtlasIndex, raw: unknown): OpValidation {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, reason: '操作必须是一个对象', raw }
  }
  const op = (raw as Record<string, unknown>).op
  const nodeIdsIn = (value: unknown): EntityId[] | null => {
    if (!isStringArray(value)) return null
    return value
  }

  switch (op) {
    case 'focus_node': {
      const nodeId = (raw as Record<string, unknown>).nodeId
      if (typeof nodeId !== 'string') return { ok: false, reason: 'focus_node 需要 nodeId', raw }
      if (!atlas.entityById.has(nodeId)) {
        return { ok: false, reason: `未知节点：${nodeId}`, raw }
      }
      return {
        ok: true,
        op: { op: 'focus_node', nodeId },
        description: `定位到「${entityName(atlas, nodeId)}」`,
      }
    }
    case 'highlight_nodes': {
      const ids = nodeIdsIn((raw as Record<string, unknown>).nodeIds)
      if (!ids) return { ok: false, reason: 'highlight_nodes 需要非空 nodeIds 数组', raw }
      if (ids.length > MAX_HIGHLIGHT) {
        return { ok: false, reason: `一次最多高亮 ${MAX_HIGHLIGHT} 个节点`, raw }
      }
      const unknown = ids.filter((id) => !atlas.entityById.has(id))
      if (unknown.length > 0) return { ok: false, reason: `未知节点：${unknown.join(', ')}`, raw }
      const label = (raw as Record<string, unknown>).label
      if (label !== undefined && typeof label !== 'string') {
        return { ok: false, reason: 'label 必须是字符串', raw }
      }
      return {
        ok: true,
        op: { op: 'highlight_nodes', nodeIds: ids, label },
        description: `高亮 ${ids.length} 个节点`,
      }
    }
    case 'expand_neighbors': {
      const nodeId = (raw as Record<string, unknown>).nodeId
      if (typeof nodeId !== 'string') return { ok: false, reason: 'expand_neighbors 需要 nodeId', raw }
      if (!atlas.entityById.has(nodeId)) {
        return { ok: false, reason: `未知节点：${nodeId}`, raw }
      }
      const rawDepth = (raw as Record<string, unknown>).depth
      const depth = rawDepth === undefined ? 1 : rawDepth
      if (depth !== 1 && depth !== 2) {
        return { ok: false, reason: 'depth 只能是 1 或 2', raw }
      }
      return {
        ok: true,
        op: { op: 'expand_neighbors', nodeId, depth: depth as number },
        description: `展开「${entityName(atlas, nodeId)}」的 ${depth} 层邻居`,
      }
    }
    case 'switch_view': {
      const viewId = (raw as Record<string, unknown>).viewId
      if (typeof viewId !== 'string') return { ok: false, reason: 'switch_view 需要 viewId', raw }
      const view = atlas.viewById.get(viewId)
      if (!view) return { ok: false, reason: `未知视角：${viewId}`, raw }
      return {
        ok: true,
        op: { op: 'switch_view', viewId },
        description: `切换到「${view.name}」视角`,
      }
    }
    case 'show_path': {
      const pathId = (raw as Record<string, unknown>).pathId
      if (typeof pathId !== 'string') return { ok: false, reason: 'show_path 需要 pathId', raw }
      const path = atlas.pathById.get(pathId)
      if (!path) return { ok: false, reason: `未知认知路径：${pathId}`, raw }
      return {
        ok: true,
        op: { op: 'show_path', pathId },
        description: `打开路径「${path.title}」`,
      }
    }
    case 'compare_nodes': {
      const ids = nodeIdsIn((raw as Record<string, unknown>).nodeIds)
      if (!ids) return { ok: false, reason: 'compare_nodes 需要非空 nodeIds 数组', raw }
      if (ids.length < 2) return { ok: false, reason: 'compare_nodes 至少需要 2 个节点', raw }
      if (ids.length > MAX_COMPARE) {
        return { ok: false, reason: `一次最多比较 ${MAX_COMPARE} 个节点`, raw }
      }
      const unknown = ids.filter((id) => !atlas.entityById.has(id))
      if (unknown.length > 0) return { ok: false, reason: `未知节点：${unknown.join(', ')}`, raw }
      return {
        ok: true,
        op: { op: 'compare_nodes', nodeIds: ids },
        description: `对比 ${ids.map((id) => entityName(atlas, id)).join(' / ')}`,
      }
    }
    default:
      return { ok: false, reason: `未知操作：${String(op)}`, raw }
  }
}

export interface AppliedOps {
  state: AtlasState
  applied: string[]
  rejected: string[]
}

export interface OpActions {
  actions: AtlasAction[]
  applied: string[]
  rejected: string[]
}

/**
 * 把校验通过的操作转成状态动作（由 UI 依次 dispatch）。
 * 需要当前状态：Copilot 聚焦的节点若不在当前视角，会自动切到覆盖它的视角，
 * 保证「档案变了，地图也能定位」。
 */
export function opsToActions(atlas: AtlasIndex, state: AtlasState, ops: CopilotOp[]): OpActions {
  const actions: AtlasAction[] = []
  const applied: string[] = []
  const rejected: string[] = []
  const viewName = (id: string) => atlas.viewById.get(id)?.name ?? id
  const inView = (nodeId: string) => viewContains(atlas, state.viewId, nodeId)
  const switchTo = (viewId: string, reason: string) => {
    actions.push({ type: 'switchView', viewId })
    actions.push({ type: 'notice', message: `已切到「${viewName(viewId)}」视角：${reason}。` })
    applied.push(`切到「${viewName(viewId)}」视角`)
  }

  for (const op of ops) {
    switch (op.op) {
      case 'focus_node': {
        const entity = atlas.entityById.get(op.nodeId)
        if (!entity) {
          rejected.push(`未知节点 ${op.nodeId}`)
          continue
        }
        if (!inView(op.nodeId)) {
          const target = pickViewForNode(atlas, op.nodeId, state.viewId)
          if (target) switchTo(target, `「${entity.name}」不在当前视角`)
        }
        actions.push({ type: 'select', nodeId: op.nodeId, label: entity.name, keepTab: true })
        applied.push(`定位「${entity.name}」`)
        break
      }
      case 'highlight_nodes': {
        const outside = op.nodeIds.filter((id) => !inView(id))
        if (outside.length > 0) {
          let best: string | null = null
          let bestCoverage = op.nodeIds.length - outside.length
          for (const view of atlas.domain.views) {
            const ids = cachedViewNodeIds(atlas, view.id)
            const coverage = op.nodeIds.filter((id) => ids.includes(id)).length
            if (coverage > bestCoverage) {
              bestCoverage = coverage
              best = view.id
            }
          }
          if (best) switchTo(best, '部分高亮节点不在当前视角')
        }
        actions.push({ type: 'highlight', nodeIds: op.nodeIds, label: op.label ?? null })
        applied.push(`高亮 ${op.nodeIds.length} 个节点`)
        break
      }
      case 'expand_neighbors': {
        if (!inView(op.nodeId)) {
          const target = pickViewForNode(atlas, op.nodeId, state.viewId)
          if (target) switchTo(target, `展开「${entityName(atlas, op.nodeId)}」需要它所在的视角`)
        }
        actions.push({ type: 'select', nodeId: op.nodeId, label: entityName(atlas, op.nodeId), keepTab: true })
        actions.push({ type: 'expandNeighbors', nodeId: op.nodeId, depth: op.depth ?? 1 })
        applied.push(`展开「${entityName(atlas, op.nodeId)}」的 ${op.depth ?? 1} 层邻居`)
        break
      }
      case 'switch_view': {
        const view = atlas.viewById.get(op.viewId)
        if (!view) {
          rejected.push(`未知视角 ${op.viewId}`)
          continue
        }
        actions.push({ type: 'switchView', viewId: op.viewId })
        applied.push(`切到「${view.name}」视角`)
        break
      }
      case 'show_path': {
        const path = atlas.pathById.get(op.pathId)
        if (!path) {
          rejected.push(`未知路径 ${op.pathId}`)
          continue
        }
        if (path.viewId) actions.push({ type: 'switchView', viewId: path.viewId })
        actions.push({ type: 'showPath', pathId: op.pathId })
        actions.push({ type: 'select', nodeId: path.steps[0].nodeId, label: path.title, keepTab: true })
        applied.push(`打开「${path.title}」`)
        break
      }
      case 'compare_nodes': {
        actions.push({ type: 'compare', nodeIds: op.nodeIds })
        actions.push({ type: 'highlight', nodeIds: op.nodeIds, label: '对比中的节点' })
        applied.push(`对比 ${op.nodeIds.length} 个节点`)
        break
      }
      default:
        rejected.push(`未知操作 ${(op as { op: string }).op}`)
    }
  }

  return { actions, applied, rejected }
}

/** 纯函数版本：直接把操作折叠进状态（测试与脚本使用）。 */
export function applyOps(
  atlas: AtlasIndex,
  state: AtlasState,
  ops: CopilotOp[],
): { state: AtlasState; applied: string[]; rejected: string[] } {
  const { actions, applied, rejected } = opsToActions(atlas, state, ops)
  return { state: actions.reduce(atlasReducer, state), applied, rejected }
}

/** 从模型输出里提取 { reply, ops }。容忍代码块、前后缀文本。 */
export function parseCopilotReply(text: string): { reply: string; ops: unknown[] } {
  const trimmed = text.trim()
  const candidates: string[] = []

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/g)
  if (fenced) {
    fenced.forEach((block) => {
      candidates.push(block.replace(/```(?:json)?/g, '').replace(/```$/, '').trim())
    })
  }
  candidates.push(trimmed)

  const braceStart = trimmed.indexOf('{')
  const braceEnd = trimmed.lastIndexOf('}')
  if (braceStart >= 0 && braceEnd > braceStart) {
    candidates.push(trimmed.slice(braceStart, braceEnd + 1))
  }

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as { reply?: unknown; ops?: unknown }
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.ops)) {
        return {
          reply: typeof parsed.reply === 'string' ? parsed.reply : '',
          ops: parsed.ops,
        }
      }
    } catch {
      continue
    }
  }

  return { reply: trimmed, ops: [] }
}

/** 构造给模型的系统提示：知识简报 + 上下文 + 操作契约。 */
export function buildSystemPrompt(atlas: AtlasIndex, state: AtlasState, question = ''): string {
  const { meta } = atlas.domain
  const levels = meta.levels.map((l) => `${l.id}=${l.label}`).join('；')
  const views = atlas.domain.views.map((v) => `${v.id}=${v.name}`).join('；')
  const paths = atlas.domain.paths.map((p) => `${p.id}=${p.title}`).join('；')

  // 目录按层级压缩成一行，只为让操作能引用到合法 id
  const byLevel = new Map<string, string[]>()
  for (const e of atlas.domain.entities) {
    const key = e.levelId ?? '横切'
    if (!byLevel.has(key)) byLevel.set(key, [])
    byLevel.get(key)!.push(`${e.id}=${e.name}`)
  }
  const catalog = [...byLevel.entries()].map(([level, items]) => `${level}: ${items.join('、')}`).join('\n')

  const selected = state.selectedId ? atlas.entityById.get(state.selectedId) : undefined
  const trail = state.trail.map((t) => t.label).slice(-6).join(' → ') || '（无）'
  const path = state.pathId ? atlas.pathById.get(state.pathId) : undefined
  const step = path ? path.steps[state.pathStepIndex] : undefined

  // 与问题相关的完整档案（本地轻量检索，不依赖向量库或外部服务）
  const brief = question ? buildKnowledgeBrief(atlas, state, question) : null

  return `你是 Industry Atlas（产业认知地图）里的 AI Copilot，服务对象是完全不懂短剧与 AI 内容产业的新人。

你的任务：用最简单的中文解释这个产业；必要时通过结构化操作联动左侧地图。
保持独立观察者立场，不推销课程、工具或投资建议。

【领域】${meta.name} / ${meta.en}
【层级】${levels}
【视角】${views}
【认知路径】${paths}

【当前上下文】
视角：${state.viewId}
选中节点：${selected ? `${selected.name}（${selected.id}）` : '无'}
高亮节点：${state.highlightIds.join('、') || '无'}
探索历史：${trail}
${path ? `当前路径：${path.title}（第 ${state.pathStepIndex + 1}/${path.steps.length} 步）——${step?.question ?? ''}` : ''}

【知识简报】（来自本地知识库的结构化数据；可信度以每条标注的「事实性质」为准）
${brief?.text || '（本次没有检索到相关档案，请只做通用解释并明确说明知识库中没有答案）'}

【回答要求】
1. 先用 2-4 句大白话回答，再给 2-6 条要点；需要时打比方。
2. 必须区分三类信息，并在措辞上让用户看得出来：
   - 知识库已有：引用知识简报中的节点名与事实；
   - 合理推导：明确说「这是根据机制推导的」；
   - 未知/未核实：直接说不知道或「知识库未覆盖」。
3. 知识简报里标注「演示假设 / 案例参数」的数字，只能说「按假设参数」，不得当成真实行业数据。
4. 不要编造具体平台政策、市场规模或未提供的数字。
5. 需要联动地图时最多输出 3 个操作；nodeId 只能用知识目录里的 id，不得发明。
6. 用户没有选中节点时，也要能基于知识简报做跨节点分析，而不是只回答「请先选一个节点」。

【操作契约】
{"op":"focus_node","nodeId":"..."}
{"op":"highlight_nodes","nodeIds":["...","..."],"label":"说明"}
{"op":"expand_neighbors","nodeId":"...","depth":1|2}
{"op":"switch_view","viewId":"..."}
{"op":"show_path","pathId":"..."}
{"op":"compare_nodes","nodeIds":["...","..."]}

【输出格式】必须是单个 JSON 对象，不要多余文字：
{"reply":"<markdown 回答>","ops":[{...}]}
没有需要联动地图时可以 "ops":[]。

【知识目录】id=名称（按层级压缩）
${catalog}`
}

export function buildUserPrompt(question: string, state: AtlasState): string {
  return `【用户问题】${question}
【当前上下文】视角=${state.viewId}；选中=${state.selectedId ?? '无'}；高亮=${state.highlightIds.join(',') || '无'}`
}
