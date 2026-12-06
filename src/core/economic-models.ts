import type { EconomicModelDef } from './types'

/** 经济计算状态：不可行与非法输入必须显式表达，不能归零或 NaN。 */
export type EconStatus = 'ok' | 'invalid' | 'undefined' | 'infeasible'
export type EconValue = number | null

export interface EconSeries {
  key: string
  labelZh: string
  labelEn: string
  points: { x: number; y: number }[]
}

export interface EconOutput {
  status: EconStatus
  results: Record<string, EconValue>
  series?: EconSeries[]
  /** 结果层的说明（例如某个指标不可达），不是输入错误 */
  flags?: string[]
}

const num = (values: Record<string, number>, key: string): number => values[key] ?? 0
const invalid = (): EconOutput => ({ status: 'invalid', results: {} })
const finite = (...values: number[]) => values.every((value) => Number.isFinite(value))
const round = (value: number, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits
const series = (
  key: string,
  labelZh: string,
  labelEn: string,
  points: { x: number; y: number }[],
): EconSeries => ({ key, labelZh, labelEn, points: points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)) })

/** EM01 成本结构与单位成本 */
export function em01(v: Record<string, number>): EconOutput {
  const F = num(v, 'fixed'), u = num(v, 'unitVariable'), Q = num(v, 'quantity')
  if (!finite(F, u, Q) || F < 0 || u < 0 || Q < 0) return invalid()
  const tc = F + u * Q
  const points = Array.from({ length: 25 }, (_, i) => {
    const q = (Math.max(Q, 1) * 2 * i) / 24
    return { x: round(q), y: q > 0 ? round((F + u * q) / q) : Number.NaN }
  })
  return {
    status: 'ok',
    results: { totalCost: round(tc), averageCost: Q > 0 ? round(tc / Q) : null },
    series: [series('ac', '平均成本', 'Average cost', points)],
    flags: Q === 0 ? ['undefined-average-cost'] : [],
  }
}

/** EM02 单位贡献与经营结果 */
export function em02(v: Record<string, number>): EconOutput {
  const p = num(v, 'price'), u = num(v, 'variable'), Q = num(v, 'quantity'), F = num(v, 'fixed')
  if (!finite(p, u, Q, F) || p < 0 || u < 0 || Q < 0 || F < 0) return invalid()
  const m = p - u
  const contribution = Q * m
  const points = Array.from({ length: 25 }, (_, i) => {
    const q = (Math.max(Q, 1) * 2 * i) / 24
    return { x: round(q), y: round(q * m - F) }
  })
  return {
    status: 'ok',
    results: { unitContribution: round(m), contribution: round(contribution), profit: round(contribution - F) },
    series: [series('profit', '经营结果', 'Operating result', points)],
  }
}

/** EM03 盈亏平衡与目标利润 */
export function em03(v: Record<string, number>): EconOutput {
  const F = num(v, 'fixed'), m = num(v, 'unitContribution'), target = num(v, 'targetProfit')
  if (!finite(F, m, target) || F < 0 || target < 0) return invalid()
  if (m <= 0) {
    return {
      status: F === 0 ? 'ok' : 'infeasible',
      results: { breakEven: F === 0 ? 0 : null, targetSales: F === 0 && target === 0 ? 0 : null },
      flags: ['unit-contribution-not-positive'],
    }
  }
  const be = Math.ceil(F / m)
  const targetSales = Math.ceil((F + target) / m)
  const maxQ = Math.max(be, targetSales) * 2
  const points = Array.from({ length: 25 }, (_, i) => {
    const q = (maxQ * i) / 24
    return { x: Math.round(q), y: round(q * m - F) }
  })
  return {
    status: 'ok',
    results: { breakEven: be, targetSales },
    series: [series('profit', '销量与经营结果', 'Volume and operating result', points)],
  }
}

