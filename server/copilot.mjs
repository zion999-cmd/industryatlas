// @ts-check
/**
 * 最小 Copilot 代理：只做「转发 + 凭证保护」，不建设业务后端。
 *
 * - API Key 只从请求体（用户在界面里输入，存在浏览器本地）或服务端环境变量读取。
 * - 不写入代码、构建产物或 Git；错误信息不会回显凭证。
 * - 模型服务需兼容 OpenAI Chat Completions 接口。
 */

const MAX_BODY_BYTES = 512 * 1024
const UPSTREAM_TIMEOUT_MS = Number(process.env.ATLAS_TIMEOUT_MS ?? 60000)

/** @typedef {{ baseUrl?: string, model?: string, apiKey?: string }} CopilotConfig */

/** @param {CopilotConfig} [config] @returns {CopilotConfig} */
export function resolveConfig(config = {}) {
  return {
    baseUrl: (config.baseUrl || process.env.ATLAS_BASE_URL || process.env.OPENAI_BASE_URL || '').trim(),
    model: (config.model || process.env.ATLAS_MODEL || process.env.OPENAI_MODEL || '').trim(),
    apiKey: (config.apiKey || process.env.ATLAS_API_KEY || process.env.OPENAI_API_KEY || '').trim(),
  }
}

/** @param {string} baseUrl */
function completionsUrl(baseUrl) {
  const trimmed = baseUrl.replace(/\/+$/, '')
  if (/\/chat\/completions$/.test(trimmed)) return trimmed
  return `${trimmed}/chat/completions`
}

/** @param {import('node:http').ServerResponse} res @param {number} status @param {unknown} payload */
function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(body)
}

/** @param {import('node:http').IncomingMessage} req */
async function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    /** @type {Buffer[]} */
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new Error('payload_too_large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch {
        reject(new Error('invalid_json'))
      }
    })
    req.on('error', reject)
  })
}

/**
 * 处理 POST /api/copilot 与 GET /api/copilot/status。
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @returns {Promise<boolean>} 是否已处理该请求
 */
export async function handleCopilotRequest(req, res) {
  const url = req.url ?? ''
  if (!url.startsWith('/api/copilot')) return false

  if (req.method === 'GET' && url.startsWith('/api/copilot/status')) {
    const cfg = resolveConfig()
    sendJson(res, 200, {
      serverKeyConfigured: Boolean(cfg.apiKey),
      baseUrl: cfg.baseUrl || null,
      model: cfg.model || null,
    })
    return true
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'method_not_allowed' })
    return true
  }

  /** @type {any} */
  let body
  try {
    body = await readBody(req)
  } catch (error) {
    const reason = /** @type {Error} */ (error).message
    sendJson(res, reason === 'payload_too_large' ? 413 : 400, { error: reason })
    return true
  }

  const cfg = resolveConfig(body.config ?? {})
  if (!cfg.apiKey) {
    sendJson(res, 400, {
      error: 'missing_credentials',
      message: '未配置模型服务凭证：请在 Copilot 设置里填写，或设置服务端环境变量 ATLAS_API_KEY。',
    })
    return true
  }
  if (!cfg.baseUrl || !/^https?:\/\//i.test(cfg.baseUrl)) {
    sendJson(res, 400, {
      error: 'invalid_base_url',
      message: '模型服务地址必须是 http(s) URL，例如 https://api.openai.com/v1。',
    })
    return true
  }
  if (!cfg.model) {
    sendJson(res, 400, { error: 'missing_model', message: '请填写模型名称，例如 gpt-4o-mini。' })
    return true
  }
  const messages = Array.isArray(body.messages) ? body.messages : []
  if (messages.length === 0) {
    sendJson(res, 400, { error: 'missing_messages' })
    return true
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS)
  try {
    const upstream = await fetch(completionsUrl(cfg.baseUrl), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        messages,
        temperature: 0.4,
        max_tokens: 1400,
      }),
      signal: controller.signal,
    })

    const text = await upstream.text()
    if (!upstream.ok) {
      sendJson(res, 502, {
        error: 'upstream_error',
        status: upstream.status,
        message: `模型服务返回 ${upstream.status}`,
        detail: text.slice(0, 400),
      })
      return true
    }

    /** @type {any} */
    let data
    try {
      data = JSON.parse(text)
    } catch {
      sendJson(res, 502, { error: 'upstream_invalid_json', detail: text.slice(0, 400) })
      return true
    }

    const content = data?.choices?.[0]?.message?.content
    sendJson(res, 200, {
      content: typeof content === 'string' ? content : '',
      model: data?.model ?? cfg.model,
      usage: data?.usage ?? null,
    })
    return true
  } catch (error) {
    const aborted = /** @type {Error} */ (error).name === 'AbortError'
    sendJson(res, aborted ? 504 : 502, {
      error: aborted ? 'upstream_timeout' : 'upstream_unreachable',
      message: aborted ? '模型服务响应超时' : '无法连接模型服务，请检查地址与网络',
    })
    return true
  } finally {
    clearTimeout(timer)
  }
}
