// @ts-check
/**
 * 本机代理的信任边界：
 * - Host 必须是启动时实际服务的本机地址之一，不能依赖请求自己声明的 Host；
 * - Origin 必须与可信 Host 或显式白名单匹配；
 * - 无 Origin 请求只在绑定本机地址时允许（本地脚本/curl），且仍要求 Host 可信；
 * - 绑定非本机地址时拒绝携带服务端凭证启动。
 */

/** @param {string} hostname */
export function isLoopbackHostname(hostname) {
  const h = String(hostname ?? '')
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
  return h === 'localhost' || h === '127.0.0.1' || h === '::1'
}

/** @param {string} host */
export function isLoopbackBindHost(host) {
  return isLoopbackHostname(host)
}

/**
 * 把 Node/Vite 的 host 配置归一化为实际绑定地址。
 * Vite 的 `host: true` 等价于监听所有接口（0.0.0.0），不能当成本机绑定。
 * @param {string | boolean | undefined} host
 */
export function normalizeBindHost(host) {
  if (host === true) return '0.0.0.0'
  if (host === false || host === undefined || host === '') return '127.0.0.1'
  return String(host)
}

/**
 * @param {number} port
 * @param {string} bindHost
 * @param {Record<string, string | undefined>} [env]
 */
export function trustedHostsFor(port, bindHost = '127.0.0.1', env = process.env) {
  /** @type {Set<string>} */
  const hosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`])
  if (bindHost && !isLoopbackHostname(bindHost)) hosts.add(`${bindHost}:${port}`)
  for (const extra of String(env.ATLAS_TRUSTED_HOSTS ?? '').split(',')) {
    const value = extra.trim()
    if (value) hosts.add(value)
  }
  return hosts
}

/**
 * @param {Set<string>} hosts
 * @param {Record<string, string | undefined>} [env]
 */
export function trustedOriginsFor(hosts, env = process.env) {
  /** @type {Set<string>} */
  const origins = new Set()
  for (const host of hosts) {
    origins.add(`http://${host}`)
    origins.add(`https://${host}`)
  }
  for (const extra of String(env.ATLAS_ALLOWED_ORIGINS ?? '').split(',')) {
    const value = extra.trim()
    if (value) origins.add(value)
  }
  return origins
}

/**
 * 代理请求的 Host / Origin / 跨站检查。
 * @param {import('node:http').IncomingHttpHeaders} headers
 * @param {{ port: number, host?: string, env?: Record<string, string | undefined> }} options
 * @returns {{ ok: true } | { ok: false, status: number, code: string, message: string }}
 */
export function checkProxyAccess(headers, options) {
  const env = options.env ?? process.env
  const bindHost = options.host ?? '127.0.0.1'
  const hosts = trustedHostsFor(options.port, bindHost, env)
  const hostHeader = String(headers.host ?? '').toLowerCase()

  // DNS Rebinding 防护：Host 必须是我们实际服务的地址，而不是请求自称的域名
  if (!hostHeader || !hosts.has(hostHeader)) {
    return { ok: false, status: 403, code: 'host_not_allowed', message: '请求 Host 不在可信地址内。' }
  }

  if (String(headers['sec-fetch-site'] ?? '') === 'cross-site') {
    return { ok: false, status: 403, code: 'cross_site_blocked', message: '拒绝跨站请求。' }
  }

  const origin = headers.origin
  if (origin === undefined || origin === '') {
    // 无 Origin 只允许本机绑定时（本地脚本）；对外绑定时必须带可信 Origin
    if (!isLoopbackBindHost(bindHost)) {
      return { ok: false, status: 403, code: 'origin_required', message: '非本机服务必须提供可信 Origin。' }
    }
    return { ok: true }
  }
  if (typeof origin !== 'string') {
    return { ok: false, status: 403, code: 'origin_invalid', message: '请求来源非法。' }
  }
  let originUrl
  try {
    originUrl = new URL(origin)
  } catch {
    return { ok: false, status: 403, code: 'origin_invalid', message: '请求来源非法。' }
  }
  const origins = trustedOriginsFor(hosts, env)
  if (!origins.has(originUrl.origin)) {
    return { ok: false, status: 403, code: 'origin_not_allowed', message: '请求来源不在白名单内。' }
  }
  return { ok: true }
}

/**
 * 非本机绑定 + 服务端凭证 = 必须拒绝。
 * @param {string} bindHost
 * @param {Record<string, string | undefined>} env
 * @param {{ apiKey?: string } | null} piProfile
 */
export function shouldBlockRemoteBind(bindHost, env = process.env, piProfile = null) {
  if (isLoopbackBindHost(bindHost)) return false
  return Boolean(env.ATLAS_API_KEY || env.OPENAI_API_KEY || piProfile?.apiKey)
}

/**
 * 非本机绑定时，不允许携带任何服务端凭证（环境变量或本机 Pi 配置）。
 * @param {string} bindHost
 * @param {Record<string, string | undefined>} env
 * @param {{ apiKey?: string } | null} piProfile
 */
export function assertSafeBind(bindHost, env = process.env, piProfile = null) {
  if (!shouldBlockRemoteBind(bindHost, env, piProfile)) return
  {
    throw new Error(
      `拒绝在非本机地址 ${bindHost} 上暴露服务端模型凭证：请绑定 127.0.0.1，或移除 ATLAS_API_KEY / Pi 配置后仅使用用户自带凭证。`,
    )
  }
}