/** EM04 安全边际与经营杠杆 */
export function em04(v: Record<string, number>): EconOutput {
  const Q = num(v, 'quantity'), m = num(v, 'unitContribution'), F = num(v, 'fixed')
  if (!finite(Q, m, F) || Q <= 0 || m <= 0 || F < 0) return invalid()
  const qStar = F / m
  const profit = Q * m - F
  const mos = ((Q - qStar) / Q) * 100
  const dol = profit > 0 ? (Q * m) / profit : null
  const points = Array.from({ length: 25 }, (_, i) => {
    const q = (Math.max(Q, 1) * 2 * i) / 24
    return { x: round(q), y: round(q * m - F) }
  })
  return {
    status: 'ok',
    results: { breakEvenSales: round(qStar), marginOfSafety: round(mos), operatingLeverage: dol === null ? null : round(dol) },
    series: [series('profit', '经营结果', 'Operating result', points)],
    flags: dol === null ? ['leverage-undefined-at-or-below-break-even'] : [],
  }
}

/** EM10 获客成本与回收期 */
export function em10(v: Record<string, number>): EconOutput {
  const spend = num(v, 'spend'), customers = num(v, 'newCustomers'), contribution = num(v, 'monthlyContribution')
  if (!finite(spend, customers, contribution) || spend < 0 || customers < 0 || contribution < 0) return invalid()
  if (customers === 0) return { status: 'undefined', results: { cac: null, paybackMonths: null }, flags: ['no-new-customers'] }
  const cac = spend / customers
  return {
    status: 'ok',
    results: { cac: round(cac), paybackMonths: contribution > 0 ? round(cac / contribution) : null },
    series: [
      series('payback', '获客成本与月贡献', 'CAC and monthly contribution', [
        { x: 1, y: round(cac) },
        { x: 2, y: round(contribution) },
      ]),
    ],
    flags: contribution === 0 ? ['zero-monthly-contribution'] : [],
  }
}

/** EM11 客户生命周期贡献（常数流失简化模型） */
export function em11(v: Record<string, number>): EconOutput {
  const c = num(v, 'monthlyContribution'), h = num(v, 'churnPercent'), cac = num(v, 'cac')
  if (!finite(c, h, cac) || c < 0 || h < 0 || h > 100 || cac < 0) return invalid()
  if (h === 0) return { status: 'infeasible', results: { ltv: null, netValue: null, ratio: null }, flags: ['zero-churn-unbounded'] }
  const ltv = c / (h / 100)
  const keep = 1 - h / 100
  let cumulative = 0
  // 首期贡献在 t=1 确认（活跃客户当期即贡献），之后按存活概率递减；
  // 这样 h=100% 时 LTV 与累计曲线终点都等于首期贡献 c。
  const points = Array.from({ length: 61 }, (_, t) => {
    if (t > 0) cumulative += c * keep ** (t - 1)
    return { x: t, y: round(cumulative) }
  })
  return {
    status: 'ok',
    results: { ltv: round(ltv), netValue: round(ltv - cac), ratio: cac > 0 ? round(ltv / cac) : null },
    series: [series('ltv', '累计贡献', 'Cumulative contribution', points)],
  }
}

/** EM13 经常性收入与净收入留存（NRR 可合法超过 100%） */
export function em13(v: Record<string, number>): EconOutput {
  const start = num(v, 'startMrr'), added = num(v, 'newMrr'), expansion = num(v, 'expansion'), contraction = num(v, 'contraction'), churn = num(v, 'churn')
  if (!finite(start, added, expansion, contraction, churn) || start < 0 || added < 0 || expansion < 0 || contraction < 0 || churn < 0) return invalid()
  // 期初客户群的存量收入不能被收缩/流失扣成负数；新增收入也不能掩盖这一点
  if (start + expansion - contraction - churn < 0) {
    return {
      status: 'invalid',
      results: { endMrr: null, nrr: null },
      flags: ['cohort-revenue-negative'],
    }
  }
  const end = start + added + expansion - contraction - churn
  const nrr = start > 0 ? ((start + expansion - contraction - churn) / start) * 100 : null
  return {
    status: 'ok',
    results: { endMrr: round(end), nrr: nrr === null ? null : round(nrr) },
    series: [
      series('mrr', 'MRR 变化', 'MRR movement', [
        { x: 1, y: round(start) },
        { x: 2, y: round(added) },
        { x: 3, y: round(expansion) },
        { x: 4, y: round(contraction) },
        { x: 5, y: round(churn) },
      ]),
    ],
    flags: start === 0 ? ['nrr-undefined-zero-start'] : [],
  }
}

