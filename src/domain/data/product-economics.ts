import type { EconomicModel, Entity, Relation } from '../../core/types'

/**
 * P0002 H01–H07：演示性经济模型（全部 H）。
 * 参数与结果直接写在代码里并由纯函数计算，避免正文与计算不一致；
 * 这些数字不是市场报价、不是真实经营数据，也不进 UI 计算器（底稿不要求新增 7 个计算器）。
 */
const money = (value: number) => Math.round(value * 100) / 100

export const h01WorkflowDownload = (v: { price: number; fee: number; cac: number; support: number; fixed: number }) => {
  const unit = v.price - v.fee - v.cac - v.support
  return { unitContribution: money(unit), breakEven: unit > 0 ? Math.ceil(v.fixed / unit) : Number.POSITIVE_INFINITY }
}

export const h02BundleSupport = (v: {
  price: number
  fee: number
  cac: number
  supportMinutes: number
  hourlyRate: number
  fixed: number
}) => {
  const support = (v.supportMinutes / 60) * v.hourlyRate
  const unit = v.price - v.fee - v.cac - support
  return {
    supportCost: money(support),
    unitContribution: money(unit),
    breakEven: unit > 0 ? Math.ceil(v.fixed / unit) : Number.POSITIVE_INFINITY,
  }
}

export const h03CourseRefund = (v: {
  price: number
  buyers: number
  refunds: number
  cacPerBuyer: number
  supportPerRetained: number
  fixed: number
}) => {
  const retained = v.buyers - v.refunds
  const revenue = retained * v.price
  const cac = v.buyers * v.cacPerBuyer
  const support = retained * v.supportPerRetained
  return { retained, revenue: money(revenue), cac: money(cac), support: money(support), operatingGap: money(revenue - cac - support - v.fixed) }
}

export const h04SubscriptionUsage = (v: {
  monthlyFee: number
  includedCost: number
  extraSpend: number
  extraCost: number
}) => ({
  contribution: money(v.monthlyFee - v.includedCost + v.extraSpend - v.extraCost),
})

export const h05GpuUtilization = (v: {
  hours: number
  price: number
  utilization: number
  variableCost: number
  fixed: number
}) => {
  const soldHours = v.hours * v.utilization
  const contribution = soldHours * (v.price - v.variableCost)
  const breakEvenHours = v.price > v.variableCost ? v.fixed / (v.price - v.variableCost) : Number.POSITIVE_INFINITY
  return {
    soldHours: money(soldHours),
    contribution: money(contribution),
    operatingGap: money(contribution - v.fixed),
    breakEvenHours: money(breakEvenHours),
    breakEvenUtilization: Number.isFinite(breakEvenHours) ? money((breakEvenHours / v.hours) * 100) : Number.POSITIVE_INFINITY,
  }
}

export const h06Localization = (v: {
  minutes: number
  languages: number
  pricePerLangMinute: number
  costPerLangMinute: number
  otherCost: number
  reworkCost: number
}) => {
  const langMinutes = v.minutes * v.languages
  const revenue = langMinutes * v.pricePerLangMinute
  const variable = langMinutes * v.costPerLangMinute
  return {
    langMinutes,
    revenue: money(revenue),
    variableCost: money(variable),
    gapBeforeRework: money(revenue - variable - v.otherCost),
    gapAfterRework: money(revenue - variable - v.otherCost - v.reworkCost),
  }
}

export const h07ToolVsProduction = (v: {
  copies: number
  contributionPerCopy: number
  projects: number
  revenuePerProject: number
  variableCostPerProject: number
}) => ({
  toolContribution: money(v.copies * v.contributionPerCopy),
  productionContribution: money(v.projects * (v.revenuePerProject - v.variableCostPerProject)),
})

const h01 = { price: 99, fee: 5, cac: 25, support: 15, fixed: 10800 }
const h02 = { price: 49, fee: 3, cac: 10, supportMinutes: 30, hourlyRate: 60, fixed: 3000 }
const h03 = { price: 399, buyers: 100, refunds: 10, cacPerBuyer: 100, supportPerRetained: 40, fixed: 18000 }
const h04 = { monthlyFee: 99, includedCost: 15, extraSpend: 100, extraCost: 70 }
const h05 = { hours: 720, price: 4, utilization: 0.5, variableCost: 1, fixed: 1200 }
const h06 = { minutes: 100, languages: 3, pricePerLangMinute: 10, costPerLangMinute: 6, otherCost: 500, reworkCost: 800 }
const h07 = { copies: 100, contributionPerCopy: 60, projects: 10, revenuePerProject: 3000, variableCostPerProject: 2200 }

