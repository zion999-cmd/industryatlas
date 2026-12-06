import type { AtlasIndex } from './atlas'
import { entityName, relationsOf } from './atlas'
import type { CopilotOp } from './copilot'
import type { AtlasState } from './state'

export interface LocalReply {
  reply: string
  ops: CopilotOp[]
  /** 明确标记这不是模型输出 */
  engine: 'local-rules'
}

interface Rule {
  test: RegExp
  answer: (atlas: AtlasIndex) => { text: string; ops: CopilotOp[] }
}

const pathAnswer = (atlas: AtlasIndex, pathId: string, intro: string): { text: string; ops: CopilotOp[] } => {
  const path = atlas.pathById.get(pathId)
  if (!path) return { text: '这条路径还没有准备好。', ops: [] }
  const steps = path.steps
    .map((s, i) => `${i + 1}. **${entityName(atlas, s.nodeId)}** — ${s.question}`)
    .join('\n')
  return {
    text: `${intro}\n\n**${path.title}**\n${path.promise}\n\n${steps}\n\n点下面的「开始这条路径」，地图会一步步带你走。`,
    ops: [{ op: 'show_path', pathId }],
  }
}

const RULES: Rule[] = [
  {
    test: /9\.9|工具包|后端变现|加群|漏斗/,
    answer: (atlas) =>
      pathAnswer(
        atlas,
        'case-99-backend',
        '这是最常见的一种「前端亏钱、后端赚钱」结构。关键不是 9.9 元本身，而是它把愿意掏钱的人筛了出来。',
      ),
  },
  {
    test: /免费观众|不付钱|注意力|IAA|广告变现/,
    answer: (atlas) =>
      pathAnswer(
        atlas,
        'why-free-viewers-matter',
        '免费观众不是「白看的人」，他们付出的是注意力和数据，平台把这些卖给了广告主。',
      ),
  },
  {
    test: /100\s*元|钱.{0,4}(去哪|流向)|充值|分账|流水/,
    answer: (atlas) =>
      pathAnswer(
        atlas,
        'where-100-yuan-goes',
        '一笔充值要经过渠道费、平台抽成、发行代理，最后才到内容方；再算账期，才是能用的钱。',
      ),
  },
  {
    test: /亏损|亏钱|不赚钱|局部最优|全局/,
    answer: (atlas) =>
      pathAnswer(
        atlas,
        'workflow-loss',
        '「做得很好却亏钱」通常不是技术问题，而是收入结构问题：一次性收入撑不起持续成本。',
      ),
  },
  {
    test: /镜头成本|成本|贵|便宜/,
    answer: () => ({
      text:
        '别只看单次生成价。真正该算的是「有效镜头成本」：总生成成本 ÷ 可用镜头数。\n' +
        '举例（假设参数）：A 模型 3 元/条、可用率 10%、重试 2 次 → 约 60 元一条可用；B 模型 12 元/条、可用率 50% → 约 29 元。\n' +
        '右下角「经济模型」里可以直接改参数自己算。',
      ops: [{ op: 'focus_node', nodeId: 'effective-shot-cost' }],
    }),
  },
  {
    test: /怎么(诞生|做出来|生产)|流程|生命周期/,
    answer: (atlas) =>
      pathAnswer(
        atlas,
        'how-a-drama-is-born',
        '一部短剧不是「拍完就完」，而是从需求数据一路推到观众付费的过程。',
      ),
  },
  {
    test: /提示词|prompt/i,
    answer: (atlas) =>
      pathAnswer(
        atlas,
        'prompt-as-product',
        '提示词能卖钱，是因为它把「不确定性」换成了「可复现」。但它本身不构成壁垒。',
      ),
  },
]

export function localCopilot(atlas: AtlasIndex, state: AtlasState, question: string): LocalReply {
  const rule = RULES.find((r) => r.test.test(question))
  if (rule) {
    const { text, ops } = rule.answer(atlas)
    return { reply: `${text}\n\n> 以上来自本地知识规则（未连接模型服务），只做知识定位与路径引导。`, ops, engine: 'local-rules' }
  }

  // 直接命中节点名时，给出该节点的档案摘要
  const hit = atlas.domain.entities.find(
    (e) => question.includes(e.name) && e.name.length >= 2,
  )
  if (hit) {
    const relations = relationsOf(atlas, hit.id)
      .slice(0, 5)
      .map((r) => `- ${atlas.kindById.get(r.kind)?.label ?? r.kind}：${r.plain}`)
      .join('\n')
    return {
      reply: `**${hit.name}**（${hit.en}）\n\n${hit.plain}\n\n${hit.pro}\n\n**它和谁有关系**\n${relations || '- 暂无记录'}\n\n> 以上来自本地知识规则（未连接模型服务）。`,
      ops: [{ op: 'focus_node', nodeId: hit.id }],
      engine: 'local-rules',
    }
  }

  if (state.selectedId) {
    const selected = atlas.entityById.get(state.selectedId)
    if (selected) {
      return {
        reply: `你正在看「${selected.name}」。${selected.plain}\n\n可以试试：\n- 它靠什么赚钱？\n- 它和上下游谁有交易关系？\n- 换成「资金流向」视角看看钱怎么走。\n\n> 以上来自本地知识规则（未连接模型服务）；配置模型服务后可获得完整对话能力。`,
        ops: [{ op: 'highlight_nodes', nodeIds: [selected.id], label: '当前查看' }],
        engine: 'local-rules',
      }
    }
  }

  return {
    reply:
      '我可以带你在产业地图里找答案。试试问我：\n\n- 一部短剧如何诞生？\n- 观众充的 100 元去哪了？\n- 免费观众为什么值钱？\n- 9.9 元工具包怎么赚钱？\n- 一次 AI 视频生成涉及谁？\n\n> 当前未配置模型服务，以上为本地规则回复；地图本身不依赖模型即可完整使用。',
    ops: [],
    engine: 'local-rules',
  }
}
