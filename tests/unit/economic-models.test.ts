import { describe, expect, it } from 'vitest'
import {
  ECONOMIC_COMPUTE,
  computeEconomicModel,
  em01, em02, em03, em04, em10, em11, em13, em14, em16, em17, em19, em26,
  em29, em30, em33, em36, em38, em42, em44, em49,
} from '../../src/core/economic-models'
import { ECONOMIC_MODEL_CONFIGS, economicModelConfigById } from '../../src/domain/data/economic-model-configs'
import domain from '../../src/domain'
import { localizeDomain } from '../../src/i18n/domain'
import { buildAtlasIndex } from '../../src/core/atlas'
import { initialState } from '../../src/core/state'
import { buildKnowledgeBrief, retrieveEconomicModels, retrieveEntities } from '../../src/core/retrieval'
import { buildSystemPrompt } from '../../src/core/copilot'

const values = (id: string) => {
  const config = economicModelConfigById.get(id)!
  return Object.fromEntries(config.params.map((p) => [p.key, p.defaultValue]))
}

describe('EM 计算：底稿示例', () => {
  it('EM01 成本结构', () => {
    expect(em01({ fixed: 10000, unitVariable: 20, quantity: 500 }).results).toMatchObject({ totalCost: 20000, averageCost: 40 })
    expect(em01({ fixed: 10000, unitVariable: 20, quantity: 1000 }).results.averageCost).toBe(30)
    expect(em01({ fixed: 10000, unitVariable: 20, quantity: 0 }).results.averageCost).toBeNull()
  })

  it('EM02/EM03/EM04 单位贡献、盈亏平衡与杠杆', () => {
    const m = em02({ price: 99, variable: 70, quantity: 500, fixed: 10000 })
    expect(m.results).toMatchObject({ unitContribution: 29, contribution: 14500, profit: 4500 })
    expect(em03({ fixed: 10000, unitContribution: 29, targetProfit: 0 }).results.breakEven).toBe(345)
    expect(em03({ fixed: 10000, unitContribution: 29, targetProfit: 5000 }).results.targetSales).toBe(518)
    const be = em03({ fixed: 10000, unitContribution: 0, targetProfit: 0 })
    expect(be.status).toBe('infeasible')
    expect(be.results.breakEven).toBeNull()
    const lev = em04({ quantity: 500, unitContribution: 29, fixed: 10000 })
    expect(lev.results.marginOfSafety).toBeCloseTo(31.03, 1)
    expect(lev.results.operatingLeverage).toBeCloseTo(3.22, 1)
  })

  it('EM10/EM11 CAC、回收与 LTV', () => {
    expect(em10({ spend: 30000, newCustomers: 100, monthlyContribution: 60 }).results).toMatchObject({ cac: 300, paybackMonths: 5 })
    expect(em10({ spend: 30000, newCustomers: 0, monthlyContribution: 60 }).status).toBe('undefined')
    expect(em11({ monthlyContribution: 60, churnPercent: 5, cac: 300 }).results).toMatchObject({ ltv: 1200, netValue: 900, ratio: 4 })
    expect(em11({ monthlyContribution: 60, churnPercent: 0, cac: 300 }).status).toBe('infeasible')
    // 首期贡献在 t=1 确认：100% 流失时 LTV 与累计曲线终点都等于首期贡献
    const churnAll = em11({ monthlyContribution: 60, churnPercent: 100, cac: 300 })
    expect(churnAll.results.ltv).toBe(60)
    expect(churnAll.series![0].points[1].y).toBe(60)
    expect(churnAll.series![0].points.at(-1)!.y).toBe(60)
  })

  it('EM13 NRR 允许超过 100%，起始为 0 时无定义', () => {
    expect(em13({ startMrr: 10000, newMrr: 3000, expansion: 1500, contraction: 500, churn: 2000 }).results).toMatchObject({
      endMrr: 12000,
      nrr: 90,
    })
    const grow = em13({ startMrr: 10000, newMrr: 0, expansion: 3000, contraction: 0, churn: 500 })
    expect(grow.results.nrr).toBe(125)
    expect(em13({ startMrr: 0, newMrr: 100, expansion: 0, contraction: 0, churn: 0 }).results.nrr).toBeNull()
    // 收缩+流失不能把期初存量收入扣成负数（新增收入也不能掩盖）
    const negative = em13({ startMrr: 10000, newMrr: 5000, expansion: 0, contraction: 2000, churn: 20000 })
    expect(negative.status).toBe('invalid')
    expect(negative.results.endMrr).toBeNull()
    expect(negative.flags).toContain('cohort-revenue-negative')
  })

  it('EM14 现金与利润分离，资金缺口不归零', () => {
    const result = em14({ initialCash: 150000, monthlyCost: 100000, monthlyRevenue: 140000, collectionDelay: 3, months: 4 })
    expect(result.results.cumulativeProfit).toBe(160000)
    expect(result.results.minCash).toBe(-150000)
    expect(result.results.fundingGap).toBe(150000)
    const points = result.series![0].points
    expect(points.map((p) => p.y)).toEqual([50000, -50000, -150000, -110000])
  })

  it('EM16/EM17 回收、ROI 与 NPV', () => {
    const roi = em16({ investment: 60000, monthlyCash: 10000, months: 12, residual: 0 })
    expect(roi.results.paybackMonths).toBe(6)
    expect(roi.results.roi).toBe(100)
    // 残值只在观察期末实现：前 N-1 月不能借残值提前回收
    const withResidual = em16({ investment: 60000, monthlyCash: 5000, months: 10, residual: 10000 })
    expect(withResidual.results.paybackMonths).toBe(10)
    expect(withResidual.results.endingCumulative).toBe(0)
    expect(withResidual.results.roi).toBe(0)
    expect(withResidual.series![0].points.at(-2)!.y).toBe(-15000)
    const npv = em17({ investment: 10000, annualCash: 6000, years: 2, discountPercent: 10 })
    expect(npv.results.npv).toBeCloseTo(413.22, 1)
  })

  it('EM19/EM26 瓶颈与敏感性', () => {
    expect(em19({ stage1: 12, stage2: 8, stage3: 5, demand: 10 }).results).toMatchObject({ bottleneck: 5, throughput: 5 })
    expect(em19({ stage1: 12, stage2: 16, stage3: 9, demand: 10 }).results.throughput).toBe(9)
    // 任一环节产能为 0：系统吞吐为 0，而不是非法输入
    const zero = em19({ stage1: 12, stage2: 0, stage3: 5, demand: 10 })
    expect(zero.status).toBe('ok')
    expect(zero.results).toMatchObject({ bottleneck: 0, throughput: 0 })
    const sens = em26({ price: 99, variable: 70, quantity: 500, fixed: 10000, priceDeltaPercent: -10, cacDelta: 10 })
    expect(sens.results.baseProfit).toBe(4500)
    expect(sens.results.priceScenario).toBe(-450 + 0 + 0) // (89.1-70)*500-10000 = -450
    expect(sens.results.cacScenario).toBe(4500 - 5000)
  })

  it('EM29 GPU 利用率', () => {
    const result = em29({ sellableHours: 720, hourlyPrice: 3, hourlyVariable: 0.5, utilizationPercent: 50, monthlyFixed: 1200 })
    expect(result.results).toMatchObject({ contribution: 900, profit: -300, breakEvenHours: 480 })
    expect(result.results.breakEvenUtilization).toBeCloseTo(66.67, 1)
  })

  it('EM30/EM33 成本交叉', () => {
    const own = em30({ purchase: 24000, salvage: 6000, months: 36, monthlyFixed: 300, hourlyVariable: 0.5, rentPrice: 3, hours: 400, capacityHours: 744 })
    expect(own.results).toMatchObject({ monthlyFixed: 800, crossHours: 320, crossReachable: 1, ownCost: 1000, rentCost: 1200 })
    const above = em30({ purchase: 24000, salvage: 6000, months: 36, monthlyFixed: 300, hourlyVariable: 0.5, rentPrice: 0.55, hours: 100, capacityHours: 744 })
    expect(above.results.crossHours).toBeGreaterThan(744)
    expect(above.results.crossReachable).toBe(0)
    expect(above.flags).toContain('crosspoint-above-capacity')
    // 超过单设备可用小时视为非法使用场景
    expect(em30({ purchase: 24000, salvage: 6000, months: 36, monthlyFixed: 300, hourlyVariable: 0.5, rentPrice: 3, hours: 800, capacityHours: 744 }).status).toBe('invalid')
    const api = em33({ apiUnit: 0.12, selfVariable: 0.03, selfFixed: 6000, quantity: 80000 })
    expect(api.results).toMatchObject({ apiCost: 9600, selfCost: 8400 })
    expect(api.results.crossQuantity).toBeCloseTo(66666.67, 1)
  })

  it('EM36 前端后端与所需转化率', () => {
    const result = em36({ orders: 500, frontPrice: 9.9, frontVariable: 0, backendContribution: 300, conversionPercent: 5, fixed: 65000 })
    expect(result.results.profit).toBe(-52550)
    expect(result.results.requiredConversion).toBeCloseTo(40.03, 1)
    // 前端贡献覆盖固定成本：无需后端转化，所需转化率为 0
    const covered = em36({ orders: 500, frontPrice: 9.9, frontVariable: 0, backendContribution: 300, conversionPercent: 0, fixed: 1000 })
    expect(covered.status).toBe('ok')
    expect(covered.results.requiredConversion).toBe(0)
    expect(covered.flags).toContain('backend-not-required')
    // 后端贡献不为正，缺口无法补足
    expect(em36({ orders: 100, frontPrice: 9, frontVariable: 0, backendContribution: 0, conversionPercent: 100, fixed: 65000 }).status).toBe('infeasible')
    // 所需转化率超过 100%：明确不可行
    expect(em36({ orders: 10, frontPrice: 10, frontVariable: 0, backendContribution: 100, conversionPercent: 0, fixed: 100000 }).status).toBe('infeasible')
  })

  it('EM38 有效镜头成本；EM42 投流；EM44 IAA', () => {
    expect(em38({ costPerAttempt: 2, successPercent: 25, targetShots: 100 }).results).toMatchObject({
      attempts: 400,
      totalCost: 800,
      costPerShot: 8,
    })
    expect(em38({ costPerAttempt: 2, successPercent: 0, targetShots: 100 }).status).toBe('undefined')
    expect(Math.max(...em38({ costPerAttempt: 2, successPercent: 25, targetShots: 100 }).series![0].points.map((p) => p.x))).toBeLessThanOrEqual(100)
    const funnel = em42({ spend: 10000, cpm: 40, ctrPercent: 3, cvrPercent: 2 })
    expect(funnel.results).toMatchObject({ impressions: 250000, clicks: 7500, paidUsers: 150 })
    expect(funnel.results.cac).toBeCloseTo(66.67, 1)
    expect(em44({ impressions: 10000, ecpm: 20, incrementalCost: 150 }).results).toMatchObject({ revenue: 200, contribution: 50 })
  })

  it('EM49 端到端：底稿全部基准与变化场景', () => {
    const base = values('EM49')
    const run = (patch: Record<string, number>) => em49({ ...base, ...patch }).results
    expect(run({})).toMatchObject({
      attempts: 400,
      generationCost: 800,
      productionCost: 20000,
      totalCost: 85000,
      operatingResult: 5000,
    })
    expect(run({ generationPrice: 1 })).toMatchObject({ generationCost: 400, productionCost: 19600, operatingResult: 5400 })
    expect(run({ successPercent: 50 })).toMatchObject({ generationCost: 400, productionCost: 19600, operatingResult: 5400 })
    expect(run({ adSpend: 45000 })).toMatchObject({ operatingResult: 10000 })
    expect(run({ generationPrice: 1, adSpend: 45000 })).toMatchObject({ operatingResult: 10400 })
  })

  it('EM49 底稿场景从完整基准参数出发，连续切换互不继承', () => {
    const config = economicModelConfigById.get('EM49')!
    const base = Object.fromEntries(config.params.map((p) => [p.key, p.defaultValue]))
    const scenario = (id: string) => ({ ...base, ...config.scenarios!.find((s) => s.id === id)!.patch })
    const result = (values: Record<string, number>) => em49(values).results.operatingResult

    expect(result(scenario('base'))).toBe(5000)
    expect(result(scenario('price-half'))).toBe(5400)
    expect(result(scenario('success-50'))).toBe(5400)
    expect(result(scenario('ad-minus-10'))).toBe(10000)
    expect(result(scenario('combined'))).toBe(10400)

    // 模拟“先改其他成本，再点底稿基准”：基准 patch 必须恢复全部 8 个参数
    const dirty = { ...base, otherProduction: 99999, targetShots: 1, confirmedRevenue: 1 }
    expect(result({ ...dirty, ...config.scenarios!.find((s) => s.id === 'base')!.patch })).toBe(5000)
    expect(scenario('base')).toEqual(base)
  })
})