const r01 = h01WorkflowDownload(h01)
const r01HighCac = h01WorkflowDownload({ ...h01, cac: 80 })
const r02 = h02BundleSupport(h02)
const r02LongSupport = h02BundleSupport({ ...h02, supportMinutes: 45 })
const r03 = h03CourseRefund(h03)
const r04 = h04SubscriptionUsage(h04)
const r04Included = h04SubscriptionUsage({ ...h04, includedCost: h04.includedCost + 100 })
const r05 = h05GpuUtilization(h05)
const r06 = h06Localization(h06)
const r07 = h07ToolVsProduction(h07)

export const economicModels: EconomicModel[] = [
  {
    id: 'H01',
    title: '一次性工作流下载',
    question: '卖工作流文件，改变获客成本后盈亏会怎么变？',
    params: [
      { label: '单价', value: h01.price, unit: '元/单' },
      { label: '支付/渠道损耗', value: h01.fee, unit: '元/单' },
      { label: '获客成本', value: h01.cac, unit: '元/单' },
      { label: '支持及交付', value: h01.support, unit: '元/单' },
      { label: '固定投入', value: h01.fixed, unit: '元' },
    ],
    formula: '单位贡献 = 单价 − 渠道 − 获客 − 支持；盈亏平衡 = 固定投入 ÷ 单位贡献',
    results: [
      { label: '单位贡献', value: r01.unitContribution, unit: '元' },
      { label: '理论盈亏平衡', value: r01.breakEven, unit: '单' },
      { label: '获客 80 元时单位贡献', value: r01HighCac.unitContribution, unit: '元' },
    ],
    constraints: ['获客升至 80 元时单位贡献为 −1 元，放量无法覆盖固定投入', '参数完全虚构，不是真实商家数据'],
    entityId: 'case-h01-workflow-download',
  },
  {
    id: 'H02',
    title: '开源整合包与技术支持',
    question: '换皮研发简单，为什么售后仍可能吃掉利润？',
    params: [
      { label: '售价', value: h02.price, unit: '元' },
      { label: '渠道', value: h02.fee, unit: '元' },
      { label: '获客', value: h02.cac, unit: '元' },
      { label: '人均售后', value: h02.supportMinutes, unit: '分钟' },
      { label: '人力单价', value: h02.hourlyRate, unit: '元/小时' },
      { label: '固定适配投入', value: h02.fixed, unit: '元' },
    ],
    formula: '售后成本 = 分钟 ÷ 60 × 小时单价；单位贡献 = 售价 − 渠道 − 获客 − 售后',
    results: [
      { label: '人均售后成本', value: r02.supportCost, unit: '元' },
      { label: '单位贡献', value: r02.unitContribution, unit: '元' },
      { label: '盈亏平衡销量', value: r02.breakEven, unit: '单' },
      { label: '售后增至 45 分钟时单位贡献', value: r02LongSupport.unitContribution, unit: '元' },
    ],
    constraints: ['售后从 30 分钟增至 45 分钟，单位贡献转为 −9 元', '自动安装与错误诊断可降低成本，但需计入新增开发投入'],
    entityId: 'case-h02-bundle-support',
  },
  {
    id: 'H03',
    title: '课程容量与退款',
    question: '退款 10% 之后，这门录播课还赚钱吗？',
    params: [
      { label: '课程价格', value: h03.price, unit: '元' },
      { label: '下单人数', value: h03.buyers, unit: '人' },
      { label: '全额退款人数', value: h03.refunds, unit: '人' },
      { label: '人均获客成本（按下单）', value: h03.cacPerBuyer, unit: '元' },
      { label: '保留学员人均支持', value: h03.supportPerRetained, unit: '元' },
      { label: '固定制作投入', value: h03.fixed, unit: '元' },
    ],
    formula: '保留学费 =（下单 − 退款）× 价格；经营差额 = 保留学费 − 获客 − 支持 − 固定投入',
    results: [
      { label: '保留学员', value: r03.retained, unit: '人' },
      { label: '保留学费', value: r03.revenue, unit: '元' },
      { label: '获客成本', value: r03.cac, unit: '元' },
      { label: '支持成本', value: r03.support, unit: '元' },
      { label: '简化经营差额', value: r03.operatingGap, unit: '元' },
    ],
    constraints: ['忽略税费与渠道费；退款后仍可能产生服务成本', '直播课还需计入教师时间与班容量', '差额不是净利润'],
    entityId: 'case-h03-course-refund',
  },
  {
    id: 'H04',
    title: '云工作台的订阅加用量',
    question: '会员费之外再卖额度，单客户贡献是多少？',
    params: [
      { label: '会员月费', value: h04.monthlyFee, unit: '元' },
      { label: '会员权益变动成本', value: h04.includedCost, unit: '元/人' },
      { label: '当月额外额度消费', value: h04.extraSpend, unit: '元' },
      { label: '额度上游及相关成本', value: h04.extraCost, unit: '元' },
    ],
    formula: '单客户贡献 = 会员费 − 会员权益成本 + 额外额度收入 − 额度上游成本',
    results: [
      { label: '简化单客户贡献', value: r04.contribution, unit: '元' },
      { label: '若会员已含 100 元模型成本', value: r04Included.contribution, unit: '元' },
    ],
    constraints: ['尚未计获客与平台固定费用', '未消费余额按履约口径处理，不能既算会员收入又算额度收入'],
    entityId: 'case-h04-subscription-usage',
  },
  {
    id: 'H05',
    title: 'GPU 租赁利用率',
    question: '利用率 50% 时，这台卡是赚还是亏？',
    params: [
      { label: '月可租小时', value: h05.hours, unit: '小时' },
      { label: '每小时售价', value: h05.price, unit: '元/小时' },
      { label: '实际利用率', value: h05.utilization * 100, unit: '%' },
      { label: '小时变动成本', value: h05.variableCost, unit: '元/小时' },
      { label: '期间固定投入', value: h05.fixed, unit: '元' },
    ],
    formula: '贡献利润 = 售出小时 ×（售价 − 变动成本）；经营差额 = 贡献利润 − 固定投入；打平小时 = 固定投入 ÷ 单位贡献',
    results: [
      { label: '实际售出小时', value: r05.soldHours, unit: '小时' },
      { label: '贡献利润', value: r05.contribution, unit: '元' },
      { label: '经营差额（扣固定投入后）', value: r05.operatingGap, unit: '元' },
      { label: '打平所需小时', value: r05.breakEvenHours, unit: '小时' },
      { label: '打平利用率', value: r05.breakEvenUtilization, unit: '%' },
    ],
    constraints: [
      '贡献利润未扣固定投入；经营差额 = 贡献利润 − 期间固定投入，两者不能混称净利润',
      '假设容量与价格不变；平均利用率不能表达高峰排队与需求不足',
      '不是行业普遍利用率',
    ],
    entityId: 'case-h05-gpu-utilization',
  },
  {
    id: 'H06',
    title: '多语译制项目',
    question: '三种语言的项目，返工后还剩多少？',
    params: [
      { label: '片长', value: h06.minutes, unit: '分钟' },
      { label: '语种数', value: h06.languages, unit: '种' },
      { label: '每语种分钟售价', value: h06.pricePerLangMinute, unit: '元' },
      { label: '每语种分钟变动成本', value: h06.costPerLangMinute, unit: '元' },
      { label: '未归集沟通/质检成本', value: h06.otherCost, unit: '元' },
      { label: '额外返工成本', value: h06.reworkCost, unit: '元' },
    ],
    formula: '语种分钟 = 片长 × 语种数；项目差额 = 收入 − 变动成本 − 其他成本（− 返工）',
    results: [
      { label: '语种分钟', value: r06.langMinutes, unit: '语种分钟' },
      { label: '项目收入', value: r06.revenue, unit: '元' },
      { label: '变动成本', value: r06.variableCost, unit: '元' },
      { label: '返工前差额', value: r06.gapBeforeRework, unit: '元' },
      { label: '返工后差额', value: r06.gapAfterRework, unit: '元' },
    ],
    constraints: ['公共源素材只处理一次，不应在每语种重复计入', '差额不含税、管理与销售成本，不是净利润'],
    entityId: 'case-h06-localization',
  },
  {
    id: 'H07',
    title: '直接卖工具与卖制作结果',
    question: '同样一套工作流，卖文件还是接项目更赚？',
    params: [
      { label: '一年卖份数', value: h07.copies, unit: '份' },
      { label: '每份贡献', value: h07.contributionPerCopy, unit: '元' },
      { label: '年承接项目数', value: h07.projects, unit: '个' },
      { label: '每项目收入', value: h07.revenuePerProject, unit: '元' },
      { label: '每项目变动成本', value: h07.variableCostPerProject, unit: '元' },
    ],
    formula: '工具贡献 = 份数 × 每份贡献；项目贡献 = 项目数 ×（收入 − 变动成本）',
    results: [
      { label: '工具贡献', value: r07.toolContribution, unit: '元' },
      { label: '项目贡献', value: r07.productionContribution, unit: '元' },
    ],
    constraints: ['两者都还需扣共同研发、固定管理与渠道费用', '不能只比较两个数字就选路径：需求、产能、账期、风险、资产复用都不同', '示例不推荐任一方向'],
    entityId: 'case-h07-tool-vs-production',
  },
]

