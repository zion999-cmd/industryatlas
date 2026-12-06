import type { AtlasIndex } from './atlas'
import { relationsOf } from './atlas'
import type { AtlasState } from './state'
import { type Entity } from './types'
import type { Locale } from '../i18n/locale'
import { certaintyLabel, evidenceLabel, translate } from '../i18n/ui'

export interface ScoredEntity {
  entity: Entity
  score: number
  /** 命中原因，便于调试与测试断言 */
  hits: string[]
}

const STOP_BIGRAMS = new Set(['什么', '怎么', '如何', '哪些', '这个', '那个', '他们', '我们', '可以', '一个', '是不', '不是'])

function tokenize(question: string): { latin: string[]; bigrams: string[] } {
  const latin = (question.toLowerCase().match(/[a-z0-9][a-z0-9-]{1,}/g) ?? []).filter((t) => t.length > 1)
  const han = question.replace(/[^\u4e00-\u9fa5]/g, '')
  const bigrams: string[] = []
  for (let i = 0; i < han.length - 1; i += 1) {
    const gram = han.slice(i, i + 2)
    if (!STOP_BIGRAMS.has(gram)) bigrams.push(gram)
  }
  return { latin, bigrams }
}

/**
 * 轻量本地检索：只用现有结构化知识，不做向量库、不调用外部服务。
 * 命中来源：名称 > 英文名 > 标签 > 通俗/专业解释中的中文二元组。
 */
export function retrieveEntities(
  atlas: AtlasIndex,
  question: string,
  seedIds: string[] = [],
  limit = 8,
): ScoredEntity[] {
  const { latin, bigrams } = tokenize(question)
  const lowerQuestion = question.toLowerCase()
  const scored: ScoredEntity[] = []

  for (const entity of atlas.domain.entities) {
    let score = 0
    const hits: string[] = []
    const name = entity.name
    const en = entity.en.toLowerCase()

    if (name.length >= 2 && lowerQuestion.includes(name.toLowerCase())) {
      score += 12
      hits.push('名称命中')
    }
    const lowerName = name.toLowerCase()
    for (const token of latin) {
      if (en.includes(token) || lowerName.includes(token)) {
        score += 6
        hits.push(`英文命中:${token}`)
      } else if (entity.plain.toLowerCase().includes(token) || entity.pro.toLowerCase().includes(token)) {
        score += 2
        hits.push(`英文正文:${token}`)
      }
    }
    if (entity.tags?.some((tag) => lowerQuestion.includes(tag.toLowerCase()))) {
      score += 4
      hits.push('标签命中')
    }
    let nameHits = 0
    let bodyHits = 0
    for (const gram of bigrams) {
      if (name.includes(gram)) nameHits += 1
      else if (entity.plain.includes(gram) || entity.pro.includes(gram)) bodyHits += 1
    }
    if (nameHits > 0) {
      score += Math.min(nameHits * 3, 9)
      hits.push(`名称词元×${nameHits}`)
    }
    if (bodyHits > 0) {
      score += Math.min(bodyHits * 0.6, 3)
      hits.push(`解释词元×${bodyHits}`)
    }
    if (seedIds.includes(entity.id)) {
      score += 20
      hits.push('当前上下文')
    }
    if (score >= 2.5) scored.push({ entity, score, hits })
  }

  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit)
}

interface BriefOptions {
  /** 近似字符预算（按 1 汉字≈1.5 token 估算，留足模型上下文余量） */
  budget?: number
  maxEntities?: number
  maxRelations?: number
}

function clamp(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text
}

const FIELD_ORDER = [
  ['whoProduces', '谁在生产'],
  ['whoUses', '谁在使用'],
  ['whoPays', '谁在付费'],
  ['pricing', '如何收费'],
  ['economics', '收益与成本'],
  ['businessModel', '商业模式'],
  ['inputs', '输入'],
  ['outputs', '输出'],
  ['risks', '风险'],
] as const