describe('EM 计算：非法输入与状态', () => {
  it('所有交互模型都有纯函数与默认参数', () => {
    expect(ECONOMIC_MODEL_CONFIGS).toHaveLength(20)
    for (const config of ECONOMIC_MODEL_CONFIGS) {
      expect(ECONOMIC_COMPUTE[config.id], config.id).toBeTypeOf('function')
      expect(config.params.length).toBeGreaterThan(0)
      const output = computeEconomicModel(
        { id: config.id, interactive: true } as never,
        values(config.id),
      )!
      expect(output.status, config.id).toBe('ok')
    }
  })

  it('负数、零分母、超范围非法输入有明确状态而非 0/NaN', () => {
    expect(em01({ fixed: -1, unitVariable: 20, quantity: 500 }).status).toBe('invalid')
    expect(em02({ price: -1, variable: 20, quantity: 500, fixed: 10000 }).status).toBe('invalid')
    expect(em10({ spend: 100, newCustomers: 0, monthlyContribution: 60 }).status).toBe('undefined')
    expect(em38({ costPerAttempt: 2, successPercent: 0, targetShots: 100 }).status).toBe('undefined')
    expect(Math.max(...em38({ costPerAttempt: 2, successPercent: 25, targetShots: 100 }).series![0].points.map((p) => p.x))).toBeLessThanOrEqual(100)
    expect(em42({ spend: 100, cpm: 0, ctrPercent: 3, cvrPercent: 2 }).status).toBe('invalid')
    expect(em42({ spend: 100, cpm: 40, ctrPercent: 3, cvrPercent: 0 }).status).toBe('ok')
    expect(em42({ spend: 100, cpm: 40, ctrPercent: 3, cvrPercent: 0 }).results.cac).toBeNull()
    expect(em03({ fixed: 10000, unitContribution: -5, targetProfit: 0 }).status).toBe('infeasible')
  })

  it('固定成本为 0 且单位贡献为 0 时，全部销量都打平', () => {
    const result = em03({ fixed: 0, unitContribution: 0, targetProfit: 0 })
    expect(result.status).toBe('ok')
    expect(result.results.breakEven).toBe(0)
  })

  it('百分比超过 100% 对 NRR/ROI 等指标合法', () => {
    expect(em13({ startMrr: 10000, newMrr: 0, expansion: 5000, contraction: 0, churn: 0 }).results.nrr).toBe(150)
    expect(em16({ investment: 1000, monthlyCash: 2000, months: 12, residual: 0 }).results.roi).toBe(2300)
  })
})

