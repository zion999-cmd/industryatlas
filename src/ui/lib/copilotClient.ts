import { buildSystemPrompt, buildUserPrompt } from '../../core/copilot'
import type { AtlasIndex } from '../../core/atlas'
import type { AtlasState } from '../../core/state'

export interface CopilotConfig {
  baseUrl: string
  model: string
  apiKey: string
}

const STORAGE_KEY = 'industry-atlas.copilot.config'

export const emptyConfig: CopilotConfig = { baseUrl: '', model: '', apiKey: '' }

export function loadConfig(): CopilotConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyConfig
    const parsed = JSON.parse(raw) as Partial<CopilotConfig>
    return {
      baseUrl: parsed.baseUrl ?? '',
      model: parsed.model ?? '',
      apiKey: parsed.apiKey ?? '',
    }
  } catch {
    return emptyConfig
  }
}

export function saveConfig(config: CopilotConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch {
    /* 隐私模式下忽略 */
  }
}

export function clearConfig(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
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

export async function askModel(
  atlas: AtlasIndex,
  state: AtlasState,
  question: string,
  history: { role: 'user' | 'assistant'; content: string }[],
  config: CopilotConfig,
): Promise<AskResult> {
  const messages = [
    { role: 'system' as const, content: buildSystemPrompt(atlas, state) },
    ...history.slice(-6),
    { role: 'user' as const, content: buildUserPrompt(question, state) },
  ]

  try {
    const res = await fetch('/api/copilot', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages, config }),
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      return {
        ok: false,
        status: res.status,
        error: data.message || data.error || `请求失败（${res.status}）`,
      }
    }
    const data = (await res.json()) as { content?: string }
    return { ok: true, content: data.content ?? '' }
  } catch (error) {
    return { ok: false, error: `无法连接本地代理：${(error as Error).message}` }
  }
}

export async function fetchServerStatus(): Promise<{ serverKeyConfigured: boolean; baseUrl: string | null; model: string | null }> {
  try {
    const res = await fetch('/api/copilot/status')
    if (!res.ok) return { serverKeyConfigured: false, baseUrl: null, model: null }
    return await res.json()
  } catch {
    return { serverKeyConfigured: false, baseUrl: null, model: null }
  }
}
