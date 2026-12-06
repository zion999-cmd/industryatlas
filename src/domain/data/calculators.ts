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
      { key: 'pricePerGen', label: '单次生成价格', unit: '元/条', defaultValue: 2, min: 0, step: 0.1, hint: '模型报价，按生成一条计' },
      { key: 'secondsPerGen', label: '每条时长', unit: '秒', defaultValue: 5, min: 0.1, step: 1 },
      {
        key: 'usableRate',
        label: '可用率（含随机废片）',
        unit: '%',
        defaultValue: 25,
        min: 0.1,
        max: 100,
        step: 1,
        hint: '生成 100 条里能用几条；已包含随机失败与废片',
      },
      {
        key: 'retryCycles',
        label: '改需求/调参后的额外重跑轮次',
        unit: '轮',
        defaultValue: 0,
        min: 0,
        step: 0.1,
        hint: '只统计“换了参数或需求后重新跑一轮”，不含可用率已覆盖的随机失败，避免重复计算',
      },
      { key: 'laborCost', label: '人工筛选与后处理', unit: '元/可用镜头', defaultValue: 0, min: 0, step: 1, hint: '底稿基础案例先按 0 计，实际项目应补上' },
    ],
    outputs: [
      { key: 'effectiveShotCost', label: '有效镜头成本', unit: '元/条', format: 'money' },
      { key: 'attemptsPerUsable', label: '每条可用镜头平均生成次数', unit: '次', format: 'number' },
      { key: 'costPerUsableSecond', label: '可用画面单价', unit: '元/秒', format: 'money' },
      { key: 'wasteRatio', label: '废片占比', unit: '%', format: 'percent' },
      { key: 'costPerMinute', label: '每分钟成片成本', unit: '元/分钟', format: 'money' },
    ],
    compute: (v) => {
      // 口径：可用率已经包含“随机废片/失败”，额外重跑只用于改需求或调参的轮次，
      // 因此平均尝试次数 = (1 / 可用率) × (1 + 额外轮次)，不再另加一次重试。
      const usable = Math.min(Math.max(pct(v.usableRate), 0.001), 1)
      const cycles = 1 + Math.max(v.retryCycles, 0)
      const attemptsPerUsable = cycles / usable
      const costPerUsable = v.pricePerGen * attemptsPerUsable + Math.max(v.laborCost, 0)
      const secondsPerShot = Math.max(v.secondsPerGen, 0.1)
      const costPerSecond = costPerUsable / secondsPerShot
      return {
        effectiveShotCost: costPerUsable,
        attemptsPerUsable,
        costPerUsableSecond: costPerSecond,
        wasteRatio: (1 - usable) * 100,
        costPerMinute: costPerSecond * 60,
      }
    },
    notes: [
      '底稿案例：2 元/次、可用率 25%、无其他成本 → 平均 4 次尝试、8 元/有效镜头；可用率 50% → 2 次、4 元。',
      '可用率与“额外重跑轮次”是两件事：前者是随机废片，后者是改需求/调参，重复计入会高估成本。',
      '人工筛选与后处理默认按 0 展示底稿口径，真实项目应补上这部分成本。',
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
      { key: 'cac', label: '获客成本', unit: '元/单', defaultValue: 30, min: 0, step: 1, hint: '广告花费 / 成交单数；会计入单位贡献' },
      { key: 'deliveryCost', label: '交付成本', unit: '元/单', defaultValue: 0.5, min: 0, step: 0.1 },
      { key: 'paymentFee', label: '支付与渠道费', unit: '%', defaultValue: 1, min: 0, max: 20, step: 0.1 },
      { key: 'refundRate', label: '退款率', unit: '%', defaultValue: 8, min: 0, max: 100, step: 1 },
      { key: 'volume', label: '销量', unit: '单', defaultValue: 500, min: 0, step: 10 },
      { key: 'fixedCost', label: '开发与固定投入', unit: '元', defaultValue: 5000, min: 0, step: 500, hint: '底稿案例：假设开发成本 5,000 元' },
    ],
    outputs: [
      { key: 'unitContribution', label: '单笔贡献利润（含获客）', unit: '元', format: 'money' },
      { key: 'breakEvenSales', label: '实际盈亏平衡销量（含获客）', unit: '单', format: 'breakeven' },
      { key: 'theoreticalBreakEvenSales', label: '理论下限销量（不计获客）', unit: '单', format: 'breakeven' },
      { key: 'monthlyProfit', label: '扣除固定投入后', unit: '元', format: 'money' },
      { key: 'marginRate', label: '单笔贡献率', unit: '%', format: 'percent' },
      { key: 'breakEvenCac', label: '可承受最高获客成本', unit: '元', format: 'money' },
    ],
    compute: (v) => {
      const gross = v.price * (1 - pct(v.refundRate)) * (1 - pct(v.paymentFee))
      const unitNoCac = gross - v.deliveryCost
      const unit = unitNoCac - v.cac
      const fixed = Math.max(v.fixedCost, 0)
      return {
        unitContribution: unit,
        // 实际盈亏平衡必须使用扣除 CAC 后的单位贡献；非正时无法靠销量覆盖
        breakEvenSales: unit > 0 ? fixed / unit : Number.POSITIVE_INFINITY,
        // 单独命名的理论下限，避免与实际平衡销量混用
        theoreticalBreakEvenSales: unitNoCac > 0 ? fixed / unitNoCac : Number.POSITIVE_INFINITY,
        monthlyProfit: unit * Math.max(v.volume, 0) - fixed,
        marginRate: v.price > 0 ? (unit / v.price) * 100 : 0,
        breakEvenCac: unitNoCac,
      }
    },
    notes: [
      '实际盈亏平衡销量 = 固定投入 /（售价 − 退款 − 渠道费 − 交付成本 − 获客成本）；分母 ≤ 0 时销量再大也无法打平。',
      '「理论下限销量」是单独命名的参考值，不计获客成本，不能当作现实中的盈亏平衡。',
      '底稿案例：500 × 9.9 = 4,950 元；开发成本 5,000 元时，不计任何变动成本也需 506 份才能覆盖。',
      '低价不一定等于亏损引流：关键看含获客后的单位贡献是否为正当。',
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
      { key: 'backendPerPayer', label: '后端贡献利润/人', unit: '元', defaultValue: 300, min: 0, step: 10, hint: '底稿案例按每人 300 元贡献利润' },
      { key: 'repeat', label: '平均复购次数', unit: '次', defaultValue: 1, min: 0, step: 0.1 },
      { key: 'frontVolume', label: '前端销售单数', unit: '单', defaultValue: 500, min: 0, step: 10 },
      { key: 'fixedCost', label: '固定投入（开发 + 人工等）', unit: '元', defaultValue: 65000, min: 0, step: 1000, hint: '底稿案例：开发 5,000 + 其他固定 60,000' },
    ],
    outputs: [
      { key: 'frontRevenue', label: '前端流水', unit: '元', format: 'money' },
      { key: 'frontContribution', label: '前端贡献（流水 − 变动成本）', unit: '元', format: 'money' },
      { key: 'backPayers', label: '后端付费客户', unit: '人', format: 'number' },
      { key: 'backProfit', label: '后端贡献利润', unit: '元', format: 'money' },
      { key: 'totalContribution', label: '前端 + 后端合计贡献', unit: '元', format: 'money' },
      { key: 'afterFixed', label: '扣除固定投入后', unit: '元', format: 'money' },
      { key: 'requiredPerPayer', label: '覆盖固定投入所需后端贡献/人', unit: '元', format: 'money' },
      { key: 'requiredConvertRate', label: '打平所需转化率', unit: '%', format: 'percent2' },
    ],
    compute: (v) => {
      const orders = Math.max(v.frontVolume, 0)
      const fixed = Math.max(v.fixedCost, 0)
      const frontRevenue = v.frontPrice * orders
      const frontVariable = (v.frontCac + v.frontDelivery) * orders
      const frontContribution = frontRevenue - frontVariable
      const perPayer = v.backendPerPayer * Math.max(v.repeat, 0)
      const backPayers = pct(v.convertRate) * orders
      const backProfit = backPayers * perPayer
      const total = frontContribution + backProfit
      // 后端需要补上的部分 = 固定投入 − 前端贡献（不是总缺口，避免把已有后端利润重复扣除）
      const neededFromBackend = fixed - frontContribution
      const requiredRate =
        orders > 0 && perPayer > 0 ? ((fixed - frontContribution) / (orders * perPayer)) * 100 : Number.POSITIVE_INFINITY
      return {
        frontRevenue,
        frontContribution,
        backPayers,
        backProfit,
        totalContribution: total,
        afterFixed: total - fixed,
        // 用现有前端贡献与付费人数，摊到每位后端付费客户上的缺口
        requiredPerPayer:
          neededFromBackend <= 0
            ? 0
            : backPayers > 0
              ? neededFromBackend / backPayers
              : Number.POSITIVE_INFINITY,
        requiredConvertRate: requiredRate <= 0 ? 0 : requiredRate,
      }
    },
    notes: [
      '打平转化率 =（固定投入 − 前端贡献）÷（前端单数 × 每人后端贡献）；结果超过 100% 表示按当前结构不可实现。',
      '底稿案例：500 单 × 9.9 = 4,950 元前端流水；5% 转化 → 25 人 × 300 元 = 7,500 元。',
      '固定投入 65,000 元时差额为 4,950 + 7,500 − 65,000 = −52,550 元；需要 200.17 位付费客户，转化率约 40.03%。',
      '按现有 25 位付费客户计算，缺口 60,050 元 → 需 2,402 元/人的后端贡献。',
      '全部为演示假设；后端必须用贡献利润而不是流水参与计算，且前端获客/交付成本不能被忽略。',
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
