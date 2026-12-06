import type {
  CalculatorDef,
  Contrast,
  Domain,
  EconomicModel,
  Entity,
  GuidedPath,
  MarketSample,
  ProductCatalogEntry,
  ProductFamily,
  Profile,
  Relation,
  SourceEntry,
  ViewDef,
} from '../core/types'
import type { Locale } from './locale'
import EN from './generated/domain-en.json'
import EM_EN from './generated/economic-models-en.json'

interface EnEntity {
  id: string
  plain: string
  pro: string
  source: string
  tags: string[]
  profile: Record<string, unknown>
}

interface EnRelation {
  key: string
  plain: string
  scene: string
}

interface EnBundle {
  tagline: string
  meta: {
    levels: { id: string; summary: string }[]
    clusters: { id: string; summary: string }[]
    types: { id: string; label: string }[]
    groups: { id: string; label: string; kinds: { id: string; label: string; sentence: string }[] }[]
  }
  entities: EnEntity[]
  relations: EnRelation[]
  views: { id: string; name: string; question: string; hint: string; readingGuide: string[]; columns: { title: string; hint: string }[] }[]
  paths: { id: string; title: string; promise: string; steps: { question: string; insight: string }[] }[]
  contrasts: { id: string; title: string; question: string; items: { label: string; distinction: string }[]; summary: string }[]
  families: { id: string; label: string; summary: string }[]
  catalog: { id: string; name: string; offering: string; note: string }[]
  samples: { id: string; channel: string; observed: string; supports: string; unknown: string }[]
  sources: { id: string; name: string; kind: string }[]
  calculators: {
    id: string
    name: string
    question: string
    params: { key: string; label: string; hint: string }[]
    outputs: { key: string; label: string; hint: string }[]
    notes: string[]
  }[]
  models: {
    id: string
    title: string
    question: string
    formula: string
    params: { label: string }[]
    results: { label: string }[]
    constraints: string[]
  }[]
}

interface EnEconomicModel {
  id: string
  name: string
  question: string
  theory: string
  formula: string
  demo: string
  boundaries: string
  visualization: string
}

const economicEn = new Map(
  (EM_EN as { models: EnEconomicModel[] }).models.map((model) => [model.id, model]),
)

const bundle = EN as unknown as EnBundle
const entityEn = new Map(bundle.entities.map((e) => [e.id, e]))
const relationEn = new Map(bundle.relations.map((r) => [r.key, r]))
const viewEn = new Map(bundle.views.map((v) => [v.id, v]))
const pathEn = new Map(bundle.paths.map((p) => [p.id, p]))
const contrastEn = new Map(bundle.contrasts.map((c) => [c.id, c]))
const familyEn = new Map(bundle.families.map((f) => [f.id, f]))
const catalogEn = new Map(bundle.catalog.map((c) => [c.id, c]))
const sampleEn = new Map(bundle.samples.map((s) => [s.id, s]))
const sourceEn = new Map(bundle.sources.map((s) => [s.id, s]))
const calcEn = new Map(bundle.calculators.map((c) => [c.id, c]))
const modelEn = new Map(bundle.models.map((m) => [m.id, m]))
const levelEn = new Map(bundle.meta.levels.map((l) => [l.id, l]))

/** 计量单位在英文界面使用国际缩写；数值不变。 */
const UNIT_EN: Record<string, string> = {
  '%': '%',
  个: 'items',
  人: 'people',
  份: 'copies',
  倍: '×',
  元: 'CNY',
  '元/人': 'CNY/person',
  '元/分钟': 'CNY/min',
  '元/千次': 'CNY/1k',
  '元/单': 'CNY/order',
  '元/可用镜头': 'CNY/usable shot',
  '元/小时': 'CNY/hour',
  '元/条': 'CNY/clip',
  '元/秒': 'CNY/sec',
  分钟: 'min',
  单: 'orders',
  小时: 'hours',
  次: 'times',
  种: 'languages',
  秒: 'sec',
  语种分钟: 'language-minutes',
  轮: 'rounds',
}
const unit = (value: string | undefined) => (value ? UNIT_EN[value] ?? value : value)
const clusterEn = new Map(bundle.meta.clusters.map((c) => [c.id, c]))
const typeEn = new Map(bundle.meta.types.map((t) => [t.id, t]))
const groupEn = new Map(bundle.meta.groups.map((g) => [g.id, g]))

/** 只允许翻译资源改写这些文本字段；ID、引用与证据等级永不由翻译资源决定。 */
const TEXT_PROFILE_KEYS = new Set<keyof Profile>([
  'what',
  'why',
  'whoProduces',
  'whoUses',
  'whoPays',
  'inputs',
  'outputs',
  'upstream',
  'downstream',
  'pricing',
  'economics',
  'businessModel',
  'risks',
])

