import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createServer, type Server } from 'node:http'
import { handleCopilotRequest, resolveRequestConfig } from '../../server/copilot.mjs'
import { assertSafeBind, checkProxyAccess, normalizeBindHost, shouldBlockRemoteBind, trustedHostsFor } from '../../server/security.mjs'
import { readPiProfile } from '../../server/pi-config.mjs'
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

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

describe('本机 Pi provider 复用', () => {
  it('从 models.json 自定义 provider 读取 baseUrl / key / model', async () => {
    const home = await mkdtemp(join(tmpdir(), 'atlas-pi-'))
    const dir = join(home, '.pi', 'agent')
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'settings.json'), JSON.stringify({ defaultProvider: 'myprov', defaultModel: 'my-model' }))
    await writeFile(
      join(dir, 'models.json'),
      JSON.stringify({
        providers: { myprov: { baseUrl: 'https://api.example.com/v1', apiKey: 'sk-pi', api: 'openai-completions' } },
      }),
    )
    await writeFile(join(dir, 'models-store.json'), JSON.stringify({}))
    await writeFile(join(dir, 'auth.json'), JSON.stringify({}))
    const profile = await readPiProfile({ home, env: {} })
    expect(profile).not.toBeNull()
    expect(profile?.baseUrl).toBe('https://api.example.com/v1')
    expect(profile?.apiKey).toBe('sk-pi')
    expect(profile?.model).toBe('my-model')
    expect(profile?.source).toBe('models.json')
  })

  it('内置 provider 用 models-store 的 baseUrl 与 auth.json 的 key', async () => {
    const home = await mkdtemp(join(tmpdir(), 'atlas-pi-'))
    const dir = join(home, '.pi', 'agent')
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'settings.json'), JSON.stringify({ defaultProvider: 'deepseek', defaultModel: 'deepseek-chat' }))
    await writeFile(join(dir, 'models.json'), JSON.stringify({ providers: {} }))
    await writeFile(
      join(dir, 'models-store.json'),
      JSON.stringify({ deepseek: { models: [{ id: 'deepseek-chat', baseUrl: 'https://api.deepseek.com', api: 'openai-completions' }] } }),
    )
    await writeFile(join(dir, 'auth.json'), JSON.stringify({ deepseek: { type: 'str', key: 'sk-auth' } }))
    const profile = await readPiProfile({ home, env: { PI_PROVIDER: 'deepseek' } })
    expect(profile?.baseUrl).toBe('https://api.deepseek.com')
    expect(profile?.apiKey).toBe('sk-auth')
    expect(profile?.model).toBe('deepseek-chat')
  })

  it('缺 provider、缺 key 或非 OpenAI 兼容时不返回配置', async () => {
    const home = await mkdtemp(join(tmpdir(), 'atlas-pi-'))
    const dir = join(home, '.pi', 'agent')
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'settings.json'), JSON.stringify({ defaultProvider: 'none' }))
    await writeFile(join(dir, 'models.json'), JSON.stringify({ providers: {} }))
    await writeFile(join(dir, 'models-store.json'), JSON.stringify({}))
    await writeFile(join(dir, 'auth.json'), JSON.stringify({}))
    expect(await readPiProfile({ home, env: {} })).toBeNull()

    await writeFile(
      join(dir, 'models.json'),
      JSON.stringify({ providers: { none: { baseUrl: 'https://x.example/v1', apiKey: 'k', api: 'anthropic-messages' } } }),
    )
    expect(await readPiProfile({ home, env: {} })).toBeNull()
  })

  it('Pi 配置只作为服务端模式：客户端传 baseUrl 时仍被拒绝，不会把 Pi key 发往客户端地址', () => {
    const profile = { baseUrl: 'https://api.deepseek.com', model: 'deepseek-chat', apiKey: 'sk-pi' }
    const conflict = resolveRequestConfig({ baseUrl: 'https://evil.example/v1' }, {}, profile)
    expect(conflict.ok).toBe(false)
    if (!conflict.ok) expect(conflict.code).toBe('config_conflict')

    const server = resolveRequestConfig({}, {}, profile)
    expect(server.ok).toBe(true)
    if (!server.ok) return
    expect(server.mode).toBe('server')
    expect(server.config.baseUrl).toBe('https://api.deepseek.com')
    expect(server.config.apiKey).toBe('sk-pi')
  })

  it('显式环境变量优先于 Pi 配置', () => {
    const result = resolveRequestConfig(
      {},
      { ATLAS_BASE_URL: 'https://env.example/v1', ATLAS_API_KEY: 'sk-env', ATLAS_MODEL: 'env-model' },
      { baseUrl: 'https://pi.example/v1', apiKey: 'sk-pi', model: 'pi-model' },
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.config.baseUrl).toBe('https://env.example/v1')
    expect(result.config.apiKey).toBe('sk-env')
    expect(result.config.model).toBe('env-model')
  })
})

