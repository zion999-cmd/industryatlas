import type { Entity } from '../../core/types'

/**
 * 知识底稿第 11 节资产体系、第 25 节三个闭环、第 12 节补充变现形态、
 * 第 34 节能力延伸路径。
 */
const asset = (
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
  type: 'asset',
  levelId: 'L3',
  clusterId: 'production',
  certainty: 'common_usage',
  source: '知识底稿第 11 节「贯穿生命周期的资产体系」',
  plain,
  pro,
  profile: {
    what: extra.what ?? `${name}：可以复用或授权的生产成果。`,
    why: extra.why ?? '资产决定下一部片子的成本起点，也决定团队能不能积累。',
    whoProduces: extra.whoProduces ?? '编剧、美术、导演、制片与制作团队。',
    whoUses: extra.whoUses ?? '后续项目的制作与生成环节。',
    whoPays: extra.whoPays ?? '通常由项目内部承担，也可能单独授权。',
    pricing: extra.pricing,
    economics: extra.economics,
    risks: extra.risks ?? ['版本过期', '权利信息缺失', '无法检索导致重复生产'],
  },
})

export const assetLoopEntities: Entity[] = [
  asset('story-bible', '故事设定库 Story Bible', 'Story Bible', '整部剧的世界观、时间线、人物关系和前情，都记在这里。', '剧本层面的结构资产：世界观、时间线、人物关系、情节约束与已发生剧情，用于连载一致性与续集开发。', {
    risks: ['设定冲突', '设定过期', '权利归属不清'],
  }),
  asset('character-bible', '人物设定库 Character Bible', 'Character Bible', '同一个角色的脸、声音、性格、服装，跨镜头跨集都要对得上。', '角色资产：外貌、年龄、服装、姿态、声音、性格、经历、关系与参考图，是 AI 一致性的锚点。', {
    pricing: '定制设计费、角色包销售、授权使用；企业项目内按工时计入。',
    economics: '制作与权利清理前置，复用价值取决于一致性与授权范围。',
    risks: ['身份漂移', '第三方肖像权', '训练与参考素材许可'],
  }),
  asset('style-bible', '风格设定库 Style Bible', 'Style Bible', '色板、光线、镜头语言、材质——整部片子的“视觉宪法”。', '风格资产：色板、光线、镜头风格、材质、构图、画幅、参考与禁忌，用于统一跨批次生成结果。', {
    pricing: '单件风格包、素材包订阅、定制设计。',
    economics: '制作前置、复用摊薄；风格适配与授权范围决定真实价值。',
    risks: ['风格漂移', '参考素材未授权'],
  }),
  asset('shot-asset', '镜头资产 Shot Asset', 'Shot Asset', '每个镜头的编号、提示词、参数、候选与入选片段。', '镜头级资产：分镜、提示词、种子/参数、参考、候选与入选片段；便于重现、替换与跨集复用。', {
    risks: ['模型版本变化导致无法重现', '错误复用'],
  }),
  asset('audio-asset', '音频资产', 'Audio Asset', '音色、台词、音效、音乐、混音轨。', '音频资产：合法音色参考、台词轨、音效、音乐与混音版本，用于角色一致、多语种与本地化。', {
    risks: ['声音权益', '音乐授权', '音轨质量'],
  }),
  asset('rights-record', '权利与许可记录', 'Rights & License Record', '谁能用、用到什么范围、到什么时候——都要有记录。', '权利资产：原创权利、改编权、传播权、发行权、商业许可及期限/地域/渠道约定，是合法使用与分账的依据。', {
    risks: ['许可不可转让', '权利链缺失', '授权过期仍在用'],
  }),
  asset('operating-data', '经营数据资产', 'Operating Data Asset', '单位成本、可用率、转化、复购、结算——真实经营数据。', '经营数据：成本、可用率、归因、转化、复购与结算记录，用于决策与核算；受数据权利与隐私约束。', {
    risks: ['样本偏差', '隐私与数据权利'],
  }),
  asset('channel-relationship', '渠道与客户关系', 'Channel & Customer Relationship', '客户名单、社群、平台合作——不是文件，但是真资产。', '渠道与客户关系资产：合法触达关系、社群、平台合作与发行渠道；不等于可以随意交易个人数据。', {
    risks: ['平台依赖', '客户流失', '数据使用边界'],
  }),

  // ── 三个闭环（第 25 节） ─────────────────────────────────
  {
    id: 'content-loop',
    name: '内容闭环',
    en: 'Content Loop',
    type: 'concept',
    levelId: undefined,
    clusterId: 'value',
    certainty: 'common_usage',
    source: '知识底稿第 25 节：三个典型闭环',
    plain: '观众反馈 → 选题 → 生产 → 上架 → 观看 → 下一轮选题。',
    pro: '内容侧的信息闭环：市场反馈回到选题与制作决策，形成下一轮内容。闭环速度与信号质量决定试错效率。',
    profile: {
      what: '内容生产与观众反馈之间的循环。',
      why: '没有闭环，每一部都像第一次做。',
      whoUses: '制片、编剧、平台运营。',
      economics: '闭环越快，单位试错成本越低；但错误的归因会放大偏差。',
    },
  },
  {
    id: 'tech-loop',
    name: '技术闭环',
    en: 'Technology Loop',
    type: 'concept',
    levelId: undefined,
    clusterId: 'value',
    certainty: 'common_usage',
    source: '知识底稿第 25 节：三个典型闭环',
    plain: '模型与工具 → 生成 → 质检与成本数据 → 改提示词、换模型、优工作流 → 下一轮生成。',
    pro: '技术侧的信息闭环：把可用率、失败原因与成本回灌到提示词、模型选择与工作流，是持续降本的主要机制。',
    profile: {
      what: '生成能力与生产数据之间的循环。',
      why: '不记录失败原因，返工会重复发生。',
      whoUses: '工作流开发者、技术负责人、质检。',
      economics: '每次迭代应降低有效镜头成本或提高可用率，否则只是忙。',
    },
  },
  {
    id: 'business-loop',
    name: '商业闭环',
    en: 'Business Loop',
    type: 'concept',
    levelId: undefined,
    clusterId: 'value',
    certainty: 'common_usage',
    source: '知识底稿第 25 节：三个典型闭环',
    plain: '产品与获客 → 首次成交 → 交付使用 → 留存与复购 → 实际利润与回款 → 下一轮投入。',
    pro: '经营侧的信息闭环：把成交、交付、留存、贡献利润与回款串起来；缺少任何一环，收入都可能不成立。',
    profile: {
      what: '从获客到回款的经营循环。',
      why: '完成一个环节不等于完成商业闭环。',
      whoUses: '经营者、出品方、工具商与投资人。',
      economics: '闭环成立的最低条件：贡献利润为正且能回款。',
      risks: ['把流水当利润', '忽略回款'],
    },
  },

  // ── 第 12 节补充：单集解锁与 CPA 推广 ────────────────────
  {
    id: 'single-episode-unlock',
    name: '单集解锁 / 内购',
    en: 'Episode Unlock / IAP',
    type: 'money',
    levelId: 'L4',
    clusterId: 'money',
    certainty: 'common_usage',
    source: '知识底稿第 12 节：内购 / 单集解锁',
    plain: '花 1 元看下一集。短剧最常见的收钱动作。',
    pro: '按单集、整部或付费权益销售内容，经应用商店或平台支付渠道完成；渠道费、退款与分成按协议执行。',
    profile: {
      what: '观众为解锁内容支付的小额交易。',
      why: '情绪高点即时付费，转化路径最短。',
      whoPays: '付费观众。',
      pricing: '单集、整部打包、限时优惠。',
      economics: '收入 = 付费人数 × 客单价；渠道与退款会削减实收。',
      risks: ['渠道抽成', '未成年人误充', '退款争议'],
    },
  },
  {
    id: 'cpa-promotion',
    name: 'CPA 推广',
    en: 'CPA Promotion',
    type: 'channel',
    levelId: 'L4',
    clusterId: 'distribution',
    certainty: 'common_usage',
    source: '知识底稿第 12 / 19 节：按合同定义的动作结算',
    plain: '按“有效注册/付费”这类动作付钱，而不是按曝光。',
    pro: '以合同定义的行为结果结算推广费用；动作定义、作弊识别与后续质量决定实际成本，CPA 不保证客户长期价值。',
    profile: {
      what: '按行为结果计费的推广方式。',
      why: '比按曝光更接近结果，但平台会为风险加价。',
      whoPays: '获客方（内容方、工具方、品牌）。',
      pricing: '按有效动作出价。',
      economics: '实际获客成本可能远高于 CPA 单价，因为后续留存与付费未必成立。',
      risks: ['无效流量与作弊', '动作定义争议'],
    },
  },

  // ── 第 34 节：能力延伸路径（以案例承载） ─────────────────
  {
    id: 'case-extension-paths',
    name: '工作流能力可以延伸到哪些业务',
    en: 'Extension Paths for Workflow Capability',
    type: 'case',
    levelId: undefined,
    clusterId: 'business',
    certainty: 'assumption',
    source: '知识底稿第 34 节：以工作流工具供应商为例的延伸路径',
    plain: '工作流做得好，不一定只能卖工作流文件。可以卖软件、做定制、做培训、接承制，甚至自己做内容。',
    pro: '可复用能力相同的团队，可能走向多条不同业务：卖文件、卖 SaaS、企业定制与私有部署、模型服务代理、培训陪跑、承制代制作、自制内容发行、素材资产许可。每条路径的客户、能力缺口、收入与风险都不同，没有默认最优。',
    profile: {
      what: '同一套能力可以连接的多种业务路径。',
      why: '帮助观察者理解“能力延伸”需要新增什么，而不是假设延伸必然赚钱。',
      whoProduces: '工作流工具供应商、技术型工作室。',
      whoPays: '不同路径对应不同买方（企业、学员、品牌、平台、观众）。',
      pricing: '文件买断、订阅、部署费、课时费、承制费、分成或授权费。',
      economics: '所有数字必须先验证需求与交付成本，不能把某条路径预设为最赚钱。',
      risks: ['低估新增能力缺口', '把已有能力当成全部所需', '多点开花导致交付失控'],
      relatedConcepts: [
        'workflow-file',
        'saas',
        'private-deployment',
        'knowledge-paywall',
        'contract-production',
        'ip-license',
        'asset-market',
        'capability-gap',
      ],
    },
  },
]