const ARRAY_PROFILE_KEYS = new Set<keyof Profile>(['inputs', 'outputs', 'risks'])
const isTextValue = (key: keyof Profile, value: unknown) =>
  ARRAY_PROFILE_KEYS.has(key)
    ? Array.isArray(value) && value.every((item) => typeof item === 'string')
    : typeof value === 'string'

/**
 * 英文值缺失时保留中文（覆盖测试会失败，不会静默通过）。
 * 只合并白名单文本字段；relatedConcepts / cases / marketEvidence 的结构化引用一律保留原值。
 */
export function mergeProfile(
  profile: Profile | undefined,
  en: Record<string, unknown> | undefined,
): Profile | undefined {
  if (!profile) return profile
  if (!en) return profile
  const merged: Record<string, unknown> = { ...profile }
  for (const [key, sourceValue] of Object.entries(profile)) {
    const k = key as keyof Profile
    const translated = en[key]
    if (!TEXT_PROFILE_KEYS.has(k)) {
      // 经营链路是唯一允许「结构化翻译」的例外，且只改说明文字
      if (k === 'chain' && sourceValue && typeof translated === 'object' && translated) {
        const chainEn = translated as { stages?: { note?: string }[]; gaps?: string[]; extensions?: string[] }
        const chain = sourceValue as NonNullable<Profile['chain']>
        merged.chain = {
          ...chain,
          stages: chain.stages.map((stage, i) => ({
            ...stage,
            note: typeof chainEn.stages?.[i]?.note === 'string' ? chainEn.stages[i].note! : stage.note,
          })),
          gaps: Array.isArray(chainEn.gaps) && chainEn.gaps.every((g) => typeof g === 'string') ? chainEn.gaps : chain.gaps,
          extensions:
            Array.isArray(chainEn.extensions) && chainEn.extensions.every((g) => typeof g === 'string')
              ? chainEn.extensions
              : chain.extensions,
        }
      }
      continue
    }
    if (translated !== undefined && isTextValue(k, translated)) merged[key] = translated
  }
  // 市场证据：只翻译「不能推出什么」，等级/样本/来源保持不变
  const evidenceText = translatedEvidence(en)
  if (profile.marketEvidence && evidenceText) {
    merged.marketEvidence = { ...profile.marketEvidence, cannotConclude: evidenceText }
  }
  return merged as Profile
}

function translatedEvidence(en: Record<string, unknown>): string | undefined {
  const evidence = en.marketEvidence
  if (!evidence || typeof evidence !== 'object') return undefined
  const cannot = (evidence as { cannotConclude?: unknown }).cannotConclude
  return typeof cannot === 'string' ? cannot : undefined
}

function localizeEntity(entity: Entity): Entity {
  const en = entityEn.get(entity.id)
  if (!en) return entity
  return {
    ...entity,
    name: entity.en || entity.name,
    en: '',
    plain: en.plain || entity.plain,
    pro: en.pro || entity.pro,
    source: en.source || undefined,
    tags: en.tags?.length ? en.tags : entity.tags,
    profile: mergeProfile(entity.profile, en.profile),
  }
}

function localizeRelation(relation: Relation): Relation {
  const key = `${relation.from}|${relation.to}|${relation.kind}`
  const en = relationEn.get(key)
  if (!en) return relation
  return { ...relation, plain: en.plain || relation.plain, scene: en.scene || undefined }
}

function localizeView(view: ViewDef): ViewDef {
  const en = viewEn.get(view.id)
  if (!en) return view
  return {
    ...view,
    name: en.name || view.name,
    question: en.question || view.question,
    hint: en.hint || view.hint,
    readingGuide: en.readingGuide?.length ? en.readingGuide : view.readingGuide,
    columns: view.columns?.map((column, i) => ({
      ...column,
      title: en.columns?.[i]?.title || column.title,
      hint: en.columns?.[i]?.hint || column.hint,
    })),
  }
}

function localizePath(path: GuidedPath): GuidedPath {
  const en = pathEn.get(path.id)
  if (!en) return path
  return {
    ...path,
    title: en.title || path.title,
    promise: en.promise || path.promise,
    steps: path.steps.map((step, i) => ({
      ...step,
      question: en.steps?.[i]?.question || step.question,
      insight: en.steps?.[i]?.insight || step.insight,
    })),
  }
}

function localizeContrast(contrast: Contrast): Contrast {
  const en = contrastEn.get(contrast.id)
  if (!en) return contrast
  return {
    ...contrast,
    title: en.title || contrast.title,
    question: en.question || contrast.question,
    summary: en.summary || contrast.summary,
    items: contrast.items.map((item, i) => ({
      ...item,
      label: en.items?.[i]?.label || item.label,
      distinction: en.items?.[i]?.distinction || item.distinction,
    })),
  }
}

function localizeFamily(family: ProductFamily): ProductFamily {
  const en = familyEn.get(family.id)
  return en ? { ...family, label: en.label || family.label, summary: en.summary || family.summary } : family
}

