import type { GuidedPath } from '../../core/types'

export const paths: GuidedPath[] = [
  {
    id: 'how-a-drama-is-born',
    viewId: 'lifecycle',
    title: '一部短剧如何诞生？',
    promise: '走完这条路径，你会知道一部竖屏短剧从想法到上线的全部关键环节，以及每一步为什么会卡住。',
    certainty: 'common_usage',
    steps: [
      {
        nodeId: 'market-demand',
        question: '为什么先看数据，而不是先写剧本？',
        insight: '短剧是强需求驱动的生意。平台榜单和投流数据告诉你现在什么题材有人看；先写再找观众，试错成本会高得多。',
      },
      {
        nodeId: 'script',
        question: '剧本和传统影视有什么不同？',
        insight: '一集 1–2 分钟，前 3 秒必须抓住人，每集结尾要留悬念，付费点前后的情绪要设计。剧本阶段就决定了钱在哪里收。',
      },
      {
        nodeId: 'storyboard',
        question: '为什么非要拆成分镜？',
        insight: '分镜是把文字翻译成可执行画面的唯一办法。AI 生产尤其依赖它：镜头拆不清楚，生成出来就是一堆废片。',
      },
      {
        nodeId: 'video-production',
        question: 'AI 生成到底难在哪？',
        insight: '难在一致性。同一个人在不同镜头里要长得一样，动作要合理，服装不能变。这一环是成本与废片的主要来源。',
      },
      {
        nodeId: 'candidate-selection',
        question: '为什么生成完还要挑？',
        insight: '生成十条能用的可能只有两三条。筛选（机器初筛 + 人终审）是决定真实成本的关键动作。',
      },
      {
        nodeId: 'qc-acceptance',
        question: '什么算「能播」？',
        insight: '要同时满足技术规范（分辨率、码率）、内容质量（连贯、无穿模）与合规要求（价值观、AI 标识）。不过这一关，发行无从谈起。',
      },
      {
        nodeId: 'distribution',
        question: '做完就能上线收钱吗？',
        insight: '不能。要送审、要谈分账、要争推荐位。发行能力往往比制作能力更影响收入。',
      },
      {
        nodeId: 'paid-audience',
        question: '钱最终从哪来？',
        insight: '从观众解锁剧集的那一刻来。而观众是被投流素材和自然流量带进来的——这就是为什么营销素材和正片一样重要。',
      },
    ],
  },
  {
    id: 'where-100-yuan-goes',
    viewId: 'money',
    title: '观众充值 100 元，钱流向了哪里？',
    promise: '你会看清「流水」和「到手」的差距，以及账期为什么能拖死一家赚钱的公司。',
    certainty: 'assumption',
    steps: [
      {
        nodeId: 'recharge',
        question: '观众为什么愿意为一部短剧付钱？',
        insight: '通常是情绪高点被卡住：正要看到反转，下一集需要解锁。付费点设计本身就是产品设计。',
      },
      {
        nodeId: 'payment',
        question: '付的钱会立刻到平台账上吗？',
        insight: '会经过支付通道，通道按比例收手续费；未成年人退款、拒付也会从这里回撤。',
      },
      {
        nodeId: 'revenue-share',
        question: '平台会全给内容方吗？',
        insight: '不会。平台先扣渠道费与自身抽成，再按合同比例分给发行与制作方。比例差异极大，必须看具体合同。',
      },
      {
        nodeId: 'settlement',
        question: '分完账就拿到钱了吗？',
        insight: '不是。对账、开票、打款需要时间，常见是次月甚至更久。这段时间里，团队还要继续付算力和投流。',
      },
      {
        nodeId: 'cash-flow',
        question: '那为什么会「赚钱却没钱」？',
        insight: '因为利润是账面的，现金是时间的。投流先花钱、分账后到账，账期错配就是现金流危机。',
      },
      {
        nodeId: 'case-100-yuan-flow',
        question: '能用一个具体例子看完整路径吗？',
        insight: '案例里 100 元经过渠道费、平台分成、发行抽成后，内容方大概剩四成上下——这是演示参数，不是行业标准。',
      },
    ],
  },
  {
    id: 'why-free-viewers-matter',
    viewId: 'value',
    title: '免费观众为什么具有商业价值？',
    promise: '你会分清「注意力价值」「平台收入」和「净利润」这三件经常被混为一谈的事。',
    certainty: 'common_usage',
    steps: [
      {
        nodeId: 'free-audience',
        question: '不付钱的人凭什么算产业参与者？',
        insight: '因为他们提供了这个行业最稀缺的资源：时间和注意力。平台把它打包卖给广告主。',
      },
      {
        nodeId: 'attention-exchange',
        question: '注意力是怎么变成钱的？',
        insight: '观众看广告、点广告、留下行为数据；平台按 eCPM 把曝光卖给广告主。价值 = 时长 × 广告价格。',
      },
      {
        nodeId: 'ad-monetization',
        question: '这对内容方有什么好处？',
        insight: 'IAA 模式下，内容方也能从广告收入里分成。免费观众越多、留存越好，整条链路越值钱。',
      },
      {
        nodeId: 'money-ads',
        question: '广告收入等于利润吗？',
        insight: '不等于。要扣带宽、内容采购、分成与运营成本。DAU 高但 eCPM 低，依然可能亏。',
      },
      {
        nodeId: 'case-free-audience-value',
        question: '能算一笔账吗？',
        insight: '按假设参数：每人每月 60 分钟、eCPM 30 元、每 5 分钟一次广告，单人每月广告收入约 0.36 元。规模不够就是亏的。',
      },
    ],
  },
  {
    id: 'case-99-backend',
    viewId: 'business',
    title: '9.9 元工具包如何实现后端变现？',
    promise: '你会看懂低价前端 + 社群 + 课程 + 软件 + 陪跑这条链路的每一步在赚什么钱，以及它为什么容易崩。',
    certainty: 'case_parameter',
    steps: [
      {
        nodeId: 'prompt-template-pack',
        question: '9.9 元卖的到底是什么？',
        insight: '卖的是「少走弯路的时间」。交付成本接近零，所以能卖这么便宜；但它本身撑不起一门生意。',
      },
      {
        nodeId: 'loss-leader',
        question: '为什么明知亏钱还要卖？',
        insight: '因为它的作用是筛选：愿意掏 9.9 元的人，比免费下载的人更可能买后面的东西。',
      },
      {
        nodeId: 'community-ops',
        question: '为什么一定要拉群？',
        insight: '私域是唯一能反复触达、反复成交的地方。广告买到的人是一次性的，群里的人是可复用的。',
      },
      {
        nodeId: 'knowledge-paywall',
        question: '第二层卖什么？',
        insight: '系统课与训练营。客单价从个位数跳到三位数，用「系统方法」把焦虑转成学习需求。',
      },
      {
        nodeId: 'subscription',
        question: '第三层为什么是软件？',
        insight: '因为软件能按月收钱，且用得越久越难换。这是把一次性客户变成持续收入的关键一步。',
      },
      {
        nodeId: 'case-99-funnel',
        question: '整条链路什么时候成立？',
        insight: '当前端每单亏损被「后端转化率 × 后端毛利润」覆盖时成立。任何一环转化率掉一半，整条链路就转负。',
      },
      {
        nodeId: 'hype-risk',
        question: '这条链路最容易死在哪？',
        insight: '过度承诺。后端交付不了结果，退费、投诉与口碑反噬会同时发生——这是低价漏斗最常见的死法。',
      },
    ],
  },
  {
    id: 'one-ai-video',
    viewId: 'tech',
    title: '一次 AI 视频生成涉及哪些主体？',
    promise: '你会知道「生成一条视频」背后有多少人分过钱，以及为什么单价便宜不等于成本低。',
    certainty: 'common_usage',
    steps: [
      {
        nodeId: 'prompt',
        question: '起点是什么？',
        insight: '一句足够具体的描述：谁、在哪、做什么、什么光线、什么镜头。模糊的描述等于把钱交给运气。',
      },
      {
        nodeId: 'video-gen',
        question: '模型在做什么？',
        insight: '把文字和参考图变成若干秒的画面。它靠的是成千上万张显卡训练出来的能力。',
      },
      {
        nodeId: 'compute-rental',
        question: '谁在为算力付钱？',
        insight: '要么模型厂商自己承担（打进调用价），要么你在租赁平台上按卡时付费。',
      },
      {
        nodeId: 'model-vendor',
        question: '钱付给了谁？',
        insight: '生成一次就付一次。调用量与单价共同决定你和模型厂商之间的现金流方向。',
      },
      {
        nodeId: 'workflow',
        question: '为什么同样的模型，别人出片率更高？',
        insight: '因为工作流：参考图、控制条件、重试策略、自动筛选。这部分是团队自己的工程资产。',
      },
      {
        nodeId: 'effective-shot-cost',
        question: '怎么判断贵不贵？',
        insight: '看「可用一条」要花多少钱，而不是看单次生成价。废片率高的便宜模型，往往更贵。',
      },
      {
        nodeId: 'case-ai-video-cost',
        question: '能算个例子吗？',
        insight: 'A 模型 3 元/条、可用率 10%、重试 2 次 → 有效成本约 60 元；B 模型 12 元/条、可用率 50% → 约 29 元。单价便宜一半，实际贵一倍。',
      },
    ],
  },
  {
    id: 'prompt-as-product',
    viewId: 'business',
    title: '提示词如何成为商业产品？',
    promise: '你会明白为什么一段文字能卖钱、什么时候卖得动、以及它为什么不构成壁垒。',
    certainty: 'case_parameter',
    steps: [
      {
        nodeId: 'prompt',
        question: '提示词值钱的地方在哪？',
        insight: '在可复现性：用了这组提示词，新手也能一次出像样的镜头。买家买的是确定性。',
      },
      {
        nodeId: 'prompt-vendor',
        question: '谁在卖？',
        insight: '往往是真正跑过大量项目的人。没有实战的提示词，一换模型就废。',
      },
      {
        nodeId: 'prompt-template-pack',
        question: '怎么包装成产品？',
        insight: '结构化模板 + 参考图 + 参数说明 + 更新承诺。做成文档卖 9.9，做成体系卖 99。',
      },
      {
        nodeId: 'moat',
        question: '为什么说它不构成壁垒？',
        insight: '因为提示词会被模型升级抹平，也会被免费内容替代。真正的壁垒是渠道、数据和持续交付能力。',
      },
      {
        nodeId: 'cac',
        question: '那这门生意的关键数字是什么？',
        insight: '获客成本。数字商品边际成本近零，但如果每个客户要花 30 元买进来、只卖 9.9 元，就永远亏。',
      },
      {
        nodeId: 'case-mainbiz-resell',
        question: '什么样的提示词生意更稳？',
        insight: '把主业经验产品化：先用它服务自己的项目，再卖给别人。这样内容真实，也不用靠想象。',
      },
    ],
  },
  {
    id: 'workflow-loss',
    viewId: 'business',
    title: '工作流做得很好，为什么仍可能亏损？',
    promise: '你会分清「单点做得好」和「整门生意赚钱」，并知道该看哪几个指标。',
    certainty: 'case_parameter',
    steps: [
      {
        nodeId: 'workflow',
        question: '工作流为什么值得做？',
        insight: '它把一次性的运气变成可重复的产能，是 AI 内容团队最真实的工程资产。',
      },
      {
        nodeId: 'workflow-vendor',
        question: '靠卖工作流能活吗？',
        insight: '能，但很难规模化：一次性交付、没有复购、模型一升级就要返工维护。',
      },
      {
        nodeId: 'case-workflow-loss',
        question: '亏损是怎么发生的？',
        insight: '收入一次性到账，成本却持续发生：模型换代、客户答疑、效果不达标返工。账面看着有单，现金越做越少。',
      },
      {
        nodeId: 'repurchase',
        question: '哪里出了问题？',
        insight: '没有复购。客户拿到文件后就内部化了，LTV 只有一单，而获客成本要摊在这一单上。',
      },
      {
        nodeId: 'local-optimum',
        question: '为什么会看不见问题？',
        insight: '因为出片质量这个单点指标一直在变好，团队误以为生意也在变好——这就是局部最优陷阱。',
      },
      {
        nodeId: 'global-optimum',
        question: '该怎么改？',
        insight: '换成「模板 + 订阅更新 + 交付服务」，让收入跟着使用时间走，而不是跟着交付次数走。',
      },
      {
        nodeId: 'cash-flow',
        question: '改结构之前要先看什么？',
        insight: '看现金流：还有几个月工资。结构转型需要时间，而现金流决定你有没有时间。',
      },
    ],
  },
]
