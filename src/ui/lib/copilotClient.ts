import { buildSystemPrompt, buildUserPrompt } from '../../core/copilot'
import type { AtlasIndex } from '../../core/atlas'
import type { AtlasState } from '../../core/state'
import { getLocale, type Locale } from '../../i18n/locale'
import { translate } from '../../i18n/ui'

export interface CopilotConfig {
  baseUrl: string
  model: string
  apiKey: string
  /** 用户是否明确选择「记住凭证（仅本机）」 */
  remember?: boolean
}

const SESSION_KEY = 'industry-atlas.copilot.config'
const PERSIST_KEY = 'industry-atlas.copilot.config.persisted'

export const emptyConfig: CopilotConfig = { baseUrl: '', model: '', apiKey: '', remember: false }

/**
 * 凭证默认只放在 sessionStorage（关闭标签页即失效）。
 * 只有用户主动勾选「记住凭证」才写入 localStorage，且不做任何服务端持久化。
 */
export function loadConfig(): CopilotConfig {
  const read = (storage: Storage, key: string): Partial<CopilotConfig> | null => {
    try {
      const raw = storage.getItem(key)
      return raw ? (JSON.parse(raw) as Partial<CopilotConfig>) : null
    } catch {
      return null
    }
  }
  const persisted = read(localStorage, PERSIST_KEY)
  const session = read(sessionStorage, SESSION_KEY)
  const source = persisted ?? session
  if (!source) return emptyConfig
  return {
    baseUrl: source.baseUrl ?? '',
    model: source.model ?? '',
    apiKey: source.apiKey ?? '',
    remember: Boolean(persisted),
  }
}

export function saveConfig(config: CopilotConfig): void {
  const payload = {
    baseUrl: config.baseUrl,
    model: config.model,
    apiKey: config.apiKey,
  }
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload))
    if (config.remember) {
      localStorage.setItem(PERSIST_KEY, JSON.stringify(payload))
    } else {
      localStorage.removeItem(PERSIST_KEY)
    }
  } catch {
    /* 隐私模式下忽略 */
  }
}

export function clearConfig(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY)
    localStorage.removeItem(PERSIST_KEY)
  } catch {
    /* ignore */
  }
}

export interface AskResult {
  ok: boolean
  content?: string
  error?: string
  status?: number
}

const emptyStatus = (): ServerStatus => ({
  serverKeyConfigured: false,
  serverMode: null,
  source: null,
  model: null,
  baseUrlHost: null,
  provider: null,
})

export interface ServerStatus {
  serverKeyConfigured: boolean
  serverMode: 'server' | 'user' | null
  /** 服务端凭证来源：环境变量或本机 Pi 配置 */
  source: 'env' | 'pi' | null
  /** 服务端当前生效的模型名（非机密） */
  model: string | null
  /** 服务端地址的域名（不含路径与凭证） */
  baseUrlHost: string | null
  /** 本机 Pi 的 provider 名称（如 deepseek） */
  provider: string | null
}

export async function askModel(
  atlas: AtlasIndex,
  state: AtlasState,
  question: string,
  history: { role: 'user' | 'assistant'; content: string }[],
  config: CopilotConfig,
  locale: Locale = 'zh-CN',
  economicContext = '',
): Promise<AskResult> {
  const messages = [
    { role: 'system' as const, content: buildSystemPrompt(atlas, state, question, locale, economicContext) },
    ...history.slice(-6),
    { role: 'user' as const, content: buildUserPrompt(question, state, locale) },
  ]

  // 用户自带凭证 → 只用自己的地址；否则交给服务端配置（服务端凭证只发服务端地址）
  const requestConfig = config.apiKey
    ? { baseUrl: config.baseUrl, model: config.model, apiKey: config.apiKey }
    : { model: config.model }

  try {
    const res = await fetch('/api/copilot', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages, config: requestConfig }),
    })
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string }
      const locale = getLocale()
      const known: Record<string, string> = {
        upstream_unreachable: '无法连接模型服务，请检查地址与网络',
        upstream_timeout: '模型服务响应超时',
        missing_credentials: '未配置模型服务凭证：请在 Copilot 设置里填写，或设置服务端环境变量 ATLAS_API_KEY。',
        config_conflict: '服务端凭证只能用于服务端配置的模型地址；如需自定义地址，请同时填写你自己的 API Key。',
        invalid_config: 'config 必须是对象',
        invalid_model: '模型名称包含非法字符',
        user_mode_requires_base_url: '使用自定义凭证时必须同时填写模型服务地址。',
        user_mode_requires_model: '使用自定义凭证时必须同时填写模型名称。',
        invalid_base_url: '模型服务地址必须是 http(s) URL，且不能包含账号密码。',
        server_misconfigured: '服务端模型地址未配置或非法（ATLAS_BASE_URL）。',
        cross_site_blocked: '拒绝跨站请求。',
        origin_not_allowed: '请求来源不在白名单内。',
        origin_invalid: '请求来源非法。',
      }
      const key = data.error ? known[data.error] : undefined
      return {
        ok: false,
        status: res.status,
        error: key ? translate(locale, key) : data.message || translate(locale, '请求失败（{status}）', { status: res.status }),
      }
    }
    const data = (await res.json()) as { content?: string }
    return { ok: true, content: data.content ?? '' }
  } catch (error) {
    return { ok: false, error: translate(getLocale(), '无法连接本地代理：{error}', { error: (error as Error).message }) }
  }
}

export async function fetchServerStatus(): Promise<ServerStatus> {
  try {
    const res = await fetch('/api/copilot/status')
    if (!res.ok) return emptyStatus()
    const data = (await res.json()) as Partial<ServerStatus>
    return {
      serverKeyConfigured: Boolean(data.serverKeyConfigured),
      serverMode: data.serverMode ?? null,
      source: data.source ?? null,
      model: data.model ?? null,
      baseUrlHost: data.baseUrlHost ?? null,
      provider: data.provider ?? null,
    }
  } catch {
    return emptyStatus()
  }
}
