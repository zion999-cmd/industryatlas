import { describe, expect, it } from 'vitest'
import domain from '../../src/domain'
import { buildAtlasIndex, viewNodeIds } from '../../src/core/atlas'
import { initialState } from '../../src/core/state'
import { buildKnowledgeBrief, retrieveEntities } from '../../src/core/retrieval'
import {
  h01WorkflowDownload,
  h02BundleSupport,
  h03CourseRefund,
  h04SubscriptionUsage,
  h05GpuUtilization,
  h06Localization,
  h07ToolVsProduction,
  economicModels,
} from '../../src/domain/data/product-economics'

const atlas = buildAtlasIndex(domain)
const productsView = atlas.viewById.get('products')!
const productNodeIds = new Set(viewNodeIds(atlas, productsView))

describe('商品目录（P01–P64）', () => {
  it('64 条商品都映射到真实实体，并且能在地图上定位', () => {
    expect(domain.productCatalog.length).toBe(64)
    const ids = domain.productCatalog.map((c) => c.id)
    expect(ids).toEqual(Array.from({ length: 64 }, (_, i) => `P${String(i + 1).padStart(2, '0')}`))

    for (const entry of domain.productCatalog) {
      expect(entry.entityIds.length, entry.id).toBeGreaterThan(0)
      for (const entityId of entry.entityIds) {
        expect(atlas.entityById.has(entityId), `${entry.id} -> ${entityId}`).toBe(true)
        expect(productNodeIds.has(entityId), `${entry.id} 的 ${entityId} 不在产业商品视角`).toBe(true)
      }
    }
  })

  it('六大商品族覆盖完整，没有空族', () => {
    expect(domain.productFamilies.length).toBe(6)
    for (const family of domain.productFamilies) {
      const count = domain.productCatalog.filter((c) => c.familyId === family.id).length
      expect(count, family.id).toBeGreaterThan(0)
    }
  })

  it('样本与来源引用合法，来源是真实 http 链接', () => {
    expect(domain.marketSamples.length).toBe(24)
    expect(domain.sources.length).toBe(26)
    const sampleIds = new Set(domain.marketSamples.map((s) => s.id))
    const sourceIds = new Set(domain.sources.map((s) => s.id))
    for (const sample of domain.marketSamples) {
      for (const ref of sample.sourceIds) expect(sourceIds.has(ref), `${sample.id} -> ${ref}`).toBe(true)
    }
    for (const entry of domain.productCatalog) {
      for (const ref of entry.sampleIds ?? []) expect(sampleIds.has(ref), `${entry.id} -> ${ref}`).toBe(true)
      for (const ref of entry.sourceIds ?? []) expect(sourceIds.has(ref), `${entry.id} -> ${ref}`).toBe(true)
    }
    for (const source of domain.sources) expect(source.url).toMatch(/^https?:\/\//)
  })

  it('证据范围区分上游技术 / 市场存在 / 经营行为', () => {
    const entry = (id: string) => domain.productCatalog.find((c) => c.id === id)!
    expect(entry('P15').evidenceScope).toBe('technology')
    expect(entry('P47').evidenceScope).toBe('business')
    expect(entry('P21').evidenceScope).toBe('market')
    // 有样本的商品必须写明证据范围；没有样本的机制性商品可以不填
    for (const item of domain.productCatalog) {
      if ((item.sampleIds ?? []).length > 0) {
        expect(item.evidenceScope, item.id).toMatch(/^(technology|market|business)$/)
      }
    }
  })

  it('商品依赖区分必要依赖、可选实现与风险约束', () => {
    const has = (from: string, to: string, kind: string) =>
      domain.relations.some((r) => r.from === from && r.to === to && r.kind === kind)

    // 开源 GUI 封装不把 ComfyUI 当必要依赖，而是可选实现
    expect(has('p15-oss-gui-repack', 'comfyui', 'depends_on')).toBe(false)
    expect(has('comfyui', 'p15-oss-gui-repack', 'enables')).toBe(true)
    // 自动化模板不必然依赖 n8n
    expect(has('automation-template', 'n8n', 'depends_on')).toBe(false)
    expect(has('n8n', 'automation-template', 'enables')).toBe(true)
    // 垂直单工序软件不必然依赖 LLM
    expect(has('p21-single-step-tool', 'llm', 'depends_on')).toBe(false)
    expect(has('llm', 'p21-single-step-tool', 'enables')).toBe(true)
    // 软件许可风险是约束，不是白标软件的技术依赖
    expect(has('p23-white-label-offering', 'software-license-risk', 'depends_on')).toBe(false)
    expect(has('software-license-risk', 'p23-white-label-offering', 'governs')).toBe(true)
    // 工作站整机供应与芯片供应分开：芯片厂商不直接“生产”工作站
    expect(has('chip-maker', 'p26-ai-workstation', 'produces')).toBe(false)
    expect(has('accel-hardware', 'p26-ai-workstation', 'supplies')).toBe(true)
    expect(has('chip-maker', 'accel-hardware', 'produces')).toBe(true)
    // 真正的必要依赖仍然保留
    expect(has('p29-model-api', 'inference', 'depends_on')).toBe(true)
    expect(has('workflow-file', 'comfyui', 'depends_on')).toBe(true)
  })

  it('每个商品实体都写明实际交易标的与来源状态', () => {
    const productEntities = domain.entities.filter((e) => e.type === 'product')
    expect(productEntities.length).toBeGreaterThan(30)
    for (const entity of productEntities) {
      expect(entity.profile?.what ?? '', entity.id).toContain('实际交易标的')
      expect(entity.source ?? '', entity.id).toMatch(/(P0002|商品图谱)/)
    }
  })
})

describe('H01–H07 演示模型与底稿数字一致', () => {
  it('H01 一次性工作流下载：54 元 / 200 单；获客 80 时 −1 元', () => {
    const base = h01WorkflowDownload({ price: 99, fee: 5, cac: 25, support: 15, fixed: 10800 })
    expect(base.unitContribution).toBe(54)
    expect(base.breakEven).toBe(200)
    expect(h01WorkflowDownload({ price: 99, fee: 5, cac: 80, support: 15, fixed: 10800 }).unitContribution).toBe(-1)
  })

  it('H02 整合包与售后：30 元售后 → 6 元贡献 / 500 单；45 分钟 → −9 元', () => {
    const base = h02BundleSupport({ price: 49, fee: 3, cac: 10, supportMinutes: 30, hourlyRate: 60, fixed: 3000 })
    expect(base.supportCost).toBe(30)
    expect(base.unitContribution).toBe(6)
    expect(base.breakEven).toBe(500)
    expect(
      h02BundleSupport({ price: 49, fee: 3, cac: 10, supportMinutes: 45, hourlyRate: 60, fixed: 3000 }).unitContribution,
    ).toBe(-9)
  })

  it('H03 课程退款：保留 35,910，经营差额 4,310', () => {
    const out = h03CourseRefund({ price: 399, buyers: 100, refunds: 10, cacPerBuyer: 100, supportPerRetained: 40, fixed: 18000 })
    expect(out.retained).toBe(90)
    expect(out.revenue).toBe(35910)
    expect(out.cac).toBe(10000)
    expect(out.support).toBe(3600)
    expect(out.operatingGap).toBe(4310)
  })

  it('H04 订阅加用量：114 元；会员已含成本时 14 元', () => {
    expect(h04SubscriptionUsage({ monthlyFee: 99, includedCost: 15, extraSpend: 100, extraCost: 70 }).contribution).toBe(114)
    // 会员权益在已有 15 元成本之外，平均再增加 100 元模型成本 → 14 元
    expect(h04SubscriptionUsage({ monthlyFee: 99, includedCost: 115, extraSpend: 100, extraCost: 70 }).contribution).toBe(14)
  })

  it('H05 GPU 利用率：1,080 贡献、−120 差额、400 小时 / 55.56%', () => {
    const out = h05GpuUtilization({ hours: 720, price: 4, utilization: 0.5, variableCost: 1, fixed: 1200 })
    expect(out.soldHours).toBe(360)
    expect(out.contribution).toBe(1080)
    expect(out.operatingGap).toBe(-120)
    expect(out.breakEvenHours).toBe(400)
    expect(out.breakEvenUtilization).toBeCloseTo(55.56, 2)
  })

  it('H06 多语译制：3,000 收入、700 差额、返工后 −100', () => {
    const out = h06Localization({ minutes: 100, languages: 3, pricePerLangMinute: 10, costPerLangMinute: 6, otherCost: 500, reworkCost: 800 })
    expect(out.langMinutes).toBe(300)
    expect(out.revenue).toBe(3000)
    expect(out.variableCost).toBe(1800)
    expect(out.gapBeforeRework).toBe(700)
    expect(out.gapAfterRework).toBe(-100)
  })

  it('H07 卖工具 vs 卖制作：6,000 与 8,000', () => {
    const out = h07ToolVsProduction({ copies: 100, contributionPerCopy: 60, projects: 10, revenuePerProject: 3000, variableCostPerProject: 2200 })
    expect(out.toolContribution).toBe(6000)
    expect(out.productionContribution).toBe(8000)
  })

  it('economicModels 的结果与纯函数计算一致', () => {
    expect(economicModels.map((m) => m.id)).toEqual(['H01', 'H02', 'H03', 'H04', 'H05', 'H06', 'H07'])
    const h01 = economicModels[0]
    expect(h01.results[0].value).toBe(54)
    expect(h01.results[1].value).toBe(200)
    expect(economicModels[2].results.find((r) => r.label === '简化经营差额')?.value).toBe(4310)
    expect(economicModels[4].results.find((r) => r.label === '打平利用率')?.value).toBeCloseTo(55.56, 2)
    // H05 明确区分贡献利润与扣固定投入后的经营差额
    expect(economicModels[4].formula).toContain('贡献利润')
    expect(economicModels[4].formula).toContain('经营差额 = 贡献利润 − 固定投入')
    expect(economicModels[4].results.map((r) => r.label)).toContain('经营差额（扣固定投入后）')
    // H06 通俗解释使用“返工前项目差额”，不是毛利
    const h06 = domain.entities.find((e) => e.id === 'case-h06-localization')!
    expect(h06.plain).toContain('返工前差额')
    expect(h06.plain).not.toContain('毛利')
    expect(economicModels[6].results.map((r) => r.value)).toEqual([6000, 8000])
  })
})

describe('商品知识进入检索与 Copilot 上下文', () => {
  it('常见商品问题能命中对应商品实体', () => {
    const cases: [string, string][] = [
      ['Stable Diffusion 套壳软件究竟在卖什么？', 'p15-oss-gui-repack'],
      ['为什么免费的开源软件可以衍生收费商品？', 'p15-oss-gui-repack'],
      ['网课、训练营与陪跑的经济结构有什么区别？', 'p07-recorded-course'],
      ['ComfyUI 工作流可以衍生哪些经营模式？', 'workflow-file'],
      ['为什么卖工具和使用工具承制短剧是两种不同的业务？', 'p48-production-contract'],
    ]
    for (const [question, expected] of cases) {
      const hits = retrieveEntities(atlas, question, [], 10).map((h) => h.entity.id)
      expect(hits, question).toContain(expected)
    }
  })

  it('商品档案、市场样本与证据等级进入知识简报', () => {
    const state = initialState('products')
    const stateWithWorkflow = { ...state, selectedId: 'workflow-file' }
    const brief = buildKnowledgeBrief(atlas, stateWithWorkflow, 'ComfyUI 工作流可以衍生哪些经营模式？')
    expect(brief.text).toContain('商品目录：P16')
    expect(brief.text).toContain('市场样本：OBS-02')
    expect(brief.text).toContain('证据等级')
    expect(brief.text).toContain('仍未知')
    expect(brief.text).toContain('公开来源编号：S02')
  })
})
