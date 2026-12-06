import { describe, expect, it } from 'vitest'
import domain from '../../src/domain'
import { buildAtlasIndex, viewNodeIds } from '../../src/core/atlas'
import { defaultValues, formatValue, runCalculator } from '../../src/core/economics'
import { atlasReducer, initialState } from '../../src/core/state'
import { buildMapModel, pipelineOrder } from '../../src/ui/components/mapModel'

const atlas = buildAtlasIndex(domain)
const calc = (id: string) => domain.calculators.find((c) => c.id === id)!
const run = (id: string, patch: Record<string, number> = {}) => {
  const c = calc(id)
  return runCalculator(c, { ...defaultValues(c), ...patch })
}

describe('计算器：有效镜头成本', () => {
  it('底稿案例：2 元/次、25% 可用率、无其他成本 → 8 元/条', () => {
    const out = run('shot-cost')
    expect(out.effectiveShotCost).toBeCloseTo(8, 6)
    expect(out.attemptsPerUsable).toBeCloseTo(4, 6)
    expect(out.costPerUsableSecond).toBeCloseTo(1.6, 6)
    expect(out.costPerMinute).toBeCloseTo(96, 6)
    expect(out.wasteRatio).toBeCloseTo(75, 6)
  })

  it('可用率与额外重跑不重复计算', () => {
    // 25% 可用率、1 轮额外重跑 → 8 次尝试（不是 4 次可用 + 再补 1 次）
    const out = run('shot-cost', { retryCycles: 1 })
    expect(out.attemptsPerUsable).toBeCloseTo(8, 6)
    expect(out.effectiveShotCost).toBeCloseTo(16, 6)
    // 50% 可用率、无额外重跑 → 2 次
    const half = run('shot-cost', { usableRate: 50, retryCycles: 0 })
    expect(half.effectiveShotCost).toBeCloseTo(4, 6)
  })

  it('人工成本与时长按口径计入', () => {
    const out = run('shot-cost', { usableRate: 50, laborCost: 2, secondsPerGen: 10 })
    expect(out.effectiveShotCost).toBeCloseTo(6, 6) // 2 / 0.5 + 2
    expect(out.costPerMinute).toBeCloseTo(36, 6) // 6 / 10 * 60
  })
})

describe('计算器：9.9 元直接销售', () => {
  it('含获客成本的单位贡献为负时，实际盈亏平衡不可实现', () => {
    const out = run('toolkit-direct', { cac: 30 })
    expect(out.unitContribution).toBeCloseTo(-21.48308, 5)
    expect(Number.isFinite(out.breakEvenSales)).toBe(false)
    expect(formatValue(out.breakEvenSales, 'breakeven')).toBe('无法通过增加销量实现')
  })

  it('理论下限（不计获客）单独命名，且与实际平衡销量不同', () => {
    const out = run('toolkit-direct', { cac: 30, deliveryCost: 0.5 })
    expect(Number.isFinite(out.breakEvenSales)).toBe(false)
    expect(out.theoreticalBreakEvenSales).toBeCloseTo(587.07, 2)
    expect(formatValue(out.theoreticalBreakEvenSales, 'breakeven')).toBe('588')
  })

  it('底稿口径（无任何变动成本、无获客）→ 506 份覆盖 5,000 元', () => {
    const out = run('toolkit-direct', { cac: 0, deliveryCost: 0, paymentFee: 0, refundRate: 0 })
    expect(out.unitContribution).toBeCloseTo(9.9, 6)
    expect(out.breakEvenSales).toBeCloseTo(505.05, 2)
    expect(formatValue(out.breakEvenSales, 'breakeven')).toBe('506')
    expect(out.monthlyProfit).toBeCloseTo(4950 - 5000, 6)
  })

  it('零销量时利润等于负固定投入，不强制按 1 单计算', () => {
    const out = run('toolkit-direct', { volume: 0 })
    expect(out.monthlyProfit).toBeCloseTo(-5000, 6)
  })

  it('零售价不产生除零错误', () => {
    const out = run('toolkit-direct', { price: 0 })
    expect(out.marginRate).toBe(0)
    expect(out.unitContribution).toBeLessThan(0)
    expect(Number.isFinite(out.monthlyProfit)).toBe(true)
  })
})