const caseEntity = (
  id: string,
  name: string,
  model: EconomicModel,
  plain: string,
  related: string[],
): Entity => ({
  id,
  name,
  en: model.id,
  type: 'case',
  levelId: undefined,
  clusterId: 'metrics',
  certainty: 'assumption',
  source: '商品图谱 P0002 第 17 节（H 演示假设），参数与结果由代码计算，不是市场报价',
  plain,
  pro: `${model.formula}。${model.results
    .map((r) => `${r.label} ${r.value}${r.unit ? ` ${r.unit}` : ''}`)
    .join('；')}。`,
  profile: {
    what: `${model.id}：${model.title}的演示模型。`,
    why: model.question,
    whoUses: '观察者、经营者、对商品经济性感兴趣的读者。',
    inputs: model.params.map((p) => `${p.label} ${p.value}${p.unit}`),
    outputs: model.results.map((r) => `${r.label} ${r.value}${r.unit}`),
    economics: model.constraints.join('；'),
    risks: ['演示参数被误当真实市场数据', '忽略未归集成本或重复扣除'],
    relatedConcepts: related,
  },
})

const caseRelations = [
  ['case-h01-workflow-download', 'workflow-file'],
  ['case-h02-bundle-support', 'p13-install-bundle'],
  ['case-h03-course-refund', 'p07-recorded-course'],
  ['case-h04-subscription-usage', 'p32-membership-plan'],
  ['case-h05-gpu-utilization', 'compute-rental'],
  ['case-h06-localization', 'p53-multilingual-dubbing'],
  ['case-h07-tool-vs-production', 'p48-production-contract'],
] as const

