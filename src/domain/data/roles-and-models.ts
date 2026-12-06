import type { Entity } from '../../core/types'

/**
 * 知识底稿第 19–23 节：产品战略职能、客户生命周期与新增商业模式。
 * 职能不是价格区间；低价产品不等于亏损引流；不同主体可以有多种并行路径。
 */
const role = (
  id: string,
  name: string,
  en: string,
  plain: string,
  pro: string,
  extra: Partial<Entity['profile']> = {},
  anchor = false,
): Entity => ({
  id,
  name,
  en,
  type: 'product_role',
  levelId: undefined,
  clusterId: 'business',
  anchor,
  certainty: 'common_usage',
  source: '知识底稿第 20 节「产品战略职能」；同一产品可承担多种职能',
  plain,
  pro,
  profile: {
    what: extra.what ?? `产品在经营体系中可能承担的一种职能：${name}。`,
    why: extra.why ?? '同一个产品在不同经营逻辑里作用不同，不能只看价格判断。',
    whoPays: extra.whoPays,
    economics: extra.economics,
    risks: extra.risks ?? ['职能判断错误会把该赚钱的产品做成了亏损入口', '同一产品承担过多职能导致定位模糊'],
  },
})

const bm = (
  id: string,
  name: string,
  en: string,
  plain: string,
  pro: string,
  extra: Partial<Entity['profile']> = {},
  anchor = false,
): Entity => ({
  id,
  name,
  en,
  type: 'business_model',
  levelId: undefined,
  clusterId: 'business',
  anchor,
  certainty: 'common_usage',
  source: '知识底稿第 19 节「收费与变现模式库」',
  plain,
  pro,
  profile: {
    what: extra.what ?? `一种收费机制：${name}。`,
    why: extra.why ?? '同一份交付换一种收费方式，客户结构、现金流与利润都会变。',
    whoPays: extra.whoPays,
    pricing: extra.pricing,
    economics: extra.economics,
    businessModel: extra.businessModel,
    risks: extra.risks,
  },
})

const concept = (
  id: string,
  name: string,
  en: string,
  plain: string,
  pro: string,
  clusterId = 'business',
  profile: Partial<Entity['profile']> = {},
): Entity => ({
  id,
  name,
  en,
  type: 'concept',
  levelId: undefined,
  clusterId,
  certainty: 'fact',
  plain,
  pro,
  profile,
})

