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
      '低单价的模型常常可用率更低，实际成本反而更高。',
      '人工筛选成本必须计入，否则会低估真实成本。',
      '把重试次数从 2 降到 1.2，往往比换便宜模型更有效。',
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
      { key: 'volume', label: '月销量', unit: '单', defaultValue: 100, min: 0, step: 10 },
    ],
    outputs: [
      { key: 'unitContribution', label: '单笔贡献利润', unit: '元', format: 'money' },
      { key: 'marginRate', label: '单笔利润率', unit: '%', format: 'percent' },
      { key: 'monthlyProfit', label: '月利润', unit: '元', format: 'money' },
      { key: 'breakEvenCac', label: '可承受最高获客成本', unit: '元', format: 'money' },
    ],
    compute: (v) => {
      const net = v.price * (1 - pct(v.refundRate)) * (1 - pct(v.paymentFee))
      const unit = net - v.deliveryCost - v.cac
      return {
        unitContribution: unit,
        marginRate: v.price > 0 ? (unit / v.price) * 100 : 0,
        monthlyProfit: unit * v.volume,
        breakEvenCac: net - v.deliveryCost,
      }
    },
    notes: [
      '如果单笔贡献为负，卖得越多亏得越多——规模不是解药。',
      '要打平，获客成本必须低于「售价 − 退款 − 渠道费 − 交付成本」。',
      '这就是为什么 9.9 元产品通常只是入口，而不是生意本身。',
    ],
  },
  {
    id: 'frontend-backend',
    name: '前置获客与后端转化',
    question: '前端亏的钱，后端能不能赚回来？',
    certainty: 'case_parameter',
    params: [
      { key: 'frontPrice', label: '前端售价', unit: '元', defaultValue: 9.9, min: 0, step: 0.1 },
      { key: 'frontCac', label: '前端获客成本', unit: '元/单', defaultValue: 35, min: 0, step: 1 },
      { key: 'frontDelivery', label: '前端交付成本', unit: '元/单', defaultValue: 0.5, min: 0, step: 0.1 },
      { key: 'convertRate', label: '后端付费转化率', unit: '%', defaultValue: 8, min: 0, max: 100, step: 0.5 },
      { key: 'backendArpu', label: '后端客单价', unit: '元', defaultValue: 900, min: 0, step: 10, hint: '课程 + 软件 + 陪跑合计' },
      { key: 'backendMargin', label: '后端毛利率', unit: '%', defaultValue: 60, min: 0, max: 100, step: 1 },
      { key: 'repeat', label: '平均复购次数', unit: '次', defaultValue: 1.4, min: 0.1, step: 0.1 },
    ],
    outputs: [
      { key: 'frontLossPerOrder', label: '前端每单亏损', unit: '元', format: 'money' },
      { key: 'per100Front', label: '每 100 单前端合计', unit: '元', format: 'money' },
      { key: 'per100Back', label: '每 100 单后端毛利', unit: '元', format: 'money' },
      { key: 'per100Total', label: '每 100 单合计利润', unit: '元', format: 'money' },
      { key: 'ltv', label: '单客户总毛利（LTV）', unit: '元', format: 'money' },
      { key: 'requiredConvertRate', label: '打平所需转化率', unit: '%', format: 'percent' },
    ],
    compute: (v) => {
      const frontLoss = v.frontCac + v.frontDelivery - v.frontPrice
      const backPerCustomer = pct(v.convertRate) * v.backendArpu * pct(v.backendMargin) * v.repeat
      const totalPerCustomer = backPerCustomer - frontLoss
      const denom = v.backendArpu * pct(v.backendMargin) * v.repeat
      return {
        frontLossPerOrder: -frontLoss,
        per100Front: -frontLoss * 100,
        per100Back: backPerCustomer * 100,
        per100Total: totalPerCustomer * 100,
        ltv: v.frontPrice + backPerCustomer,
        requiredConvertRate: denom > 0 ? (frontLoss / denom) * 100 : 0,
      }
    },
    notes: [
      '前端亏损是「买名单」的成本，不是失败；但必须被后端覆盖。',
      '转化率是最敏感的参数：从 8% 掉到 4%，整条链路可能直接转负。',
      '后端毛利率低于 50% 时，这类结构很难成立。',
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
      '订单数上不去时，固定成本会把正贡献利润吃穿。',
      '判断决策好坏，要看合计贡献与净利润，而不是某一单的漂亮数字。',
    ],
  },
]