/** EM14 现金流滚动预算（利润与现金分离） */
export function em14(v: Record<string, number>): EconOutput {
  const initial = num(v, 'initialCash'), cost = num(v, 'monthlyCost'), revenue = num(v, 'monthlyRevenue'), delay = Math.round(num(v, 'collectionDelay')), months = Math.round(num(v, 'months'))
  if (!finite(initial, cost, revenue, delay, months) || initial < 0 || cost < 0 || revenue < 0 || delay < 0 || months < 1 || months > 120) return invalid()
  const cashPoints: { x: number; y: number }[] = []
  const profitPoints: { x: number; y: number }[] = []
  let cash = initial
  let profit = 0
  let minCash = initial
  for (let t = 1; t <= months; t += 1) {
    const collected = t > delay ? revenue : 0
    cash += collected - cost
    profit += revenue - cost
    cashPoints.push({ x: t, y: round(cash) })
    profitPoints.push({ x: t, y: round(profit) })
    minCash = Math.min(minCash, cash)
  }
  return {
    status: 'ok',
    results: { endingCash: round(cash), minCash: round(minCash), fundingGap: round(Math.max(0, -minCash)), cumulativeProfit: round(profit) },
    series: [
      series('cash', '现金余额', 'Cash balance', cashPoints),
      series('profit', '累计利润', 'Cumulative profit', profitPoints),
    ],
  }
}

/** EM16 投资回收期与简单 ROI */
export function em16(v: Record<string, number>): EconOutput {
  const investment = num(v, 'investment'), monthly = num(v, 'monthlyCash'), months = Math.round(num(v, 'months')), residual = num(v, 'residual')
  if (!finite(investment, monthly, months, residual) || investment < 0 || months < 1 || months > 240 || residual < 0) return invalid()
  const points: { x: number; y: number }[] = [{ x: 0, y: round(-investment) }]
  let cumulative = -investment
  let payback: number | null = null
  for (let t = 1; t <= months; t += 1) {
    cumulative += monthly
    // 残值在观察期末一次性实现，不提前计入回收期
    if (t === months) cumulative += residual
    points.push({ x: t, y: round(cumulative) })
    if (payback === null && cumulative >= 0) payback = t
  }
  const roi = investment > 0 ? (cumulative / investment) * 100 : null
  return {
    status: 'ok',
    results: { paybackMonths: payback, roi: roi === null ? null : round(roi), endingCumulative: round(cumulative) },
    series: [series('cumulative', '累计净现金', 'Cumulative net cash', points)],
    flags: payback === null ? ['not-recovered-in-window'] : [],
  }
}

/** EM17 净现值（NPV）；IRR 只提供静态示例与边界，不在此求解 */
export function em17(v: Record<string, number>): EconOutput {
  const investment = num(v, 'investment'), cash = num(v, 'annualCash'), years = Math.round(num(v, 'years')), rate = num(v, 'discountPercent') / 100
  if (!finite(investment, cash, years, rate) || investment < 0 || years < 1 || years > 60 || rate < 0 || rate > 10) return invalid()
  const npvAt = (r: number) => -investment + Array.from({ length: years }, (_, i) => cash / (1 + r) ** (i + 1)).reduce((a, b) => a + b, 0)
  const points = Array.from({ length: 31 }, (_, i) => {
    const r = i / 100
    return { x: round(r * 100), y: round(npvAt(r)) }
  })
  return {
    status: 'ok',
    results: { npv: round(npvAt(rate)), undiscounted: round(cash * years - investment) },
    series: [series('npv', 'NPV', 'NPV', points)],
  }
}

/** EM19 瓶颈与系统吞吐 */
export function em19(v: Record<string, number>): EconOutput {
  const a = num(v, 'stage1'), b = num(v, 'stage2'), c = num(v, 'stage3'), demand = num(v, 'demand')
  if (!finite(a, b, c, demand) || a < 0 || b < 0 || c < 0 || demand < 0) return invalid()
  const bottleneck = Math.min(a, b, c)
  return {
    status: 'ok',
    results: { bottleneck: round(bottleneck), throughput: round(Math.min(bottleneck, demand)), demand: round(demand) },
    series: [
      series('capacity', '各阶段产能', 'Stage capacity', [
        { x: 1, y: a },
        { x: 2, y: b },
        { x: 3, y: c },
      ]),
    ],
  }
}

