import type { CalculatorDef } from '../../core/types'

const pct = (v: number) => v / 100

/**
 * 所有计算器只使用「可替换的假设参数」，不做行业预测。
 * 输出值不四舍五入到营销口径，界面直接显示计算过程。
 */
export const calculators: CalculatorDef[] = [
  {
    id: 'shot-cost',
    name: 'AI 视频有效镜头成本',
    question: '一秒钟「能用的画面」到底花了多少钱？',
    certainty: 'assumption',
    params: [
      { key: 'pricePerGen', label: '单次生成价格', unit: '元/条', defaultValue: 3, min: 0, step: 0.1, hint: '模型报价，按生成一条计' },
      { key: 'secondsPerGen', label: '每条时长', unit: '秒', defaultValue: 5, min: 1, step: 1 },
      { key: 'usableRate', label: '可用率', unit: '%', defaultValue: 20, min: 1, max: 100, step: 1, hint: '生成 100 条里能用几条' },
      { key: 'retry', label: '平均重试次数', unit: '次', defaultValue: 1, min: 0, step: 0.1, hint: '为了这条可用镜头额外重跑几轮' },
      { key: 'laborCost', label: '人工筛选与修图成本', unit: '元/可用镜头', defaultValue: 4, min: 0, step: 1, hint: '人挑片、修补的时间折算' },
    ],
    outputs: [
      { key: 'effectiveShotCost', label: '有效镜头成本', unit: '元/条', format: 'money' },
      { key: 'costPerUsableSecond', label: '可用画面单价', unit: '元/秒', format: 'money' },
      { key: 'wasteRatio', label: '废片占比', unit: '%', format: 'percent' },
      { key: 'costPerMinute', label: '每分钟成片成本', unit: '元/分钟', format: 'money' },
    ],
    compute: (v) => {
      const usable = Math.max(pct(v.usableRate), 0.01)
      const attempts = 1 + Math.max(v.retry, 0)
      const costPerUsable = (v.pricePerGen * attempts) / usable + v.laborCost
      const secondsPerShot = Math.max(v.secondsPerGen, 0.1)
      const costPerSecond = costPerUsable / secondsPerShot
      return {
        effectiveShotCost: costPerUsable,
        costPerUsableSecond: costPerSecond,
        wasteRatio: (1 - usable) * 100,
        costPerMinute: costPerSecond * 60,
      }
    },
    notes: [
      '底稿案例：每次生成 2 元、100 个有效镜头、可用率 25% → 预计 400 次尝试、800 元，平均 8 元/条；可用率 50% 时平均 4 元/条。',
      '低单价的模型常常可用率更低，实际成本反而更高。',
      '人工筛选成本必须计入，否则会低估真实成本。',
      '「废片率 70%–80%」属于待核实参数，只能作为假设调整，不是行业事实。',
    ],
  },
  {
    id: 'toolkit-direct',
    name: '9.9 元商品直接销售',
    question: '只卖 9.9 元工具包，到底赚不赚钱？',
    certainty: 'case_parameter',
    params: [
      { key: 'price', label: '售价', unit: '元', defaultValue: 9.9, min: 0, step: 0.1 },
      { key: 'cac', label: '获客成本', unit: '元/单', defaultValue: 30, min: 0, step: 1, hint: '广告花费 / 成交单数' },
      { key: 'deliveryCost', label: '交付成本', unit: '元/单', defaultValue: 0.5, min: 0, step: 0.1 },
      { key: 'paymentFee', label: '支付与渠道费', unit: '%', defaultValue: 1, min: 0, max: 20, step: 0.1 },
      { key: 'refundRate', label: '退款率', unit: '%', defaultValue: 8, min: 0, max: 100, step: 1 },
      { key: 'volume', label: '月销量', unit: '单', defaultValue: 500, min: 0, step: 10 },
      { key: 'fixedCost', label: '开发与固定投入', unit: '元', defaultValue: 5000, min: 0, step: 500, hint: '底稿案例：假设开发成本 5,000 元' },
    ],
    outputs: [
      { key: 'unitContribution', label: '单笔贡献利润', unit: '元', format: 'money' },
      { key: 'marginRate', label: '单笔利润率', unit: '%', format: 'percent' },
      { key: 'breakEvenSales', label: '覆盖固定投入所需销量', unit: '单', format: 'number' },
      { key: 'monthlyProfit', label: '扣除固定投入后', unit: '元', format: 'money' },
      { key: 'breakEvenCac', label: '可承受最高获客成本', unit: '元', format: 'money' },
    ],
    compute: (v) => {
      const net = v.price * (1 - pct(v.refundRate)) * (1 - pct(v.paymentFee))
      const unit = net - v.deliveryCost - v.cac
      return {
        unitContribution: unit,
        marginRate: v.price > 0 ? (unit / v.price) * 100 : 0,
        // 先用「售价 − 交付成本」覆盖固定投入的销量（不含获客成本时的理论下限）
        breakEvenSales: net - v.deliveryCost > 0 ? Math.ceil(v.fixedCost / (net - v.deliveryCost)) : Number.POSITIVE_INFINITY,
        monthlyProfit: (net - v.deliveryCost) * v.volume - v.fixedCost - v.cac * v.volume,
        breakEvenCac: net - v.deliveryCost,
      }
    },
    notes: [
      '底稿案例：500 份 × 9.9 元 = 4,950 元流水；若开发成本 5,000 元，仅靠这批销量连开发成本都不够。',
      '不考虑任何变动成本时，覆盖 5,000 元需至少 506 份（4,950 元只是偏乐观的理论下限）。',
      '要打平，获客成本必须低于「售价 − 退款 − 渠道费 − 交付成本」；单笔贡献为负时，规模越大亏得越多。',
      '低价不一定等于亏损引流：关键看单笔贡献与后端是否有真实证据。',
    ],
  },
  {
    id: 'frontend-backend',
    name: '前置获客与后端转化',
    question: '前端亏的钱，后端能不能赚回来？',
    certainty: 'case_parameter',
    params: [
      { key: 'frontPrice', label: '前端售价', unit: '元', defaultValue: 9.9, min: 0, step: 0.1 },
      { key: 'frontCac', label: '前端获客成本', unit: '元/单', defaultValue: 0, min: 0, step: 1, hint: '底稿案例先假设无额外变动成本' },
      { key: 'frontDelivery', label: '前端交付成本', unit: '元/单', defaultValue: 0, min: 0, step: 0.1, hint: '底稿案例假设前端无额外变动成本' },
      { key: 'convertRate', label: '后端付费转化率', unit: '%', defaultValue: 5, min: 0, max: 100, step: 0.5, hint: '底稿案例：假设 5%' },
      { key: 'backendArpu', label: '后端客单价', unit: '元', defaultValue: 300, min: 0, step: 10, hint: '底稿案例按「后端贡献利润 300 元/人」理解时，可将毛利率设为 100%' },
      { key: 'backendMargin', label: '后端毛利率', unit: '%', defaultValue: 100, min: 0, max: 100, step: 1 },
      { key: 'repeat', label: '平均复购次数', unit: '次', defaultValue: 1, min: 0.1, step: 0.1 },
      { key: 'frontVolume', label: '前端销售单数', unit: '单', defaultValue: 500, min: 0, step: 10 },
      { key: 'fixedCost', label: '固定投入（开发 + 人工等）', unit: '元', defaultValue: 65000, min: 0, step: 1000, hint: '底稿案例：开发 5,000 + 其他固定 60,000' },
    ],
    outputs: [
      { key: 'frontRevenue', label: '前端流水', unit: '元', format: 'money' },
      { key: 'backProfit', label: '后端贡献利润', unit: '元', format: 'money' },
      { key: 'totalContribution', label: '前端 + 后端合计', unit: '元', format: 'money' },
      { key: 'afterFixed', label: '扣除固定投入后', unit: '元', format: 'money' },
      { key: 'requiredPerPayer', label: '覆盖固定投入所需后端利润/人', unit: '元', format: 'money' },
      { key: 'requiredConvertRate', label: '打平所需转化率', unit: '%', format: 'percent' },
    ],
    compute: (v) => {
      const orders = Math.max(v.frontVolume, 1)
      const frontLossPerOrder = v.frontCac + v.frontDelivery - v.frontPrice
      const frontRevenue = v.frontPrice * orders
      const backProfit = pct(v.convertRate) * v.backendArpu * pct(v.backendMargin) * v.repeat * orders
      const total = frontRevenue - v.frontDelivery * orders - v.frontCac * orders + backProfit
      const backPayers = pct(v.convertRate) * orders
      const denom = v.backendArpu * pct(v.backendMargin) * v.repeat
      return {
        frontRevenue,
        backProfit,
        totalContribution: total,
        afterFixed: total - v.fixedCost,
        // 用后端贡献覆盖固定投入缺口所需的单客后端利润
        requiredPerPayer: backPayers > 0 ? Math.max(v.fixedCost - (frontRevenue - frontLossPerOrder * orders - v.frontPrice * orders), 0) / backPayers : 0,
        requiredConvertRate: denom > 0 ? (Math.max(-frontLossPerOrder, 0) * orders / denom / orders) * 100 : 0,
      }
    },
    notes: [
      '底稿案例：500 单 × 9.9 = 4,950 元前端流水；5% 转化 → 25 人；后端贡献 300 元/人 → 7,500 元。',
      '固定投入 5,000 + 60,000 = 65,000 元时，简化差额为 4,950 + 7,500 − 65,000 = −52,550 元。',
      '若维持 25 位后端付费客户，覆盖固定投入所需平均后端贡献约为 (65,000 − 4,950) / 25 ≈ 2,402 元/人。',
      '这些数字是演示假设，不是真实工资、销量或转化率；后端必须用「贡献利润」而非流水参与计算。',
    ],
  },
  {
    id: 'ad-funnel',
    name: '付费投流转化漏斗',
    question: '花 1 万元投流，能收回多少？',
    certainty: 'assumption',
    params: [
      { key: 'spend', label: '投放预算', unit: '元', defaultValue: 10000, min: 0, step: 500 },
      { key: 'cpm', label: '千次曝光成本', unit: '元/千次', defaultValue: 40, min: 1, step: 1 },
      { key: 'ctr', label: '点击率', unit: '%', defaultValue: 3, min: 0.1, max: 100, step: 0.1 },
      { key: 'cvr', label: '付费转化率', unit: '%', defaultValue: 2, min: 0, max: 100, step: 0.1, hint: '点击后实际付费的比例' },
      { key: 'arppu', label: '付费用户客单价', unit: '元', defaultValue: 120, min: 0, step: 5 },
      { key: 'refund', label: '退款与渠道损耗', unit: '%', defaultValue: 10, min: 0, max: 100, step: 1 },
    ],
    outputs: [
      { key: 'impressions', label: '曝光量', unit: '次', format: 'number' },
      { key: 'clicks', label: '点击量', unit: '次', format: 'number' },
      { key: 'payers', label: '付费用户', unit: '人', format: 'number' },
      { key: 'revenue', label: '回收收入（净）', unit: '元', format: 'money' },
      { key: 'cac', label: '单个付费用户成本', unit: '元', format: 'money' },
      { key: 'roas', label: 'ROAS', unit: '倍', format: 'ratio' },
      { key: 'profit', label: '毛利（未计内容成本）', unit: '元', format: 'money' },
    ],
    compute: (v) => {
      const impressions = (v.spend / Math.max(v.cpm, 0.1)) * 1000
      const clicks = impressions * pct(v.ctr)
      const payers = clicks * pct(v.cvr)
      const revenue = payers * v.arppu * (1 - pct(v.refund))
      return {
        impressions,
        clicks,
        payers,
        revenue,
        cac: payers > 0 ? v.spend / payers : 0,
        roas: v.spend > 0 ? revenue / v.spend : 0,
        profit: revenue - v.spend,
      }
    },
    notes: [
      'ROAS 只对比收入与广告费，不含内容制作成本，别当成净利润。',
      '点击率与转化率的小幅变化会被乘法放大，测试素材比加预算更重要。',
      '付费用户成本（CAC）必须与 LTV 比较，而不是与客单价比较。',
    ],
  },
  {
    id: 'local-vs-global',
    name: '单点贡献与全局利润',
    question: '每个单子都赚钱，为什么整体还是亏？',
    certainty: 'assumption',
    params: [
      { key: 'perOrderProfit', label: '单笔贡献利润', unit: '元', defaultValue: 30, min: -1000, step: 1 },
      { key: 'orders', label: '月订单数', unit: '单', defaultValue: 60, min: 0, step: 5 },
      { key: 'frontLoss', label: '每单前端补贴', unit: '元', defaultValue: 25, min: 0, step: 1 },
      { key: 'attachRate', label: '后端附加率', unit: '%', defaultValue: 15, min: 0, max: 100, step: 1 },
      { key: 'backendProfit', label: '后端单客毛利', unit: '元', defaultValue: 400, min: 0, step: 10 },
      { key: 'fixedCost', label: '月度固定成本', unit: '元', defaultValue: 60000, min: 0, step: 1000, hint: '工资、房租、订阅' },
    ],
    outputs: [
      { key: 'frontContribution', label: '前端贡献', unit: '元', format: 'money' },
      { key: 'backContribution', label: '后端贡献', unit: '元', format: 'money' },
      { key: 'totalContribution', label: '合计贡献', unit: '元', format: 'money' },
      { key: 'netProfit', label: '净利润', unit: '元', format: 'money' },
      { key: 'gap', label: '覆盖固定成本还差', unit: '元', format: 'money' },
    ],
    compute: (v) => {
      const front = (v.perOrderProfit - v.frontLoss) * v.orders
      const back = pct(v.attachRate) * v.backendProfit * v.orders
      const total = front + back
      const net = total - v.fixedCost
      return {
        frontContribution: front,
        backContribution: back,
        totalContribution: total,
        netProfit: net,
        gap: Math.max(v.fixedCost - total, 0),
      }
    },
    notes: [
      '单笔赚钱只是「局部最优」，固定成本决定整体能不能活。',
      '底稿案例：固定投入 10,000 元、每单贡献 60 元 → 需要至少 167 单；只卖 50 单，贡献仅 3,000 元。',
      '若再新增每单 70 元获客成本，单位贡献变成 −10 元，放量只会亏得更多。',
      '判断决策好坏，要看合计贡献与净利润，而不是某一单的漂亮数字。',
    ],
  },
]
