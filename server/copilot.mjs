// @ts-check
/**
 * 最小 Copilot 代理：只做「转发 + 凭证保护」，不建设业务后端。
 *
 * 两种模式，凭证与地址严格隔离：
 * 1. server 模式 —— 使用服务端环境变量里的 Key，**只能**发往服务端配置的地址，
 *    客户端传入 baseUrl 会被拒绝（防止服务端凭证被送往任意地址）。
 * 2. user 模式 —— 用户自带 Key，必须同时提供 baseUrl 与 model，
 *    不会继承服务端 Key 或服务端地址。
 *
 * 其他约束：仅接受同源/白名单来源的 JSON 请求；不记录、不回显凭证；
 * 上游错误正文不转发给客户端。
 */

import { readPiProfileCached } from './pi-config.mjs'
import { checkProxyAccess, shouldBlockRemoteBind } from './security.mjs'

const MAX_BODY_BYTES = 512 * 1024
const UPSTREAM_TIMEOUT_MS = Number(process.env.ATLAS_TIMEOUT_MS ?? 60000)

/**
 * @typedef {{ baseUrl?: string, model?: string, apiKey?: string }} CopilotConfig
 * @typedef {{ ok: true, mode: 'server'|'user', config: { baseUrl: string, model: string, apiKey: string } }
 *   | { ok: false, status: number, code: string, message: string }} ResolveResult
 */

/** @param {unknown} value */
const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** @param {unknown} value */
function asTrimmedString(value) {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') return null
  return value.trim()
}

/** @param {string} baseUrl */
export function normalizeBaseUrl(baseUrl) {
  try {
    const url = new URL(baseUrl)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (url.username || url.password) return null
    return url.toString().replace(/\/+$/, '')
  } catch {
    return null
  }
}

/**
 * 解析请求中的模型配置，严格隔离「服务端凭证」与「客户端地址」。
 * @param {unknown} rawConfig
 * @param {Record<string, string | undefined>} env
 * @param {{ baseUrl?: string, model?: string, apiKey?: string } | null} piProfile 本机 Pi 配置（服务端侧，只读）
 * @returns {ResolveResult}
 */
export function resolveRequestConfig(rawConfig, env = process.env, piProfile = null) {
  if (rawConfig !== undefined && rawConfig !== null && !isPlainObject(rawConfig)) {
    return { ok: false, status: 400, code: 'invalid_config', message: 'config 必须是对象' }
  }
  const config = /** @type {CopilotConfig} */ (rawConfig ?? {})
  const baseUrl = asTrimmedString(config.baseUrl)
  const model = asTrimmedString(config.model)
  const apiKey = asTrimmedString(config.apiKey)
  if (baseUrl === null || model === null || apiKey === null) {
    return { ok: false, status: 400, code: 'invalid_config', message: 'config 字段必须是字符串' }
  }
  if (model && !/^[\w.:/@-]{1,120}$/.test(model)) {
    return { ok: false, status: 400, code: 'invalid_model', message: '模型名称包含非法字符' }
  }

  // 服务端配置优先级：显式环境变量 > 本机 Pi provider（两者都在服务端，客户端无法指定地址）
  const envBaseUrl = asTrimmedString(env.ATLAS_BASE_URL || env.OPENAI_BASE_URL || '') ?? ''
  const envApiKey = asTrimmedString(env.ATLAS_API_KEY || env.OPENAI_API_KEY || '') ?? ''
  const envModel = asTrimmedString(env.ATLAS_MODEL || env.OPENAI_MODEL || '') ?? ''
  const serverBaseUrl = envBaseUrl || (asTrimmedString(piProfile?.baseUrl ?? '') ?? '')
  const serverApiKey = envApiKey || (asTrimmedString(piProfile?.apiKey ?? '') ?? '')
  const serverModel = envModel || (asTrimmedString(piProfile?.model ?? '') ?? '')

  // 用户自带凭证：只能用用户自己的地址，绝不继承服务端配置
  if (apiKey) {
    if (!baseUrl) {
      return {
        ok: false,
        status: 400,
        code: 'user_mode_requires_base_url',
        message: '使用自定义凭证时必须同时填写模型服务地址。',
      }
    }
    if (!model) {
      return {
        ok: false,
        status: 400,
        code: 'user_mode_requires_model',
        message: '使用自定义凭证时必须同时填写模型名称。',
      }
    }
    const normalized = normalizeBaseUrl(baseUrl)
    if (!normalized) {
      return {
        ok: false,
        status: 400,
        code: 'invalid_base_url',
        message: '模型服务地址必须是 http(s) URL，且不能包含账号密码。',
      }
    }
    return {
      ok: true,
      mode: 'user',
      config: { baseUrl: normalized, model, apiKey },
    }
  }

  // 没带用户凭证：只允许使用服务端配置的地址
  if (baseUrl) {
    return {
      ok: false,
      status: 400,
      code: 'config_conflict',
      message:
        '服务端凭证只能用于服务端配置的模型地址；如需自定义地址，请同时填写你自己的 API Key。',
    }
  }
  // 环境变量与本机 Pi 配置是两套完整来源：Key 与 Base URL 不允许跨来源拼装，
  // 否则可能出现「Pi 的 Key 发往环境变量指定的地址」这类错配。
  if (Boolean(envApiKey) !== Boolean(envBaseUrl)) {
    return {
      ok: false,
      status: 500,
      code: 'server_misconfigured',
      message: '环境变量 ATLAS_API_KEY 与 ATLAS_BASE_URL 必须同时提供，不能与 Pi 配置混用。',
    }
  }
  if (!serverApiKey) {
    return {
      ok: false,
      status: 400,
      code: 'missing_credentials',
      message: '未配置模型服务凭证：请在 Copilot 设置里填写，或设置服务端环境变量 ATLAS_API_KEY。',
    }
  }
  if (!model && !serverModel) {
    return {
      ok: false,
      status: 500,
      code: 'server_misconfigured',
      message: '服务端模型名称未配置（ATLAS_MODEL）。',
    }
  }
  const normalizedServer = normalizeBaseUrl(serverBaseUrl)
  if (!normalizedServer) {
    return {
      ok: false,
      status: 500,
      code: 'server_misconfigured',
      message: '服务端模型地址未配置或非法（ATLAS_BASE_URL）。',
    }
  }
  return {
    ok: true,
    mode: 'server',
    config: {
      baseUrl: normalizedServer,
      model: model || serverModel,
      apiKey: serverApiKey,
    },
  }
}