function localizeCatalog(entry: ProductCatalogEntry): ProductCatalogEntry {
  const en = catalogEn.get(entry.id)
  return en ? { ...entry, name: en.name || entry.name, offering: en.offering || entry.offering, note: en.note || entry.note } : entry
}

function localizeSample(sample: MarketSample): MarketSample {
  const en = sampleEn.get(sample.id)
  return en
    ? {
        ...sample,
        channel: en.channel || sample.channel,
        observed: en.observed || sample.observed,
        supports: en.supports || sample.supports,
        unknown: en.unknown || sample.unknown,
      }
    : sample
}

function localizeSource(source: SourceEntry): SourceEntry {
  const en = sourceEn.get(source.id)
  return en ? { ...source, name: en.name || source.name, kind: en.kind || source.kind } : source
}

function localizeCalculator(calc: CalculatorDef): CalculatorDef {
  const en = calcEn.get(calc.id)
  if (!en) return calc
  return {
    ...calc,
    name: en.name || calc.name,
    question: en.question || calc.question,
    params: calc.params.map((p) => {
      const t = en.params.find((x) => x.key === p.key)
      return t ? { ...p, label: t.label || p.label, hint: t.hint || p.hint, unit: unit(p.unit) } : { ...p, unit: unit(p.unit) }
    }),
    outputs: calc.outputs.map((o) => {
      const t = en.outputs.find((x) => x.key === o.key)
      return t ? { ...o, label: t.label || o.label, hint: t.hint || o.hint, unit: unit(o.unit) } : { ...o, unit: unit(o.unit) }
    }),
    notes: en.notes?.length ? en.notes : calc.notes,
  }
}

function localizeModel(model: EconomicModel): EconomicModel {
  const en = modelEn.get(model.id)
  if (!en) return model
  return {
    ...model,
    title: en.title || model.title,
    question: en.question || model.question,
    formula: en.formula || model.formula,
    params: model.params.map((p, i) => ({ ...p, label: en.params?.[i]?.label || p.label, unit: (unit(p.unit) ?? p.unit) })),
    results: model.results.map((r, i) => ({ ...r, label: en.results?.[i]?.label || r.label, unit: (unit(r.unit) ?? r.unit) })),
    constraints: en.constraints?.length ? en.constraints : model.constraints,
  }
}

/**
 * 只替换表达，不改变任何 ID、数值、公式、事实性质、证据等级与结构。
 * 中文模式下直接返回原 Domain。
 */
export function localizeDomain(domain: Domain, locale: Locale): Domain {
  if (locale === 'zh-CN') return domain
  return {
    ...domain,
    meta: {
      ...domain.meta,
      tagline: bundle.tagline || domain.meta.tagline,
      name: domain.meta.en || domain.meta.name,
      levels: domain.meta.levels.map((level) => ({
        ...level,
        label: level.en || level.label,
        summary: levelEn.get(level.id)?.summary || level.summary,
      })),
      clusters: domain.meta.clusters.map((cluster) => ({
        ...cluster,
        label: cluster.en || cluster.label,
        summary: clusterEn.get(cluster.id)?.summary || cluster.summary,
      })),
      entityTypes: domain.meta.entityTypes.map((type) => ({
        ...type,
        label: typeEn.get(type.id)?.label || type.label,
      })),
      relationGroups: domain.meta.relationGroups.map((group) => {
        const en = groupEn.get(group.id)
        return {
          ...group,
          label: en?.label || group.label,
          kinds: group.kinds.map((kind) => {
            const kindEn = en?.kinds.find((k) => k.id === kind.id)
            return {
              ...kind,
              label: kindEn?.label || kind.label,
              sentence: kindEn?.sentence || kind.sentence,
            }
          }),
        }
      }),
    },
    entities: domain.entities.map(localizeEntity),
    relations: domain.relations.map(localizeRelation),
    views: domain.views.map(localizeView),
    paths: domain.paths.map(localizePath),
    contrasts: domain.contrasts.map(localizeContrast),
    productFamilies: domain.productFamilies.map(localizeFamily),
    productCatalog: domain.productCatalog.map(localizeCatalog),
    marketSamples: domain.marketSamples.map(localizeSample),
    sources: domain.sources.map(localizeSource),
    calculators: domain.calculators.map(localizeCalculator),
    economicModels: domain.economicModels.map(localizeModel),
    economicModelDefs: domain.economicModelDefs.map((model) => {
      const en = economicEn.get(model.id)
      return en
        ? {
            ...model,
            name: en.name || model.name,
            question: en.question || model.question,
            theory: en.theory || model.theory,
            formula: en.formula || model.formula,
            demo: en.demo || model.demo,
            boundaries: en.boundaries || model.boundaries,
            visualization: en.visualization || model.visualization,
          }
        : model
    }),
    economicPaths: domain.economicPaths.map((path) => ({ ...path, name: path.en || path.name })),
  }
}

export const englishBundle = bundle