describe('20 个交互模型的输入边界', () => {
  const NEGATIVE_ALLOWED = new Set(['monthlyCash', 'annualCash', 'priceDeltaPercent', 'cacDelta'])
  it('NaN / 空值输入不会被当成 0，返回 invalid 而不是 NaN 结果', () => {
    for (const config of ECONOMIC_MODEL_CONFIGS) {
      const base = Object.fromEntries(config.params.map((param) => [param.key, param.defaultValue]))
      const broken = { ...base, [config.params[0].key]: Number.NaN }
      const output = ECONOMIC_COMPUTE[config.id](broken)
      expect(output.status, config.id).toBe('invalid')
      expect(JSON.stringify(output.results)).not.toContain('null')
    }
  })

  it('min=0 的参数为负数时，除明确允许的现金流变量外均拒绝', () => {
    for (const config of ECONOMIC_MODEL_CONFIGS) {
      for (const param of config.params) {
        if (param.min < 0 || NEGATIVE_ALLOWED.has(param.key)) continue
        const base = Object.fromEntries(config.params.map((item) => [item.key, item.defaultValue]))
        const output = ECONOMIC_COMPUTE[config.id]({ ...base, [param.key]: -1 })
        expect(output.status, `${config.id}.${param.key}`).not.toBe('ok')
      }
    }
  })

  it('时间/循环参数有上限，异常值不会阻塞计算', () => {
    expect(em14({ initialCash: 150000, monthlyCost: 100000, monthlyRevenue: 140000, collectionDelay: 3, months: 100000 }).status).toBe('invalid')
    expect(em16({ investment: 60000, monthlyCash: 10000, months: 100000, residual: 0 }).status).toBe('invalid')
    expect(em17({ investment: 10000, annualCash: 6000, years: 100000, discountPercent: 10 }).status).toBe('invalid')
  })

  it('零分母分别表达为 undefined / invalid，合法零值仍为 ok', () => {
    expect(em10({ spend: 100, newCustomers: 0, monthlyContribution: 60 }).status).toBe('undefined')
    expect(em38({ costPerAttempt: 2, successPercent: 0, targetShots: 100 }).status).toBe('undefined')
    expect(em42({ spend: 100, cpm: 0, ctrPercent: 3, cvrPercent: 2 }).status).toBe('invalid')
    expect(em03({ fixed: 0, unitContribution: 0, targetProfit: 0 })).toMatchObject({ status: 'ok', results: { breakEven: 0 } })
    expect(em19({ stage1: 0, stage2: 0, stage3: 0, demand: 0 })).toMatchObject({ status: 'ok', results: { throughput: 0 } })
  })
})

