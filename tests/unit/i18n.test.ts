import { describe, expect, it } from 'vitest'
import domain from '../../src/domain'
import { buildAtlasIndex } from '../../src/core/atlas'
import { initialState } from '../../src/core/state'
import { localizeDomain, englishBundle } from '../../src/i18n/domain'
import { findMissingTranslations, type EnBundleLike } from '../../src/i18n/coverage'
import { retrieveEntities, buildKnowledgeBrief } from '../../src/core/retrieval'
import { buildSystemPrompt, opsToActions, validateOp } from '../../src/core/copilot'
import { localCopilot } from '../../src/core/copilot-local'
import { runCalculator, defaultValues } from '../../src/core/economics'
import { translate } from '../../src/i18n/ui'

const enDomain = localizeDomain(domain, 'en')
const enAtlas = buildAtlasIndex(enDomain)
const zhAtlas = buildAtlasIndex(domain)

describe('英文覆盖完整性', () => {
  it('所有用户可见领域字段都有英文，且没有中文残留', () => {
    const missing = findMissingTranslations(domain, englishBundle as unknown as EnBundleLike)
    if (missing.length > 0) console.error(missing.slice(0, 20))
    expect(missing).toEqual([])
  })

  it('中文模式原样返回同一份 Domain', () => {
    expect(localizeDomain(domain, 'zh-CN')).toBe(domain)
  })

  it('翻译不改变任何 ID、数值、公式与结构', () => {
    expect(enDomain.entities.map((e) => e.id)).toEqual(domain.entities.map((e) => e.id))
    expect(enDomain.relations.map((r) => `${r.from}|${r.to}|${r.kind}`)).toEqual(
      domain.relations.map((r) => `${r.from}|${r.to}|${r.kind}`),
    )
    expect(enDomain.views.map((v) => [v.id, (v.columns ?? []).map((c) => c.nodeIds.join(','))])).toEqual(
      domain.views.map((v) => [v.id, (v.columns ?? []).map((c) => c.nodeIds.join(','))]),
    )
    expect(enDomain.paths.map((p) => [p.id, p.steps.map((s) => s.nodeId)])).toEqual(
      domain.paths.map((p) => [p.id, p.steps.map((s) => s.nodeId)]),
    )
    expect(enDomain.contrasts.map((c) => [c.id, c.items.map((i) => i.entityId ?? '')])).toEqual(
      domain.contrasts.map((c) => [c.id, c.items.map((i) => i.entityId ?? '')]),
    )
    expect(enDomain.productCatalog.map((c) => [c.id, c.entityIds, c.sampleIds ?? [], c.grade, c.evidenceScope])).toEqual(
      domain.productCatalog.map((c) => [c.id, c.entityIds, c.sampleIds ?? [], c.grade, c.evidenceScope]),
    )
    expect(enDomain.sources.map((s) => [s.id, s.url])).toEqual(domain.sources.map((s) => [s.id, s.url]))
    expect(enDomain.marketSamples.map((s) => [s.id, s.grade, s.sourceIds])).toEqual(
      domain.marketSamples.map((s) => [s.id, s.grade, s.sourceIds]),
    )
  })

  it('计算器数值与中文基线完全一致', () => {
    for (const calc of domain.calculators) {
      const enCalc = enDomain.calculators.find((c) => c.id === calc.id)!
      expect(enCalc.params.map((p) => [p.key, p.defaultValue])).toEqual(
        calc.params.map((p) => [p.key, p.defaultValue]),
      )
      // 单位翻译为英文缩写，但不含中文
      for (const p of enCalc.params) if (p.unit) expect(p.unit).not.toMatch(/[\u4e00-\u9fa5]/)
      expect(runCalculator(enCalc, defaultValues(enCalc))).toEqual(runCalculator(calc, defaultValues(calc)))
    }
    for (const model of domain.economicModels) {
      const enModel = enDomain.economicModels.find((m) => m.id === model.id)!
      expect(enModel.results.map((r) => r.value)).toEqual(model.results.map((r) => r.value))
      // 公式只本地化自然语言变量名；运算符、括号与数值必须一致（数学语义不变）
      const ops = (value: string) =>
        (value.match(/[−+×÷=()（）]/g) ?? []).join('').replace(/（/g, '(').replace(/）/g, ')')
      expect(ops(enModel.formula)).toBe(ops(model.formula))
      expect(enModel.formula.match(/\d+/g) ?? []).toEqual(model.formula.match(/\d+/g) ?? [])
      expect(enModel.formula).not.toMatch(/[\u4e00-\u9fa5]/)
    }
  })

  it('实体英文名复用既有 en 字段', () => {
    for (const entity of domain.entities) {
      const en = enDomain.entities.find((e) => e.id === entity.id)!
      expect(en.name, entity.id).toBe(entity.en)
    }
  })
})

