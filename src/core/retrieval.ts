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

/** 英文检索停用词：避免 "how / does / the" 之类常见词命中大量正文。 */
const EN_STOPWORDS = new Set(
  `a an the is are was were be been being do does did done how what why which who whom whose when where
   to of in on for with and or but if then than that this these those it its as at by from into about over
   under between can could should would will may might must not no yes i you we they he she them us our
   your their there here also very more most much many some any all each other such only just so make
   makes making made get gets got use uses used one two`
    .split(/\s+/)
    .filter(Boolean),
)

/** 知识库实际使用的短缩写（2–3 字符），不能按普通短词过滤。 */
const SHORT_TERMS = new Set([
  'ai', 'ip', 'ui', 'api', 'mcp', 'roi', 'roas', 'cpm', 'cpc', 'cpa', 'ctr',
  'tts', 'asr', 'llm', 'gpu', 'sdk', 'ugc', 'pgc', 'aigc', 'saas', 'rag',
  'kpi', 'ltv', 'arpu', 'mrr', 'dau', 'mau', 'gmv', 'sku', 'seo', '3d', '2d',
])

interface Tokens {
  /** 有意义的小写英文单词 */
  latin: string[]
  /** 相邻两词组成的短语（已排除停用词） */
  phrases: string[]
  bigrams: string[]
}

