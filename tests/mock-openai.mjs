// @ts-check
/**
 * 测试用 Mock 模型服务（OpenAI Chat Completions 兼容）。
 * 仅用于契约测试：验证「界面 → 本地代理 → 模型接口 → 结构化操作 → 地图」这条链路。
 * 它不代表真实模型能力，也不参与任何验收结论。
 */
import { createServer } from 'node:http'

const port = Number(process.env.MOCK_MODEL_PORT ?? 4319)

/** @param {string} question */
function replyFor(question) {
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
    try {
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      const messages = body.messages ?? []
      const last = messages[messages.length - 1]
      question = String(last?.content ?? '')
    } catch {
      /* ignore */
    }
    const payload = replyFor(question)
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

server.listen(port, '127.0.0.1', () => {
  console.log(`mock model listening on http://127.0.0.1:${port}/v1`)
})