function entityBlock(atlas: AtlasIndex, entity: Entity, relationLimit: number, locale: Locale): string {
  const tr = (zh: string, params?: Record<string, string | number>) => translate(locale, zh, params)
  const sep = locale === 'en' ? ': ' : '：'
  const listSep = locale === 'en' ? '; ' : '；'
  const level = entity.levelId ? atlas.levelById.get(entity.levelId)?.label ?? entity.levelId : tr('横切')
  const cluster = atlas.clusterById.get(entity.clusterId)?.label ?? entity.clusterId
  const type = atlas.typeById.get(entity.type)?.label ?? entity.type
  const lines: string[] = []
  lines.push(
    locale === 'en'
      ? `#### ${entity.name} (${entity.id}${entity.en ? ` | ${entity.en}` : ''})`
      : `#### ${entity.name}（${entity.id}${entity.en ? `｜${entity.en}` : ''}）`,
  )
  lines.push(
    `${tr('分类')}${sep}${level} · ${cluster} · ${type}${locale === 'en' ? ' | ' : '｜'}${tr('事实性质')}${sep}${certaintyLabel(entity.certainty, locale)}${
      entity.source ? `${locale === 'en' ? ' | ' : '｜'}${tr('来源状态')}${sep}${entity.source}` : ''
    }`,
  )
  lines.push(`${tr('通俗')}${sep}${clamp(entity.plain, 220)}`)
  lines.push(`${tr('专业')}${sep}${clamp(entity.pro, 320)}`)

  const fields = FIELD_ORDER.map(([key, label]) => {
    const value = entity.profile?.[key]
    if (!value) return null
    return `${tr(label)}${sep}${clamp(Array.isArray(value) ? value.join(listSep) : String(value), 180)}`
  }).filter(Boolean)
  if (fields.length > 0) lines.push(`${tr('档案')}${sep}${fields.join(locale === 'en' ? ' | ' : ' ｜ ')}`)

  const chain = entity.profile?.chain
  if (chain) {
    const stages = chain.stages
      .map((stage) => {
        const names = stage.nodeIds.map((id) => atlas.entityById.get(id)?.name ?? id).join('、')
        return `${stage.stage}=${names} (${stage.note})`
      })
      .join('；')
    lines.push(`${tr('经营链路')}（${certaintyLabel(chain.certainty, locale)}）${sep}${stages}`)
    if (chain.gaps?.length) lines.push(`${tr('可能缺失')}${sep}${chain.gaps.join(listSep)}`)
  }

  // P0002：商品目录与证据（存在性、样本、来源、不能推出什么）
  const catalogEntries = (atlas.domain.productCatalog ?? []).filter((entry) => entry.entityIds.includes(entity.id))
  for (const entry of catalogEntries) {
    const family = atlas.domain.productFamilies.find((f) => f.id === entry.familyId)
    const samples = (entry.sampleIds ?? [])
      .map((id) => atlas.domain.marketSamples.find((m) => m.id === id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m))
    lines.push(
      `${tr('商品目录')}${sep}${entry.id}${locale === 'en' ? ' (' : '（'}${family?.label ?? entry.familyId}${locale === 'en' ? ') | ' : '）｜'}${tr('交易标的')}${sep}${clamp(entry.offering, 160)}${locale === 'en' ? ' | ' : '｜'}${tr('证据等级')}${sep}${evidenceLabel(entry.grade, locale)}`,
    )
    if (samples.length > 0) {
      lines.push(
        `${tr('市场样本')}${sep}${samples
          .map(
            (s) =>
              `${s.id} (${s.channel}) ${tr('观察到')} "${clamp(s.observed, 80)}"; ${tr('支持')} "${clamp(s.supports, 70)}"; ${tr('仍未知')} "${clamp(s.unknown, 70)}"`,
          )
          .join(' | ')}`,
      )
    } else {
      lines.push(`${tr('市场样本')}${sep}${tr('无对应公开样本，这是机制性商品类型，不能当作在售 SKU 统计。')}`)
    }
    if (entry.sourceIds?.length) lines.push(`${tr('公开来源编号')}${sep}${entry.sourceIds.join(locale === 'en' ? ', ' : '、')}`)
    if (entry.grade === 'H') lines.push(`${tr('证据说明')}${sep}${tr('该商品只有演示假设，不得当作真实市场数据。')}`)
  }

  const economicModelsForEntity = (atlas.domain.economicModels ?? []).filter(
    (model) => model.entityId === entity.id,
  )
  for (const model of economicModelsForEntity) {
    lines.push(
      `${tr('演示经济模型')} ${model.id}（${model.title}）${sep}${model.formula}${listSep}${tr('结果')} ${model.results
        .map((r) => `${r.label} ${r.value}${r.unit}`)
        .join(locale === 'en' ? ', ' : '、')}${listSep}${tr('约束')}${sep}${model.constraints.join(listSep)}`,
    )
  }

  const relations = relationsOf(atlas, entity.id).slice(0, relationLimit)
  if (relations.length > 0) {
    const relLines = relations.map((rel) => {
      const dir = rel.from === entity.id ? '→' : '←'
      const other = rel.from === entity.id ? rel.to : rel.from
      const otherName = atlas.entityById.get(other)?.name ?? other
      const kind = atlas.kindById.get(rel.kind)?.label ?? rel.kind
      return `- ${dir} ${otherName}（${kind}，${certaintyLabel(rel.certainty, locale)}）${sep}${clamp(rel.plain, 140)}`
    })
    lines.push(`${tr('关系')}${sep}\n${relLines.join('\n')}`)
  }

  return lines.join('\n')
}