describe('Host / Origin 信任边界', () => {
  const options = { port: 5173, host: '127.0.0.1' }

  it('本机可信 Host + 同源 Origin 通过', () => {
    expect(checkProxyAccess({ host: '127.0.0.1:5173', origin: 'http://127.0.0.1:5173' }, options).ok).toBe(true)
    expect(checkProxyAccess({ host: 'localhost:5173', origin: 'http://localhost:5173' }, options).ok).toBe(true)
  })

  it('非可信 Host 即使 Origin 与 Host 匹配也拒绝（DNS Rebinding）', () => {
    const result = checkProxyAccess({ host: 'evil.example:5173', origin: 'http://evil.example:5173' }, options)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('host_not_allowed')
  })

  it('非法 Origin、跨站请求被拒绝', () => {
    expect(checkProxyAccess({ host: '127.0.0.1:5173', origin: 'https://evil.example' }, options).ok).toBe(false)
    expect(checkProxyAccess({ host: '127.0.0.1:5173', origin: 'not a url' }, options).ok).toBe(false)
    expect(checkProxyAccess({ host: '127.0.0.1:5173', 'sec-fetch-site': 'cross-site' }, options).ok).toBe(false)
  })

  it('无 Origin 只允许本机绑定；对外绑定必须带 Origin', () => {
    expect(checkProxyAccess({ host: '127.0.0.1:5173' }, options).ok).toBe(true)
    const remote = checkProxyAccess({ host: '192.168.1.5:5173' }, { port: 5173, host: '192.168.1.5' })
    expect(remote.ok).toBe(false)
    if (!remote.ok) expect(remote.code).toBe('origin_required')
  })

  it('显式白名单来源可以通过，但 Host 仍必须可信', () => {
    expect(
      checkProxyAccess({ host: '127.0.0.1:5173', origin: 'https://ok.example' }, {
        ...options,
        env: { ATLAS_ALLOWED_ORIGINS: 'https://ok.example' },
      }).ok,
    ).toBe(true)
  })

  it('绑定非本机地址时，携带服务端凭证拒绝启动', () => {
    expect(() => assertSafeBind('192.168.1.5', { ATLAS_API_KEY: 'sk-x', ATLAS_BASE_URL: 'https://api.example.com/v1' })).toThrow()
    expect(() => assertSafeBind('127.0.0.1', { ATLAS_API_KEY: 'sk-x' })).not.toThrow()
    expect(() => assertSafeBind('192.168.1.5', {}, null)).not.toThrow()
  })

  it('Vite host=true 视为所有接口，不是本机绑定', () => {
    expect(normalizeBindHost(true)).toBe('0.0.0.0')
    expect(normalizeBindHost(false)).toBe('127.0.0.1')
    expect(normalizeBindHost(undefined)).toBe('127.0.0.1')
    expect(shouldBlockRemoteBind('0.0.0.0', { ATLAS_API_KEY: 'sk-x' })).toBe(true)
    expect(shouldBlockRemoteBind('0.0.0.0', {})).toBe(false)
  })

  it('可信 Host 集合包含本机别名', () => {
    const hosts = trustedHostsFor(5173, '127.0.0.1', {})
    expect([...hosts]).toEqual(expect.arrayContaining(['127.0.0.1:5173', 'localhost:5173', '[::1]:5173']))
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

  let proxyPort = 0
  proxy = createServer(async (req, res) => {
    const handled = await handleCopilotRequest(req, res, { port: proxyPort, host: '127.0.0.1' })
    if (!handled) {
      res.writeHead(404)
      res.end()
    }
  })
  await new Promise<void>((resolve) => proxy.listen(0, '127.0.0.1', resolve))
  const paddr = proxy.address()
  if (paddr && typeof paddr === 'object') {
    proxyPort = paddr.port
    proxyUrl = `http://127.0.0.1:${paddr.port}`
  }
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
    const data = JSON.parse(text) as {
      serverKeyConfigured: boolean
      model: string | null
      baseUrlHost: string | null
      source: string | null
    }
    expect(data.serverKeyConfigured).toBe(true)
    // 模型名与域名可用于确认当前配置，但凭证与端口不能出现
    expect(data.model).toBe('server-model')
    expect(data.baseUrlHost).toBe('127.0.0.1')
    expect(data.source).toBe('env')
  })
})

