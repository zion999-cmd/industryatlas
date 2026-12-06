import type { Entity } from '../../core/types'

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
  source: '商业模式为通行分类，具体条款与比例因交易而异',
  plain,
  pro,
  profile: {
    what: extra.what ?? `一种收钱方式：${name}。`,
    why: extra.why ?? '同样的产品，换一种收钱方式，客户结构、现金流与利润都会变。',
    whoPays: extra.whoPays ?? '使用产品的客户。',
    pricing: extra.pricing,
    economics: extra.economics,
    businessModel: extra.businessModel,
    risks: extra.risks ?? ['定价与成本不匹配', '客户结构单薄', '被竞品用更激进的价格替代'],
  },
})

export const businessEntities: Entity[] = [
  bm('subscription', '订阅制', 'Subscription', '按月付钱，一直用。收入稳定，但客户随时可以走。', '以时间周期收费，收入可预测、可做长期投入；关键是续费率与流失原因，而不是首月销量。', {
    pricing: '月/季/年费，常配阶梯与年付折扣。',
    economics: '毛利高、现金流前置；流失率决定 LTV。',
  }, true),
  bm('usage-based', '按量收费', 'Usage-based Pricing', '用多少付多少，比如生成 100 条视频就付 100 条的钱。', '按调用量、生成量或时长计费，收入随客户用量波动；好处是门槛低，坏处是收入不可预测、客户会主动优化用量。', {
    pricing: '按 token、张数、秒数、分钟数。',
    economics: '单价 × 用量；若上游模型按同样规则计费，中间毛利容易被压缩。',
    risks: ['客户用量越大越会压价', '成本上涨无法及时传导'],
  }, true),
  bm('token-credits', 'Token 与生成积分', 'Tokens & Credits', '先充钱换成“点”，用一次扣一点。看不到单价，付费痛感低。', '预充值积分体系，把现金前置、把价格抽象化；积分可设置过期与赠送，用于提高复购与降低价格敏感。', {
    pricing: '充值包 + 赠送额度 + 会员加成。',
    economics: '预收现金改善现金流，但形成“未履约负债”，需按消耗确认收入。',
    risks: ['积分定价不透明引发投诉', '退款与过期争议'],
  }, true),
  bm('software-license', '软件授权', 'Software License', '一次性买断或按年买授权，软件装在自己电脑上。', '以许可证形式出售使用权，收入前置、交付一次；需要应对盗版与后续升级维护。', {
    pricing: '买断 + 升级费，或年订阅授权。',
    risks: ['盗版', '客户不再为升级付费'],
  }),
  bm('knowledge-paywall', '知识付费', 'Knowledge Paywall', '把方法、经验、案例做成课程或文档卖钱。', '内容型数字商品，边际成本低、毛利高；价值取决于信息差与可执行性，口碑与退款率是关键风险。', {
    pricing: '单课、训练营、会员、社群。',
    economics: '毛利高，但获客成本与信任建设是主要支出。',
    risks: ['内容同质化', '虚假宣传与退费'],
  }, true),
  bm('loss-leader', '低价获客', 'Loss Leader', '用一个很便宜甚至亏本的产品把人引来，再卖贵的东西。', '以前端产品亏本或微利换取客户名单与信任，靠后端高毛利产品回收；成败取决于转化率与后端客单价。', {
    pricing: '9.9 元工具包、1 元体验课、免费工具。',
    economics: '前端每单亏损 = 成本 — 售价；需要后端 LTV 覆盖 CAC。',
    risks: ['后端转化不足导致纯亏', '低价吸引来只薅羊毛的人群'],
  }, true),
  bm('freemium', '免费增值', 'Freemium', '免费用基础功能，想用高级的就付钱。', '以免费层获客、用限制（额度、水印、速度、商用权）驱动升级；免费用户的成本必须被少数付费用户覆盖。', {
    pricing: '免费额度 + 付费档位。',
    economics: '免费用户算力成本是真实支出，转化率通常个位数。',
    risks: ['免费用户成本失控', '限制设计引发反感'],
  }, true),
  bm('razor-blade', '剃刀与刀片', 'Razor & Blades', '机器卖得便宜，靠耗材赚钱。在 AI 里就是“工具便宜，算力贵”。', '以低价或免费的硬件/软件锁定用户，再通过持续消耗（token、积分、素材包）获利；利润中心在后端消耗。', {
    pricing: '工具低价 + 用量加价。',
    economics: '前端毛利低甚至为负，后端消耗毛利决定整体利润。',
    risks: ['用户转向更便宜的算力', '消耗定价过高导致流失'],
  }, true),
  bm('cross-sell', '交叉销售', 'Cross-sell', '买了 A 的人，顺便卖给他 B。', '向已有客户销售相关品类（工具→课程→代运营），利用已有信任降低获客成本。', {
    economics: '追加销售成本低，是提升客单价最便宜的方式。',
  }),
  bm('upsell', '向上销售', 'Upsell', '从 9.9 卖到 999，再卖到 9999。', '在客户成长路径上提供更高价位的产品（更高级课程、陪跑、企业版），用同一批客户反复变现。', {
    pricing: '价值阶梯：体验 → 系统 → 深度服务。',
    economics: '高价位产品毛利高，但交付依赖人力。',
  }, true),
  bm('value-ladder', '价值阶梯', 'Value Ladder', '把产品排成台阶：先便宜，再中价，最后高价。每一步都解决上一层的下一个问题。', '按客户成熟度设计产品序列，使获客、转化、复购串成一条路径；9.9 → 加群 → 课程 → 软件 → 陪跑是典型五级阶梯。', {
    economics: '前两级用于筛选与建立信任，后三级贡献利润。',
    risks: ['台阶断裂（买完低价没东西可卖）', '跳级导致信任崩塌'],
  }, true),
  bm('agency-distribution', '代理分销', 'Agency & Distribution', '让别人帮你卖，卖出去了分他钱。', '通过代理、分销商、达人扩大销售覆盖，以佣金换渠道；需要管理价格体系与渠道冲突。', {
    pricing: '佣金比例、代理价、白标加价。',
    risks: ['渠道乱价', '代理承诺过度', '品牌失控'],
  }),
  bm('oem', 'OEM 贴牌', 'OEM', '你生产，贴别人的牌子卖。', '按客户品牌交付产品或产能，赚制造/技术费；不需要建品牌，但议价能力弱。', {
    pricing: '按项目/按量结算。',
    risks: ['客户集中', '被替代', '毛利被压'],
  }),
  bm('white-label', '白标', 'White Label', '产品不带自己名字，客户贴上自己的品牌对外卖。', '把系统或内容授权给渠道方贴牌运营，收授权费 + 分成；适合有技术无渠道的团队。', {
    pricing: '授权费 + 流水分成。',
    risks: ['合规责任不清', '客户自建替代'],
  }),
  bm('contract-production', '承制', 'Contract Production', '接甲方的活，按项目收制作费。', '按项目交付成片，收入固定、风险主要在验收与回款；利润来自效率而非爆款。', {
    pricing: '按集/按项目，常分期付款。',
    economics: '毛利有限，靠周转；垫资会放大现金流风险。',
  }, true),
  bm('outsourcing', '外包', 'Outsourcing', '把某个环节包给更便宜的人做。', '按环节外包（分镜、生成、剪辑、配音），降低固定人力；质量一致性与沟通成本是主要问题。', {}),
  bm('ip-license', '版权授权', 'IP Licensing', '把角色、故事、成片的使用权卖给别人。', '按授权范围与期限收费，资产可反复售卖；权利边界与侵权监控是关键。', {
    pricing: '保底 + 分成、区域/期限授权。',
    economics: '边际成本近零，是资产型收入。',
  }, true),
  bm('platform-commission', '平台佣金', 'Platform Commission', '平台从每笔交易里抽一道。', '作为交易场所按流水抽成，收入随平台 GMV 增长；需要平衡抽成率与生态活跃度。', {
    pricing: '流水比例、技术服务费。',
  }, true),
  bm('ad-model', '广告模式', 'Advertising', '内容免费看，广告主付钱。平台把观众的注意力卖给广告主。', '以内容吸引注意力，把注意力按 eCPM 卖给广告主；对内容方而言是最不依赖用户付费的变现方式。', {
    whoPays: '广告主。',
    pricing: 'CPM/eCPM/CPC/CPA。',
  }, true),
  bm('iap', '应用内购买 IAP', 'In-App Purchase', '在 App 里买内容或道具。平台会抽成。', '通过应用商店内购完成支付，商店抽取渠道分成（比例以商店规则为准）；转化路径短但渠道成本高。', {
    pricing: '单集解锁、礼包、会员。',
    risks: ['渠道抽成', '退款与申诉'],
  }),
  bm('iaa', '广告变现 IAA', 'In-App Advertising', '靠广告赚钱，不靠用户付费。', '以广告库存变现的免费内容模式，收入与用户规模、时长、eCPM 挂钩；对内容的“上瘾度”要求更高。', {
    pricing: 'eCPM 结算。',
  }),
  bm('hybrid-monetization', '混合变现', 'Hybrid Monetization', '既收会员费，也放广告，还卖单集。', '组合 IAP/IAA/订阅，最大化不同用户群的付费意愿；复杂度上升，需要在体验与收入间平衡。', {}),
  bm('cps-model', 'CPS 分成', 'Cost Per Sale', '按成交付佣金，不成交不花钱。', '以成交结果结算的推广方式，适合现金流紧张的团队；风险低但流量质量与归因透明度是核心。', {
    pricing: '流水佣金比例。',
  }),
  bm('cpa-model', 'CPA 获客', 'Cost Per Action', '按有效注册/付费等动作付费。', '按转化动作结算的买量方式，比 CPM 更接近结果，但平台会为风险加价。', {
    pricing: '按有效动作出价。',
  }),
  bm('joint-investment', '联合投资', 'Joint Investment', '几方一起出钱拍，赚了一起分，亏了一起担。', '多方按比例出资共享收益权，分摊制作与投流风险；需要明确决策权与退出机制。', {
    risks: ['决策僵局', '亏损分担争议'],
  }, true),
  bm('cross-subsidy', '交叉补贴', 'Cross Subsidy', '用赚钱的业务补贴不赚钱的业务，把用户留住。', '用一个产品线的利润补贴另一个（如免费工具补贴付费服务），以整体利润为目标而非单点利润。', {
    economics: '单看某产品亏损不代表整体失败，关键看全局贡献利润。',
  }, true),
  bm('multi-sided-market', '多边市场', 'Multi-sided Market', '一边拉内容方，一边拉观众，中间还能卖广告。两头都要养。', '平台同时服务内容方、观众与广告主，收入来自多边；核心是网络效应与补贴方向的取舍。', {}, true),
]
