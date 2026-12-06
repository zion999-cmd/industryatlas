import type { AtlasIndex } from './atlas'
import { cachedViewNodeIds, entityName, pickViewForNode, viewContains } from './atlas'
import type { Locale } from '../i18n/locale'
import { translate } from '../i18n/ui'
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
/** 客户端真正执行的地图操作上限（不依赖模型遵守提示词） */
export const MAX_OPS = 3

export type OpValidation =
  | { ok: true; op: CopilotOp; description: string }
  | { ok: false; reason: string; raw: unknown }

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'string' && x.length > 0)

/**
 * 客户端校验：拒绝未知节点、未知视图、未知路径与非法参数。
 * 校验通过的 op 才会被应用到地图状态。
 */
export function validateOp(
  atlas: AtlasIndex,
  raw: unknown,
  locale: Locale = 'zh-CN',
): OpValidation {
  const tr = (zh: string, params?: Record<string, string | number>) => translate(locale, zh, params)
  if (!raw || typeof raw !== 'object') {
    return { ok: false, reason: tr('操作必须是一个对象'), raw }
  }
  const op = (raw as Record<string, unknown>).op
  const nodeIdsIn = (value: unknown): EntityId[] | null => {
    if (!isStringArray(value)) return null
    return value
  }

  switch (op) {
    case 'focus_node': {
      const nodeId = (raw as Record<string, unknown>).nodeId
      if (typeof nodeId !== 'string') return { ok: false, reason: tr('focus_node 需要 nodeId'), raw }
      if (!atlas.entityById.has(nodeId)) {
        return { ok: false, reason: tr('未知节点：{id}', { id: nodeId }), raw }
      }
      return {
        ok: true,
        op: { op: 'focus_node', nodeId },
        description: tr('定位到「{name}」', { name: entityName(atlas, nodeId) }),
      }
    }
    case 'highlight_nodes': {
      const ids = nodeIdsIn((raw as Record<string, unknown>).nodeIds)
      if (!ids) return { ok: false, reason: tr('highlight_nodes 需要非空 nodeIds 数组'), raw }
      if (ids.length > MAX_HIGHLIGHT) {
        return { ok: false, reason: tr('一次最多高亮 {max} 个节点', { max: MAX_HIGHLIGHT }), raw }
      }
      const unknown = ids.filter((id) => !atlas.entityById.has(id))
      if (unknown.length > 0) return { ok: false, reason: tr('未知节点：{ids}', { ids: unknown.join(', ') }), raw }
      const label = (raw as Record<string, unknown>).label
      if (label !== undefined && typeof label !== 'string') {
        return { ok: false, reason: tr('label 必须是字符串'), raw }
      }
      return {
        ok: true,
        op: { op: 'highlight_nodes', nodeIds: ids, label },
        description: tr('高亮 {count} 个节点', { count: ids.length }),
      }
    }
    case 'expand_neighbors': {
      const nodeId = (raw as Record<string, unknown>).nodeId
      if (typeof nodeId !== 'string') return { ok: false, reason: tr('expand_neighbors 需要 nodeId'), raw }
      if (!atlas.entityById.has(nodeId)) {
        return { ok: false, reason: tr('未知节点：{id}', { id: nodeId }), raw }
      }
      const rawDepth = (raw as Record<string, unknown>).depth
      const depth = rawDepth === undefined ? 1 : rawDepth
      if (depth !== 1 && depth !== 2) {
        return { ok: false, reason: tr('depth 只能是 1 或 2'), raw }
      }
      return {
        ok: true,
        op: { op: 'expand_neighbors', nodeId, depth: depth as number },
        description: tr('展开「{name}」的 {depth} 层邻居', { name: entityName(atlas, nodeId), depth }),
      }
    }
    case 'switch_view': {
      const viewId = (raw as Record<string, unknown>).viewId
      if (typeof viewId !== 'string') return { ok: false, reason: tr('switch_view 需要 viewId'), raw }
      const view = atlas.viewById.get(viewId)
      if (!view) return { ok: false, reason: tr('未知视角：{id}', { id: viewId }), raw }
      return {
        ok: true,
        op: { op: 'switch_view', viewId },
        description: tr('切换到「{view}」视角', { view: view.name }),
      }
    }
    case 'show_path': {
      const pathId = (raw as Record<string, unknown>).pathId
      if (typeof pathId !== 'string') return { ok: false, reason: tr('show_path 需要 pathId'), raw }
      const path = atlas.pathById.get(pathId)
      if (!path) return { ok: false, reason: tr('未知认知路径：{id}', { id: pathId }), raw }
      return {
        ok: true,
        op: { op: 'show_path', pathId },
        description: tr('打开路径「{title}」', { title: path.title }),
      }
    }
    case 'compare_nodes': {
      const ids = nodeIdsIn((raw as Record<string, unknown>).nodeIds)
      if (!ids) return { ok: false, reason: tr('compare_nodes 需要非空 nodeIds 数组'), raw }
      if (ids.length < 2) return { ok: false, reason: tr('compare_nodes 至少需要 2 个节点'), raw }
      if (ids.length > MAX_COMPARE) {
        return { ok: false, reason: tr('一次最多比较 {max} 个节点', { max: MAX_COMPARE }), raw }
      }
      const unknown = ids.filter((id) => !atlas.entityById.has(id))
      if (unknown.length > 0) return { ok: false, reason: tr('未知节点：{ids}', { ids: unknown.join(', ') }), raw }
      return {
        ok: true,
        op: { op: 'compare_nodes', nodeIds: ids },
        description: tr('对比 {names}', { names: ids.map((id) => entityName(atlas, id)).join(' / ') }),
      }
    }
    default:
      return { ok: false, reason: tr('未知操作：{op}', { op: String(op) }), raw }
  }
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
export function opsToActions(
  atlas: AtlasIndex,
  state: AtlasState,
  ops: CopilotOp[],
  locale: Locale = 'zh-CN',
): OpActions {
  const tr = (zh: string, params?: Record<string, string | number>) => translate(locale, zh, params)
  const actions: AtlasAction[] = []
  const applied: string[] = []
  const rejected: string[] = []
  const viewName = (id: string) => atlas.viewById.get(id)?.name ?? id
  // 按顺序演进的临时状态：后一个操作必须看到前一个操作造成的视角/选择变化
  let current = state
  const push = (action: AtlasAction) => {
    actions.push(action)
    current = atlasReducer(current, action)
  }
  const inView = (nodeId: string) => viewContains(atlas, current.viewId, nodeId)
  const switchTo = (viewId: string, reason: string) => {
    push({ type: 'switchView', viewId })
    push({ type: 'notice', message: tr('已切到「{view}」视角：{reason}。', { view: viewName(viewId), reason }) })
    applied.push(tr('切到「{view}」视角', { view: viewName(viewId) }))
  }

  const accepted = ops.slice(0, MAX_OPS)
  if (ops.length > MAX_OPS) {
    rejected.push(tr('一次最多执行 {max} 个地图操作，已忽略 {n} 个', { max: MAX_OPS, n: ops.length - MAX_OPS }))
  }

  for (const op of accepted) {
    switch (op.op) {
      case 'focus_node': {
        const entity = atlas.entityById.get(op.nodeId)
        if (!entity) {
          rejected.push(tr('未知节点：{id}', { id: op.nodeId }))
          continue
        }
        if (!inView(op.nodeId)) {
          const target = pickViewForNode(atlas, op.nodeId, current.viewId)
          if (target) switchTo(target, tr('「{name}」不在当前视角', { name: entity.name }))
        }
        push({ type: 'select', nodeId: op.nodeId, label: entity.name, keepTab: true })
        applied.push(tr('定位「{name}」', { name: entity.name }))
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
          if (best) switchTo(best, tr('部分高亮节点不在当前视角'))
        }
        push({ type: 'highlight', nodeIds: op.nodeIds, label: op.label ?? null })
        applied.push(tr('高亮 {n} 个节点', { n: op.nodeIds.length }))
        break
      }
      case 'expand_neighbors': {
        if (!inView(op.nodeId)) {
          const target = pickViewForNode(atlas, op.nodeId, current.viewId)
          if (target) switchTo(target, tr('展开「{name}」需要它所在的视角', { name: entityName(atlas, op.nodeId) }))
        }
        push({ type: 'select', nodeId: op.nodeId, label: entityName(atlas, op.nodeId), keepTab: true })
        push({ type: 'expandNeighbors', nodeId: op.nodeId, depth: op.depth ?? 1 })
        applied.push(tr('展开「{name}」的 {depth} 层邻居', { name: entityName(atlas, op.nodeId), depth: op.depth ?? 1 }))
        break
      }
      case 'switch_view': {
        const view = atlas.viewById.get(op.viewId)
        if (!view) {
          rejected.push(tr('未知视角：{id}', { id: op.viewId }))
          continue
        }
        push({ type: 'switchView', viewId: op.viewId })
        applied.push(tr('切到「{view}」视角', { view: view.name }))
        break
      }
      case 'show_path': {
        const path = atlas.pathById.get(op.pathId)
        if (!path) {
          rejected.push(tr('未知认知路径：{id}', { id: op.pathId }))
          continue
        }
        if (path.viewId) push({ type: 'switchView', viewId: path.viewId })
        push({ type: 'showPath', pathId: op.pathId })
        push({ type: 'select', nodeId: path.steps[0].nodeId, label: path.title, keepTab: true })
        applied.push(tr('打开「{title}」', { title: path.title }))
        break
      }
      case 'compare_nodes': {
        push({ type: 'compare', nodeIds: op.nodeIds })
        push({ type: 'highlight', nodeIds: op.nodeIds, label: tr('对比中的节点') })
        applied.push(tr('对比 {n} 个节点', { n: op.nodeIds.length }))
        break
      }
      default:
        rejected.push(tr('未知操作：{op}', { op: (op as { op: string }).op }))
    }
  }

  return { actions, applied, rejected }
}