function tokenize(question: string): Tokens {
  const raw = (question.toLowerCase().match(/[a-z0-9][a-z0-9-]*/g) ?? []).filter((t) => t.length > 1)
  const numbers = question.toLowerCase().match(/\d+(?:\.\d+)?/g) ?? []
  const latin = [
    ...new Set([
      ...raw.filter((t) => !EN_STOPWORDS.has(t) && (t.length > 2 || SHORT_TERMS.has(t))),
      ...numbers,
    ]),
  ]
  const phrases: string[] = []
  for (const token of latin) {
    const parts = token.split('-').filter((part) => part.length > 2 && !EN_STOPWORDS.has(part))
    if (parts.length > 1) {
      latin.push(...parts)
      phrases.push(parts.join(' '))
    }
  }
  // 按问题原文顺序生成 2 词短语（跳过停用词），用于「video generation」这类专名
  const ordered = raw.filter((t) => !EN_STOPWORDS.has(t))
  for (let i = 0; i < ordered.length - 1; i += 1) {
    phrases.push(`${ordered[i]} ${ordered[i + 1]}`)
  }
  const han = question.replace(/[^\u4e00-\u9fa5]/g, '')
  const bigrams: string[] = []
  for (let i = 0; i < han.length - 1; i += 1) {
    const gram = han.slice(i, i + 2)
    if (!STOP_BIGRAMS.has(gram)) bigrams.push(gram)
  }
  return { latin: [...new Set(latin)], phrases: [...new Set(phrases)], bigrams }
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** 完整单词/短语匹配（英文按词边界，避免 "art" 命中 "party"）。 */
function hasWord(haystack: string, needle: string): boolean {
  if (!needle) return false
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(needle)}([^a-z0-9]|$)`, 'i').test(haystack)
}

/** 英文检索允许简单复数匹配（viewer ↔ viewers），不做完整词形还原。 */
function hasTerm(haystack: string, term: string): boolean {
  if (hasWord(haystack, term)) return true
  if (/^[a-z]{4,}$/.test(term)) {
    if (term.endsWith('s') && hasWord(haystack, term.slice(0, -1))) return true
    if (!term.endsWith('s') && hasWord(haystack, `${term}s`)) return true
  }
  return false
}

/**
 * 轻量本地检索：只用现有结构化知识，不做向量库、不调用外部服务。
 * 命中来源：名称/英文名（短语 > 完整词 > 部分词）> 标签 > 正文 > 关系说明 > 中文二元组。
 */
export function retrieveEntities(
  atlas: AtlasIndex,
  question: string,
  seedIds: string[] = [],
  limit = 8,
  locale: Locale = 'zh-CN',
): ScoredEntity[] {
  const { latin, phrases, bigrams } = tokenize(question)
  const lowerQuestion = question.toLowerCase()
  const scored: ScoredEntity[] = []
  const en = locale === 'en'

  for (const entity of atlas.domain.entities) {
    let score = 0
    const hits: string[] = []
    const name = entity.name
    const lowerName = name.toLowerCase()
    // 中文模式下也允许用实体已有的英文名/英文别名检索
    const aliases = [lowerName, entity.en?.toLowerCase()].filter((value): value is string => Boolean(value))
    const plain = entity.plain.toLowerCase()
    const pro = entity.pro.toLowerCase()

    // 中文整名命中（保留原有行为）
    if (!en && name.length >= 2 && lowerQuestion.includes(lowerName)) {
      score += 12
      hits.push('名称命中')
    }
    // 英文整名短语命中：名称本身就出现在问题里
    if (en && aliases.some((alias) => alias.length > 2 && hasWord(lowerQuestion, alias))) {
      score += 14
      hits.push('name phrase')
    }

    let nameTokens = 0
    let bodyTokens = 0
    for (const token of latin) {
      const nameHit = aliases.find((alias) => hasTerm(alias, token))
      const namePart = token.length >= 4 && aliases.some((alias) => alias.includes(token))
      if (nameHit) {
        score += 6
        nameTokens += 1
        hits.push(en ? `name:${token}` : `英文命中:${token}`)
      } else if (namePart) {
        // 合理的前缀/复合词匹配，但权重低于完整单词
        score += 2
        nameTokens += 1
        hits.push(en ? `name-part:${token}` : `英文部分:${token}`)
      } else if (hasTerm(plain, token)) {
        score += 2.5
        bodyTokens += 1
        hits.push(en ? `definition:${token}` : `英文正文:${token}`)
      } else if (hasTerm(pro, token)) {
        score += 2
        bodyTokens += 1
        hits.push(en ? `detail:${token}` : `英文正文:${token}`)
      } else if (token.length >= 5 && (plain.includes(token) || pro.includes(token))) {
        score += 0.8
        bodyTokens += 1
        hits.push(en ? `definition-part:${token}` : `英文部分正文:${token}`)
      }
    }
    if (nameTokens > 2) score -= (nameTokens - 2) * 1 // 多词名称不因词多而压过整名命中
    if (bodyTokens > 3) score -= (bodyTokens - 3) * 0.4

    for (const phrase of phrases) {
      if (phrase.length < 6) continue
      if (aliases.some((alias) => hasWord(alias, phrase))) {
        score += 6
        hits.push(en ? `name phrase:${phrase}` : `名称短语:${phrase}`)
      } else if (hasWord(plain, phrase) || hasWord(pro, phrase)) {
        score += 2.5
        hits.push(en ? `text phrase:${phrase}` : `正文短语:${phrase}`)
      }
    }

    if (entity.tags?.some((tag) => hasWord(lowerQuestion, tag.toLowerCase()))) {
      score += 4
      hits.push(en ? 'tag match' : '标签命中')
    }

    if (en && latin.length > 0) {
      const relations = [...(atlas.outgoing.get(entity.id) ?? []), ...(atlas.incoming.get(entity.id) ?? [])]
      let relationHits = 0
      for (const relation of relations) {
        const text = `${relation.plain} ${relation.scene ?? ''}`.toLowerCase()
        if (latin.some((token) => hasTerm(text, token))) {
          relationHits += 1
          if (relationHits <= 2) hits.push(`relation:${relation.kind}`)
          else break
        }
      }
      if (relationHits > 0) score += Math.min(relationHits * 1.2, 3.6)
    }

    let nameHits = 0
    let hanBodyHits = 0
    for (const gram of bigrams) {
      if (name.includes(gram)) nameHits += 1
      else if (entity.plain.includes(gram) || entity.pro.includes(gram)) hanBodyHits += 1
    }
    if (nameHits > 0) {
      score += Math.min(nameHits * 3, 9)
      hits.push(`名称词元×${nameHits}`)
    }
    if (hanBodyHits > 0) {
      score += Math.min(hanBodyHits * 0.6, 3)
      hits.push(`解释词元×${hanBodyHits}`)
    }
    if (seedIds.includes(entity.id)) {
      score += 20
      hits.push(en ? 'current context' : '当前上下文')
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

export interface EconomicModelHit {
  model: import('./types').EconomicModelDef
  score: number
}

/** 经济模型检索：名称/编号/问题/公式与相关实体名，轻量匹配。 */
export function retrieveEconomicModels(
  atlas: AtlasIndex,
  question: string,
  limit = 3,
  locale: Locale = 'zh-CN',
): EconomicModelHit[] {
  const text = question.toLowerCase()
  const latin = (text.match(/[a-z0-9][a-z0-9-]*/g) ?? []).filter((token) => token.length > 2 || SHORT_TERMS.has(token))
  const han = question.replace(/[^\u4e00-\u9fa5]/g, '')
  const scored: EconomicModelHit[] = []
  for (const model of atlas.domain.economicModelDefs) {
    let score = 0
    const haystack = `${model.id} ${model.name} ${model.en} ${model.question} ${model.formula}`.toLowerCase()
    if (new RegExp(`(^|[^a-z0-9])${model.id.toLowerCase()}([^a-z0-9]|$)`).test(text)) score += 20
    if (text.includes(model.name.toLowerCase())) score += 10
    if (model.en && text.includes(model.en.toLowerCase())) score += 10
    for (const token of latin) if (hasWord(haystack, token)) score += 2
    for (let i = 0; i < han.length - 1; i += 1) {
      const gram = han.slice(i, i + 2)
      if (gram.length === 2 && haystack.includes(gram)) score += 1
    }
    for (const entityId of model.entities) {
      const entity = atlas.entityById.get(entityId)
      if (entity && question.includes(entity.name)) score += 3
    }
    if (score >= 3) scored.push({ model, score })
  }
  scored.sort((a, b) => b.score - a.score)
  void locale
  return scored.slice(0, limit)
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
  const budget = options.budget ?? 6500
  const maxEntities = options.maxEntities ?? 8
  const maxRelations = options.maxRelations ?? 7

  const seeds = [
    state.selectedId,
    ...state.highlightIds,
    state.pathId ? atlas.pathById.get(state.pathId)?.steps[state.pathStepIndex]?.nodeId : null,
  ].filter((id): id is string => Boolean(id))

  const primary = retrieveEntities(atlas, question, seeds, maxEntities, locale)
  const chosen: Entity[] = []
  const reasons: Record<string, string[]> = {}
  const add = (entity: Entity | undefined, reason: string[]) => {
    if (!entity || chosen.some((e) => e.id === entity.id)) return
    chosen.push(entity)
    reasons[entity.id] = reason
  }

  primary.forEach((hit) => add(hit.entity, hit.hits))

  // 档案里的关联案例：最多补 2 个，受同一预算约束
  const caseIds = new Set<string>()
  for (const entity of [...primary.map((hit) => hit.entity), ...chosen]) {
    for (const caseId of entity.profile?.cases ?? []) {
      if (caseIds.size >= 2) break
      const caseEntity = atlas.entityById.get(caseId)
      if (!caseEntity || chosen.some((item) => item.id === caseId)) continue
      caseIds.add(caseId)
      add(caseEntity, [tr('{name} 的关联案例', { name: entity.name })])
    }
    if (caseIds.size >= 2) break
  }

  // 一跳邻居：补充上下游上下文（数量受预算约束）
  for (const hit of primary.slice(0, 4)) {
    for (const neighborId of atlas.neighbors.get(hit.entity.id) ?? []) {
      if (chosen.length >= maxEntities + 4) break
      add(atlas.entityById.get(neighborId), [tr('{name} 的关联节点', { name: hit.entity.name })])
    }
  }

  const parts: string[] = []
  let used = 0
  for (const entity of chosen) {
    const block = entityBlock(atlas, entity, maxRelations, locale)
    // 严格预算：任何新块超预算即停止，避免案例/邻居把简报顶出上限
    if (used + block.length > budget) break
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

  // 经济模型：让 Copilot 能解释参数口径、假设与边界，而不是只报公式
  const modelHits = retrieveEconomicModels(atlas, question, 2, locale)
  if (modelHits.length > 0) {
    const lines = modelHits.map(({ model }) => {
      const entityNames = model.entities
        .map((id) => atlas.entityById.get(id)?.name)
        .filter(Boolean)
        .slice(0, 4)
        .join(locale === 'en' ? ', ' : '、')
      return `- ${model.id} ${model.name}${sep}${clamp(model.question, 80)}${locale === 'en' ? ' | ' : '｜'}${tr('公式')}${sep}${clamp(model.formula, 120)}${locale === 'en' ? ' | ' : '｜'}${tr('演示（H）')}${sep}${clamp(model.demo, 80)}${locale === 'en' ? ' | ' : '｜'}${tr('边界')}${sep}${clamp(model.boundaries, 80)}${entityNames ? `${locale === 'en' ? ' | ' : '｜'}${tr('相关节点')}${sep}${entityNames}` : ''}`
    })
    parts.push(`### ${tr('相关经济模型（公式与边界）')}\n${lines.join('\n')}`)
  }

  return {
    text: parts.join('\n\n'),
    entityIds: chosen.map((e) => e.id),
    hitReasons: reasons,
  }
}
