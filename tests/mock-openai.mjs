// @ts-check
/**
 * 测试用 Mock 模型服务（OpenAI Chat Completions 兼容）。
 * 仅用于契约测试：验证「界面 → 本地代理 → 模型接口 → 结构化操作 → 地图」这条链路。
 * 它不代表真实模型能力，也不参与任何验收结论。
 */
import { createServer } from 'node:http'

const port = Number(process.env.MOCK_MODEL_PORT ?? 4319)

/** @param {string} question @param {string} system */
function replyFor(question, system = '') {
  if (question.includes('__ctxprobe__')) {
    const probe = {
      case99: system.includes('9.9 元工具包的后端链路'),
      freeAudience: system.includes('不等于每位观众都贡献净利润'),
      toolVendor: system.includes('工具生产商（tool-vendor'),
      profileFields: system.includes('如何收费'),
      chain: system.includes('经营链路'),
      brief: system.includes('【知识简报】'),
      certainty: system.includes('事实性质'),
      contrast: system.includes('概念辨析（易混概念的真实区别）'),
      market: system.includes('交易市场'),
      productCatalog: system.includes('商品目录：P'),
      productEvidence: system.includes('市场样本：OBS'),
      enPrompt: system.includes('You are the AI Copilot'),
      enBrief: system.includes('Plain:'),
      econContext: /EM\d{2}/.test(system) && /经济模型上下文|economic model context/i.test(system),
    }
    return {
      reply: `PROBE ${JSON.stringify(probe)}`,
      ops: [],
    }
  }
  if (question.includes('too many ops')) {
    return {
      reply: 'Executing too many map operations on purpose.',
      ops: [
        { op: 'focus_node', nodeId: 'video-gen' },
        { op: 'focus_node', nodeId: 'image-gen' },
        { op: 'focus_node', nodeId: 'prompt' },
        { op: 'focus_node', nodeId: 'script' },
      ],
    }
  }
  if (question.includes('展开邻居')) {
    return {
      reply: '展开 workflow 的两层邻居，看看它的上下游到底有哪些。',
      ops: [{ op: 'expand_neighbors', nodeId: 'workflow', depth: 2 }],
    }
  }
  if (question.includes('展开工序')) {
    return {
      reply: '在流程视角里展开「视频生成」的邻居，看它的上下游。',
      ops: [{ op: 'expand_neighbors', nodeId: 'video-production', depth: 2 }],
    }
  }
  if (question.includes('高亮远处')) {
    return {
      reply: '在展开邻居的同时高亮三个视角外节点。',
      ops: [
        { op: 'highlight_nodes', nodeIds: ['case-99-funnel', 'free-audience', 'paid-audience'], label: '远处节点' },
      ],
    }
  }
  if (question.includes('高亮视角外')) {
    return {
      reply: '高亮三个观众与广告主节点，其中广告主不在产业链结构视角里。',
      ops: [{ op: 'highlight_nodes', nodeIds: ['free-audience', 'paid-audience', 'advertiser'], label: '观众与广告主' }],
    }
  }
  if (question.includes('9.9')) {
    return {
      reply: '9.9 元不是利润来源，而是筛选入口。**真正赚钱的是后端。**\n- 前端：低价筛选付费意愿\n- 中端：社群与课程\n- 后端：软件订阅、Token 消耗、陪跑',
      ops: [
        { op: 'focus_node', nodeId: 'case-99-funnel' },
        { op: 'show_path', pathId: 'case-99-backend' },
      ],
    }
  }
  if (question.includes('未知节点')) {
    return {
      reply: '我给你一个不存在的节点，看看地图会不会乱跳。',
      ops: [
        { op: 'focus_node', nodeId: 'this-node-does-not-exist' },
        { op: 'switch_view', viewId: 'no-such-view' },
        { op: 'highlight_nodes', nodeIds: ['free-audience', 'paid-audience'] },
      ],
    }
  }
  if (question.includes('观众')) {
    return {
      reply: '免费观众通过**注意力**换取内容，平台把注意力卖给广告主。',
      ops: [{ op: 'focus_node', nodeId: 'attention-exchange' }],
    }
  }
  return {
    reply: '这是 Mock 模型的回答，用于验证结构化操作契约。',
    ops: [{ op: 'focus_node', nodeId: 'workflow' }],
  }
}

const server = createServer((req, res) => {
  if (req.method !== 'POST' || !req.url?.endsWith('/chat/completions')) {
    res.writeHead(404, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: 'not_found' }))
    return
  }
  /** @type {Buffer[]} */
  const chunks = []
  req.on('data', (c) => chunks.push(c))
  req.on('end', () => {
    let question = ''
    let system = ''
    try {
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      const messages = body.messages ?? []
      const last = messages[messages.length - 1]
      question = String(last?.content ?? '')
      system = String(messages[0]?.content ?? '')
    } catch {
      /* ignore */
    }
    const payload = replyFor(question, system)
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(
      JSON.stringify({
        id: 'mock-1',
        model: 'mock-model',
        choices: [{ index: 0, message: { role: 'assistant', content: JSON.stringify(payload) } }],
        usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 },
      }),
    )
  })
})

server.on('error', (error) => {
  console.error(`mock model failed on port ${port}: ${error.message}`)
  process.exit(1)
})

server.listen(port, '127.0.0.1', () => {
  console.log(`mock model listening on http://127.0.0.1:${port}/v1`)
})
