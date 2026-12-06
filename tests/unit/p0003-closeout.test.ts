import { describe, expect, it } from 'vitest'
import domain from '../../src/domain'
import { buildAtlasIndex } from '../../src/core/atlas'
import { initialState } from '../../src/core/state'
import { buildKnowledgeBrief, retrieveEntities } from '../../src/core/retrieval'
import { defaultValues, formatValue, runCalculator } from '../../src/core/economics'
import { englishBundle, localizeDomain, mergeProfile } from '../../src/i18n/domain'
import { findMissingTranslations, type EnBundleLike, type MissingTranslation } from '../../src/i18n/coverage'
import uiEn from '../../src/i18n/generated/ui-en.json'

const enDomain = localizeDomain(domain, 'en')
const enAtlas = buildAtlasIndex(enDomain)
const CJK = /[\u4e00-\u9fa5]/

describe('P0003 收口：经济内容本地化', () => {
  it('英文金额/百分比/异常结果没有中文残留，数值不变', () => {
    expect(formatValue(1234.5, 'money', 'en')).toBe('¥1,235')
    expect(formatValue(-12.5, 'money', 'en')).toBe('-¥12.5')
    expect(formatValue(0.42, 'ratio', 'en')).toBe('0.42×')
    expect(formatValue(12.34, 'percent', 'en')).toBe('12.3%')
    for (const text of [
      formatValue(Number.POSITIVE_INFINITY, 'breakeven', 'en'),
      formatValue(Number.NaN, 'percent2', 'en'),
      formatValue(140, 'percent', 'en'),
    ]) {
      expect(text).not.toMatch(CJK)
    }
    expect(formatValue(Number.POSITIVE_INFINITY, 'breakeven', 'en')).toContain('Cannot be reached')
    expect(formatValue(Number.NaN, 'percent2', 'en')).toContain('denominator')
    expect(formatValue(140, 'percent', 'en')).toContain('over 100%')
  })

  it('中文异常结果保持原有文案', () => {
    expect(formatValue(Number.POSITIVE_INFINITY, 'breakeven')).toBe('无法通过增加销量实现')
    expect(formatValue(Number.NaN, 'percent2')).toContain('不可实现')
    expect(formatValue(140, 'percent')).toContain('超过 100%')
  })

  it('公式翻译保留运算符、括号与数值，计算结果一致', () => {
    const ops = (value: string) =>
      (value.match(/[−+×÷=()（）]/g) ?? []).join('').replace(/（/g, '(').replace(/）/g, ')')
    for (const model of domain.economicModels) {
      const en = enDomain.economicModels.find((m) => m.id === model.id)!
      expect(en.formula).not.toMatch(CJK)
      expect(ops(en.formula)).toBe(ops(model.formula))
      expect(en.formula.match(/\d+/g) ?? []).toEqual(model.formula.match(/\d+/g) ?? [])
      expect(en.results.map((r) => r.value)).toEqual(model.results.map((r) => r.value))
    }
    for (const calc of domain.calculators) {
      const en = enDomain.calculators.find((c) => c.id === calc.id)!
      expect(runCalculator(en, defaultValues(en))).toEqual(runCalculator(calc, defaultValues(calc)))
    }
  })

  it('英文知识简报引用经济模型时使用英文公式', () => {
    const model = domain.economicModels[0]
    const state = { ...initialState('structure'), selectedId: model.entityId! }
    const brief = buildKnowledgeBrief(enAtlas, state, model.title, {}, 'en')
    expect(brief.text).toContain(model.id)
    expect(brief.text).not.toMatch(CJK)
    expect(brief.text).not.toContain(domain.economicModels[0].formula)
  })
})

describe('P0003 收口：英文检索质量', () => {
  const cases: { question: string; target: string; rank: number }[] = [
    { question: 'How does a video generation model turn a prompt into a clip?', target: 'video-gen', rank: 1 },
    { question: 'Why do free viewers have commercial value?', target: 'free-audience', rank: 3 },
    { question: 'What is the difference between tokens and credits?', target: 'token-credits', rank: 1 },
    { question: 'Where does the money go when a viewer tops up 100 yuan?', target: 'case-100-yuan-flow', rank: 3 },
    { question: 'Who pays for GPU compute and why is it expensive?', target: 'gpu-cluster', rank: 5 },
  ]

  for (const { question, target, rank } of cases) {
    it(`「${question}」目标实体进入前 ${rank} 名`, () => {
      const ids = retrieveEntities(enAtlas, question, [], 8, 'en').map((hit) => hit.entity.id)
      expect(ids.slice(0, rank)).toContain(target)
    })
  }

  it('停用词不会把无关实体顶到前面', () => {
    const ids = retrieveEntities(enAtlas, 'how does it and what is this', [], 8, 'en')
    expect(ids).toEqual([])
  })

  it('完整单词匹配不会命中短子串', () => {
    const hits = retrieveEntities(enAtlas, 'party art cart', [], 8, 'en')
    expect(hits.every((hit) => hit.hits.every((reason) => !reason.startsWith('name-part:')))).toBe(true)
  })

  it('英文关系描述可被检索，命中原因使用英文', () => {
    const hits = retrieveEntities(enAtlas, 'settlement cycle revenue share', [], 10, 'en')
    expect(hits.length).toBeGreaterThan(0)
    const withRelation = hits.find((hit) => hit.hits.some((reason) => reason.startsWith('relation:')))
    expect(withRelation).toBeTruthy()
    expect(hits.flatMap((hit) => hit.hits).join(' ')).not.toMatch(CJK)
  })

  it('中文检索行为保持', () => {
    const ids = retrieveEntities(buildAtlasIndex(domain), '免费观众为什么有商业价值？', [], 6).map((h) => h.entity.id)
    expect(ids).toContain('free-audience')
  })
})

