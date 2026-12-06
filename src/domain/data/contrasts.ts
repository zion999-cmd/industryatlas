import type { Contrast } from '../../core/types'

/**
 * 知识底稿第 42 节「专业概念辨析」（另含第 03 / 07 / 29 节的单位与阶段区分）。
 * 这里不合并实体，而是把容易混用的概念放在一起解释。
 */
const c = (
  id: string,
  title: string,
  question: string,
  items: Contrast['items'],
  summary?: string,
): Contrast => ({ id, title, question, items, summary, certainty: 'fact' })

export const contrasts: Contrast[] = [
  c(
    'industry-vs-market',
    '行业 / 产业 / 市场',
    '这三个词到底差在哪？',
    [
      { label: '行业', distinction: '强调“一群做同类活动的组织”，比如短剧行业。' },
      { label: '产业', distinction: '强调多层生产与交换的生态，包含上游、下游与横切支撑。' },
      { label: '市场', distinction: '强调具体的买卖双方与交易标的，比如算力市场、成片市场。' },
    ],
    '行业看同类，产业看链条，市场看交易。',
  ),
  c(
    'chain-vs-network',
    '价值链 / 生产流程 / 价值网络',
    '同样是“从上游到下游”，三者有什么不同？',
    [
      { label: '价值链', distinction: '侧重价值创造与交付的环节，是一条分析视角。' },
      { label: '生产流程', distinction: '侧重具体工序的顺序、状态与返工回路。' },
      { entityId: 'value-network', label: '价值网络', distinction: '侧重多主体、双向、多边的交换，不只有一条主线。' },
    ],
    '价值链解释“价值怎么加”，流程解释“活怎么干”，网络解释“谁和谁在换什么”。',
  ),
  c(
    'model-capability-api-software',
    '模型 / 能力 / API / 软件',
    '模型和软件是一回事吗？',
    [
      { label: '模型', distinction: '实现能力的具体参数与结构，可由闭源接口或开放权重提供。' },
      { entityId: 'video-gen', label: '能力', distinction: '使用者获得的功能，如“视频生成”；一个能力可由不同模型实现。' },
      { entityId: 'api', label: 'API', distinction: '把能力暴露成可调用的接口，不提供使用体验。' },
      { entityId: 'all-in-one-workbench', label: '软件', distinction: '组织接口、素材与流程，提供可操作的产品体验。' },
    ],
    '能力是“能做什么”，模型是“谁来实现”，API 是“怎么调用”，软件是“怎么用”。',
  ),
  c(
    'prompt-skill-mcp',
    'Prompt / Context Engineering / Skill / MCP',
    '这四个词经常被混着说，区别是什么？',
    [
      { entityId: 'prompt', label: 'Prompt', distinction: '一次任务的自然语言指令与约束。' },
      { entityId: 'context-engineering', label: 'Context Engineering', distinction: '组织角色设定、前情、规则与参考，决定模型“知道什么”。' },
      { entityId: 'skill', label: 'Skill', distinction: '把方法、指令与可选脚本封装成可复用的能力单元。' },
      { entityId: 'mcp', label: 'MCP', distinction: '让模型应用访问外部工具与资源的协议，不是模型或完整工作流。' },
    ],
    'Prompt 是“这一句话”，上下文是“背景资料”，Skill 是“打包好的做法”，MCP 是“连接标准”。',
  ),
  c(
    'workflow-vs-agent',
    'Workflow / Agent',
    '工作流和 Agent 到底谁替代谁？',
    [
      { entityId: 'workflow', label: 'Workflow', distinction: '编排已知的任务与依赖，流程和分支由人预先定义。' },
      { entityId: 'agent', label: 'Agent', distinction: '根据目标与状态自行选择行动、调用工具，行为不完全可预测。' },
    ],
    '工作流追求确定，Agent 追求自主；两者可以互相调用，不是同一层的东西。',
  ),
  c(
    'rag-vs-finetune',
    'RAG / 微调',
    '想让模型“懂我的东西”，该用哪个？',
    [
      { entityId: 'rag', label: 'RAG', distinction: '生成时先检索资料再回答，知识可随时更新；检索层可用关键词、向量或混合方式。' },
      { entityId: 'fine-tuning', label: '微调', distinction: '改模型参数适配风格或任务，改变的是“习惯”，不是资料的实时性。' },
    ],
    'RAG 换资料，微调改习惯；两者不互斥，也都不保证答对。',
  ),
  c(
    'lora-controlnet-reference',
    'LoRA / ControlNet / 参考图',
    '三种都是“控制”，控制的到底是什么？',
    [
      { entityId: 'lora', label: 'LoRA', distinction: '通过参数适配让模型学会角色或风格。' },
      { entityId: 'controlnet', label: 'ControlNet', distinction: '用骨架、线稿、深度等结构条件控制画面构图。' },
      { entityId: 'reference-control', label: '参考图', distinction: '把参考素材作为输入，让结果贴近它的外观或风格。' },
    ],
    'LoRA 改“记忆”，ControlNet 管“结构”，参考图提供“样本”。',
  ),
  c(
    'token-key-credits',
    '模型 Token / API Key / 平台积分',
    '充了 100 元积分，等于买了 100 元 Token 吗？',
    [
      { entityId: 'model-token', label: '模型 Token', distinction: '模型处理文本的计量单位，不是货币。' },
      { entityId: 'api-key', label: 'API Key', distinction: '身份凭证，不是额度或余额。' },
      { entityId: 'token-credits', label: '生成积分', distinction: '平台自定义的消费单位，可购买、赠送或按套餐分配。' },
      { entityId: 'prepaid-balance', label: '预付余额', distinction: '用户先付的钱，未消费部分是平台义务。' },
    ],
    'Token 是计量单位，Key 是钥匙，积分是商家的计价单位，余额是还没履约的钱。',
  ),
  c(
    'generate-produce-master',
    '生成 / 制作 / 成片',
    '模型返回了一段视频，算完成了吗？',
    [
      { entityId: 'video-gen', label: '生成', distinction: '模型产出一个候选结果，是最小粒度。' },
      { entityId: 'video-production', label: '制作', distinction: '组织镜头、声音、剪辑与后期，形成可看的叙事。' },
      { entityId: 'master-delivery', label: '成片', distinction: '通过质量、合规与验收要求，可发行或交付的完整内容。' },
    ],
    '生成是素材，制作是工序，成片是交付物。',
  ),
  c(
    'success-usable-accepted',
    '生成成功率 / 可用率 / 验收通过率',
    '三个“率”统计的是同一件事吗？',
    [
      { label: '生成成功率', distinction: '技术层面是否返回了结果，不等于内容可用。' },
      { label: '可用率', distinction: '结果是否满足本次生产用途（角色一致、动作合理等）。' },
      { label: '验收通过率', distinction: '最终是否通过客户/平台的交付与合规验收。' },
    ],
    '技术成功 → 素材可用 → 交付通过，是三道不同的门。',
  ),
  c(
    'rights-file-license',
    'IP 权利 / 素材文件 / 作品授权',
    '拿到文件就等于拿到权利吗？',
    [
      { entityId: 'ip-holder', label: 'IP 权利', distinction: '对作品与形象的控制权，可拆分地域、期限与用途。' },
      { entityId: 'asset-market', label: '素材文件', distinction: '一个可用的文件，附带的许可范围由条款决定。' },
      { entityId: 'ip-license', label: '作品授权', distinction: '在约定范围内使用作品的权利，不等于所有权转移。' },
    ],
    '文件是“能用”，授权是“能合法用”，权利是“谁说了算”。',
  ),
  c(
    'originator-contractor-distributor-platform',
    '出品 / 承制 / 发行 / 平台',
    '这四个角色是不是同一家公司也能同时做？',
    [
      { entityId: 'originator', label: '出品', distinction: '组织项目、资金与权利，承担作品责任。' },
      { entityId: 'contractor', label: '承制', distinction: '按合同把片子做出来，赚制作费。' },
      { entityId: 'distributor', label: '发行', distinction: '把成片送进渠道、谈分账与排期。' },
      { entityId: 'platform', label: '平台', distinction: '掌握播放入口、推荐与分账规则。' },
    ],
    '同一家公司可以兼任多个角色，但职能与风险不同。',
  ),
  c(
    'viewer-customer-payer',
    '付费用户 / 免费用户 / 客户 / 买单者',
    '看的人、用的人、付钱的人，是同一个人吗？',
    [
      { entityId: 'paid-audience', label: '付费用户', distinction: '为内容直接付费的人。' },
      { entityId: 'free-audience', label: '免费用户', distinction: '用注意力与数据换取内容，不直接付费。' },
      { label: '客户', distinction: '与供应方建立交易关系的一方，可能是企业而非观众。' },
      { entityId: 'advertiser', label: '买单者', distinction: '最终为注意力或转化付钱的人，可能是广告主或品牌。' },
    ],
    '使用者和付款者可以是不同的人，广告主与观众的需求也不同。',
  ),
  c(
    'organic-vs-paid',
    '自然流量 / 付费投流',
    '自然流量真的零成本吗？',
    [
      { entityId: 'organic-traffic', label: '自然流量', distinction: '不直接为这次曝光买广告，但内容、运营与时间仍在花钱。' },
      { entityId: 'paid-ads', label: '付费投流', distinction: '直接购买曝光或转化机会，价格随竞价与素材波动。' },
    ],
    '自然流量不是免费，付费流量也不保证有效。',
  ),
  c(
    'buy-vs-sell-ads',
    '投流 / 广告变现',
    '同样是广告，为什么一个是成本一个是收入？',
    [
      { entityId: 'paid-ads', label: '投流', distinction: '花钱买观众，是获客成本。' },
      { entityId: 'ad-monetization', label: '广告变现', distinction: '把观众注意力卖给广告主，是收入机制。' },
    ],
    '买流量和卖流量是两笔方向相反的交易，不能合并成一个指标。',
  ),
  c(
    'cps-cpa-cpc-cpm',
    'CPS / CPA / CPC / CPM',
    '这些计费方式到底在为什么付钱？',
    [
      { entityId: 'cps-model', label: 'CPS', distinction: '按有效成交付佣金。' },
      { entityId: 'cpa-model', label: 'CPA', distinction: '按合同定义的动作或获客结果付费，不一定是成交。' },
      { entityId: 'cpc', label: 'CPC', distinction: '按点击付费，点击不等于付费用户。' },
      { entityId: 'cpm', label: 'CPM', distinction: '按千次曝光付费，曝光不等于观看人数。' },
    ],
    '越靠近成交，单价越高、风险越转移给流量方。',
  ),
  c(
    'iap-iaa-svod',
    'IAP / IAA / SVOD / 混合变现',
    '同样是内容平台，收钱方式有什么不同？',
    [
      { entityId: 'iap', label: 'IAP', distinction: '应用内购买：单集解锁、虚拟商品。' },
      { entityId: 'iaa', label: 'IAA', distinction: '应用内广告：观众免费看，广告主付钱。' },
      { label: 'SVOD', distinction: '订阅视频点播：按月/年付费看片库，见订阅制。' },
      { entityId: 'hybrid-monetization', label: '混合变现', distinction: '内购 + 广告 + 订阅组合，按人群差异化。' },
    ],
    '内购赚付费用户的钱，广告赚免费用户的注意力，订阅赚长期关系。',
  ),
  c(
    'recharge-revenue-gmv',
    '充值 / 消费 / 收入 / GMV / 分账 / 到账',
    '平台说“流水一个亿”，到底是什么意思？',
    [
      { entityId: 'money-in-recharge', label: '充值', distinction: '用户充进账户的金额，可能还没消费。' },
      { entityId: 'consumption-flow', label: '消费', distinction: '已用于购买内容或权益的金额。' },
      { entityId: 'revenue', label: '收入', distinction: '按会计与履约口径确认的收入。' },
      { entityId: 'gmv', label: 'GMV', distinction: '按口径统计的交易规模，不是收入。' },
      { entityId: 'revenue-share', label: '分账', distinction: '按合同基数与比例分配的过程。' },
      { entityId: 'settlement', label: '到账', distinction: '实际打款的时间点，受账期影响。' },
    ],
    '充值≠消费≠收入≠GMV≠分账≠到账，每一步都可能缩水。',
  ),
  c(
    'profit-terms',
    '毛利 / 毛利率 / 贡献利润 / 净利润 / 现金流',
    '这些“利润”到底差在哪？',
    [
      { entityId: 'gross-profit', label: '毛利', distinction: '收入减营业成本，不含期间费用。' },
      { entityId: 'gross-margin', label: '毛利率', distinction: '毛利 / 收入，是比率不是金额。' },
      { entityId: 'contribution-margin', label: '贡献利润', distinction: '单元收入减变动成本，用于判断多卖一个的影响。' },
      { entityId: 'net-profit', label: '净利润', distinction: '扣完全部成本、费用与税后的结果。' },
      { entityId: 'cash-flow', label: '现金流', distinction: '实际进出账，与利润的时间点不同。' },
    ],
    '赚钱（利润）和有钱（现金）是两件事。',
  ),
  c(
    'aov-arpu-arppu',
    'AOV / ARPU / ARPPU',
    '三个“平均”，分母有什么不同？',
    [
      { entityId: 'aov', label: 'AOV', distinction: '分母是订单数，一个用户多单会被重复计算。' },
      { entityId: 'arpu', label: 'ARPU', distinction: '分母是全部用户（含免费用户）。' },
      { entityId: 'arppu', label: 'ARPPU', distinction: '分母只含付费用户，通常更高。' },
    ],
    '分母不同，结论完全不同；比较前先对齐口径。',
  ),
  c(
    'roi-roas-cac-ltv',
    'ROI / ROAS / CAC / LTV',
    '投流到底该看哪个数字？',
    [
      { entityId: 'roi', label: 'ROI', distinction: '投入与回报的比值，要说明投入含哪些成本。' },
      { entityId: 'roas', label: 'ROAS', distinction: '广告归因收入 / 广告费，不含内容成本，不是利润。' },
      { entityId: 'cac', label: 'CAC', distinction: '获得一个付费客户的成本。' },
      { entityId: 'ltv', label: 'LTV', distinction: '客户生命周期贡献，要说明是收入口径还是贡献口径。' },
    ],
    'ROAS 看广告效率，LTV/CAC 看生意是否成立，不能互相替代。',
  ),
  c(
    'traffic-tripwire-lossleader',
    '引流 / 低价成交 / 亏损引流',
    '9.9 元的产品，一定是“亏本引流”吗？',
    [
      { entityId: 'traffic-product', label: '引流', distinction: '目标是注意力，可能完全免费。' },
      { entityId: 'tripwire-offer', label: '低价成交', distinction: '低价但可能盈利，作用是筛选付费意愿。' },
      { entityId: 'loss-leader', label: '亏损引流', distinction: '明确以负贡献换取后端收益，必须验证后端能覆盖。' },
    ],
    '低价不等于亏损，亏损引流需要证据与后端验证。',
  ),
  c(
    'front-back-ladder-funnel',
    '前端 / 后端 / 价值阶梯 / 漏斗',
    '这四个概念经常被混用，区别在哪？',
    [
      { entityId: 'front-end-offer', label: '前端', distinction: '第一次接触客户的产品，可能盈利也可能不盈利。' },
      { entityId: 'back-end-offer', label: '后端', distinction: '首次成交后提供的进一步产品或服务。' },
      { entityId: 'value-ladder', label: '价值阶梯', distinction: '产品组合的层次设计，是“卖什么”的结构。' },
      { entityId: 'sales-funnel', label: '漏斗', distinction: '客户从接触走到付费的转化过程，是“怎么转化”的测量。' },
    ],
    '阶梯设计产品，漏斗测量转化，前后端是交付组合。',
  ),
  c(
    'repurchase-renew-retention',
    '复购 / 续费 / 留存',
    '都是“继续买”，为什么不能混着说？',
    [
      { entityId: 'repurchase', label: '复购', distinction: '再次购买同一或相关产品。' },
      { label: '续费', distinction: '订阅到期后延续，强调周期性。' },
      { entityId: 'retention-rate', label: '留存', distinction: '在观察周期内仍在使用或保持关系。' },
    ],
    '复购看再次交易，续费看周期延续，留存看是否还在。',
  ),
  c(
    'whitelabel-oem-agency',
    '白标 / OEM / 代理分销',
    '三种“不是自己品牌卖”的合作，差在哪？',
    [
      { entityId: 'white-label', label: '白标', distinction: '产品可更换品牌，客户贴上自己的牌子对外卖。' },
      { entityId: 'oem', label: 'OEM', distinction: '委托制造/开发，偏生产与代工。' },
      { entityId: 'agency-distribution', label: '代理分销', distinction: '通过渠道转售与促成交易，赚差价或佣金。' },
    ],
    '白标换牌子，OEM 代生产，代理做渠道。',
  ),
  c(
    'value-terms',
    '商业价值 / 收入 / 利润',
    '免费观众“有价值”，为什么平台还亏钱？',
    [
      { entityId: 'value-creation', label: '商业价值', distinction: '对他人有用的结果，可能非货币、未实现。' },
      { entityId: 'revenue', label: '收入', distinction: '按规则确认的营业收入。' },
      { entityId: 'net-profit', label: '利润', distinction: '扣完所有成本与费用后的结果。' },
    ],
    '价值可以存在但不赚钱，收入可以很大但不盈利。',
  ),
  c(
    'scale-network-moat',
    '规模经济 / 网络效应 / 竞争壁垒',
    '这三个都是“越大越强”吗？',
    [
      { label: '规模经济', distinction: '产量增加使平均成本下降。' },
      { label: '网络效应', distinction: '用户增加使产品对用户更有价值。' },
      { entityId: 'moat', label: '竞争壁垒', distinction: '竞争者难以进入或复制的结构性优势。' },
    ],
    '前两者是机制，壁垒是结果；有规模不等于有壁垒。',
  ),
  c(
    'weakness-bottleneck-incomplete',
    '薄弱点 / 瓶颈 / 不完整业务',
    '“能力不足”和“赚不到钱”是一回事吗？',
    [
      { label: '薄弱点', distinction: '某项能力较弱，但不一定影响当前目标。' },
      { entityId: 'bottleneck', label: '瓶颈', distinction: '真正限制整体产出的环节。' },
      { label: '不完整业务', distinction: '缺客户、渠道或回款等环节，可以通过合作补足，不必自建。' },
    ],
    '先找瓶颈，再决定补能力还是换路径。',
  ),
  c(
    'local-global',
    '局部优化 / 全局优化',
    '为什么“每个环节都更好”反而亏钱？',
    [
      { entityId: 'local-optimum', label: '局部优化', distinction: '单个指标变好，但整体目标未改善。' },
      { entityId: 'global-optimum', label: '全局优化', distinction: '以整体利润、现金流与可持续性为目标做取舍。' },
    ],
    '优化非瓶颈环节，等于在错误的地方更努力。',
  ),
  c(
    'train-finetune-inference',
    '训练 / 微调 / 推理',
    '内容团队到底在为什么付费？',
    [
      { entityId: 'model-training', label: '训练', distinction: '形成基础能力，成本最高，多数内容团队不做。' },
      { entityId: 'fine-tuning', label: '微调', distinction: '在已有模型上适配角色或风格。' },
      { entityId: 'inference', label: '推理', distinction: '使用模型产出结果，是内容生产的日常消耗。' },
    ],
    '训练造能力，微调改能力，推理用能力。',
  ),
]