describe('双语检索', () => {
  it('英文查询命中英文名称与正文', () => {
    const cases: [string, string][] = [
      ['effective shot cost', 'effective-shot-cost'],
      ['free viewers attention advertising', 'free-audience'],
      ['workflow file comfyui', 'workflow-file'],
      ['stable diffusion repackaging', 'p15-oss-gui-repack'],
      ['recorded course video lessons', 'p07-recorded-course'],
    ]
    for (const [q, id] of cases) {
      const ids = retrieveEntities(enAtlas, q, [], 10).map((h) => h.entity.id)
      expect(ids, q).toContain(id)
    }
  })

  it('中文查询行为保持', () => {
    const ids = retrieveEntities(zhAtlas, '免费观众为什么有商业价值？', [], 8).map((h) => h.entity.id)
    expect(ids).toContain('free-audience')
  })

  it('英文知识简报是英文标签与英文正文', () => {
    const state = { ...initialState('products'), selectedId: 'workflow-file' }
    const brief = buildKnowledgeBrief(enAtlas, state, 'what can a ComfyUI workflow become?', {}, 'en')
    expect(brief.text).toContain('Workflow File')
    expect(brief.text).toMatch(/Plain:|Professional:|Dossier:|Catalog:/)
    expect(brief.text).not.toMatch(/[\u4e00-\u9fa5]/)
  })
})

describe('Copilot 双语', () => {
  const state = initialState('structure')
  it('英文 system prompt 使用英文指令与英文知识目录', () => {
    const prompt = buildSystemPrompt(enAtlas, state, 'how is a short drama made?', 'en')
    expect(prompt).toContain('You are the AI Copilot')
    expect(prompt).toContain('Answer in English by default')
    expect(prompt).not.toMatch(/[\u4e00-\u9fa5]/)
  })

  it('中文 system prompt 保持中文', () => {
    const prompt = buildSystemPrompt(zhAtlas, state, '一部短剧如何诞生？', 'zh-CN')
    expect(prompt).toContain('你是 Industry Atlas')
  })

  it('六种操作在英文下契约不变，提示为英文', () => {
    const ops = [
      { op: 'focus_node', nodeId: 'platform' },
      { op: 'highlight_nodes', nodeIds: ['platform', 'recharge'] },
      { op: 'expand_neighbors', nodeId: 'workflow', depth: 1 },
      { op: 'switch_view', viewId: 'money' },
      { op: 'show_path', pathId: 'one-ai-video' },
      { op: 'compare_nodes', nodeIds: ['platform', 'distributor'] },
    ] as const
    for (const op of ops) expect(validateOp(enAtlas, op, 'en').ok, op.op).toBe(true)
    // 客户端最多执行 3 个操作，契约测试分两批走同一条路径
    const first = opsToActions(enAtlas, state, ops.slice(0, 3) as never, 'en')
    const second = opsToActions(enAtlas, state, ops.slice(3) as never, 'en')
    expect(first.rejected).toEqual([])
    expect(second.rejected).toEqual([])
    expect(first.actions.length + second.actions.length).toBeGreaterThan(5)
    expect([...first.applied, ...second.applied].join(' ')).not.toMatch(/[\u4e00-\u9fa5]/)
  })

  it('英文本地规则能回答主要问题并返回英文', () => {
    const reply = localCopilot(enAtlas, state, '9.9 toolkit backend monetization', 'en')
    expect(reply.engine).toBe('local-rules')
    expect(reply.reply).toMatch(/backend|filter|pay/i)
    expect(reply.reply).not.toMatch(/[\u4e00-\u9fa5]/)
    expect(reply.ops[0]).toEqual({ op: 'show_path', pathId: 'case-99-backend' })
  })
})

