import type { AtlasIndex } from './atlas'
import { entityName, relationsOf } from './atlas'
import type { CopilotOp } from './copilot'
import type { AtlasState } from './state'
import type { Locale } from '../i18n/locale'

export interface LocalReply {
  reply: string
  ops: CopilotOp[]
  /** 明确标记这不是模型输出 */
  engine: 'local-rules'
}

interface Rule {
  test: RegExp
  answer: (atlas: AtlasIndex, locale: Locale) => { text: string; ops: CopilotOp[] }
}

const zhPath = (atlas: AtlasIndex, pathId: string, intro: string) => {
  const path = atlas.pathById.get(pathId)
  if (!path) return { text: '这条路径还没有准备好。', ops: [] as CopilotOp[] }
  const steps = path.steps.map((s, i) => `${i + 1}. **${entityName(atlas, s.nodeId)}** — ${s.question}`).join('\n')
  return {
    text: `${intro}\n\n**${path.title}**\n${path.promise}\n\n${steps}\n\n点下面的「开始这条路径」，地图会一步步带你走。`,
    ops: [{ op: 'show_path', pathId }] as CopilotOp[],
  }
}

const enPath = (atlas: AtlasIndex, pathId: string, intro: string) => {
  const path = atlas.pathById.get(pathId)
  if (!path) return { text: 'That path is not available.', ops: [] as CopilotOp[] }
  const steps = path.steps.map((s, i) => `${i + 1}. **${entityName(atlas, s.nodeId)}** — ${s.question}`).join('\n')
  return {
    text: `${intro}\n\n**${path.title}**\n${path.promise}\n\n${steps}\n\nUse "Start this path" below and the map will walk you through it.`,
    ops: [{ op: 'show_path', pathId }] as CopilotOp[],
  }
}

const RULES: Rule[] = [
  {
    test: /9\.9|工具包|后端变现|加群|漏斗/,
    answer: (atlas, locale) =>
      locale === 'en'
        ? enPath(
            atlas,
            'case-99-backend',
            'This is the classic "lose money up front, earn it at the back" structure. The ¥9.9 item is not the product; it is a filter for people willing to pay.',
          )
        : zhPath(atlas, 'case-99-backend', '这是最常见的一种「前端亏钱、后端赚钱」结构。关键不是 9.9 元本身，而是它把愿意掏钱的人筛了出来。'),
  },
  {
    test: /免费观众|不付钱|注意力|IAA|广告变现|free viewer|attention|ad-supported/i,
    answer: (atlas, locale) =>
      locale === 'en'
        ? enPath(
            atlas,
            'why-free-viewers-matter',
            'Free viewers are not "freeloaders": they pay with attention and data, and the platform sells that attention to advertisers.',
          )
        : zhPath(atlas, 'why-free-viewers-matter', '免费观众不是「白看的人」，他们付出的是注意力和数据，平台把这些卖给了广告主。'),
  },
  {
    test: /100\s*元|钱.{0,4}(去哪|流向)|充值|分账|流水|100 yuan|where.*money|recharge|revenue share/i,
    answer: (atlas, locale) =>
      locale === 'en'
        ? enPath(
            atlas,
            'where-100-yuan-goes',
            'A top-up is reduced by payment/channel fees and the platform share before it reaches the content side; then settlement timing decides when it is actually cash.',
          )
        : zhPath(atlas, 'where-100-yuan-goes', '一笔充值要经过渠道费、平台抽成、发行代理，最后才到内容方；再算账期，才是能用的钱。'),
  },
  {
    test: /亏损|亏钱|不赚钱|局部最优|全局|losing money|unprofitable|local optimum|global/i,
    answer: (atlas, locale) =>
      locale === 'en'
        ? enPath(
            atlas,
            'workflow-loss',
            '"Great work, still losing money" is usually a revenue-structure problem, not a technology problem: one-off income cannot cover ongoing costs.',
          )
        : zhPath(atlas, 'workflow-loss', '「做得很好却亏钱」通常不是技术问题，而是收入结构问题：一次性收入撑不起持续成本。'),
  },
  {
    test: /镜头成本|成本|贵|便宜|shot cost|cost per shot|expensive|cheap/i,
    answer: (_atlas, locale) => ({
      text:
        locale === 'en'
          ? 'Do not compare price per generation. Compare **effective shot cost**: total generation spend ÷ usable shots.\nExample (assumed parameters): model A at ¥3/clip, 10% usable rate, 2 retries → about ¥60 per usable shot; model B at ¥12/clip, 50% usable → about ¥29.\nOpen the economics drawer to change the parameters yourself.'
          : '别只看单次生成价。真正该算的是「有效镜头成本」：总生成成本 ÷ 可用镜头数。\n举例（假设参数）：A 模型 3 元/条、可用率 10%、重试 2 次 → 约 60 元一条可用；B 模型 12 元/条、可用率 50% → 约 29 元。\n右下角「经济模型」里可以直接改参数自己算。',
      ops: [{ op: 'focus_node', nodeId: 'effective-shot-cost' }] as CopilotOp[],
    }),
  },
  {
    test: /怎么(诞生|做出来|生产)|流程|生命周期|how.*(made|born)|production|lifecycle/i,
    answer: (atlas, locale) =>
      locale === 'en'
        ? enPath(
            atlas,
            'how-a-drama-is-born',
            'A short drama is not just "shot then released": demand signals, scripts, storyboards, generation, editing, QC and distribution form a chain.',
          )
        : zhPath(atlas, 'how-a-drama-is-born', '一部短剧不是「拍完就完」，而是从需求数据一路推到观众付费的过程。'),
  },
  {
    test: /提示词|prompt/i,
    answer: (atlas, locale) =>
      locale === 'en'
        ? enPath(
            atlas,
            'prompt-as-product',
            'Prompts sell because they turn uncertainty into reproducibility. But a prompt pack alone is rarely a moat.',
          )
        : zhPath(atlas, 'prompt-as-product', '提示词能卖钱，是因为它把「不确定性」换成了「可复现」。但它本身不构成壁垒。'),
  },
]

