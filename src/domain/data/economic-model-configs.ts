/** 首期 20 个交互经济模型的参数、结果标签与图表配置（静态双语）。 */

export type EconFormat = 'money' | 'number' | 'percent' | 'ratio' | 'months' | 'boolean'

export interface EconParamSpec {
  key: string
  labelZh: string
  labelEn: string
  unitZh: string
  unitEn: string
  defaultValue: number
  min: number
  max: number
  step: number
}

export interface EconResultSpec {
  key: string
  labelZh: string
  labelEn: string
  unitZh: string
  unitEn: string
  format: EconFormat
}

export interface EconScenario {
  id: string
  labelZh: string
  labelEn: string
  patch: Record<string, number>
}

export interface EconModelConfig {
  id: string
  chart: 'line' | 'cash' | 'bar' | 'sensitivity'
  chartTitleZh: string
  chartTitleEn: string
  params: EconParamSpec[]
  results: EconResultSpec[]
  scenarios?: EconScenario[]
}

const p = (
  key: string,
  labelZh: string,
  labelEn: string,
  unitZh: string,
  unitEn: string,
  defaultValue: number,
  min: number,
  max: number,
  step = 1,
): EconParamSpec => ({ key, labelZh, labelEn, unitZh, unitEn, defaultValue, min, max, step })

const r = (
  key: string,
  labelZh: string,
  labelEn: string,
  unitZh: string,
  unitEn: string,
  format: EconFormat,
): EconResultSpec => ({ key, labelZh, labelEn, unitZh, unitEn, format })

