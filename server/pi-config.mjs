// @ts-check
/**
 * 复用本机 Pi 的模型 provider 配置（只读，不落盘、不入库）。
 *
 * 读取顺序：
 * 1. provider：环境变量 PI_PROVIDER → ~/.pi/agent/settings.json 的 defaultProvider
 * 2. model：PI_MODEL → settings.defaultModel
 * 3. baseUrl：~/.pi/agent/models.json 的自定义 provider → models-store.json 的内置模型目录
 * 4. apiKey：models.json 的 apiKey → auth.json 的 provider key
 *
 * 只支持 OpenAI 兼容（api 含 "completions" / "openai"）的 provider。
 * 凭证只在服务端内存中使用，不返回给客户端、不写日志、不写入仓库。
 */
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

const CACHE_TTL_MS = 30_000
/** @type {{ at: number, profile: PiProfile | null } | null} */
let cache = null

/**
 * @typedef {{ baseUrl: string, model: string, apiKey: string, provider: string, source: 'models.json'|'models-store.json' }} PiProfile
 */

/** @param {string} file */
async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch {
    return null
  }
}

/**
 * @param {{ home?: string, env?: Record<string, string | undefined> }} [options]
 * @returns {Promise<PiProfile | null>}
 */
export async function readPiProfile(options = {}) {
  const home = options.home ?? homedir()
  const env = options.env ?? process.env
  const dir = join(home, '.pi', 'agent')

  const [settings, models, store, auth] = await Promise.all([
    readJson(join(dir, 'settings.json')),
    readJson(join(dir, 'models.json')),
    readJson(join(dir, 'models-store.json')),
    readJson(join(dir, 'auth.json')),
  ])

  const provider =
    (env.PI_PROVIDER || '').trim() ||
    (typeof settings?.defaultProvider === 'string' ? settings.defaultProvider : '')
  if (!provider) return null

  const model =
    (env.PI_MODEL || '').trim() ||
    (typeof settings?.defaultModel === 'string' ? settings.defaultModel : '')

  const custom = models?.providers?.[provider]
  const storeProvider = store?.[provider]
  const storeModels = Array.isArray(storeProvider?.models) ? storeProvider.models : []
  const storeModel =
    storeModels.find((/** @type {any} */ m) => m?.id === model) ?? storeModels[0] ?? null

  const api = String(custom?.api ?? storeModel?.api ?? '')
  if (api && !/openai|completions/i.test(api)) return null

  const baseUrl = String(custom?.baseUrl ?? storeModel?.baseUrl ?? '').trim()
  const authKey = auth?.[provider]?.key
  const apiKey = String(custom?.apiKey ?? (typeof authKey === 'string' ? authKey : '')).trim()
  // 配置的模型名优先；仅在没有配置时退回目录里的第一个模型
  const resolvedModel = String(model || custom?.models?.[0]?.id || storeModel?.id || '').trim()

  if (!baseUrl || !apiKey) return null

  return {
    baseUrl,
    model: resolvedModel,
    apiKey,
    provider,
    source: custom?.baseUrl ? 'models.json' : 'models-store.json',
  }
}

/**
 * 带缓存的版本：避免每次请求都读盘，同时保持配置更新后能在 30 秒内生效。
 * @param {{ home?: string, env?: Record<string, string | undefined> }} [options]
 * @returns {Promise<PiProfile | null>}
 */
export async function readPiProfileCached(options = {}) {
  const now = Date.now()
  if (cache && now - cache.at < CACHE_TTL_MS) return cache.profile
  const profile = await readPiProfile(options)
  cache = { at: now, profile }
  return profile
}