export const roleAndModelEntities: Entity[] = [
  // ── 产品战略职能（第 20 节） ────────────────────────────
  role(
    'traffic-product',
    '流量产品',
    'Traffic / Awareness Product',
    '先让人知道你。它可能不赚钱，作用是把人引到你的店门口。',
    '以获取注意力为目标的产品或内容，衡量曝光与触达成本；流量本身不等于成交，也不保证后续转化。',
    { whoPays: '通常由商家承担成本（免费或低价）。', economics: '成本项：内容/投放/运营；收益体现在后续转化。', risks: ['流量不等于客户', '吸引来的人群与目标客户错位'] },
    true,
  ),
  role(
    'lead-product',
    '线索产品',
    'Lead Magnet',
    '拿一个小东西换联系方式：模板、清单、体验课。',
    '以获取可合法联系的潜在客户为目标，衡量有效线索与后续质量；注意触达同意与隐私边界。',
    { whoPays: '商家承担成本，用户以注意力/联系方式交换。', economics: '线索成本 = 获取总成本 / 有效线索数。', risks: ['线索质量差', '未经同意触达的合规风险'] },
  ),
  role(
    'qualification-product',
    '筛选产品',
    'Tripwire / Qualification Offer',
    '用一个很便宜但要付钱的东西，把“愿意掏钱的人”筛出来。',
    '以第一次低价付费筛选需求与付费意愿，衡量购买率与付费客户质量；它可以是盈利的，也可以微亏。',
    { whoPays: '潜在客户。', economics: '筛选成本 = 前端让利 + 获客成本；价值在于后端转化质量。', risks: ['筛出的人没有后续需求', '人群被低价吸引而非需求'] },
    true,
  ),
  role('trust-product', '信任产品', 'Trust-building Offer', '先让你相信他真的会做，再谈钱。', '通过试用、示例或真实交付建立可信度，衡量完成体验与后续转化；不等于低价产品。', {
    economics: '投入在交付质量与口碑，回报体现在转化率与复购。',
  }),
  role('core-product', '核心产品', 'Core Offer', '真正解决主要需求的那个东西，公司的价值主张靠它。', '承载主要客户需求与交付能力，衡量续用与产品价值；核心产品不一定是最贵的。', {
    economics: '收入与成本的主体，决定毛利结构。',
  }),
  role('profit-product', '利润产品', 'Profit-generating Offer', '真正把钱赚回来的那一个。', '承担主要盈利任务，衡量毛利、贡献利润与回款；它可能价格不低，也可能靠高频消耗。', {
    economics: '贡献利润 = 收入 − 变动成本；需覆盖固定成本。',
  }),
  role('consumable-product', '消耗产品', 'Consumable', '用得越多买得越多：额度、积分、耗材。', '随使用持续消耗的产品，衡量使用量、单位毛利与上游成本；上游涨价会直接压缩毛利。', {
    economics: '收入 = 单价 × 用量；上游成本与退款决定净贡献。',
  }),
  role('retention-product', '留存产品', 'Retention Offer', '让你一直留下来的理由：更新、资产、便利性。', '通过持续更新、资产沉淀或服务维持使用，衡量留存与流失；留存产品常不直接赚钱，但决定 LTV。', {}),
  role('expansion-product', '增购产品', 'Cross-sell / Upsell Offer', '你已经买了 A，再卖给你 B 或更高级的 A。', '面向已有客户的品类或档位扩展，衡量增购率与增量贡献；增购不是强制捆绑。', {}),
  role(
    'high-ticket-product',
    '高客单产品',
    'High-ticket Offer',
    '几万块的企业方案、定制、陪跑。卖得少，但单价高。',
    '以较高单价交付深度服务或定制，衡量销售周期、交付人力、履约与退款；高客单不等于高利润。',
    { risks: ['销售周期长', '交付人力吃掉毛利', '承诺无法兑现'] },
  ),
  role('ecosystem-product', '生态产品', 'Ecosystem-enabling Product', '自己不一定赚钱，但让插件、合作商和开发者围过来。', '以连接生态参与者为目标的产品，衡量生态参与度与真实交易；生态不会自动带来收入。', {}),

  // ── 客户生命周期与获客（第 21 节） ───────────────────────
  concept('lead', '线索', 'Lead', '对你有兴趣、并且你被允许联系的人。还不是客户。', '表现出兴趣或授权联系的潜在客户；线索需要筛选（预算、需求、决策权、可服务性），未成交前不应计入客户。', 'business', {
    why: '把线索当客户，会高估转化率与收入。',
  }),
  concept('sales-funnel', '销售漏斗', 'Sales Funnel', '从看到你，到最后付钱，中间一层层漏人。', '曝光/访问 → 关注或线索 → 首次成交 → 后续转化；每一步都可流失、可分叉，不能用一个转化率概括全程。', 'business', {
    why: '定位漏在哪一层，才知道该改素材、落地页还是交付。',
  }),
  concept('front-end-offer', '前端产品', 'Front-end Offer', '第一次接触客户的那个产品，门槛低。', '承担首次接触、低门槛成交或试用，可能盈利也可能不盈利；与后端产品是组合关系，不是同义词。', 'business', {}),
  concept('back-end-offer', '后端产品', 'Back-end Offer', '第一次成交之后，再卖给他更深入的东西。', '首次成交后提供的课程、软件、额度、陪跑或企业方案；并非每个业务都有后端，后端也不保证成功。', 'business', {}),
  concept('activation', '激活', 'Activation', '用户第一次真正用上产品核心价值的那一刻。', '首次完成体现核心价值的动作（首次有效镜头、工作流跑通、完成第一课）；与注册、付费不是同一指标。', 'metrics', {}),
  concept('churn', '流失', 'Churn', '客户不用了、不续了、走了。', '在定义周期内失去使用或订阅关系的比例；必须写清周期与流失条件，不同口径不可混算。', 'metrics', {
    relatedConcepts: ['retention-rate', 'repurchase'],
  }),
  concept('cohort', '同群分析', 'Cohort Analysis', '把同一批进来的人放在一起看，而不是看总体平均。', '按获客时期、渠道或行为分组，追踪后续转化、消费与留存，避免被总体平均值和幸存者偏差误导。', 'metrics', {
    why: '总体平均常常掩盖“新客户越来越差”或“某渠道特别差”。',
  }),
  concept('switching-cost', '转换成本', 'Switching Cost', '换工具要迁移资产、重新学习、重新配置，很麻烦。', '用户更换工具或供应商所需付出的迁移、学习与重配成本；Lock-in（锁定）是依赖导致迁移困难，可能带来留存，也可能伤害信任。', 'metrics', {}),

  // ── 新增商业模式（第 19 节） ────────────────────────────
  bm('one-off-sale', '一次性直接销售', 'One-off Sale', '卖一次，钱一次收完：模板、剧本、成片、数字商品。', '单次交易完成交付，收入依赖销量与客单价；需要面对复制、盗版与售后。', {
    pricing: '单件定价、打包价、限时价。',
    economics: '单笔贡献 = 售价 − 变动成本；固定成本靠销量摊薄。',
  }),
  bm('tripwire-offer', '低价成交入口', 'Tripwire Offer', '用很低的价格完成第一次付费，筛出有意愿的人。', '低价本身不必然是亏损：如果售价高于变动成本，它是盈利的筛选工具；是否亏损取决于成本结构。', {
    pricing: '9.9 元、1 元体验课等。',
    economics: '关键看单笔贡献是否为正，以及后端转化质量。',
    risks: ['被误当成“亏损引流”', '人群质量差'],
  }, true),
  bm('seat-based', '席位收费', 'Seat-based Pricing', '按人头收费：5 个人用就付 5 份钱。', '按团队成员、账号或并发席位计价，适合协作型工具；需要处理权限、共享账号与企业采购。', {
    pricing: '每席位/月，常有阶梯折扣。',
    economics: '收入随客户组织规模增长，但受实际使用人数限制。',
  }),
  bm('bundling', '套餐与分层', 'Bundling / Tiered Plans', '把功能和额度打包成几档，让你挑一个。', '按功能、额度与服务档位组合定价，用分层覆盖不同支付意愿；超额用量与供给成本要提前设计。', {
    pricing: '基础/专业/企业三档常见。',
    risks: ['档位设计导致内部蚕食', '超额成本失控'],
  }),
  bm('private-deployment', '企业私有部署', 'Private Deployment', '把系统装到客户自己的机房或云上。', '在客户控制的环境交付系统，收部署费、许可与运维；基础设施由谁承担、如何升级要在合同里写清。', {
    pricing: '项目部署费 + 年度许可/运维。',
    economics: '单项目金额高，但交付与支持人力重。',
    risks: ['环境差异导致交付失败', '版本分裂与维护成本'],
  }),
  bm('sponsorship', '品牌赞助与定制', 'Sponsorship / Branded Content', '品牌出钱买内容、露出或合作权益。', '品牌购买内容制作、曝光或营销合作，按项目或权益结算；效果归因困难，验收标准要事先约定。', {
    whoPays: '品牌方或代理。',
    pricing: '项目费、权益费、效果型费用。',
  }),
  bm('commerce-commission', '电商佣金', 'Affiliate / Commerce Commission', '内容带来成交，按商品销售额抽佣。', '按商品销售或约定行为分佣，受商品质量、退款、归因与平台规则影响；内容方不一定承担库存。', {
    pricing: '成交额比例佣金。',
    risks: ['退款与归因争议', '选品翻车伤害信任'],
  }),
  bm('ecosystem-monetization', '生态变现', 'Ecosystem Monetization', '基础产品免费或低价，靠插件、市场与服务分成赚钱。', '以基础产品连接插件、模型、市场与服务伙伴，从真实交易中分成；需要真实生态交易量，不能靠补贴堆出来。', {
    economics: '收入来自生态交易分成与服务费；平台补贴是成本。',
    risks: ['生态冷启动', '与生态伙伴争利'],
  }),
]
