import type { Domain } from '../core/types'

/** 英文资源的最小结构（由 scripts/translate-domain.mjs 生成）。 */
export interface EnBundleLike {
  tagline: string
  entities: { id: string; plain: string; pro: string; source: string; tags: string[]; profile: Record<string, unknown> }[]
  relations: { key: string; plain: string; scene: string }[]
  meta: {
    levels: { id: string; summary: string }[]
    clusters: { id: string; summary: string }[]
    types: { id: string; label: string }[]
    groups: { id: string; label: string; kinds: { id: string; label: string; sentence: string }[] }[]
  }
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

export interface MissingTranslation {
  scope: string
  id: string
  field: string
  reason: string
}

const CJK = /[\u4e00-\u9fa5]/

/**
 * 英文覆盖校验：任何中文可见字段缺失或仍是中文都会返回一条缺失记录。
 * 测试用它作为硬门槛，防止静默回退中文。
 */
export function findMissingTranslations(domain: Domain, bundle: EnBundleLike): MissingTranslation[] {
  const missing: MissingTranslation[] = []
  const add = (scope: string, id: string, field: string, reason: string) => missing.push({ scope, id, field, reason })
  const ok = (value: unknown) => typeof value === 'string' && value.trim().length > 0 && !CJK.test(value)

  const entityEn = new Map(bundle.entities.map((e) => [e.id, e]))
  for (const entity of domain.entities) {
    const en = entityEn.get(entity.id)
    if (!en) {
      add('entity', entity.id, '*', 'missing entity translation')
      continue
    }
    for (const field of ['plain', 'pro'] as const) {
      if (!ok(en[field])) add('entity', entity.id, field, 'empty or Chinese')
    }
    // 已有英文名称字段：英文界面直接复用它，必须存在且不含中文
    if (!entity.en || CJK.test(entity.en)) add('entity', entity.id, 'en', 'missing English name')
    if (entity.tags?.length) {
      if (!Array.isArray(en.tags) || en.tags.length !== entity.tags.length) {
        add('entity', entity.id, 'tags', 'tag count mismatch')
      } else {
        en.tags.forEach((tag, i) => {
          if (!ok(tag)) add('entity', entity.id, `tags[${i}]`, 'empty or Chinese')
        })
      }
    }
    if (entity.source && !ok(en.source)) add('entity', entity.id, 'source', 'empty or Chinese')
    const zhProfile = (entity.profile ?? {}) as Record<string, unknown>
    for (const [key, value] of Object.entries(zhProfile)) {
      const translated = en.profile?.[key]
      if (key === 'chain' && value) {
        const chain = value as { stages: { note: string }[]; gaps?: string[]; extensions?: string[] }
        const chainEn = translated as { stages?: { note?: string }[]; gaps?: string[]; extensions?: string[] } | undefined
        if (!chainEn) {
          add('entity', entity.id, 'profile.chain', 'missing chain')
          continue
        }
        if ((chainEn.stages ?? []).length !== chain.stages.length) {
          add('entity', entity.id, 'profile.chain.stages', 'stage count mismatch')
        }
        chain.stages.forEach((_stage, i) => {
          if (!ok(chainEn.stages?.[i]?.note)) add('entity', entity.id, `profile.chain.stages[${i}]`, 'empty or Chinese')
        })
        if ((chain.gaps ?? []).length !== (chainEn.gaps ?? []).length) {
          add('entity', entity.id, 'profile.chain.gaps', 'gap count mismatch')
        }
        ;(chain.gaps ?? []).forEach((_, i) => {
          if (!ok(chainEn.gaps?.[i])) add('entity', entity.id, `profile.chain.gaps[${i}]`, 'empty or Chinese')
        })
        if ((chain.extensions ?? []).length !== (chainEn.extensions ?? []).length) {
          add('entity', entity.id, 'profile.chain.extensions', 'extension count mismatch')
        }
        ;(chain.extensions ?? []).forEach((_, i) => {
          if (!ok(chainEn.extensions?.[i])) add('entity', entity.id, `profile.chain.extensions[${i}]`, 'empty or Chinese')
        })
        continue
      }
      if (Array.isArray(value)) {
        const arr = translated as unknown
        if (!Array.isArray(arr) || arr.length !== value.length) {
          add('entity', entity.id, `profile.${key}`, 'array missing or length mismatch')
          continue
        }
        arr.forEach((item, i) => {
          if (!ok(item)) add('entity', entity.id, `profile.${key}[${i}]`, 'empty or Chinese')
        })
        continue
      }
      if (typeof value === 'string' && value.trim() && !ok(translated)) {
        add('entity', entity.id, `profile.${key}`, 'empty or Chinese')
      }
    }
  }

  const relEn = new Map(bundle.relations.map((r) => [r.key, r]))
  for (const rel of domain.relations) {
    const key = `${rel.from}|${rel.to}|${rel.kind}`
    const en = relEn.get(key)
    if (!en || !ok(en.plain)) add('relation', key, 'plain', 'missing or Chinese')
    if (rel.scene && !ok(en?.scene)) add('relation', key, 'scene', 'missing or Chinese')
  }

  const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]))
  const levels = byId(bundle.meta.levels)
  for (const level of domain.meta.levels) {
    if (!ok(levels.get(level.id)?.summary)) add('level', level.id, 'summary', 'missing or Chinese')
  }
  const clusters = byId(bundle.meta.clusters)
  for (const cluster of domain.meta.clusters) {
    if (!ok(clusters.get(cluster.id)?.summary)) add('cluster', cluster.id, 'summary', 'missing or Chinese')
  }
  const types = byId(bundle.meta.types)
  for (const type of domain.meta.entityTypes) {
    if (!ok(types.get(type.id)?.label)) add('type', type.id, 'label', 'missing or Chinese')
    // 角标是符号而非文字：必须存在，且不同实体类型不能共用一个角标
    if (!type.glyph || !type.glyph.trim()) add('type', type.id, 'glyph', 'missing glyph')
  }
  const glyphs = domain.meta.entityTypes.map((type) => type.glyph).filter(Boolean)
  if (new Set(glyphs).size !== glyphs.length) add('type', '*', 'glyph', 'duplicate glyph')
  const groups = byId(bundle.meta.groups)
  for (const group of domain.meta.relationGroups) {
    const en = groups.get(group.id)
    if (!en || !ok(en.label)) add('relationGroup', group.id, 'label', 'missing or Chinese')
    for (const kind of group.kinds) {
      const kindEn = en?.kinds.find((k) => k.id === kind.id)
      if (!kindEn || !ok(kindEn.label)) add('relationKind', kind.id, 'label', 'missing or Chinese')
      if (!kindEn || !ok(kindEn.sentence)) add('relationKind', kind.id, 'sentence', 'missing or Chinese')
      if (kindEn && !kindEn.sentence.includes('{from}')) add('relationKind', kind.id, 'sentence', 'missing {from}')
      if (kindEn && !kindEn.sentence.includes('{to}')) add('relationKind', kind.id, 'sentence', 'missing {to}')
    }
  }

  const views = byId(bundle.views)
  for (const view of domain.views) {
    const en = views.get(view.id)
    if (!en) {
      add('view', view.id, '*', 'missing view translation')
      continue
    }
    for (const field of ['name', 'question', 'hint'] as const) {
      if (!ok(en[field])) add('view', view.id, field, 'empty or Chinese')
    }
    if (en.readingGuide.length !== view.readingGuide.length) add('view', view.id, 'readingGuide', 'length mismatch')
    en.readingGuide.forEach((line, i) => {
      if (!ok(line)) add('view', view.id, `readingGuide[${i}]`, 'empty or Chinese')
    })
    const columns = view.columns ?? []
    if ((en.columns ?? []).length !== columns.length) add('view', view.id, 'columns', 'length mismatch')
    columns.forEach((column, i) => {
      if (!ok(en.columns?.[i]?.title)) add('view', view.id, `columns[${i}].title`, 'empty or Chinese')
      if (column.hint && !ok(en.columns?.[i]?.hint)) add('view', view.id, `columns[${i}].hint`, 'empty or Chinese')
    })
  }

  const paths = byId(bundle.paths)
  for (const path of domain.paths) {
    const en = paths.get(path.id)
    if (!en) {
      add('path', path.id, '*', 'missing path translation')
      continue
    }
    if (!ok(en.title)) add('path', path.id, 'title', 'empty or Chinese')
    if (!ok(en.promise)) add('path', path.id, 'promise', 'empty or Chinese')
    if (en.steps.length !== path.steps.length) add('path', path.id, 'steps', 'length mismatch')
    path.steps.forEach((_, i) => {
      if (!ok(en.steps?.[i]?.question)) add('path', path.id, `steps[${i}].question`, 'empty or Chinese')
      if (!ok(en.steps?.[i]?.insight)) add('path', path.id, `steps[${i}].insight`, 'empty or Chinese')
    })
  }

  const contrasts = byId(bundle.contrasts)
  for (const contrast of domain.contrasts) {
    const en = contrasts.get(contrast.id)
    if (!en) {
      add('contrast', contrast.id, '*', 'missing contrast translation')
      continue
    }
    if (!ok(en.title)) add('contrast', contrast.id, 'title', 'empty or Chinese')
    if (!ok(en.question)) add('contrast', contrast.id, 'question', 'empty or Chinese')
    if (en.items.length !== contrast.items.length) add('contrast', contrast.id, 'items', 'length mismatch')
    contrast.items.forEach((_, i) => {
      if (!ok(en.items?.[i]?.label)) add('contrast', contrast.id, `items[${i}].label`, 'empty or Chinese')
      if (!ok(en.items?.[i]?.distinction)) add('contrast', contrast.id, `items[${i}].distinction`, 'empty or Chinese')
    })
    if (contrast.summary && !ok(en.summary)) add('contrast', contrast.id, 'summary', 'empty or Chinese')
  }

  const families = byId(bundle.families)
  for (const family of domain.productFamilies) {
    if (!ok(families.get(family.id)?.label)) add('productFamily', family.id, 'label', 'empty or Chinese')
    if (!ok(families.get(family.id)?.summary)) add('productFamily', family.id, 'summary', 'empty or Chinese')
  }

  const catalog = byId(bundle.catalog)
  for (const entry of domain.productCatalog) {
    const en = catalog.get(entry.id)
    if (!en) {
      add('catalog', entry.id, '*', 'missing catalog translation')
      continue
    }
    if (!ok(en.name)) add('catalog', entry.id, 'name', 'empty or Chinese')
    if (!ok(en.offering)) add('catalog', entry.id, 'offering', 'empty or Chinese')
    if (entry.note && !ok(en.note)) add('catalog', entry.id, 'note', 'empty or Chinese')
  }

  const samples = byId(bundle.samples)
  for (const sample of domain.marketSamples) {
    const en = samples.get(sample.id)
    if (!en) {
      add('sample', sample.id, '*', 'missing sample translation')
      continue
    }
    for (const field of ['channel', 'observed', 'supports', 'unknown'] as const) {
      if (!ok(en[field])) add('sample', sample.id, field, 'empty or Chinese')
    }
  }

  const sources = byId(bundle.sources)
  for (const source of domain.sources) {
    const en = sources.get(source.id)
    if (!en) {
      add('source', source.id, '*', 'missing source translation')
      continue
    }
    if (!ok(en.name)) add('source', source.id, 'name', 'empty or Chinese')
    if (!ok(en.kind)) add('source', source.id, 'kind', 'empty or Chinese')
  }

  const calculators = byId(bundle.calculators)
  for (const calc of domain.calculators) {
    const en = calculators.get(calc.id)
    if (!en) {
      add('calculator', calc.id, '*', 'missing calculator translation')
      continue
    }
    if (!ok(en.name)) add('calculator', calc.id, 'name', 'empty or Chinese')
    if (!ok(en.question)) add('calculator', calc.id, 'question', 'empty or Chinese')
    for (const param of calc.params) {
      const t = en.params.find((p) => p.key === param.key)
      if (!t || !ok(t.label)) add('calculator', calc.id, `params.${param.key}.label`, 'empty or Chinese')
      if (param.hint && (!t || !ok(t.hint))) add('calculator', calc.id, `params.${param.key}.hint`, 'empty or Chinese')
    }
    for (const output of calc.outputs) {
      const t = en.outputs.find((o) => o.key === output.key)
      if (!t || !ok(t.label)) add('calculator', calc.id, `outputs.${output.key}.label`, 'empty or Chinese')
      if (output.hint && (!t || !ok(t.hint))) add('calculator', calc.id, `outputs.${output.key}.hint`, 'empty or Chinese')
    }
    if (en.notes.length !== calc.notes.length) add('calculator', calc.id, 'notes', 'length mismatch')
    en.notes.forEach((note, i) => {
      if (!ok(note)) add('calculator', calc.id, `notes[${i}]`, 'empty or Chinese')
    })
  }

  const models = byId(bundle.models)
  for (const model of domain.economicModels) {
    const en = models.get(model.id)
    if (!en) {
      add('economicModel', model.id, '*', 'missing model translation')
      continue
    }
    if (!ok(en.title)) add('economicModel', model.id, 'title', 'empty or Chinese')
    if (!ok(en.question)) add('economicModel', model.id, 'question', 'empty or Chinese')
    if (!ok(en.formula)) add('economicModel', model.id, 'formula', 'empty or Chinese')
    // 公式只翻译自然语言变量名；运算符与数值必须一一对应
    const operators = (value: string) =>
      (value.match(/[−+×÷=()（）]/g) ?? []).join('').replace(/（/g, '(').replace(/）/g, ')')
    if (operators(en.formula) !== operators(model.formula)) {
      add('economicModel', model.id, 'formula', 'operator structure changed')
    }
    const numbers = (value: string) => (value.match(/\d+/g) ?? []).join(',')
    if (numbers(en.formula) !== numbers(model.formula)) {
      add('economicModel', model.id, 'formula', 'numeric constants changed')
    }
    if (en.params.length !== model.params.length) add('economicModel', model.id, 'params', 'length mismatch')
    model.params.forEach((_, i) => {
      if (!ok(en.params?.[i]?.label)) add('economicModel', model.id, `params[${i}].label`, 'empty or Chinese')
    })
    if (en.results.length !== model.results.length) add('economicModel', model.id, 'results', 'length mismatch')
    model.results.forEach((_, i) => {
      if (!ok(en.results?.[i]?.label)) add('economicModel', model.id, `results[${i}].label`, 'empty or Chinese')
    })
    if (en.constraints.length !== model.constraints.length) add('economicModel', model.id, 'constraints', 'length mismatch')
    en.constraints.forEach((c, i) => {
      if (!ok(c)) add('economicModel', model.id, `constraints[${i}]`, 'empty or Chinese')
    })
  }

  return missing
}
