import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createServer, type Server } from 'node:http'
import { handleCopilotRequest, resolveRequestConfig, checkRequestOrigin } from '../../server/copilot.mjs'

const ENV_KEYS = ['ATLAS_API_KEY', 'ATLAS_BASE_URL', 'ATLAS_MODEL', 'OPENAI_API_KEY', 'OPENAI_BASE_URL', 'OPENAI_MODEL'] as const
const savedEnv: Record<string, string | undefined> = {}

beforeEach(() => {
  for (const key of ENV_KEYS) {
    savedEnv[key] = process.env[key]
    delete process.env[key]
  }
})

function setEnv(values: Record<string, string>) {
  for (const [key, value] of Object.entries(values)) process.env[key] = value
}

describe('配置解析：用户凭证与服务端凭证严格隔离', () => {
  it('服务端模式：只使用服务端地址与模型', () => {
    const result = resolveRequestConfig({}, { ATLAS_API_KEY: 'sk-server', ATLAS_BASE_URL: 'https://api.example.com/v1', ATLAS_MODEL: 'server-model' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.mode).toBe('server')
    expect(result.config.baseUrl).toBe('https://api.example.com/v1')
    expect(result.config.apiKey).toBe('sk-server')
    expect(result.config.model).toBe('server-model')
  })

  it('服务端模式允许客户端改模型名，但拒绝客户端改地址', () => {
    const ok = resolveRequestConfig({ model: 'client-model' }, { ATLAS_API_KEY: 'sk-server', ATLAS_BASE_URL: 'https://api.example.com/v1' })
    expect(ok.ok && ok.config.model).toBe('client-model')

    const conflict = resolveRequestConfig({ baseUrl: 'https://evil.example.com/v1' }, { ATLAS_API_KEY: 'sk-server', ATLAS_BASE_URL: 'https://api.example.com/v1' })
    expect(conflict.ok).toBe(false)
    if (!conflict.ok) expect(conflict.code).toBe('config_conflict')
  })

  it('用户模式：使用用户地址与用户 Key，不继承服务端任何配置', () => {
    const result = resolveRequestConfig(
      { baseUrl: 'https://user.example.com/v1', model: 'user-model', apiKey: 'sk-user' },
      { ATLAS_API_KEY: 'sk-server', ATLAS_BASE_URL: 'https://api.example.com/v1', ATLAS_MODEL: 'server-model' },
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.mode).toBe('user')
    expect(result.config.baseUrl).toBe('https://user.example.com/v1')
    expect(result.config.apiKey).toBe('sk-user')
    expect(result.config.model).toBe('user-model')
  })

  it('用户模式缺少地址或模型时拒绝，而不是继承服务端配置', () => {
    const noBase = resolveRequestConfig({ apiKey: 'sk-user', model: 'm' }, { ATLAS_API_KEY: 'sk-server', ATLAS_BASE_URL: 'https://api.example.com/v1' })
    expect(noBase.ok).toBe(false)
    if (!noBase.ok) expect(noBase.code).toBe('user_mode_requires_base_url')

    const noModel = resolveRequestConfig({ apiKey: 'sk-user', baseUrl: 'https://user.example.com/v1' }, {})
    expect(noModel.ok).toBe(false)
    if (!noModel.ok) expect(noModel.code).toBe('user_mode_requires_model')
  })

  it('拒绝非法协议、URL 内嵌账号、非法类型', () => {
    const badProtocol = resolveRequestConfig({ apiKey: 'k', model: 'm', baseUrl: 'file:///etc/passwd' }, {})
    expect(badProtocol.ok).toBe(false)
    if (!badProtocol.ok) expect(badProtocol.code).toBe('invalid_base_url')

    const withCreds = resolveRequestConfig({ apiKey: 'k', model: 'm', baseUrl: 'https://u:p@host/v1' }, {})
    expect(withCreds.ok).toBe(false)

    for (const bad of [[], 'string', 42, true]) {
      const result = resolveRequestConfig(bad, {})
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.code).toBe('invalid_config')
    }

    const badType = resolveRequestConfig({ apiKey: 123 }, {})
    expect(badType.ok).toBe(false)
    if (!badType.ok) expect(badType.code).toBe('invalid_config')
  })

  it('没有任何凭证时返回 missing_credentials', () => {
    const result = resolveRequestConfig({}, {})
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('missing_credentials')
  })
})

describe('跨来源与媒体类型检查', () => {
  it('同源请求通过，跨站与白名单外来源被拒绝', () => {
    expect(checkRequestOrigin({ host: '127.0.0.1:5173', origin: 'http://127.0.0.1:5173' }).ok).toBe(true)
    expect(checkRequestOrigin({ host: '127.0.0.1:5173', origin: 'https://evil.example' }).ok).toBe(false)
    expect(checkRequestOrigin({ host: '127.0.0.1:5173', 'sec-fetch-site': 'cross-site' }).ok).toBe(false)
    expect(checkRequestOrigin({ host: '127.0.0.1:5173', origin: 'https://ok.example' }, ['https://ok.example']).ok).toBe(true)
    expect(checkRequestOrigin({}).ok).toBe(true)
  })
})

/* ── 代理端到端（假上游） ─────────────────────────────── */

interface Received {
  authorization: string
  body: any
}

let upstream: Server
let proxy: Server
let upstreamUrl = ''
let proxyUrl = ''
const received: Received[] = []

