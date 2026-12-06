import type { AtlasIndex } from './atlas'
import { cachedViewNodeIds, viewNodeIds } from './atlas'
import type { Domain } from './types'

export interface ValidationIssue {
  level: 'error' | 'warn'
  code: string
  message: string
}

const PLACEHOLDER_PATTERNS = [/lorem ipsum/i, /待补充/, /\bTODO\b/, /\bTBD\b/, /占位/]

const MIN_PLAIN = 12
const MIN_PRO = 20

/**
 * 知识数据校验：结构完整、无悬空引用、无断裂路径、无占位内容。
 * 在应用启动（开发态）与测试中执行，保证知识数据不会静默腐坏。
 */
export function validateDomain(domain: Domain, atlas: AtlasIndex): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const err = (code: string, message: string) => issues.push({ level: 'error', code, message })
  const warn = (code: string, message: string) => issues.push({ level: 'warn', code, message })

  const ids = new Set<string>()
  const required = ['id', 'name', 'en', 'type', 'clusterId', 'plain', 'pro', 'certainty'] as const

  for (const e of domain.entities) {
    for (const field of required) {
      if (!e[field] || String(e[field]).trim() === '') {
        err('entity.missing-field', `实体 ${e.id || '(no id)'} 缺少字段 ${field}`)
      }
    }
    if (ids.has(e.id)) err('entity.duplicate-id', `实体 id 重复：${e.id}`)
    ids.add(e.id)

    if (!atlas.clusterById.has(e.clusterId)) {
      err('entity.unknown-cluster', `实体 ${e.id} 的 clusterId 不存在：${e.clusterId}`)
    }
    if (!atlas.typeById.has(e.type)) {
      err('entity.unknown-type', `实体 ${e.id} 的 type 不存在：${e.type}`)
    }
    if (e.levelId && !atlas.levelById.has(e.levelId)) {
      err('entity.unknown-level', `实体 ${e.id} 的 levelId 不存在：${e.levelId}`)
    }
    if (e.plain.trim().length < MIN_PLAIN) {
      err('entity.plain-too-short', `实体 ${e.id} 的通俗解释太短（${e.plain.trim().length} 字）`)
    }
    if (e.pro.trim().length < MIN_PRO) {
      err('entity.pro-too-short', `实体 ${e.id} 的专业解释太短（${e.pro.trim().length} 字）`)
    }
    for (const text of [e.plain, e.pro, e.name]) {
      if (PLACEHOLDER_PATTERNS.some((p) => p.test(text))) {
        err('entity.placeholder', `实体 ${e.id} 存在占位内容：${text.slice(0, 30)}`)
      }
    }
    for (const id of [...(e.profile?.relatedConcepts ?? []), ...(e.profile?.cases ?? [])]) {
      if (!atlas.entityById.has(id)) {
        err('entity.unknown-reference', `实体 ${e.id} 引用了不存在的节点：${id}`)
      }
    }
    e.profile?.chain?.stages.forEach((stage) => {
      stage.nodeIds.forEach((id) => {
        if (!atlas.entityById.has(id)) {
          err('chain.unknown-node', `实体 ${e.id} 的经营链路引用了不存在的节点：${id}`)
        }
      })
    })
  }

  const relSeen = new Set<string>()
  for (const rel of domain.relations) {
    if (!atlas.entityById.has(rel.from)) {
      err('relation.unknown-source', `关系来源不存在：${rel.from} → ${rel.to}`)
    }
    if (!atlas.entityById.has(rel.to)) {
      err('relation.unknown-target', `关系目标不存在：${rel.from} → ${rel.to}`)
    }
    if (!atlas.kindById.has(rel.kind)) {
      err('relation.unknown-kind', `关系统型不存在：${rel.kind}（${rel.from} → ${rel.to}）`)
    }
    if (!rel.plain || rel.plain.length < 6) {
      err('relation.plain-too-short', `关系缺少通俗说明：${rel.from} → ${rel.to}`)
    }
    if (rel.from === rel.to) {
      err('relation.self-loop', `关系自环：${rel.from}`)
    }
    const key = `${rel.from}|${rel.to}|${rel.kind}`
    if (relSeen.has(key)) warn('relation.duplicate', `重复关系：${key}`)
    relSeen.add(key)
  }

  for (const view of domain.views) {
    if (domain.views.filter((v) => v.id === view.id).length > 1) {
      err('view.duplicate-id', `视角 id 重复：${view.id}`)
    }
    const nodeIds = viewNodeIds(atlas, view)
    if (nodeIds.length === 0 && !view.columns) {
      err('view.empty', `视角 ${view.id} 没有任何节点`)
    }
    if (nodeIds.length < 4) warn('view.tiny', `视角 ${view.id} 只有 ${nodeIds.length} 个节点`)
    if (view.columns) {
      const inColumns = new Set(view.columns.flatMap((c) => c.nodeIds))
      for (const id of inColumns) {
        if (!atlas.entityById.has(id)) err('view.unknown-node', `视角 ${view.id} 的列引用了不存在的节点：${id}`)
      }
      for (const col of view.columns) {
        if (col.nodeIds.length === 0) err('view.empty-column', `视角 ${view.id} 存在空列：${col.title}`)
        if (!col.title.trim()) err('view.column-no-title', `视角 ${view.id} 存在无标题的列`)
      }
    }
    for (const kind of view.relationKinds) {
      if (!atlas.kindById.has(kind)) err('view.unknown-kind', `视角 ${view.id} 引用了不存在的关系统型：${kind}`)
    }
    if (view.readingGuide.length === 0) warn('view.no-guide', `视角 ${view.id} 缺少读图说明`)
  }

  const pathIds = new Set<string>()
  for (const path of domain.paths) {
    if (pathIds.has(path.id)) err('path.duplicate-id', `路径 id 重复：${path.id}`)
    pathIds.add(path.id)
    if (path.steps.length < 3) err('path.too-short', `路径 ${path.id} 少于 3 步`)
    path.steps.forEach((step, index) => {
      if (!atlas.entityById.has(step.nodeId)) {
        err('path.unknown-node', `路径 ${path.id} 第 ${index + 1} 步引用了不存在的节点：${step.nodeId}`)
      }
      if (!step.question || !step.insight) {
        err('path.incomplete-step', `路径 ${path.id} 第 ${index + 1} 步缺少问题或要点`)
      }
    })
  }

  const calcIds = new Set<string>()
  for (const calc of domain.calculators) {
    if (calcIds.has(calc.id)) err('calculator.duplicate-id', `计算器 id 重复：${calc.id}`)
    calcIds.add(calc.id)
    if (calc.params.length === 0) err('calculator.no-params', `计算器 ${calc.id} 没有参数`)
    if (calc.outputs.length === 0) err('calculator.no-outputs', `计算器 ${calc.id} 没有输出`)
    const values: Record<string, number> = {}
    calc.params.forEach((p) => (values[p.key] = p.defaultValue))
    try {
      const result = calc.compute(values)
      for (const out of calc.outputs) {
        if (typeof result[out.key] !== 'number' || Number.isNaN(result[out.key])) {
          err('calculator.bad-output', `计算器 ${calc.id} 输出 ${out.key} 不是有效数字`)
        }
      }
    } catch (e) {
      err('calculator.throws', `计算器 ${calc.id} 默认参数下计算失败：${(e as Error).message}`)
    }
    if (calc.notes.length === 0) warn('calculator.no-notes', `计算器 ${calc.id} 缺少使用提醒`)
  }

  // 概念辨析：不能把相近概念合并成同义词
  const contrastIds = new Set<string>()
  for (const contrast of domain.contrasts ?? []) {
    if (contrastIds.has(contrast.id)) err('contrast.duplicate-id', `概念辨析 id 重复：${contrast.id}`)
    contrastIds.add(contrast.id)
    if (contrast.items.length < 2) {
      err('contrast.too-few-items', `概念辨析 ${contrast.id} 少于 2 个概念`)
    }
    if (!contrast.title.trim() || !contrast.question.trim()) {
      err('contrast.missing-title', `概念辨析 ${contrast.id} 缺少标题或问题`)
    }
    contrast.items.forEach((item) => {
      if (!item.label.trim()) err('contrast.empty-label', `概念辨析 ${contrast.id} 存在空概念名`)
      if (!item.distinction.trim()) {
        err('contrast.empty-distinction', `概念辨析 ${contrast.id} 的「${item.label}」缺少区别说明`)
      }
      if (item.entityId && !atlas.entityById.has(item.entityId)) {
        err('contrast.unknown-entity', `概念辨析 ${contrast.id} 引用了不存在的实体：${item.entityId}`)
      }
    })
  }

  // P0002 商品图谱：目录、样本、来源与演示模型的一致性
  const familyIds = new Set((domain.productFamilies ?? []).map((f) => f.id))
  const sampleIds = new Set((domain.marketSamples ?? []).map((m) => m.id))
  const sourceIds = new Set((domain.sources ?? []).map((s) => s.id))
  const catalogIds = new Set<string>()
  for (const entry of domain.productCatalog ?? []) {
    if (catalogIds.has(entry.id)) err('catalog.duplicate-id', `商品目录 id 重复：${entry.id}`)
    catalogIds.add(entry.id)
    if (!/^P\d{2}$/.test(entry.id)) err('catalog.bad-id', `商品目录 id 格式异常：${entry.id}`)
    if (!familyIds.has(entry.familyId)) {
      err('catalog.unknown-family', `商品 ${entry.id} 的族不存在：${entry.familyId}`)
    }
    if (entry.entityIds.length === 0) err('catalog.no-entity', `商品 ${entry.id} 没有映射任何实体`)
    for (const id of entry.entityIds) {
      if (!atlas.entityById.has(id)) err('catalog.unknown-entity', `商品 ${entry.id} 映射到不存在的实体：${id}`)
    }
    for (const id of entry.sampleIds ?? []) {
      if (!sampleIds.has(id)) err('catalog.unknown-sample', `商品 ${entry.id} 引用了不存在的样本：${id}`)
    }
    for (const id of entry.sourceIds ?? []) {
      if (!sourceIds.has(id)) err('catalog.unknown-source', `商品 ${entry.id} 引用了不存在的来源：${id}`)
    }
  }
  if (domain.productCatalog && domain.productCatalog.length < 64) {
    err('catalog.too-few', `商品目录只有 ${domain.productCatalog.length} 条，应覆盖 P01–P64`)
  }
  for (const sample of domain.marketSamples ?? []) {
    for (const id of sample.sourceIds) {
      if (!sourceIds.has(id)) err('sample.unknown-source', `样本 ${sample.id} 引用了不存在的来源：${id}`)
    }
  }
  for (const source of domain.sources ?? []) {
    if (!/^https?:\/\//.test(source.url)) err('source.bad-url', `来源 ${source.id} 的链接不是 http(s)：${source.url}`)
  }
  for (const model of domain.economicModels ?? []) {
    if (!/^H\d{2}$/.test(model.id)) err('model.bad-id', `经济模型 id 格式异常：${model.id}`)
    if (model.entityId && !atlas.entityById.has(model.entityId)) {
      err('model.unknown-entity', `经济模型 ${model.id} 指向不存在的实体：${model.entityId}`)
    }
    if (model.params.length === 0 || model.results.length === 0) {
      err('model.empty', `经济模型 ${model.id} 缺少参数或结果`)
    }
    for (const result of model.results) {
      if (!Number.isFinite(result.value)) err('model.bad-result', `经济模型 ${model.id} 的结果 ${result.label} 不是有效数字`)
    }
    if (!model.formula.trim()) err('model.no-formula', `经济模型 ${model.id} 缺少公式说明`)
  }
  for (const e of domain.entities) {
    const evidence = e.profile?.marketEvidence
    if (!evidence) continue
    for (const id of evidence.sampleIds ?? []) {
      if (!sampleIds.has(id)) err('entity.unknown-sample', `实体 ${e.id} 引用了不存在的市场样本：${id}`)
    }
    for (const id of evidence.sourceIds ?? []) {
      if (!sourceIds.has(id)) err('entity.unknown-source-ref', `实体 ${e.id} 引用了不存在的来源：${id}`)
    }
  }

  // 经济模型档案：EM01–EM50 完整、引用有效、双语字段非空
  const emIds = new Set(domain.economicModelDefs.map((model) => model.id))
  for (let i = 1; i <= 50; i += 1) {
    const id = `EM${String(i).padStart(2, '0')}`
    if (!emIds.has(id)) err('economic.missing', `缺少经济模型 ${id}`)
  }
  const emSources = new Set((domain.economicSources ?? []).map((source) => source.id))
  for (const model of domain.economicModelDefs) {
    for (const field of ['name', 'en', 'question', 'formula', 'demo', 'boundaries', 'visualization'] as const) {
      if (!model[field]?.trim()) err('economic.empty-field', `${model.id} 缺少 ${field}`)
    }
    for (const id of model.entities) {
      if (!atlas.entityById.has(id)) err('economic.unknown-entity', `${model.id} 引用了不存在的实体：${id}`)
    }
    for (const id of model.related) {
      if (!emIds.has(id)) err('economic.unknown-model', `${model.id} 关联了不存在的模型：${id}`)
    }
    for (const id of model.sources) {
      if (!emSources.has(id)) err('economic.unknown-source', `${model.id} 引用了不存在的经济来源：${id}`)
    }
  }
  const interactive = domain.economicModelDefs.filter((model) => model.interactive)
  if (interactive.length !== 20) err('economic.interactive-count', `首期交互模型应为 20 个，实际 ${interactive.length}`)
  for (const path of domain.economicPaths) {
    for (const id of path.modelIds) {
      if (!emIds.has(id)) err('economic.path-model', `经济路径 ${path.id} 引用了不存在的模型：${id}`)
    }
  }

  // 覆盖度：每个层级至少 3 个节点；每个关系统型至少被使用一次
  for (const level of domain.meta.levels.filter((l) => l.id !== 'X')) {
    const count = domain.entities.filter((e) => e.levelId === level.id).length
    if (count < 3) err('coverage.level', `层级 ${level.id} 只有 ${count} 个节点，覆盖不足`)
  }
  for (const group of domain.meta.relationGroups) {
    for (const kind of group.kinds) {
      if (!domain.relations.some((r) => r.kind === kind.id)) {
        warn('coverage.relation-kind', `关系统型 ${kind.id} 未被任何关系使用`)
      }
    }
  }
  // 每个实体都必须至少出现在一个视角里，否则点击后地图无法定位
  for (const e of domain.entities) {
    const covered = domain.views.some((v) => cachedViewNodeIds(atlas, v.id).includes(e.id))
    if (!covered) err('entity.not-in-any-view', `实体 ${e.id} 不属于任何视角，地图无法定位它`)
  }

  // 每个实体都应至少有一条关系（不允许孤岛）
  for (const e of domain.entities) {
    const degree =
      (atlas.outgoing.get(e.id)?.length ?? 0) + (atlas.incoming.get(e.id)?.length ?? 0)
    if (degree === 0) warn('entity.isolated', `实体 ${e.id} 没有任何关系，成为孤岛`)
  }

  return issues
}

export function formatIssues(issues: ValidationIssue[]): string {
  return issues
    .map((i) => `${i.level === 'error' ? '✗' : '!'} [${i.code}] ${i.message}`)
    .join('\n')
}