describe('运行期远程绑定防护', () => {
  it('绑定 0.0.0.0 且服务端凭证存在时，请求被 503 拒绝', async () => {
    setEnv({ ATLAS_API_KEY: 'sk-server', ATLAS_BASE_URL: 'https://api.example.com/v1', ATLAS_MODEL: 'm' })
    let runtimePort = 0
    const runtime = createServer(async (req, res) => {
      // 明确模拟“对外绑定”，即使测试进程实际只监听 127.0.0.1
      const handled = await handleCopilotRequest(req, res, { port: runtimePort, host: '0.0.0.0' })
      if (!handled) {
        res.writeHead(404)
        res.end()
      }
    })
    await new Promise<void>((resolve) => runtime.listen(0, '127.0.0.1', resolve))
    const addr = runtime.address()
    if (addr && typeof addr === 'object') runtimePort = addr.port
    try {
      const res = await fetch(`http://127.0.0.1:${runtimePort}/api/copilot`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: `http://127.0.0.1:${runtimePort}` },
        body: JSON.stringify({ messages }),
      })
      expect(res.status).toBe(503)
      const data = (await res.json()) as { error: string }
      expect(data.error).toBe('server_credentials_on_remote_bind')
    } finally {
      await new Promise<void>((resolve) => runtime.close(() => resolve()))
    }
  })
})

describe('服务端配置来源不可混用', () => {
  const piProfile = { baseUrl: 'https://pi.example/v1', model: 'pi-model', apiKey: 'sk-pi' }

  it('只有环境变量 Key、没有环境变量 Base URL → 拒绝，绝不使用 Pi 地址', () => {
    const result = resolveRequestConfig({}, { ATLAS_API_KEY: 'sk-env' }, piProfile)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('server_misconfigured')
  })

  it('只有环境变量 Base URL、没有环境变量 Key → 拒绝，绝不把 Pi Key 发往该地址', () => {
    const result = resolveRequestConfig({}, { ATLAS_BASE_URL: 'https://env.example/v1' }, piProfile)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('server_misconfigured')
  })

  it('用户自带凭证不受服务端配置错配影响', () => {
    const result = resolveRequestConfig(
      { baseUrl: 'https://user.example/v1', model: 'user-model', apiKey: 'sk-user' },
      { ATLAS_API_KEY: 'sk-env' },
      piProfile,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.mode).toBe('user')
    expect(result.config.baseUrl).toBe('https://user.example/v1')
  })

  it('Pi 配置完整时仍可单独作为服务端来源', () => {
    const result = resolveRequestConfig({}, {}, piProfile)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.config.baseUrl).toBe('https://pi.example/v1')
    expect(result.config.apiKey).toBe('sk-pi')
  })
})
