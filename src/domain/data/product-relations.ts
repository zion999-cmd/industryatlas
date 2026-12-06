import type { Relation } from '../../core/types'

/**
 * P0002 商品关系：商品 → 供给方 / 交易市场 / 计价方式，
 * 以及三类被严格区分的依赖语义：
 * - requires：必要条件，缺少就无法交付（depends_on）
 * - optional：可选实现之一，可以换技术或人工（enables，不是唯一依赖）
 * - risks：许可、合规或权益约束（风险 → 商品，governs）
 * 不把「可选技术」写成「缺失则无法交付」，也不把整机供应与芯片供应混为一谈。
 */
interface Row {
  id: string
  name: string
  producer: string
  /** 供给方式：整机/集成等用 supplies，直接生产用 produces（默认） */
  producerKind?: 'produces' | 'supplies'
  market: string
  pricedBy: string
  requires?: string[]
  optional?: string[]
  risks?: string[]
  note: string
}

const rows: Row[] = [
  { id: 'prompt-pack', name: '提示词包', producer: 'prompt-vendor', market: 'prompt-knowledge-market', pricedBy: 'one-off-sale', requires: ['prompt'], note: '提示词生产商把整理好的模板按份卖出，买的是省下来的试错时间。' },
  { id: 'p02-vertical-prompt-spec', name: '垂直提示词规范', producer: 'prompt-vendor', market: 'prompt-knowledge-market', pricedBy: 'knowledge-paywall', requires: ['prompt'], optional: ['reference-control'], note: '针对特定模型与镜头的规范，定价高于通用合集，卖的是可复现性。' },
  { id: 'sop-document', name: 'SOP 资料包', producer: 'workflow-vendor', market: 'prompt-knowledge-market', pricedBy: 'one-off-sale', optional: ['workflow'], note: '把踩坑经验写成可执行步骤，买的是流程确定性，不是自动化。' },
  { id: 'p04-industry-info-pack', name: '行业资料包', producer: 'course-seller', market: 'prompt-knowledge-market', pricedBy: 'one-off-sale', note: '整理公开流程与名词，卖的是检索时间，不含渠道特权。' },
  { id: 'p05-case-source-pack', name: '实战案例源文件', producer: 'course-seller', market: 'asset-market', pricedBy: 'knowledge-paywall', optional: ['story-bible', 'shot-asset'], note: '卖真实项目文件用于学习，示例不等于授权再发行。' },
  { id: 'p06-book', name: '专业图书', producer: 'course-seller', market: 'prompt-knowledge-market', pricedBy: 'one-off-sale', note: '出版社按版税结算，读者买的是系统结构而不是软件能力。' },
  { id: 'p07-recorded-course', name: '录播课程', producer: 'course-seller', market: 'prompt-knowledge-market', pricedBy: 'knowledge-paywall', note: '讲师交付可重复观看的课程，边际成本低但获客与退款是真的。' },
  { id: 'p08-live-bootcamp', name: '直播训练营', producer: 'course-seller', market: 'prompt-knowledge-market', pricedBy: 'knowledge-paywall', note: '卖的是老师与助教的实时工时，班容量决定单位经济。' },
  { id: 'p09-offline-training', name: '线下集训', producer: 'course-seller', market: 'prompt-knowledge-market', pricedBy: 'knowledge-paywall', note: '场地、设备与差旅前置，满班率决定盈亏，高客单不等于高利润。' },
  { id: 'p10-coaching', name: '一对一陪跑', producer: 'coaching-service', market: 'prompt-knowledge-market', pricedBy: 'money-service-fee', note: '按专家工时收费，解决具体问题，不承诺必然结果。' },
  { id: 'p11-membership-community', name: '付费社群', producer: 'course-seller', market: 'prompt-knowledge-market', pricedBy: 'subscription', optional: ['community-ops'], note: '按周期收会员费，卖的是持续更新与关系维护。' },
  { id: 'p12-job-referral', name: '就业与接单服务', producer: 'broker', market: 'talent-market', pricedBy: 'money-commission', note: '撮合岗位与项目，收入来自服务费或佣金，不保证就业。' },

  { id: 'p13-install-bundle', name: '安装整合包', producer: 'software-reseller', market: 'tool-software-market', pricedBy: 'one-off-sale', optional: ['comfyui', 'accel-hardware'], risks: ['software-license-risk'], note: '卖的是装好、能跑的确定性；可面向不同开源工具，需履行各自许可。' },
  { id: 'p14-remote-setup', name: '远程安装服务', producer: 'software-reseller', market: 'talent-market', pricedBy: 'money-service-fee', note: '按次或按小时卖技术工时，结果是“跑通”，不是软件本身。' },
  { id: 'p15-oss-gui-repack', name: '开源 GUI 封装', producer: 'tool-vendor', market: 'tool-software-market', pricedBy: 'software-license', optional: ['comfyui', 'image-gen'], risks: ['software-license-risk'], note: '可基于 ComfyUI、AUTOMATIC1111 等开源工作台封装界面与预设，不是唯一实现；卖的是便利与支持，同时必须履行上游许可。' },
  { id: 'workflow-file', name: '工作流文件', producer: 'workflow-vendor', market: 'tool-software-market', pricedBy: 'one-off-sale', requires: ['comfyui'], optional: ['video-gen', 'image-gen'], note: '卖的是可导入的流程配置，不含模型与算力，环境不匹配就跑不起来。' },
  { id: 'p17-custom-workflow', name: '定制工作流', producer: 'workflow-vendor', market: 'production-capacity-market', pricedBy: 'money-service-fee', requires: ['workflow'], note: '按客户目标调通流程并按验收结算，卖的是工程能力。' },
  { id: 'skill', name: 'Skill 技能包', producer: 'skill-dev', market: 'tool-software-market', pricedBy: 'one-off-sale', optional: ['agent'], note: '把任务方法封装成可调用单元，依赖宿主环境。' },
  { id: 'mcp', name: 'MCP 服务', producer: 'mcp-dev', market: 'tool-software-market', pricedBy: 'subscription', requires: ['api'], note: '卖的是连接与执行能力，不是模型或完整工作流。' },
  { id: 'automation-template', name: '自动化模板', producer: 'workflow-vendor', market: 'tool-software-market', pricedBy: 'one-off-sale', optional: ['n8n'], note: '跨系统编排模板，常见基于 n8n 等工具，也可以自研脚本；部署仍需账号、凭证与异常处理。' },
  { id: 'p21-single-step-tool', name: '垂直单工序软件', producer: 'tool-vendor', market: 'tool-software-market', pricedBy: 'subscription', optional: ['llm'], note: '只做一道工序的软件，可用 LLM 也可以不用；靠专业深度对抗通用模型。' },
  { id: 'all-in-one-workbench', name: '全流程工作台', producer: 'tool-vendor', market: 'tool-software-market', pricedBy: 'subscription', optional: ['video-gen', 'asset-management'], note: '把剧本到成片装进一个软件，全流程覆盖不等于无需人工。' },
  { id: 'p23-white-label-offering', name: '白标软件', producer: 'tool-vendor', market: 'tool-software-market', pricedBy: 'white-label', risks: ['software-license-risk'], note: '换客户品牌运营现成产品；核心约束是上游许可与责任分配，不是某项具体技术。' },
  { id: 'p24-enterprise-deployment', name: '企业私有部署', producer: 'tool-vendor', market: 'tool-software-market', pricedBy: 'private-deployment', note: '卖项目交付与集成，销售周期与实施人力是主要成本。' },
  { id: 'p25-support-contract', name: '运维支持合同', producer: 'software-reseller', market: 'tool-software-market', pricedBy: 'subscription', note: '按月卖稳定运行保障，需区分免费保修与付费支持。' },

  { id: 'p26-ai-workstation', name: 'AI 工作站', producer: 'accel-hardware', producerKind: 'supplies', market: 'compute-market', pricedBy: 'one-off-sale', note: '整机由集成商把加速卡、服务器与散热组装成工作站；芯片厂商只提供部件，二者不是同一角色。' },
  { id: 'compute-rental', name: '算力租赁', producer: 'cloud-vendor', market: 'compute-market', pricedBy: 'usage-based', requires: ['accel-hardware'], note: '按卡时卖算力，利用率决定这门生意能不能覆盖折旧。' },
  { id: 'p28-managed-comfyui', name: '托管生成环境', producer: 'model-aggregator', market: 'model-service-market', pricedBy: 'subscription', requires: ['comfyui', 'compute-rental'], note: '省掉自建环境，但计算仍按用量计费，不免费。' },
  { id: 'p29-model-api', name: '模型 API', producer: 'model-vendor', market: 'model-service-market', pricedBy: 'usage-based', requires: ['inference'], note: '按调用量卖能力，Token、张数、秒数不是同一种计量。' },
  { id: 'model-gateway', name: 'API 聚合与网关', producer: 'tool-vendor', market: 'model-service-market', pricedBy: 'usage-based', requires: ['api'], optional: ['model-router'], note: '统一入口与计费，赚用量差价，受上游授权与价格约束。' },
  { id: 'token-credits', name: '生成积分', producer: 'model-aggregator', market: 'model-service-market', pricedBy: 'usage-based', note: '先充后消耗，未消费余额是履约义务，不是当期利润。' },
  { id: 'p32-membership-plan', name: '会员与资源套餐', producer: 'tool-vendor', market: 'tool-software-market', pricedBy: 'subscription', note: '把容量与优先级打包，高用量客户可能吃掉毛利。' },
  { id: 'p33-model-weights-license', name: '模型权重授权', producer: 'model-vendor', market: 'asset-market', pricedBy: 'ip-license', optional: ['lora', 'fine-tuning'], risks: ['software-license-risk'], note: '权重可能是 LoRA 或全量微调结果，也可能来自其他训练方式；训练数据权利与模型许可要分开核。' },
  { id: 'p34-custom-model-service', name: '定制模型训练', producer: 'model-aggregator', market: 'model-service-market', pricedBy: 'money-service-fee', requires: ['fine-tuning'], optional: ['model-training'], note: '项目制交付训练与部署，效果需在合同中约定验收。' },
  { id: 'p35-development-service', name: '选题与大纲服务', producer: 'screenwriter', market: 'script-idea-market', pricedBy: 'money-service-fee', optional: ['market-demand'], note: '卖判断与结构建议，不构成成片保证。' },
  { id: 'script', name: '剧本', producer: 'script-vendor', market: 'script-idea-market', pricedBy: 'money-service-fee', note: '交付文本与约定权利，稿费、买断与分成是不同交易。' },
  { id: 'ip-license', name: 'IP 改编许可', producer: 'ip-holder', market: 'ip-rights-market', pricedBy: 'money-license', note: '授权改编权与约定范围，文本文件不等于改编权。' },
  { id: 'storyboard', name: '分镜与预演', producer: 'director', market: 'production-capacity-market', pricedBy: 'money-service-fee', requires: ['script'], note: '按镜头或项目交付，镜头数不等于有效成片。' },
  { id: 'character-bible', name: '角色设定资产', producer: 'art-director', market: 'asset-market', pricedBy: 'ip-license', optional: ['character-design'], risks: ['personality-rights'], note: '角色一致性资产；参考图、设定卡与 LoRA 不是同一种东西。' },
  { id: 'style-bible', name: '场景与风格包', producer: 'art-director', market: 'asset-market', pricedBy: 'one-off-sale', optional: ['style-design'], note: '风格与场景资产包，复用价值取决于适配与权利。' },
  { id: 'p41-3d-asset', name: '三维资产', producer: 'material-vendor', market: 'asset-market', pricedBy: 'ip-license', optional: ['3d-gen', '3d-production'], note: '可编辑的三维资产，可能来自生成也可能来自人工建模；前期成本高、复用摊薄。' },
  { id: 'p42-stock-footage', name: '素材图库', producer: 'material-vendor', market: 'asset-market', pricedBy: 'subscription', risks: ['copyright-risk'], note: '买的是使用许可，不是转售权。' },
  { id: 'p43-music-sfx-font-license', name: '音乐音效字体授权', producer: 'material-vendor', market: 'asset-market', pricedBy: 'ip-license', optional: ['music-gen', 'sfx-gen'], risks: ['copyright-risk'], note: '词曲、录音、字体授权分属不同权利人；是否由 AI 生成不影响授权核查。' },
  { id: 'p44-editing-template', name: '剪辑模板', producer: 'editor', market: 'asset-market', pricedBy: 'one-off-sale', optional: ['editing'], note: '时间线与预设可编辑，内置素材仍受单独许可。' },
  { id: 'p45-voice-likeness-license', name: '音色与数字演员授权', producer: 'ip-holder', market: 'ip-rights-market', pricedBy: 'ip-license', optional: ['voice-clone'], risks: ['personality-rights', 'ai-content-label'], note: '人格与声音权益需明确同意范围与期限，AI 合成还需遵守标识要求。' },
  { id: 'p46-finished-content-rights', name: '成片与发行权', producer: 'originator', market: 'finished-content-market', pricedBy: 'ip-license', requires: ['master-delivery'], risks: ['copyright-risk'], note: '买的是播放地域与期限，不是文件所有权。' },
  { id: 'p47-generation-service', name: 'AI 代制作', producer: 'ai-studio', market: 'production-capacity-market', pricedBy: 'money-service-fee', requires: ['video-production'], note: '交付可用镜头，卖结果不卖工具。' },
  { id: 'p48-production-contract', name: '漫剧短剧承制', producer: 'contractor', market: 'production-capacity-market', pricedBy: 'contract-production', requires: ['script'], optional: ['qc-acceptance'], risks: ['contract-delivery'], note: '按合同交片，赚制作费，风险在验收与回款。' },
  { id: 'p49-dubbing-service', name: '配音服务', producer: 'ai-studio', market: 'production-capacity-market', pricedBy: 'money-service-fee', optional: ['tts', 'dubbing'], note: '按分钟或角色交付音轨，可是真人也可用 TTS；音色授权单独确认。' },
  { id: 'p50-post-production-service', name: '后期制作', producer: 'contractor', market: 'production-capacity-market', pricedBy: 'money-service-fee', optional: ['editing', 'vfx'], note: '剪辑合成调色按项目结算，返工决定毛利。' },
  { id: 'p51-qc-delivery', name: '质检与母版交付', producer: 'contractor', market: 'production-capacity-market', pricedBy: 'money-service-fee', optional: ['qc-acceptance'], note: '交付合规母版，不等于监管审批。' },
  { id: 'p52-subtitle-localization', name: '字幕本地化', producer: 'localization-vendor', market: 'production-capacity-market', pricedBy: 'money-service-fee', optional: ['subtitles'], note: '擦除、时间轴、翻译逐项计价，语种是乘数。' },
  { id: 'p53-multilingual-dubbing', name: '多语配音', producer: 'localization-vendor', market: 'production-capacity-market', pricedBy: 'money-service-fee', optional: ['tts', 'lip-sync'], note: '按语种分钟交付，可用人工也可用合成；不是一次调用无限量。' },
  { id: 'p54-localization-package', name: '本地化总包', producer: 'localization-vendor', market: 'production-capacity-market', pricedBy: 'money-service-fee', optional: ['overseas-localization'], note: '卖文化适配与多版本验收，需当地判断。' },
  { id: 'p55-overseas-distribution', name: '出海发行代运营', producer: 'distributor', market: 'finished-content-market', pricedBy: 'revenue-share', optional: ['overseas-drama', 'cross-border-payment'], note: '服务费与分成，收入后置，渠道依赖明显。' },
  { id: 'p56-branded-content', name: '品牌定制内容', producer: 'ai-studio', market: 'brand-content-market', pricedBy: 'contract-production', note: '甲方买传播目标，不等于娱乐短剧的分账经济。' },
  { id: 'p57-ad-creative-service', name: '投流素材制作', producer: 'mcn-org', market: 'ad-inventory-market', pricedBy: 'money-service-fee', optional: ['marketing-assets'], note: '按条交付投放素材，切片权不是发行权。' },
  { id: 'p58-media-buying', name: '广告投放优化', producer: 'ad-agency', market: 'ad-inventory-market', pricedBy: 'money-service-fee', optional: ['paid-ads'], note: '服务费或绩效费，媒体预算不等于代理利润。' },
  { id: 'cps-distribution', name: 'CPS 分销', producer: 'cps-partner', market: 'distribution-promotion-market', pricedBy: 'cps-model', optional: ['clip-content'], note: '按成交结算，归因与退款决定实际佣金。' },
  { id: 'p60-distribution-platform-solution', name: '发行技术方案', producer: 'tool-vendor', market: 'tool-software-market', pricedBy: 'saas', requires: ['platform', 'payment'], note: '技术上线不等于具备业务资质。' },
  { id: 'p61-marketplace-service', name: '撮合市场服务', producer: 'broker', market: 'script-idea-market', pricedBy: 'platform-commission', optional: ['script'], note: '撮合与结算，赚佣金或服务费，不保证成交。' },
  { id: 'data-analytics', name: '数据分析服务', producer: 'broker', market: 'tool-software-market', pricedBy: 'subscription', requires: ['data-feedback'], note: '卖观察与判断，数据授权与口径决定可信度。' },
  { id: 'single-episode-unlock', name: '单集解锁', producer: 'platform', market: 'content-consumption-market', pricedBy: 'iap', requires: ['payment'], note: '观众为下一集付费，渠道与退款影响实收。' },
  { id: 'membership', name: '会员订阅', producer: 'platform', market: 'content-consumption-market', pricedBy: 'subscription', note: '周期权益，续费率决定可持续性。' },
  { id: 'p64-ad-supported-content', name: '免费内容与广告库存', producer: 'platform', market: 'content-consumption-market', pricedBy: 'ad-model', requires: ['ad-monetization'], note: '观众免费，广告主付费；注意力不等于净利润。' },
]