describe('固定 UI 文案覆盖', () => {
  it('源码里所有 t()/translate() 文案都有英文值', async () => {
    const { readFile, readdir } = await import('node:fs/promises')
    const { join } = await import('node:path')
    const uiEn = JSON.parse(await readFile('src/i18n/generated/ui-en.json', 'utf8')) as Record<string, string>
    const keys = new Set<string>()
    const walk = async (dir: string): Promise<string[]> => {
      const out: string[] = []
      for (const entry of await readdir(dir, { withFileTypes: true })) {
        const p = join(dir, entry.name)
        if (entry.isDirectory()) out.push(...(await walk(p)))
        else if (/\.(ts|tsx)$/.test(entry.name)) out.push(p)
      }
      return out
    }
    for (const file of await walk('src')) {
      const text = (await readFile(file, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')
      for (const m of text.matchAll(/\b(?:t|tr)\(\s*'((?:[^'\\]|\\.)*)'/g)) keys.add(m[1])
      for (const m of text.matchAll(/\btranslate\(\s*[A-Za-z_.()]+,\s*'((?:[^'\\]|\\.)*)'/g)) keys.add(m[1])
    }
    const missing = [...keys].filter((k) => /[\u4e00-\u9fa5]/.test(k) && !uiEn[k])
    if (missing.length) console.error(missing)
    expect(missing).toEqual([])
    expect(translate('en', '节点档案')).not.toBe('节点档案')
    expect(translate('zh-CN', '节点档案')).toBe('节点档案')
    expect(translate('en', '高亮 {n} 个节点', { n: 3 })).toContain('3')
  })
})

describe('英文界面无未翻译中文残留', () => {
  it('src/ui 中的中文字面量都必须经过字典（或是字典 key）', async () => {
    const { readFile, readdir } = await import('node:fs/promises')
    const { join } = await import('node:path')
    const uiEn = JSON.parse(await readFile('src/i18n/generated/ui-en.json', 'utf8')) as Record<string, string>
    const cjk = /[\u4e00-\u9fa5]/
    const walk = async (dir: string): Promise<string[]> => {
      const out: string[] = []
      for (const entry of await readdir(dir, { withFileTypes: true })) {
        const p = join(dir, entry.name)
        if (entry.isDirectory()) out.push(...(await walk(p)))
        else if (/\.(ts|tsx)$/.test(entry.name)) out.push(p)
      }
      return out
    }
    const files = [...(await walk('src/ui')), 'src/App.tsx']
    const leftovers: string[] = []
    for (const file of files) {
      let text = await readFile(file, 'utf8')
      text = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')
      // 去掉已经走字典的调用：t('…') / tr('…') / translate(x, '…')
      text = text.replace(/\b(?:t|tr)\(\s*'[^']*'/g, 't(')
      text = text.replace(/\btranslate\([^,]+,\s*'[^']*'/g, 't(')
      text = text.replace(/console\.(?:error|warn|log)\(\s*'[^']*'/g, 'console(')
      const literals: string[] = []
      for (const m of text.matchAll(/'((?:[^'\\]|\\.)*)'/g)) literals.push(m[1])
      for (const m of text.matchAll(/"((?:[^"\\]|\\.)*)"/g)) literals.push(m[1])
      // 只取同一行的 JSX 文本，避免把泛型/比较运算符之间的代码误当成文案
      for (const m of text.matchAll(/>([^<>{}\n]*[\u4e00-\u9fa5][^<>{}\n]*)</g)) literals.push(m[1].trim())
      for (const value of literals) {
        if (cjk.test(value) && !(value in uiEn)) leftovers.push(`${file}: ${value.slice(0, 60)}`)
      }
    }
    if (leftovers.length) console.error(leftovers.slice(0, 20))
    expect(leftovers).toEqual([])
  })
})