/** EM26 敏感性分析（售价与 CAC 的单变量差额） */
export function em26(v: Record<string, number>): EconOutput {
  const p = num(v, 'price'), u = num(v, 'variable'), Q = num(v, 'quantity'), F = num(v, 'fixed'), priceDelta = num(v, 'priceDeltaPercent'), cacDelta = num(v, 'cacDelta')
  if (!finite(p, u, Q, F, priceDelta, cacDelta) || p < 0 || u < 0 || Q < 0 || F < 0) return invalid()
  const base = (p - u) * Q - F
  const priceCase = (p * (1 + priceDelta / 100) - u) * Q - F
  const cacCase = (p - (u + cacDelta)) * Q - F
  return {
    status: 'ok',
    results: { baseProfit: round(base), priceScenario: round(priceCase), cacScenario: round(cacCase) },
    series: [
      series('sensitivity', '利润变化', 'Profit change', [
        { x: 1, y: round(priceCase - base) },
        { x: 2, y: round(cacCase - base) },
      ]),
    ],
  }
}

/** EM29 GPU 出租利用率 */
export function em29(v: Record<string, number>): EconOutput {
  const H = num(v, 'sellableHours'), p = num(v, 'hourlyPrice'), uCost = num(v, 'hourlyVariable'), util = num(v, 'utilizationPercent'), F = num(v, 'monthlyFixed')
  if (!finite(H, p, uCost, util, F) || H <= 0 || H > 744 || p < 0 || uCost < 0 || util < 0 || util > 100 || F < 0) return invalid()
  const hours = (H * util) / 100
  const contribution = hours * (p - uCost)
  const unit = p - uCost
  const breakEvenHours = unit > 0 ? F / unit : null
  const breakEvenUtil = breakEvenHours === null ? null : (breakEvenHours / H) * 100
  const points = Array.from({ length: 21 }, (_, i) => {
    const h = (H * i) / 20
    return { x: round(h), y: round(h * unit - F) }
  })
  return {
    status: 'ok',
    results: {
      contribution: round(contribution),
      profit: round(contribution - F),
      breakEvenHours: breakEvenHours === null ? null : round(breakEvenHours),
      breakEvenUtilization: breakEvenUtil === null ? null : round(breakEvenUtil),
    },
    series: [series('profit', '经营结果', 'Operating result', points)],
    flags: breakEvenUtil !== null && breakEvenUtil > 100 ? ['break-even-utilization-above-100'] : [],
  }
}

/** EM30 GPU 自购与租用 */
export function em30(v: Record<string, number>): EconOutput {
  const I = num(v, 'purchase'), S = num(v, 'salvage'), n = num(v, 'months'), F = num(v, 'monthlyFixed'), vh = num(v, 'hourlyVariable'), p = num(v, 'rentPrice'), h = num(v, 'hours')
  const capacity = num(v, 'capacityHours')
  if (!finite(I, S, n, F, vh, p, h, capacity) || I < 0 || S < 0 || n <= 0 || n > 120 || F < 0 || vh < 0 || p < 0 || h < 0 || capacity <= 0 || capacity > 744 || h > capacity || I < S) return invalid()
  const fixed = (I - S) / n + F
  const unit = p - vh
  const cross = unit > 0 ? fixed / unit : null
  const own = fixed + vh * h
  const rent = p * h
  // 图表只画设备实际可用小时；理论交叉点超出产能时不表达成可实现目标
  const maxH = capacity
  const points = Array.from({ length: 25 }, (_, i) => {
    const x = (maxH * i) / 24
    return [
      { x: round(x), y: round(fixed + vh * x) },
      { x: round(x), y: round(p * x) },
    ]
  })
  return {
    status: 'ok',
    results: {
      monthlyFixed: round(fixed),
      crossHours: cross === null ? null : round(cross),
      crossReachable: cross !== null && cross <= capacity ? 1 : 0,
      ownCost: round(own),
      rentCost: round(rent),
      cheaper: own < rent ? 1 : 0,
    },
    series: [
      series('own', '自购月成本', 'Own monthly cost', points.map((p2) => p2[0])),
      series('rent', '租用月成本', 'Rent monthly cost', points.map((p2) => p2[1])),
    ],
    flags: cross === null ? ['no-cross-point'] : cross > capacity ? ['crosspoint-above-capacity'] : [],
  }
}