const R = (
  from: string,
  to: string,
  kind: string,
  plain: string,
  certainty: Relation['certainty'] = 'common_usage',
  weight: 1 | 2 | 3 = 2,
): Relation => ({ from, to, kind, plain, certainty, weight })

export const productRelations: Relation[] = rows.flatMap((row) => {
  const result: Relation[] = [
    R(row.producer, row.id, row.producerKind ?? 'produces', `${row.note}`, 'common_usage', 1),
    R(row.id, row.market, 'trades_in', `${row.name}在对应市场里被买卖，交易标的与计价方式与软件或模型本身不同。`, 'common_usage', 2),
    R(row.id, row.pricedBy, 'priced_by', `${row.name}常按该方式收费；具体合同与折扣需按实际交易核实。`, 'common_usage', 3),
  ]
  for (const dep of row.requires ?? []) {
    result.push(
      R(row.id, dep, 'depends_on', `${row.name}的必要依赖（${dep}）：缺少它就无法完成交付。`, 'common_usage', 2),
    )
  }
  for (const dep of row.optional ?? []) {
    result.push(
      R(dep, row.id, 'enables', `${dep} 可作为${row.name}的实现之一；也可以换其他技术或人工方式，不是唯一依赖。`, 'common_usage', 3),
    )
  }
  for (const risk of row.risks ?? []) {
    result.push(
      R(risk, row.id, 'governs', `${risk} 对${row.name}构成约束，交付与销售需按许可或合规要求处理。`, 'common_usage', 3),
    )
  }
  return result
})