describe('P0003 收口：翻译资源不能改知识结构', () => {
  it('mergeProfile 忽略 relatedConcepts / cases / 证据等级等结构化字段', () => {
    const entity = domain.entities.find((e) => (e.profile?.relatedConcepts?.length ?? 0) > 0)!
    const profile = {
      ...entity.profile!,
      marketEvidence: { grade: 'S' as const, sampleIds: ['OBS-01'], cannotConclude: '中文说明' },
    }
    const merged = mergeProfile(profile, {
      relatedConcepts: ['not-a-real-entity'],
      cases: ['fake-case'],
      marketEvidence: { grade: 'S', sampleIds: ['OBS-99'], cannotConclude: 'English note' },
    })!
    expect(merged.relatedConcepts).toEqual(profile.relatedConcepts)
    expect(merged.cases).toEqual(profile.cases)
    expect(merged.marketEvidence?.grade).toBe(profile.marketEvidence.grade)
    expect(merged.marketEvidence?.sampleIds).toEqual(profile.marketEvidence.sampleIds)
    expect(merged.marketEvidence?.cannotConclude).toBe('English note')
  })

  it('mergeProfile 只接受文本字段', () => {
    const entity = domain.entities.find((e) => e.profile?.pricing)!
    const merged = mergeProfile(entity.profile, { pricing: 123, whoPays: ['bad'] })!
    expect(merged.pricing).toBe(entity.profile!.pricing)
    expect(merged.whoPays).toBe(entity.profile!.whoPays)
  })
})

describe('P0003 收口：覆盖校验盲区', () => {
  const clone = () => JSON.parse(JSON.stringify(englishBundle)) as EnBundleLike
  const fields = (missing: MissingTranslation[]) => missing.map((m) => `${m.scope}.${m.field}`)

  it('能发现缺失的实体英文名 / 标签', () => {
    const entity = domain.entities.find((e) => (e.tags?.length ?? 0) > 1)!
    const bundle = clone()
    bundle.entities.find((e) => e.id === entity.id)!.tags = []
    const missing = findMissingTranslations(domain, bundle)
    expect(fields(missing).some((f) => f.endsWith('.tags'))).toBe(true)
  })

  it('能发现缺失的经济模型公式与运算符被改写', () => {
    const bundle = clone()
    bundle.models[0].formula = ''
    expect(fields(findMissingTranslations(domain, bundle))).toContain('economicModel.formula')

    const bundle2 = clone()
    bundle2.models[0].formula = bundle2.models[0].formula.replace('÷', '×')
    const missing2 = findMissingTranslations(domain, bundle2)
    expect(missing2.some((m) => m.field === 'formula' && m.reason === 'operator structure changed')).toBe(true)
  })

  it('实体类型角标必须存在且唯一', () => {
    const duplicates = [...domain.meta.entityTypes]
    duplicates[1] = { ...duplicates[1], glyph: duplicates[0].glyph }
    const fake = { ...domain, meta: { ...domain.meta, entityTypes: duplicates } }
    expect(findMissingTranslations(fake, englishBundle as unknown as EnBundleLike).some((m) => m.field === 'glyph')).toBe(true)
  })

  it('Reducer 通知与代理错误码都有英文文案', () => {
    const keys = [
      '已保留当前探索对象，只切换了观察视角。',
      'config 必须是对象',
      '模型名称包含非法字符',
      '使用自定义凭证时必须同时填写模型服务地址。',
      '使用自定义凭证时必须同时填写模型名称。',
      '模型服务地址必须是 http(s) URL，且不能包含账号密码。',
      '服务端模型地址未配置或非法（ATLAS_BASE_URL）。',
      '拒绝跨站请求。',
      '请求来源不在白名单内。',
      '请求来源非法。',
    ]
    for (const key of keys) {
      expect((uiEn as Record<string, string>)[key], key).toBeTruthy()
      expect((uiEn as Record<string, string>)[key]).not.toMatch(CJK)
    }
  })
})