/** @param {string} baseUrl */
function completionsUrl(baseUrl) {
  if (/\/chat\/completions$/.test(baseUrl)) return baseUrl
  return `${baseUrl}/chat/completions`
}

/** @param {import('node:http').ServerResponse} res @param {number} status @param {unknown} payload */
function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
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
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
        if (!isPlainObject(parsed)) {
          reject(new Error('invalid_body'))
          return
        }
        resolve(parsed)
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
 * @param {{ port?: number, host?: string }} [options]
 * @returns {Promise<boolean>} 是否已处理该请求
 */
export async function handleCopilotRequest(req, res, options = {}) {
  const url = req.url ?? ''
  if (!url.startsWith('/api/copilot')) return false
  const port = Number(options.port ?? process.env.PORT ?? 5173)
  const host = options.host ?? process.env.HOST ?? '127.0.0.1'

  // Host/Origin 校验先于一切：包括 /status，避免通过 DNS Rebinding 探测配置
  const access = checkProxyAccess(req.headers, { port, host })
  if (!access.ok) {
    sendJson(res, access.status, { error: access.code, message: access.message })
    return true
  }

  const piProfile = await readPiProfileCached()

  // 运行期再次检查：Pi 配置可能在启动后变化，不能让远程绑定借机使用服务端凭证
  if (shouldBlockRemoteBind(host, process.env, piProfile)) {
    sendJson(res, 503, {
      error: 'server_credentials_on_remote_bind',
      message: '非本机绑定下禁止使用服务端凭证；请改绑 127.0.0.1 或移除服务端配置。',
    })
    return true
  }

  if (req.method === 'GET' && url.startsWith('/api/copilot/status')) {
    const resolved = resolveRequestConfig({}, process.env, piProfile)
    const envKey = Boolean(process.env.ATLAS_API_KEY || process.env.OPENAI_API_KEY)
    const active = resolved.ok && resolved.mode === 'server'
    let baseUrlHost = null
    if (active) {
      try {
        baseUrlHost = new URL(resolved.config.baseUrl).hostname
      } catch {
        baseUrlHost = null
      }
    }
    sendJson(res, 200, {
      serverKeyConfigured: active,
      serverMode: resolved.ok ? resolved.mode : null,
      // 只说明凭证来源，不回显地址路径与凭证；模型名与域名不是机密，便于用户确认当前配置
      source: active ? (envKey ? 'env' : piProfile ? 'pi' : null) : null,
      model: active ? resolved.config.model || null : null,
      baseUrlHost,
      provider: active && !envKey ? piProfile?.provider ?? null : active ? 'env' : null,
    })
    return true
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'method_not_allowed' })
    return true
  }

  const contentType = String(req.headers['content-type'] ?? '')
  if (!contentType.toLowerCase().includes('application/json')) {
    sendJson(res, 415, { error: 'unsupported_media_type', message: '只接受 application/json 请求。' })
    return true
  }

  /** @type {any} */
  let body
  try {
    body = await readBody(req)
  } catch (error) {
    const reason = /** @type {Error} */ (error).message
    const status = reason === 'payload_too_large' ? 413 : 400
    sendJson(res, status, { error: reason })
    return true
  }

  const resolved = resolveRequestConfig(body.config, process.env, piProfile)
  if (!resolved.ok) {
    sendJson(res, resolved.status, { error: resolved.code, message: resolved.message })
    return true
  }

  const messages = Array.isArray(body.messages) ? body.messages : []
  if (
    messages.length === 0 ||
    messages.some(
      (/** @type {any} */ m) =>
        !m ||
        typeof m !== 'object' ||
        (m.role !== 'system' && m.role !== 'user' && m.role !== 'assistant') ||
        typeof m.content !== 'string',
    )
  ) {
    sendJson(res, 400, { error: 'invalid_messages', message: 'messages 必须是合法的对话数组。' })
    return true
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS)
  try {
    const upstream = await fetch(completionsUrl(resolved.config.baseUrl), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${resolved.config.apiKey}`,
      },
      body: JSON.stringify({
        model: resolved.config.model,
        messages,
        temperature: 0.4,
        max_tokens: 1400,
      }),
      signal: controller.signal,
    })

    if (!upstream.ok) {
      // 不转发上游正文，避免把凭证/内部信息带到客户端
      sendJson(res, 502, {
        error: 'upstream_error',
        status: upstream.status,
        message: `模型服务返回 ${upstream.status}，请检查服务地址、模型名称与凭证。`,
      })
      return true
    }

    /** @type {any} */
    let data
    try {
      data = await upstream.json()
    } catch {
      sendJson(res, 502, { error: 'upstream_invalid_json', message: '模型服务返回了无法解析的内容。' })
      return true
    }

    const content = data?.choices?.[0]?.message?.content
    sendJson(res, 200, {
      content: typeof content === 'string' ? content : '',
      model: data?.model ?? resolved.config.model,
      mode: resolved.mode,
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