export const ECONOMIC_MODEL_CONFIGS: EconModelConfig[] = [
  {
    id: 'EM01',
    chart: 'line',
    chartTitleZh: '产量与平均成本',
    chartTitleEn: 'Output and average cost',
    params: [
      p('fixed', '固定成本', 'Fixed cost', '元/期', 'CNY/period', 10000, 0, 200000, 100),
      p('unitVariable', '单位变动成本', 'Unit variable cost', '元/件', 'CNY/unit', 20, 0, 1000, 1),
      p('quantity', '产量', 'Quantity', '件/期', 'units/period', 500, 0, 5000, 10),
    ],
    results: [
      r('totalCost', '总成本', 'Total cost', '元/期', 'CNY/period', 'money'),
      r('averageCost', '平均成本', 'Average cost', '元/件', 'CNY/unit', 'money'),
    ],
  },
  {
    id: 'EM02',
    chart: 'line',
    chartTitleZh: '销量与经营结果',
    chartTitleEn: 'Sales volume and operating result',
    params: [
      p('price', '净收入单价', 'Net price', '元/单', 'CNY/order', 99, 0, 100000, 1),
      p('variable', '单位变动成本', 'Unit variable cost', '元/单', 'CNY/order', 70, 0, 100000, 1),
      p('quantity', '销量', 'Sales volume', '单', 'orders', 500, 0, 10000, 5),
      p('fixed', '固定经营成本', 'Fixed operating cost', '元', 'CNY', 10000, 0, 1000000, 100),
    ],
    results: [
      r('unitContribution', '单位贡献', 'Unit contribution', '元/单', 'CNY/order', 'money'),
      r('contribution', '总贡献', 'Total contribution', '元', 'CNY', 'money'),
      r('profit', '经营结果', 'Operating result', '元', 'CNY', 'money'),
    ],
  },
  {
    id: 'EM03',
    chart: 'line',
    chartTitleZh: '利润与盈亏平衡',
    chartTitleEn: 'Profit and break-even',
    params: [
      p('fixed', '固定投入', 'Fixed investment', '元', 'CNY', 10000, 0, 1000000, 100),
      p('unitContribution', '单位贡献', 'Unit contribution', '元/单', 'CNY/order', 29, 0, 10000, 1),
      p('targetProfit', '目标利润', 'Target profit', '元', 'CNY', 5000, 0, 1000000, 100),
    ],
    results: [
      r('breakEven', '盈亏平衡销量', 'Break-even volume', '单', 'orders', 'number'),
      r('targetSales', '目标利润销量', 'Sales for target profit', '单', 'orders', 'number'),
    ],
  },
  {
    id: 'EM04',
    chart: 'line',
    chartTitleZh: '销量变化与利润',
    chartTitleEn: 'Volume change and profit',
    params: [
      p('quantity', '当前销量', 'Current sales', '单', 'orders', 500, 1, 10000, 5),
      p('unitContribution', '单位贡献', 'Unit contribution', '元/单', 'CNY/order', 29, 0, 10000, 1),
      p('fixed', '固定成本', 'Fixed cost', '元', 'CNY', 10000, 0, 1000000, 100),
    ],
    results: [
      r('breakEvenSales', '盈亏平衡销量', 'Break-even volume', '单', 'orders', 'number'),
      r('marginOfSafety', '安全边际', 'Margin of safety', '%', '%', 'percent'),
      r('operatingLeverage', '经营杠杆', 'Operating leverage', '倍', '×', 'ratio'),
    ],
  },
  {
    id: 'EM10',
    chart: 'bar',
    chartTitleZh: '获客投入与回收',
    chartTitleEn: 'Acquisition spend and payback',
    params: [
      p('spend', '归属获客支出', 'Attributed acquisition spend', '元', 'CNY', 30000, 0, 1000000, 100),
      p('newCustomers', '新增付费客户', 'New paying customers', '人', 'customers', 100, 0, 10000, 1),
      p('monthlyContribution', '每客户月贡献', 'Monthly contribution per customer', '元/月', 'CNY/month', 60, 0, 10000, 1),
    ],
    results: [
      r('cac', '获客成本', 'CAC', '元/人', 'CNY/customer', 'money'),
      r('paybackMonths', '静态回收期', 'Static payback', '月', 'months', 'months'),
    ],
  },
  {
    id: 'EM11',
    chart: 'line',
    chartTitleZh: '生命周期贡献累计',
    chartTitleEn: 'Cumulative lifetime contribution',
    params: [
      p('monthlyContribution', '活跃客户月贡献', 'Monthly contribution per active customer', '元/月', 'CNY/month', 60, 0, 100000, 1),
      p('churnPercent', '月流失率', 'Monthly churn', '%', '%', 5, 0, 100, 0.5),
      p('cac', '获客成本', 'CAC', '元/人', 'CNY/customer', 300, 0, 100000, 1),
    ],
    results: [
      r('ltv', '简化 LTV', 'Simplified LTV', '元/人', 'CNY/customer', 'money'),
      r('netValue', '净获客价值', 'Net customer value', '元/人', 'CNY/customer', 'money'),
      r('ratio', 'LTV / CAC', 'LTV / CAC', '倍', '×', 'ratio'),
    ],
  },
  {
    id: 'EM13',
    chart: 'bar',
    chartTitleZh: 'MRR 变化',
    chartTitleEn: 'MRR movement',
    params: [
      p('startMrr', '期初 MRR', 'Starting MRR', '元', 'CNY', 10000, 0, 10000000, 100),
      p('newMrr', '新增', 'New', '元', 'CNY', 3000, 0, 10000000, 100),
      p('expansion', '扩张', 'Expansion', '元', 'CNY', 1500, 0, 10000000, 100),
      p('contraction', '收缩', 'Contraction', '元', 'CNY', 500, 0, 10000000, 100),
      p('churn', '流失', 'Churn', '元', 'CNY', 2000, 0, 10000000, 100),
    ],
    results: [
      r('endMrr', '期末 MRR', 'Ending MRR', '元', 'CNY', 'money'),
      r('nrr', '净收入留存 NRR', 'Net revenue retention', '%', '%', 'percent'),
    ],
  },
  {
    id: 'EM14',
    chart: 'cash',
    chartTitleZh: '利润与现金余额',
    chartTitleEn: 'Profit and cash balance',
    params: [
      p('initialCash', '期初现金', 'Starting cash', '元', 'CNY', 150000, 0, 100000000, 1000),
      p('monthlyCost', '每月现金支出', 'Monthly cash cost', '元/月', 'CNY/month', 100000, 0, 10000000, 1000),
      p('monthlyRevenue', '每月确认收入', 'Monthly recognized revenue', '元/月', 'CNY/month', 140000, 0, 10000000, 1000),
      p('collectionDelay', '收款延迟', 'Collection delay', '月', 'months', 3, 0, 24, 1),
      p('months', '滚动月数', 'Months', '月', 'months', 6, 1, 36, 1),
    ],
    results: [
      r('endingCash', '期末现金', 'Ending cash', '元', 'CNY', 'money'),
      r('minCash', '最低现金', 'Minimum cash', '元', 'CNY', 'money'),
      r('fundingGap', '资金缺口', 'Funding gap', '元', 'CNY', 'money'),
      r('cumulativeProfit', '累计利润', 'Cumulative profit', '元', 'CNY', 'money'),
    ],
  },
  {
    id: 'EM16',
    chart: 'line',
    chartTitleZh: '累计净现金',
    chartTitleEn: 'Cumulative net cash',
    params: [
      p('investment', '初始投资', 'Initial investment', '元', 'CNY', 60000, 0, 100000000, 1000),
      p('monthlyCash', '每月净现金', 'Monthly net cash', '元/月', 'CNY/month', 10000, -1000000, 10000000, 100),
      p('months', '观察月数', 'Months', '月', 'months', 12, 1, 60, 1),
      p('residual', '期末残值', 'Residual value', '元', 'CNY', 0, 0, 100000000, 1000),
    ],
    results: [
      r('paybackMonths', '回收期', 'Payback', '月', 'months', 'months'),
      r('roi', '简单 ROI', 'Simple ROI', '%', '%', 'percent'),
      r('endingCumulative', '期末累计净现金', 'Ending cumulative cash', '元', 'CNY', 'money'),
    ],
  },
  {
    id: 'EM17',
    chart: 'line',
    chartTitleZh: 'NPV 与折现率',
    chartTitleEn: 'NPV and discount rate',
    params: [
      p('investment', '初始投入', 'Initial investment', '元', 'CNY', 10000, 0, 100000000, 1000),
      p('annualCash', '每年净现金', 'Annual net cash', '元/年', 'CNY/year', 6000, 0, 10000000, 100),
      p('years', '年数', 'Years', '年', 'years', 2, 1, 30, 1),
      p('discountPercent', '折现率', 'Discount rate', '%', '%', 10, 0, 60, 0.5),
    ],
    results: [
      r('npv', '净现值 NPV', 'NPV', '元', 'CNY', 'money'),
      r('undiscounted', '未折现净额', 'Undiscounted net', '元', 'CNY', 'money'),
    ],
  },
  {
    id: 'EM19',
    chart: 'bar',
    chartTitleZh: '各阶段产能与需求',
    chartTitleEn: 'Stage capacity and demand',
    params: [
      p('stage1', '剧本产能', 'Script capacity', '条/日', 'titles/day', 12, 0, 1000, 1),
      p('stage2', '生成产能', 'Generation capacity', '条/日', 'titles/day', 8, 0, 1000, 1),
      p('stage3', '剪辑产能', 'Editing capacity', '条/日', 'titles/day', 5, 0, 1000, 1),
      p('demand', '需求', 'Demand', '条/日', 'titles/day', 10, 0, 1000, 1),
    ],
    results: [
      r('bottleneck', '瓶颈产能', 'Bottleneck capacity', '条/日', 'titles/day', 'number'),
      r('throughput', '系统吞吐', 'System throughput', '条/日', 'titles/day', 'number'),
      r('demand', '需求', 'Demand', '条/日', 'titles/day', 'number'),
    ],
  },
  {
    id: 'EM26',
    chart: 'sensitivity',
    chartTitleZh: '单变量敏感性',
    chartTitleEn: 'Single-variable sensitivity',
    params: [
      p('price', '售价', 'Price', '元/单', 'CNY/order', 99, 1, 100000, 1),
      p('variable', '单位变动成本', 'Unit variable cost', '元/单', 'CNY/order', 70, 0, 100000, 1),
      p('quantity', '销量', 'Sales volume', '单', 'orders', 500, 0, 10000, 5),
      p('fixed', '固定成本', 'Fixed cost', '元', 'CNY', 10000, 0, 1000000, 100),
      p('priceDeltaPercent', '售价变化', 'Price change', '%', '%', -10, -90, 200, 1),
      p('cacDelta', '每单获客变化', 'Per-order CAC change', '元/单', 'CNY/order', 10, -10000, 100000, 1),
    ],
    results: [
      r('baseProfit', '基准经营结果', 'Base operating result', '元', 'CNY', 'money'),
      r('priceScenario', '售价情景', 'Price scenario', '元', 'CNY', 'money'),
      r('cacScenario', '获客情景', 'CAC scenario', '元', 'CNY', 'money'),
    ],
  },
  {
    id: 'EM29',
    chart: 'line',
    chartTitleZh: '利用率与经营结果',
    chartTitleEn: 'Utilization and operating result',
    params: [
      p('sellableHours', '可售小时', 'Sellable hours', '小时/月', 'hours/month', 720, 1, 744, 1),
      p('hourlyPrice', '每售出小时收入', 'Revenue per sold hour', '元/小时', 'CNY/hour', 3, 0, 10000, 0.1),
      p('hourlyVariable', '每售出小时变动成本', 'Variable cost per sold hour', '元/小时', 'CNY/hour', 0.5, 0, 10000, 0.1),
      p('utilizationPercent', '售出比例', 'Utilization', '%', '%', 50, 0, 100, 1),
      p('monthlyFixed', '月固定成本', 'Monthly fixed cost', '元/月', 'CNY/month', 1200, 0, 1000000, 10),
    ],
    results: [
      r('contribution', '贡献', 'Contribution', '元/月', 'CNY/month', 'money'),
      r('profit', '经营结果', 'Operating result', '元/月', 'CNY/month', 'money'),
      r('breakEvenHours', '打平小时', 'Break-even hours', '小时/月', 'hours/month', 'number'),
      r('breakEvenUtilization', '打平利用率', 'Break-even utilization', '%', '%', 'percent'),
    ],
  },
  {
    id: 'EM30',
    chart: 'line',
    chartTitleZh: '自购与租用成本交叉',
    chartTitleEn: 'Own vs rent cost crossover',
    params: [
      p('purchase', '设备购买价', 'Purchase price', '元', 'CNY', 24000, 0, 10000000, 100),
      p('salvage', '残值', 'Salvage value', '元', 'CNY', 6000, 0, 10000000, 100),
      p('months', '折旧月数', 'Depreciation months', '月', 'months', 36, 1, 120, 1),
      p('monthlyFixed', '月固定成本', 'Monthly fixed cost', '元/月', 'CNY/month', 300, 0, 1000000, 10),
      p('hourlyVariable', '每自购小时变动成本', 'Own variable cost per hour', '元/小时', 'CNY/hour', 0.5, 0, 10000, 0.1),
      p('rentPrice', '租用单价', 'Rent price', '元/小时', 'CNY/hour', 3, 0, 10000, 0.1),
      p('hours', '月使用小时', 'Monthly hours', '小时/月', 'hours/month', 400, 0, 744, 1),
      p('capacityHours', '单设备可用小时', 'Sellable hours per device', '小时/月', 'hours/month', 744, 1, 744, 1),
    ],
    results: [
      r('monthlyFixed', '自购月固定成本', 'Own monthly fixed cost', '元/月', 'CNY/month', 'money'),
      r('crossHours', '理论成本交叉点', 'Theoretical crossover hours', '小时/月', 'hours/month', 'number'),
      r('crossReachable', '交叉点可达', 'Crossover reachable', '', '', 'boolean'),
      r('ownCost', '自购月成本', 'Own monthly cost', '元/月', 'CNY/month', 'money'),
      r('rentCost', '租用月成本', 'Rent monthly cost', '元/月', 'CNY/month', 'money'),
    ],
  },
  {
    id: 'EM33',
    chart: 'line',
    chartTitleZh: 'API 与自部署成本',
    chartTitleEn: 'API vs self-hosted cost',
    params: [
      p('apiUnit', 'API 单次成本', 'API cost per call', '元/次', 'CNY/call', 0.12, 0, 1000, 0.01),
      p('selfVariable', '自部署单位变动成本', 'Self-hosted variable cost per call', '元/次', 'CNY/call', 0.03, 0, 1000, 0.01),
      p('selfFixed', '自部署月固定成本', 'Self-hosted monthly fixed cost', '元/月', 'CNY/month', 6000, 0, 10000000, 100),
      p('quantity', '月调用量', 'Monthly calls', '次/月', 'calls/month', 80000, 0, 100000000, 1000),
    ],
    results: [
      r('apiCost', 'API 月成本', 'API monthly cost', '元/月', 'CNY/month', 'money'),
      r('selfCost', '自部署月成本', 'Self-hosted monthly cost', '元/月', 'CNY/month', 'money'),
      r('crossQuantity', '成本交叉调用量', 'Crossover volume', '次/月', 'calls/month', 'number'),
    ],
  },
  {
    id: 'EM36',
    chart: 'line',
    chartTitleZh: '后端转化与经营结果',
    chartTitleEn: 'Back-end conversion and result',
    params: [
      p('orders', '前端订单数', 'Front-end orders', '单', 'orders', 500, 0, 100000, 5),
      p('frontPrice', '前端净收入', 'Front-end net price', '元/单', 'CNY/order', 9.9, 0, 10000, 0.1),
      p('frontVariable', '前端变动成本', 'Front-end variable cost', '元/单', 'CNY/order', 0, 0, 10000, 0.1),
      p('backendContribution', '后端每客户贡献', 'Back-end contribution per customer', '元/人', 'CNY/customer', 300, 0, 100000, 10),
      p('conversionPercent', '后端转化率', 'Back-end conversion', '%', '%', 5, 0, 100, 0.5),
      p('fixed', '固定成本', 'Fixed cost', '元', 'CNY', 65000, 0, 10000000, 1000),
    ],
    results: [
      r('frontContribution', '前端贡献', 'Front-end contribution', '元', 'CNY', 'money'),
      r('profit', '经营结果', 'Operating result', '元', 'CNY', 'money'),
      r('requiredConversion', '所需转化率', 'Required conversion', '%', '%', 'percent'),
      r('backendCustomers', '后端客户数', 'Back-end customers', '人', 'customers', 'number'),
    ],
  },
  {
    id: 'EM38',
    chart: 'line',
    chartTitleZh: '合格率与单镜头成本',
    chartTitleEn: 'Success rate and cost per shot',
    params: [
      p('costPerAttempt', '单次生成成本', 'Cost per attempt', '元/次', 'CNY/attempt', 2, 0, 10000, 0.1),
      p('successPercent', '一次合格率', 'First-pass success rate', '%', '%', 25, 0, 100, 1),
      p('targetShots', '目标有效镜头', 'Target usable shots', '个', 'shots', 100, 0, 10000, 1),
    ],
    results: [
      r('attempts', '期望生成次数', 'Expected attempts', '次', 'attempts', 'number'),
      r('totalCost', '生成总成本', 'Total generation cost', '元', 'CNY', 'money'),
      r('costPerShot', '单个有效镜头成本', 'Cost per usable shot', '元/个', 'CNY/shot', 'money'),
    ],
  },
  {
    id: 'EM42',
    chart: 'bar',
    chartTitleZh: '投流漏斗',
    chartTitleEn: 'Paid acquisition funnel',
    params: [
      p('spend', '广告支出', 'Ad spend', '元', 'CNY', 10000, 0, 100000000, 100),
      p('cpm', 'CPM', 'CPM', '元/千次曝光', 'CNY/1k impressions', 40, 0.1, 10000, 1),
      p('ctrPercent', '点击率 CTR', 'CTR', '%', '%', 3, 0, 100, 0.1),
      p('cvrPercent', '付费转化率 CVR', 'CVR', '%', '%', 2, 0, 100, 0.1),
    ],
    results: [
      r('impressions', '曝光', 'Impressions', '次', 'impressions', 'number'),
      r('clicks', '点击', 'Clicks', '次', 'clicks', 'number'),
      r('paidUsers', '付费用户', 'Paying users', '人', 'users', 'number'),
      r('cac', 'CAC', 'CAC', '元/人', 'CNY/user', 'money'),
    ],
  },
  {
    id: 'EM44',
    chart: 'bar',
    chartTitleZh: '广告收入与贡献',
    chartTitleEn: 'Ad revenue and contribution',
    params: [
      p('impressions', '可结算展示量', 'Settleable impressions', '次', 'impressions', 10000, 0, 100000000, 100),
      p('ecpm', 'eCPM', 'eCPM', '元/千次', 'CNY/1k', 20, 0, 10000, 0.5),
      p('incrementalCost', '增量成本', 'Incremental cost', '元', 'CNY', 150, 0, 10000000, 10),
    ],
    results: [
      r('revenue', '广告收入', 'Ad revenue', '元', 'CNY', 'money'),
      r('contribution', '贡献', 'Contribution', '元', 'CNY', 'money'),
    ],
  },
  {
    id: 'EM49',
    chart: 'bar',
    chartTitleZh: '端到端成本结构',
    chartTitleEn: 'End-to-end cost structure',
    params: [
      p('generationPrice', '单次生成价格', 'Price per generation', '元/次', 'CNY/attempt', 2, 0, 10000, 0.1),
      p('successPercent', '合格率', 'Success rate', '%', '%', 25, 0, 100, 1),
      p('targetShots', '有效镜头需求', 'Usable shots needed', '个', 'shots', 100, 0, 10000, 1),
      p('otherProduction', '其他制作成本', 'Other production cost', '元', 'CNY', 19200, 0, 100000000, 100),
      p('adSpend', '投流费用', 'Paid media spend', '元', 'CNY', 50000, 0, 100000000, 100),
      p('otherVariable', '其他变动成本', 'Other variable cost', '元', 'CNY', 5000, 0, 100000000, 100),
      p('fixed', '固定成本', 'Fixed cost', '元', 'CNY', 10000, 0, 100000000, 100),
      p('confirmedRevenue', '确认收入', 'Recognized revenue', '元', 'CNY', 90000, 0, 100000000, 100),
    ],
    results: [
      r('attempts', '预计生成次数', 'Expected attempts', '次', 'attempts', 'number'),
      r('generationCost', '生成成本', 'Generation cost', '元', 'CNY', 'money'),
      r('productionCost', '制作总成本', 'Total production cost', '元', 'CNY', 'money'),
      r('totalCost', '综合经营成本', 'Total operating cost', '元', 'CNY', 'money'),
      r('operatingResult', '简化经营结果', 'Simplified operating result', '元', 'CNY', 'money'),
    ],
    scenarios: [
      {
        id: 'base',
        labelZh: '底稿基准',
        labelEn: 'Baseline',
        patch: {
          generationPrice: 2,
          successPercent: 25,
          targetShots: 100,
          otherProduction: 19200,
          adSpend: 50000,
          otherVariable: 5000,
          fixed: 10000,
          confirmedRevenue: 90000,
        },
      },
      {
        id: 'price-half',
        labelZh: '生成价格 −50%',
        labelEn: 'Generation price −50%',
        patch: {
          generationPrice: 1,
          successPercent: 25,
          targetShots: 100,
          otherProduction: 19200,
          adSpend: 50000,
          otherVariable: 5000,
          fixed: 10000,
          confirmedRevenue: 90000,
        },
      },
      {
        id: 'success-50',
        labelZh: '合格率 50%',
        labelEn: 'Success rate 50%',
        patch: {
          generationPrice: 2,
          successPercent: 50,
          targetShots: 100,
          otherProduction: 19200,
          adSpend: 50000,
          otherVariable: 5000,
          fixed: 10000,
          confirmedRevenue: 90000,
        },
      },
      {
        id: 'ad-minus-10',
        labelZh: '投流 −10%',
        labelEn: 'Paid media −10%',
        patch: {
          generationPrice: 2,
          successPercent: 25,
          targetShots: 100,
          otherProduction: 19200,
          adSpend: 45000,
          otherVariable: 5000,
          fixed: 10000,
          confirmedRevenue: 90000,
        },
      },
      {
        id: 'combined',
        labelZh: '价格减半 + 投流 −10%',
        labelEn: 'Price halved + paid media −10%',
        patch: {
          generationPrice: 1,
          successPercent: 25,
          targetShots: 100,
          otherProduction: 19200,
          adSpend: 45000,
          otherVariable: 5000,
          fixed: 10000,
          confirmedRevenue: 90000,
        },
      },
    ],
  },
]

export const economicModelConfigById = new Map(ECONOMIC_MODEL_CONFIGS.map((config) => [config.id, config]))