export interface KnowledgeBrief {
  text: string
  entityIds: string[]
  hitReasons: Record<string, string[]>
}

/**
 * 组装给模型的「知识简报」：
 * 选中节点 → 问题相关实体 → 一跳邻居 → 相关认知路径。
 * 按预算裁剪，先保事实与档案，再保关系与路径。
 */
export function buildKnowledgeBrief(
  atlas: AtlasIndex,
  state: AtlasState,
  question: string,
  options: BriefOptions = {},
  locale: Locale = 'zh-CN',
): KnowledgeBrief {
  const tr = (zh: string, params?: Record<string, string | number>) => translate(locale, zh, params)
  const sep = locale === 'en' ? ': ' : '：'
  const budget = options.budget ?? 8200
  const maxEntities = options.maxEntities ?? 8
  const maxRelations = options.maxRelations ?? 7

  const seeds = [
    state.selectedId,
    ...state.highlightIds,
    state.pathId ? atlas.pathById.get(state.pathId)?.steps[state.pathStepIndex]?.nodeId : null,
  ].filter((id): id is string => Boolean(id))

  const primary = retrieveEntities(atlas, question, seeds, maxEntities)
  const chosen: Entity[] = []
  const reasons: Record<string, string[]> = {}
  const add = (entity: Entity | undefined, reason: string[]) => {
    if (!entity || chosen.some((e) => e.id === entity.id)) return
    chosen.push(entity)
    reasons[entity.id] = reason
  }

  primary.forEach((hit) => add(hit.entity, hit.hits))

  // 一跳邻居：补充上下游上下文（数量受预算约束）
  for (const hit of primary.slice(0, 4)) {
    for (const neighborId of atlas.neighbors.get(hit.entity.id) ?? []) {
      if (chosen.length >= maxEntities + 4) break
      add(atlas.entityById.get(neighborId), [`${hit.entity.name} 的关联节点`])
    }
  }

  const parts: string[] = []
  let used = 0
  for (const entity of chosen) {
    const block = entityBlock(atlas, entity, maxRelations, locale)
    if (used + block.length > budget && parts.length > 0) break
    parts.push(block)
    used += block.length
  }

  // 相关认知路径（只给标题与承诺，避免占预算）
  const pathLines: string[] = []
  for (const path of atlas.domain.paths) {
    const titleHit = question.includes(path.title.slice(0, 4)) || primary.some((p) => path.title.includes(p.entity.name))
    const stepHit = path.steps.some((step) => chosen.some((e) => e.id === step.nodeId))
    if (titleHit || stepHit) {
      pathLines.push(`- ${path.title} (${path.id}): ${clamp(path.promise, 90)}`)
    }
  }
  if (pathLines.length > 0) parts.push(`### ${tr('与该问题相关的认知路径')}\n${pathLines.join('\n')}`)

  // 概念辨析：小白最容易混的相近概念，必须把区别一起给模型
  const contrastLines: string[] = []
  for (const contrast of atlas.domain.contrasts ?? []) {
    const hit = contrast.items.some((item) => item.entityId && chosen.some((e) => e.id === item.entityId))
    const mentioned = contrast.items.some((item) => question.includes(item.label))
    if (!hit && !mentioned) continue
    const items = contrast.items.map((item) => `${item.label}＝${clamp(item.distinction, 90)}`).join('；')
    contrastLines.push(`- ${contrast.title}${sep}${items}${contrast.summary ? `（${tr('一句话')}${sep}${contrast.summary}）` : ''}`)
    if (contrastLines.length >= 6) break
  }
  if (contrastLines.length > 0) {
    parts.push(`### ${tr('概念辨析（易混概念的真实区别）')}\n${contrastLines.join('\n')}`)
  }

  return {
    text: parts.join('\n\n'),
    entityIds: chosen.map((e) => e.id),
    hitReasons: reasons,
  }
}