describe('计算器：前端获客与后端转化', () => {
  it('底稿案例：4950 / 7500 / −52550 / 2402 / 40.03%', () => {
    const out = run('frontend-backend')
    expect(out.frontRevenue).toBeCloseTo(4950, 6)
    expect(out.frontContribution).toBeCloseTo(4950, 6)
    expect(out.backPayers).toBeCloseTo(25, 6)
    expect(out.backProfit).toBeCloseTo(7500, 6)
    expect(out.totalContribution).toBeCloseTo(12450, 6)
    expect(out.afterFixed).toBeCloseTo(-52550, 6)
    expect(out.requiredPerPayer).toBeCloseTo(2402, 6)
    expect(out.requiredConvertRate).toBeCloseTo(40.0333, 3)
    expect(formatValue(out.requiredConvertRate, 'percent2')).toBe('40.03%')
  })

  it('打平转化率覆盖固定投入，而不仅是填补前端亏损', () => {
    const out = run('frontend-backend', { frontCac: 20, frontDelivery: 1 })
    // 前端每单 9.9 − 21 = −11.1，500 单共 −5,550；固定投入 65,000
    expect(out.frontContribution).toBeCloseTo(-5550, 6)
    // (65,000 − (−5,550)) / (500 × 300) = 47.03%
    expect(out.requiredConvertRate).toBeCloseTo(47.0333, 3)
  })

  it('零销量：不通过强制 1 单掩盖，打平率与人均缺口为不可实现', () => {
    const out = run('frontend-backend', { frontVolume: 0 })
    expect(out.frontRevenue).toBe(0)
    expect(out.backPayers).toBe(0)
    expect(out.backProfit).toBe(0)
    expect(out.afterFixed).toBeCloseTo(-65000, 6)
    expect(Number.isFinite(out.requiredConvertRate)).toBe(false)
    expect(Number.isFinite(out.requiredPerPayer)).toBe(false)
    expect(formatValue(out.requiredConvertRate, 'percent2')).toContain('不可实现')
  })

  it('零转化、零后端贡献时不可实现；转化率超过 100% 时明确标注', () => {
    const zeroConvert = run('frontend-backend', { convertRate: 0 })
    expect(zeroConvert.backPayers).toBe(0)
    expect(zeroConvert.requiredConvertRate).toBeCloseTo(40.0333, 3) // 需要多少与当前转化无关
    expect(Number.isFinite(zeroConvert.requiredPerPayer)).toBe(false)

    const zeroBackend = run('frontend-backend', { backendPerPayer: 0 })
    expect(Number.isFinite(zeroBackend.requiredConvertRate)).toBe(false)

    const impossible = run('frontend-backend', { fixedCost: 1000000 })
    expect(impossible.requiredConvertRate).toBeGreaterThan(100)
    expect(formatValue(impossible.requiredConvertRate, 'percent2')).toContain('超过 100%')

    const covered = run('frontend-backend', { fixedCost: 1000 })
    expect(covered.requiredConvertRate).toBe(0)
    expect(covered.requiredPerPayer).toBe(0)
    expect(covered.afterFixed).toBeGreaterThan(0)
  })
})

describe('地图模型：临时节点优先级与流程主线', () => {
  const structure = atlas.viewById.get('structure')!
  const lifecycle = atlas.viewById.get('lifecycle')!

  it('展开邻居占满额度时，当前选中节点仍然可见', () => {
    let state = initialState('structure')
    // workflow 的两层邻居足够塞满 14 个额度
    state = atlasReducer(state, { type: 'expandNeighbors', nodeId: 'workflow', depth: 2 })
    // 选中一个既不在 structure 视角、也不在 workflow 邻居闭包里的节点
    const outside = 'case-free-audience-value'
    state = atlasReducer(state, { type: 'select', nodeId: outside, label: '免费观众的价值' })

    const model = buildMapModel(atlas, structure, state)
    expect(model.nodeIds).toContain(outside)
    expect(model.extraIds.length).toBeLessThanOrEqual(14)
  })

  it('路径步骤节点优先于展开的邻居', () => {
    let state = initialState('structure')
    state = atlasReducer(state, { type: 'expandNeighbors', nodeId: 'workflow', depth: 2 })
    state = atlasReducer(state, { type: 'showPath', pathId: 'prompt-as-product' })
    state = atlasReducer(state, { type: 'pathStep', index: 3 }) // moat
    const stepNode = atlas.pathById.get('prompt-as-product')!.steps[3].nodeId

    const model = buildMapModel(atlas, structure, state)
    expect(model.nodeIds).toContain(stepNode)
  })

  it('生产流程主线只包含视角内的工序节点', () => {
    const baseIds = viewNodeIds(atlas, lifecycle)
    const ordered = pipelineOrder(atlas, [...baseIds, 'free-audience', 'workflow'])
    expect(ordered).not.toContain('free-audience')
    expect(ordered).not.toContain('workflow')
    const orders = ordered.map((id) => atlas.entityById.get(id)!.flowOrder!)
    expect(orders).toEqual([...orders].sort((a, b) => a - b))
    expect(orders[0]).toBe(1)
    expect(orders[orders.length - 1]).toBe(32)
  })
})
