import type { Entity } from '../../core/types'

/**
 * 知识底稿第 26 节「价值网络与观察者立场」。
 * 价值不是资金的同义词；价值贡献不一定转化为收入，也不一定由贡献者获得回报。
 */
const value = (
  id: string,
  name: string,
  en: string,
  plain: string,
  pro: string,
  extra: Partial<Entity['profile']> = {},
): Entity => ({
  id,
  name,
  en,
  type: 'concept',
  levelId: undefined,
  clusterId: 'value',
  certainty: 'common_usage',
  source: '知识底稿第 26 节价值分析术语',
  plain,
  pro,
  profile: {
    what: `${name}：${plain}`,
    why: pro,
    whoPays: extra.whoPays,
    economics: extra.economics,
    risks: extra.risks,
  },
})

export const valueConceptEntities: Entity[] = [
  value('value-creation', '价值创造', 'Value Creation', '真的让别人得到了有用的东西：一段能看的片、一个好用的工具、一次学会的机会。', '通过劳动、能力与资源产出对他人有用的结果；它发生在收入之前，也不保证一定被市场认可。', {
    economics: '价值创造不一定等于收入；没有需求的价值创造会变成成本。',
  }),
  value('value-proposition', '价值主张', 'Value Proposition', '你凭什么让人选你：更省时间、更好看、更便宜，还是更放心。', '对目标用户为何愿意使用或购买的说明；需要可验证的交付，而不是口号。', {
    risks: ['价值主张与真实交付不一致', '目标用户并不在意你强调的价值'],
  }),
  value('value-delivery', '价值交付', 'Value Delivery', '把价值真正送到用户手上：通过产品、渠道和服务。', '通过产品形态、渠道与服务把价值送达使用者；交付能力决定价值主张能否兑现。', {}),
  value('value-exchange', '价值交换', 'Value Exchange', '双方各取所需：你给内容，我给你钱或注意力。', '各方交换内容、服务、权利、资金、注意力或信息；交换不一定等价，也不一定用货币结算。', {
    economics: '交换的“价格”由合同、供需与议价能力决定。',
  }),
  value('value-capture', '价值捕获', 'Value Capture', '创造出来的价值，你自己到底留下了多少。', '主体通过收入、权益或其他方式保留的价值；创造价值多不代表捕获价值多。', {
    economics: '价值捕获 ≠ 价值创造；渠道、权利与议价能力决定分配。',
  }, ),
  value('value-distribution', '价值分配', 'Value Distribution', '蛋糕在参与者之间怎么切：平台、发行、制作、权利方。', '价值或收益在参与方之间的分配，受市场结构、合同与议价能力影响；分成比例只是其中一环。', {}),
  value('value-consumption', '价值消费', 'Value Consumption', '最终用户获得内容或服务，可能压根不是为了赚钱。', '最终用户获得内容、服务或体验；消费目的可能是娱乐、学习或社交，不能用营利模型解释。', {}),
  value('value-leakage', '价值流失', 'Value Leakage', '返工、无效投放、退款、流程损耗——钱花了，价值没留下。', '投入未能转化为预期价值的损耗；判断标准取决于具体目标，不能一概而论。', {
    economics: '常见来源：返工、无效投放、退款、重复劳动、等待与协调成本。',
  }),
  value('rent-capture', '租金获取', 'Rent Capture', '控制稀缺资源或渠道的人，能拿到超过普通竞争的收益。', '控制稀缺资源、渠道、权利或市场地位带来的超额收益；不是所有平台佣金都属于经济租金，需要证据。', {
    risks: ['把正常服务费误判为租金', '监管与竞争改变租金空间'],
  }),
]