beforeAll(async () => {
  upstream = createServer((req, res) => {
    const chunks: Buffer[] = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => {
      let body: any = {}
      try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      } catch {
        body = {}
      }
      received.push({ authorization: String(req.headers.authorization ?? ''), body })
      if (String(body.model).startsWith('fail-')) {
        res.writeHead(500, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ error: 'upstream exploded', secret: 'sk-LEAKED-DETAIL' }))
        return
      }
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(
        JSON.stringify({
          model: body.model,
          choices: [{ index: 0, message: { role: 'assistant', content: '{"reply":"ok","ops":[]}' } }],
        }),
      )
    })
  })
  await new Promise<void>((resolve) => upstream.listen(0, '127.0.0.1', resolve))
  const addr = upstream.address()
  if (addr && typeof addr === 'object') upstreamUrl = `http://127.0.0.1:${addr.port}/v1`

  proxy = createServer(async (req, res) => {
    const handled = await handleCopilotRequest(req, res)
    if (!handled) {
      res.writeHead(404)
      res.end()
    }
  })
  await new Promise<void>((resolve) => proxy.listen(0, '127.0.0.1', resolve))
  const paddr = proxy.address()
  if (paddr && typeof paddr === 'object') proxyUrl = `http://127.0.0.1:${paddr.port}`
})

afterAll(async () => {
  await new Promise<void>((resolve) => proxy.close(() => resolve()))
  await new Promise<void>((resolve) => upstream.close(() => resolve()))
})

const post = (body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${proxyUrl}/api/copilot`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

const messages = [{ role: 'user', content: 'hi' }]

describe('代理端到端安全行为', () => {
  it('服务端模式：服务端 Key 只发往服务端地址', async () => {
    setEnv({ ATLAS_API_KEY: 'sk-server', ATLAS_BASE_URL: upstreamUrl, ATLAS_MODEL: 'server-model' })
    received.length = 0
    const res = await post({ messages })
    expect(res.status).toBe(200)
    expect(received).toHaveLength(1)
    expect(received[0].authorization).toBe('Bearer sk-server')
    expect(received[0].body.model).toBe('server-model')
  })

  it('客户端指定地址 + 服务端有凭证 → 拒绝，且不发起上游请求', async () => {
    setEnv({ ATLAS_API_KEY: 'sk-server', ATLAS_BASE_URL: upstreamUrl, ATLAS_MODEL: 'server-model' })
    received.length = 0
    const res = await post({ messages, config: { baseUrl: 'https://evil.example.com/v1' } })
    expect(res.status).toBe(400)
    const data = (await res.json()) as { error: string }
    expect(data.error).toBe('config_conflict')
    expect(received).toHaveLength(0)
  })

  it('用户模式：使用用户 Key，服务端 Key 不会被发送', async () => {
    setEnv({ ATLAS_API_KEY: 'sk-server', ATLAS_BASE_URL: 'https://api.example.com/v1', ATLAS_MODEL: 'server-model' })
    received.length = 0
    const res = await post({ messages, config: { baseUrl: upstreamUrl, model: 'user-model', apiKey: 'sk-user' } })
    expect(res.status).toBe(200)
    expect(received).toHaveLength(1)
    expect(received[0].authorization).toBe('Bearer sk-user')
    expect(received[0].body.model).toBe('user-model')
  })

  it('跨站来源被拒绝，上游不会被调用', async () => {
    setEnv({ ATLAS_API_KEY: 'sk-server', ATLAS_BASE_URL: upstreamUrl, ATLAS_MODEL: 'server-model' })
    received.length = 0
    const res = await post({ messages }, { origin: 'https://evil.example', host: '127.0.0.1' })
    expect(res.status).toBe(403)
    expect(received).toHaveLength(0)
  })

  it('非 JSON 请求体被拒绝', async () => {
    setEnv({ ATLAS_API_KEY: 'sk-server', ATLAS_BASE_URL: upstreamUrl, ATLAS_MODEL: 'server-model' })
    received.length = 0
    const res = await fetch(`${proxyUrl}/api/copilot`, {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: 'hello',
    })
    expect(res.status).toBe(415)
    expect(received).toHaveLength(0)
  })

  it('非法 messages 与非法 config 返回可控错误', async () => {
    setEnv({ ATLAS_API_KEY: 'sk-server', ATLAS_BASE_URL: upstreamUrl, ATLAS_MODEL: 'server-model' })
    const badMessages = await post({ messages: [{ role: 'tool', content: 1 }] })
    expect(badMessages.status).toBe(400)

    const badConfig = await post({ messages, config: ['nope'] })
    expect(badConfig.status).toBe(400)
    const data = (await badConfig.json()) as { error: string }
    expect(data.error).toBe('invalid_config')
  })

  it('上游错误不泄露正文与凭证', async () => {
    setEnv({ ATLAS_API_KEY: 'sk-server', ATLAS_BASE_URL: upstreamUrl, ATLAS_MODEL: 'server-model' })
    const res = await post({ messages, config: { model: 'fail-model' } })
    expect(res.status).toBe(502)
    const text = await res.text()
    expect(text).not.toContain('sk-LEAKED-DETAIL')
    expect(text).not.toContain('upstream exploded')
    expect(text).not.toContain('sk-server')
    const data = JSON.parse(text) as { error: string; message: string }
    expect(data.error).toBe('upstream_error')
  })

  it('状态接口只暴露是否配置，不暴露地址或凭证', async () => {
    setEnv({ ATLAS_API_KEY: 'sk-server', ATLAS_BASE_URL: upstreamUrl, ATLAS_MODEL: 'server-model' })
    const res = await fetch(`${proxyUrl}/api/copilot/status`)
    const text = await res.text()
    expect(text).not.toContain('sk-server')
    expect(text).not.toContain(String(new URL(upstreamUrl).port))
    const data = JSON.parse(text) as { serverKeyConfigured: boolean }
    expect(data.serverKeyConfigured).toBe(true)
  })
})