/** 纯函数版本：直接把操作折叠进状态（测试与脚本使用）。 */
export function applyOps(
  atlas: AtlasIndex,
  state: AtlasState,
  ops: CopilotOp[],
  locale: Locale = 'zh-CN',
): { state: AtlasState; applied: string[]; rejected: string[] } {
  const { actions, applied, rejected } = opsToActions(atlas, state, ops, locale)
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
export function buildSystemPrompt(
  atlas: AtlasIndex,
  state: AtlasState,
  question = '',
  locale: Locale = 'zh-CN',
  economicContext = '',
): string {
  const { meta } = atlas.domain
  const levels = meta.levels.map((l) => `${l.id}=${l.label}`).join('；')
  const views = atlas.domain.views.map((v) => `${v.id}=${v.name}`).join('；')
  const paths = atlas.domain.paths.map((p) => `${p.id}=${p.title}`).join('；')
  const economicModels = atlas.domain.economicModelDefs
    .map((model) => `${model.id}=${model.name}${model.interactive ? '*' : ''}`)
    .join(locale === 'en' ? '; ' : '；')

  // 目录按层级压缩成一行，只为让操作能引用到合法 id
  const byLevel = new Map<string, string[]>()
  for (const e of atlas.domain.entities) {
    const key = e.levelId ?? (locale === 'en' ? 'Cross-cutting' : '横切')
    if (!byLevel.has(key)) byLevel.set(key, [])
    byLevel.get(key)!.push(`${e.id}=${e.name}`)
  }
  const catalog = [...byLevel.entries()].map(([level, items]) => `${level}: ${items.join('、')}`).join('\n')

  const selected = state.selectedId ? atlas.entityById.get(state.selectedId) : undefined
  const trail =
    state.trail
      .map((entry) => atlas.entityById.get(entry.nodeId)?.name ?? entry.label)
      .slice(-6)
      .join(' → ') || (locale === 'en' ? 'none' : '（无）')
  const path = state.pathId ? atlas.pathById.get(state.pathId) : undefined
  const step = path ? path.steps[state.pathStepIndex] : undefined

  // 与问题相关的完整档案（本地轻量检索，不依赖向量库或外部服务）
  const brief = question ? buildKnowledgeBrief(atlas, state, question, {}, locale) : null

  if (locale === 'en') {
    return `You are the AI Copilot inside Industry Atlas, a cognitive map of the China short-drama and AI content production industry. Your audience is complete beginners.

Your job: explain this industry in the simplest English; when useful, drive the map with the structured operations below.
Stay an independent observer: do not sell courses, tools, or investment advice.

[Domain] ${meta.name} / ${meta.en}
[Levels] ${levels}
[Views] ${views}
[Guided paths] ${paths}
[Economic models] ${economicModels} (* = interactive)

[Current context]
View: ${state.viewId}
Selected node: ${selected ? `${selected.name} (${selected.id})` : 'none'}
Highlighted: ${state.highlightIds.join(', ') || 'none'}
Trail: ${trail}
${path ? `Current path: ${path.title} (step ${state.pathStepIndex + 1}/${path.steps.length}) — ${step?.question ?? ''}` : ''}

[Knowledge brief] (structured data from the local knowledge base; trust level is given per item)
${brief?.text || '(No relevant dossier was retrieved. Answer only in general terms and say the knowledge base does not cover it.)'}

[Answering rules]
1. Answer in 2-4 plain sentences first, then 2-6 bullet points; use analogies when helpful.
2. Clearly separate three kinds of information:
   - from the knowledge base: cite node names and facts in the brief;
   - reasonable inference: say it is inferred from the mechanism;
   - unknown / unverified: say you do not know or that the knowledge base does not cover it.
3. Numbers marked as "demonstration assumption" or "case parameter" must be described as assumed parameters, never as industry data.
4. Do not invent platform policies, market sizes, or numbers that were not provided.
5. At most 3 map operations; nodeId must come from the catalog below. Never invent ids.
6. With no node selected, still perform cross-node analysis from the brief instead of asking the user to select a node.
7. Answer in English by default. If the user explicitly asks for another language, follow the user, but keep the map UI language unchanged.

[Operation contract]
{"op":"focus_node","nodeId":"..."}
{"op":"highlight_nodes","nodeIds":["...","..."],"label":"note"}
{"op":"expand_neighbors","nodeId":"...","depth":1|2}
{"op":"switch_view","viewId":"..."}
{"op":"show_path","pathId":"..."}
{"op":"compare_nodes","nodeIds":["...","..."]}

[Output format] Return a single JSON object and nothing else:
{"reply":"<markdown answer>","ops":[{...}]}
Use "ops":[] when the map does not need to change.

[Catalog] id=name (compressed by level)
${catalog}
${economicContext.trim() ? `\n[Current economic model context]\n${economicContext.trim()}` : ''}`
  }

  return `你是 Industry Atlas（产业认知地图）里的 AI Copilot，服务对象是完全不懂短剧与 AI 内容产业的新人。

你的任务：用最简单的中文解释这个产业；必要时通过结构化操作联动左侧地图。
保持独立观察者立场，不推销课程、工具或投资建议。

【领域】${meta.name} / ${meta.en}
【层级】${levels}
【视角】${views}
【认知路径】${paths}
【经济模型】${economicModels}（*=可调参数）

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
${catalog}
${economicContext.trim() ? `\n【当前经济模型上下文】\n${economicContext.trim()}` : ''}`

}

export function buildUserPrompt(question: string, state: AtlasState, locale: Locale = 'zh-CN'): string {
  if (locale === 'en') {
    return `[User question] ${question}
[Context] view=${state.viewId}; selected=${state.selectedId ?? 'none'}; highlighted=${state.highlightIds.join(',') || 'none'}`
  }
  return `【用户问题】${question}
【当前上下文】视角=${state.viewId}；选中=${state.selectedId ?? '无'}；高亮=${state.highlightIds.join(',') || '无'}`
}