describe('EM 知识档案完整性', () => {
  it('50 个模型全部存在，20 个交互，字段与来源完整', () => {
    expect(domain.economicModelDefs).toHaveLength(50)
    const ids = domain.economicModelDefs.map((m) => m.id)
    expect(ids).toEqual(Array.from({ length: 50 }, (_, i) => `EM${String(i + 1).padStart(2, '0')}`))
    expect(domain.economicModelDefs.filter((m) => m.interactive)).toHaveLength(20)
    expect(domain.economicSources).toHaveLength(16)
    for (const model of domain.economicModelDefs) {
      for (const field of ['name', 'en', 'question', 'formula', 'demo', 'boundaries', 'visualization'] as const) {
        expect(model[field].trim(), `${model.id}.${field}`).not.toBe('')
      }
      expect(model.entities.length).toBeGreaterThan(0)
      // M 类推导模型可能没有外部来源；有来源则必须能解析
      if (model.theoryEvidence === 'T') expect(model.sources.length).toBeGreaterThan(0)
      expect(model.theoryEvidence).toMatch(/^[TM]$/)
      expect(model.demoEvidence).toBe('H')
    }
  })

  it('英文档案完整且无中文，结构不变', () => {
    const en = localizeDomain(domain, 'en')
    expect(en.economicModelDefs).toHaveLength(50)
    for (const model of en.economicModelDefs) {
      expect(JSON.stringify(model)).not.toMatch(/[\u4e00-\u9fa5]/)
      expect(model.id).toMatch(/^EM\d{2}$/)
    }
    expect(en.economicModelDefs.map((m) => m.id)).toEqual(domain.economicModelDefs.map((m) => m.id))
    expect(en.economicPaths.map((p) => p.modelIds)).toEqual(domain.economicPaths.map((p) => p.modelIds))
  })

  it('7 条经济认知路径引用真实模型', () => {
    expect(domain.economicPaths).toHaveLength(7)
    const ids = new Set(domain.economicModelDefs.map((m) => m.id))
    for (const path of domain.economicPaths) {
      expect(path.modelIds.length).toBeGreaterThan(2)
      for (const id of path.modelIds) expect(ids.has(id)).toBe(true)
    }
  })
})