/** 无模型可用时的本地规则回答：不依赖网络，明确标注不是模型输出。 */
export function localCopilot(
  atlas: AtlasIndex,
  state: AtlasState,
  question: string,
  locale: Locale = 'zh-CN',
): LocalReply {
  const en = locale === 'en'
  const rule = RULES.find((r) => r.test.test(question))
  if (rule) {
    const { text, ops } = rule.answer(atlas, locale)
    return {
      reply: `${text}\n\n> ${en ? 'Generated by local knowledge rules (no model connected); it only locates knowledge and paths.' : '以上来自本地知识规则（未连接模型服务），只做知识定位与路径引导。'}`,
      ops,
      engine: 'local-rules',
    }
  }

  const hit = atlas.domain.entities.find((e) => question.includes(e.name) && e.name.length >= 2)
  if (hit) {
    const relations = relationsOf(atlas, hit.id)
      .slice(0, 5)
      .map((r) => `- ${atlas.kindById.get(r.kind)?.label ?? r.kind}: ${r.plain}`)
      .join('\n')
    return {
      reply: en
        ? `**${hit.name}**\n\n${hit.plain}\n\n${hit.pro}\n\n**Connections**\n${relations || '- none recorded'}\n\n> Generated by local knowledge rules (no model connected).`
        : `**${hit.name}**（${hit.en}）\n\n${hit.plain}\n\n${hit.pro}\n\n**它和谁有关系**\n${relations || '- 暂无记录'}\n\n> 以上来自本地知识规则（未连接模型服务）。`,
      ops: [{ op: 'focus_node', nodeId: hit.id }],
      engine: 'local-rules',
    }
  }

  if (state.selectedId) {
    const selected = atlas.entityById.get(state.selectedId)
    if (selected) {
      return {
        reply: en
          ? `You are looking at **${selected.name}**. ${selected.plain}\n\nTry asking:\n- How does it make money?\n- Who trades with it upstream and downstream?\n- Switch to the money-flow view to trace the cash.\n\n> Generated by local knowledge rules (no model connected).`
          : `你正在看「${selected.name}」。${selected.plain}\n\n可以试试：\n- 它靠什么赚钱？\n- 它和上下游谁有交易关系？\n- 换成「资金流向」视角看看钱怎么走。\n\n> 以上来自本地知识规则（未连接模型服务）；配置模型服务后可获得完整对话能力。`,
        ops: [{ op: 'highlight_nodes', nodeIds: [selected.id], label: en ? 'current node' : '当前查看' }],
        engine: 'local-rules',
      }
    }
  }

  return {
    reply: en
      ? 'I can walk you through the industry map. Try asking:\n\n- How is a short drama made?\n- Where does the ¥100 top-up go?\n- Why do free viewers have value?\n- How does a ¥9.9 toolkit make money?\n- Who is involved in one AI video generation?\n\n> No model service is configured; these are local rules. The map works fully offline.'
      : '我可以带你在产业地图里找答案。试试问我：\n\n- 一部短剧如何诞生？\n- 观众充的 100 元去哪了？\n- 免费观众为什么值钱？\n- 9.9 元工具包怎么赚钱？\n- 一次 AI 视频生成涉及谁？\n\n> 当前未配置模型服务，以上为本地规则回复；地图本身不依赖模型即可完整使用。',
    ops: [],
    engine: 'local-rules',
  }
}