/** EM33 API 与自部署成本交叉 */
export function em33(v: Record<string, number>): EconOutput {
  const a = num(v, 'apiUnit'), b = num(v, 'selfVariable'), F = num(v, 'selfFixed'), Q = num(v, 'quantity')
  if (!finite(a, b, F, Q) || Q < 0 || a < 0 || b < 0 || F < 0) return invalid()
  const api = a * Q
  const self = F + b * Q
  const cross = a > b ? F / (a - b) : null
  const maxQ = Math.max(Q * 2, cross ? cross * 1.5 : 100, 100)
  const points = Array.from({ length: 25 }, (_, i) => {
    const x = (maxQ * i) / 24
    return [
      { x: round(x), y: round(a * x) },
      { x: round(x), y: round(F + b * x) },
    ]
  })
  return {
    status: 'ok',
    results: { apiCost: round(api), selfCost: round(self), crossQuantity: cross === null ? null : round(cross), cheaper: self < api ? 1 : 0 },
    series: [
      series('api', 'API 成本', 'API cost', points.map((p2) => p2[0])),
      series('self', '自部署成本', 'Self-hosted cost', points.map((p2) => p2[1])),
    ],
    flags: cross === null ? ['no-cross-point'] : [],
  }
}

/** EM36 低价商品及后端漏斗 */
export function em36(v: Record<string, number>): EconOutput {
  const N = num(v, 'orders'), p = num(v, 'frontPrice'), vCost = num(v, 'frontVariable'), b = num(v, 'backendContribution'), q = num(v, 'conversionPercent'), F = num(v, 'fixed')
  if (!finite(N, p, vCost, b, q, F) || N < 0 || p < 0 || vCost < 0 || b < 0 || q < 0 || q > 100 || F < 0) return invalid()
  const front = N * (p - vCost)
  const profit = front + N * (q / 100) * b - F
  const gap = F - front
  let required: number | null = null
  if (gap <= 0) required = 0
  else if (b > 0 && N > 0) required = (gap / (N * b)) * 100
  const points = Array.from({ length: 21 }, (_, i) => {
    const rate = i * 5
    return { x: rate, y: round(front + N * (rate / 100) * b - F) }
  })
  return {
    status: gap > 0 && (b <= 0 || N <= 0 || (required !== null && required > 100)) ? 'infeasible' : 'ok',
    results: {
      frontContribution: round(front),
      profit: round(profit),
      requiredConversion: required === null ? null : round(required),
      backendCustomers: round((N * q) / 100),
    },
    series: [series('profit', '转化率与经营结果', 'Conversion and operating result', points)],
    flags:
      gap <= 0
        ? ['backend-not-required']
        : required !== null && required > 100
          ? ['required-conversion-above-100']
          : b <= 0
            ? ['no-backend-contribution']
            : [],
  }
}

/** EM38 有效镜头成本（无限重试的期望尝试，非“额外轮次”口径） */
export function em38(v: Record<string, number>): EconOutput {
  const c = num(v, 'costPerAttempt'), y = num(v, 'successPercent'), N = num(v, 'targetShots')
  if (!finite(c, y, N) || c < 0 || y < 0 || y > 100 || N < 0) return invalid()
  if (y === 0) return { status: 'undefined', results: { attempts: null, totalCost: null, costPerShot: null }, flags: ['zero-success-rate'] }
  const per = c / (y / 100)
  const points = Array.from({ length: 20 }, (_, i) => {
    const rate = 5 + i * 5
    return { x: rate, y: round(c / (rate / 100)) }
  })
  return {
    status: 'ok',
    results: { attempts: round(N / (y / 100)), totalCost: round((N * c) / (y / 100)), costPerShot: round(per) },
    series: [series('costPerShot', '单镜头期望成本', 'Cost per usable shot', points)],
  }
}