/** 演示案例 → 它分析的商品：案例本身不是商品，不能替代商品档案。 */
export const productEconomicRelations: Relation[] = caseRelations.map(([caseId, productId]) => ({
  from: caseId,
  to: productId,
  kind: 'depends_on',
  plain: '该演示模型以这件商品的经济结构为分析对象，数字全部是假设。',
  certainty: 'assumption',
  weight: 2,
}))

export const productEconomicCases: Entity[] = [
  caseEntity('case-h01-workflow-download', 'H01 一次性工作流下载', economicModels[0], '卖 99 元的工作流，获客 25 元时每单贡献 54 元；获客涨到 80 元就变成负贡献。', ['workflow-file']),
  caseEntity('case-h02-bundle-support', 'H02 开源整合包与技术支持', economicModels[1], '49 元整合包，半小时售后就把单位贡献压到 6 元；售后变 45 分钟就亏。', ['p13-install-bundle', 'p25-support-contract']),
  caseEntity('case-h03-course-refund', 'H03 课程容量与退款', economicModels[2], '399 元课卖 100 单、退 10 单，扣获客、支持与固定投入后还剩约 4,310 元。', ['p07-recorded-course', 'p08-live-bootcamp']),
  caseEntity('case-h04-subscription-usage', 'H04 云工作台的订阅加用量', economicModels[3], '会员 99 元加 100 元额度，单客户贡献 114 元；若会员本身含 100 元成本，只剩 14 元。', ['p28-managed-comfyui', 'p32-membership-plan', 'token-credits']),
  caseEntity('case-h05-gpu-utilization', 'H05 GPU 租赁利用率', economicModels[4], '利用率 50% 时每月还差 120 元；打平需要 400 小时，约 55.56%。', ['compute-rental']),
  caseEntity('case-h06-localization', 'H06 多语译制项目', economicModels[5], '3 语种 100 分钟项目返工前差额 700 元，一次返工 800 元就变成亏损。', ['p52-subtitle-localization', 'p53-multilingual-dubbing']),
  caseEntity('case-h07-tool-vs-production', 'H07 直接卖工具与卖制作结果', economicModels[6], '一年卖文件贡献 6,000 元，接 10 个项目贡献 8,000 元；但两者成本结构、产能与风险完全不同。', ['workflow-file', 'p48-production-contract']),
]