describe('经济模型与 Copilot / 检索联动', () => {
  const atlas = buildAtlasIndex(domain)
  const enAtlas = buildAtlasIndex(localizeDomain(domain, 'en'))

  it('自然语言问题能检索到经济模型', () => {
    const gpu = retrieveEconomicModels(atlas, 'GPU 出租多少小时才能打平？', 3)
    expect(gpu.map((hit) => hit.model.id)).toContain('EM29')
    const explicit = retrieveEconomicModels(atlas, 'EM49', 3)
    expect(explicit[0].model.id).toBe('EM49')
  })

  it('知识简报包含模型编号、公式、演示与边界', () => {
    const brief = buildKnowledgeBrief(atlas, initialState('structure'), 'EM49 单部短剧端到端经营模型是什么？')
    expect(brief.text).toContain('EM49')
    expect(brief.text).toContain('简化经营结果')
    expect(brief.text).toContain('公式')
    expect(brief.text).toContain('边界')
  })

  it('系统提示包含经济模型目录与上下文', () => {
    const prompt = buildSystemPrompt(atlas, initialState('structure'), 'EM30 自购还是租用？', 'zh-CN', 'EM30\nprice=3')
    expect(prompt).toContain('【经济模型】')
    expect(prompt).toContain('EM30')
    expect(prompt).toContain('EM30\nprice=3')
    const en = buildSystemPrompt(enAtlas, initialState('structure'), 'own or rent?', 'en', 'EM30\nprice=3')
    expect(en).toContain('[Economic models]')
    expect(en).toContain('[Current economic model context]')
    expect(en).not.toMatch(/[\u4e00-\u9fa5]/)
  })

  it('英文简报中的经济模型部分无中文', () => {
    const brief = buildKnowledgeBrief(enAtlas, initialState('structure'), 'GPU rental utilization break-even', {}, 'en')
    expect(brief.text).toContain('EM29')
    expect(brief.text).not.toMatch(/[\u4e00-\u9fa5]/)
  })

  it('产业实体仍能与模型一起被检索到', () => {
    const ids = retrieveEntities(atlas, 'GPU 出租利用率', [], 6).map((hit) => hit.entity.id)
    expect(ids).toContain('gpu-cluster')
  })
})