/** EM42 投流漏斗与获客 */
export function em42(v: Record<string, number>): EconOutput {
  const S = num(v, 'spend'), cpm = num(v, 'cpm'), ctr = num(v, 'ctrPercent'), cvr = num(v, 'cvrPercent')
  if (!finite(S, cpm, ctr, cvr) || S < 0 || cpm <= 0 || ctr < 0 || ctr > 100 || cvr < 0 || cvr > 100) return invalid()
  const impressions = (S / cpm) * 1000
  const clicks = impressions * (ctr / 100)
  const paid = clicks * (cvr / 100)
  return {
    status: 'ok',
    results: { impressions: round(impressions), clicks: round(clicks), paidUsers: round(paid), cac: paid > 0 ? round(S / paid) : null },
    series: [
      series('funnel', '漏斗', 'Funnel', [
        { x: 1, y: round(impressions) },
        { x: 2, y: round(clicks) },
        { x: 3, y: round(paid) },
      ]),
    ],
    flags: paid === 0 ? ['zero-paid-users'] : [],
  }
}

/** EM44 IAA 广告变现 */
export function em44(v: Record<string, number>): EconOutput {
  const impressions = num(v, 'impressions'), ecpm = num(v, 'ecpm'), cost = num(v, 'incrementalCost')
  if (!finite(impressions, ecpm, cost) || impressions < 0 || ecpm < 0 || cost < 0) return invalid()
  const revenue = (impressions * ecpm) / 1000
  return {
    status: 'ok',
    results: { revenue: round(revenue), contribution: round(revenue - cost) },
    series: [
      series('revenue', '收入', 'Revenue', [
        { x: 1, y: round(revenue) },
        { x: 2, y: round(cost) },
        { x: 3, y: round(revenue - cost) },
      ]),
    ],
  }
}

/** EM49 单部短剧端到端经营模型（基准与变化场景由参数计算，不硬编码结果） */
export function em49(v: Record<string, number>): EconOutput {
  const price = num(v, 'generationPrice'), success = num(v, 'successPercent'), shots = num(v, 'targetShots')
  const otherProduction = num(v, 'otherProduction'), adSpend = num(v, 'adSpend'), otherVariable = num(v, 'otherVariable')
  const fixed = num(v, 'fixed'), revenue = num(v, 'confirmedRevenue')
  if (!finite(price, success, shots, otherProduction, adSpend, otherVariable, fixed, revenue)) return invalid()
  if (price < 0 || shots < 0 || success < 0 || success > 100 || otherProduction < 0 || adSpend < 0 || otherVariable < 0 || fixed < 0 || revenue < 0) return invalid()
  if (success === 0) {
    return {
      status: 'undefined',
      results: { attempts: null, generationCost: null, productionCost: null, operatingResult: null },
      flags: ['zero-success-rate'],
    }
  }
  const attempts = shots / (success / 100)
  const generationCost = attempts * price
  const productionCost = generationCost + otherProduction
  const totalCost = productionCost + adSpend + otherVariable + fixed
  const result = revenue - totalCost
  return {
    status: 'ok',
    results: {
      attempts: round(attempts),
      generationCost: round(generationCost),
      productionCost: round(productionCost),
      totalCost: round(totalCost),
      operatingResult: round(result),
    },
    series: [
      series('structure', '成本结构', 'Cost structure', [
        { x: 1, y: round(generationCost) },
        { x: 2, y: round(otherProduction) },
        { x: 3, y: round(adSpend) },
        { x: 4, y: round(otherVariable) },
        { x: 5, y: round(fixed) },
      ]),
    ],
  }
}

export const ECONOMIC_COMPUTE: Record<string, (v: Record<string, number>) => EconOutput> = {
  EM01: em01,
  EM02: em02,
  EM03: em03,
  EM04: em04,
  EM10: em10,
  EM11: em11,
  EM13: em13,
  EM14: em14,
  EM16: em16,
  EM17: em17,
  EM19: em19,
  EM26: em26,
  EM29: em29,
  EM30: em30,
  EM33: em33,
  EM36: em36,
  EM38: em38,
  EM42: em42,
  EM44: em44,
  EM49: em49,
}

export function computeEconomicModel(model: EconomicModelDef | undefined, values: Record<string, number>): EconOutput | null {
  if (!model?.interactive) return null
  const fn = ECONOMIC_COMPUTE[model.id]
  return fn ? fn(values) : null
}