/** 商品之间的替代、互补与延伸（限定场景，不是等价关系） */
export const productProductRelations: Relation[] = [
  R('p13-install-bundle', 'p14-remote-setup', 'complements', '整合包负责省时间，远程服务负责解决装不上的个别情况。', 'common_usage', 2),
  R('workflow-file', 'p17-custom-workflow', 'upgrades_to', '从卖文件到按客户目标定制，交付从“配置”变成“工程”。', 'common_usage', 2),
  R('workflow-file', 'p28-managed-comfyui', 'upgrades_to', '同一工作流可以卖文件，也可以变成按次运行的云端服务。', 'common_usage', 2),
  R('p28-managed-comfyui', 'p47-generation-service', 'upgrades_to', '从卖运行环境进一步走到直接交付可用镜头。', 'common_usage', 2),
  R('p15-oss-gui-repack', 'p13-install-bundle', 'complements', '换皮界面常与安装包、预设一起交付。', 'common_usage', 3),
  R('p07-recorded-course', 'p08-live-bootcamp', 'upgrades_to', '录播卖内容，训练营加卖老师的时间与反馈。', 'common_usage', 1),
  R('p08-live-bootcamp', 'p10-coaching', 'upgrades_to', '训练营之后可能卖一对一陪跑，但不是必经路径。', 'common_usage', 2),
  R('p10-coaching', 'p48-production-contract', 'competes_with', '同样是卖时间：一个卖建议，一个卖可验收的成片。', 'common_usage', 2),
  R('prompt-pack', 'p02-vertical-prompt-spec', 'substitutes', '通用合集与垂直规范在“省试错时间”上部分替代，深度与价格不同。', 'common_usage', 2),
  R('p07-recorded-course', 'p04-industry-info-pack', 'substitutes', '同样是入行信息，课程更系统、资料包更便宜。', 'common_usage', 2),
  R('p42-stock-footage', 'p47-generation-service', 'substitutes', '部分镜头可以买现成素材，也可以按需求生成。', 'common_usage', 2),
  R('p49-dubbing-service', 'p53-multilingual-dubbing', 'complements', '原语配音与多语版本常在同一项目里先后发生。', 'common_usage', 2),
  R('p52-subtitle-localization', 'p53-multilingual-dubbing', 'complements', '字幕与配音组成完整的语言版本交付。', 'common_usage', 1),
  R('p55-overseas-distribution', 'p54-localization-package', 'depends_on', '出海发行通常需要先完成本地化与版本交付。', 'common_usage', 1),
  R('token-credits', 'p32-membership-plan', 'complements', '套餐包含额度，额外消耗再买积分，但同一额度不能重复算收入。', 'common_usage', 2),
  R('p29-model-api', 'model-gateway', 'complements', '聚合层把多家 API 收口，赚差价与服务费。', 'common_usage', 2),
  R('p24-enterprise-deployment', 'p25-support-contract', 'complements', '私有部署之后往往接年度运维支持。', 'common_usage', 1),
  R('p46-finished-content-rights', 'p55-overseas-distribution', 'complements', '成片权利与发行服务组合，才能进入海外渠道。', 'common_usage', 2),
  R('p57-ad-creative-service', 'p58-media-buying', 'complements', '素材与投放互相配合，素材差则买量效率低。', 'common_usage', 1),
  R('cps-distribution', 'p58-media-buying', 'competes_with', '同一笔推广预算，可以买流量，也可以按成交付佣金。', 'common_usage', 2),
  R('p61-marketplace-service', 'script', 'depends_on', '撮合市场依赖真实的剧本与制作供给。', 'common_usage', 2),
  R('p64-ad-supported-content', 'membership', 'competes_with', '广告变现与订阅在观众时间与体验上互相竞争。', 'common_usage', 2),
  R('p12-job-referral', 'p08-live-bootcamp', 'depends_on', '就业服务常被课程当作后端承诺，但两者是不同交付。', 'common_usage', 3),
  R('p33-model-weights-license', 'p15-oss-gui-repack', 'complements', '封装软件常与权重、预设一起交付，但许可义务分别计算。', 'common_usage', 2),
  R('p06-book', 'p07-recorded-course', 'substitutes', '系统教材与录播课都提供结构化知识，价格与互动性不同。', 'common_usage', 2),
]
