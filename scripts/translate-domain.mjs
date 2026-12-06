// @ts-check
/**
 * 离线翻译工具（仅在开发时运行，不属于产品运行时）。
 * 读取 /tmp/domain-snapshot.json，调用本机 Pi provider 将领域文本翻译成英文，
 * 结果缓存到 /tmp/i18n-cache，最终合并到 /tmp/i18n-final.json。
 * 生成的英文随后被提交为静态 locale 数据；运行时不调用任何翻译服务。
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { readPiProfile } from '../server/pi-config.mjs'

const SNAP = process.env.SNAP ?? '/tmp/domain-snapshot.json'
const OUT = process.env.OUT ?? '/tmp/i18n-final.json'
const CACHE = '/tmp/i18n-cache'
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 4)
const ONLY = process.env.ONLY ?? ''
await mkdir(CACHE, { recursive: true })

const snapshot = JSON.parse(await readFile(SNAP, 'utf8'))
const profile = await readPiProfile()
if (!profile) {
  console.error('缺少可用的本机 Pi provider 配置')
  process.exit(1)
}

const GLOSSARY = `
Douyin 抖音; Kuaishou 快手; Taobao 淘宝; JD.com 京东; Xianyu 闲鱼; WeChat 微信; WeChat Channels 视频号;
ComfyUI; Stable Diffusion; AUTOMATIC1111; n8n; Dify; LoRA; ControlNet; MCP; Agent; API; SDK; RAG;
short drama 短剧 (vertical micro-drama, 1–2 minutes per episode); motion comic 动态漫; AI animated drama AI 动画漫剧;
投流 paid media buying; 分账 revenue sharing; 备案 filing; IAA in-app advertising; IAP in-app purchase;
承制 contract production; 出品方 originator/producer; 承制方 contractor; 发行 distribution; 完播率 completion rate;
CAC; LTV; ROAS; ARPPU; GMV; CAC; 有效镜头成本 effective shot cost; GPU 集群 GPU cluster; 算力租赁 compute rental.
Money: keep CNY and ¥; keep numbers, formulas, IDs, URLs, file names, code, stage codes unchanged.
`

const SYSTEM = `You are a professional translator for Industry Atlas, a knowledge map of China's short-drama and AI content production industry.
Translate every Chinese string into accurate, natural, professional English for international readers.
Rules:
- Preserve JSON structure exactly: same object keys, same array lengths and order, same IDs/numbers/formulas/URLs/units. Never add or remove keys.
- Keep China-specific facts (CNY amounts, Chinese platforms, regulation, sample background) unchanged in meaning; English UI is not an overseas-market edition.
- Do not invent facts, do not soften or strengthen claims, keep assumption/unverified distinctions.
- Product/company names: use common English names; do not translate code identifiers or stage codes.
- Keep 「演示假设」 etc. rendered as explicit hedges like "demonstration assumption", "case parameter", "unverified".
- Use the glossary for consistent terminology.
- The text may contain Markdown-ish arrows (→) and 「」 quotes; keep the meaning, use natural English punctuation.
- Return ONLY valid JSON with the exact same shape as the input. No prose, no code fences.
${GLOSSARY}`

/** @param {string} text */
async function callModel(text) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 120000)
  try {
    const res = await fetch(`${profile.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${profile.apiKey}` },
      body: JSON.stringify({
        model: profile.model,
        temperature: 0.2,
        max_tokens: 8000,
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: text },
        ],
      }),
      signal: controller.signal,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`)
    const data = await res.json()
    const choice = data?.choices?.[0]
    if (choice?.finish_reason === 'length') throw new Error('output truncated (finish_reason=length)')
    return choice?.message?.content ?? ''
  } finally {
    clearTimeout(timer)
  }
}

const CJK = /[\u4e00-\u9fa5]/

/** @param {string} raw */
function parseJson(raw) {
  const text = String(raw).trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '')
  const start = text.indexOf('{')
  const startArr = text.indexOf('[')
  const from = start === -1 ? startArr : startArr === -1 ? start : Math.min(start, startArr)
  const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'))
  return JSON.parse(text.slice(from, end + 1))
}

/** @param {unknown} value */
function findCjk(value, path = '') {
  if (typeof value === 'string') return CJK.test(value) ? `${path}: ${value.slice(0, 40)}` : null
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const hit = findCjk(value[i], `${path}[${i}]`)
      if (hit) return hit
    }
    return null
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      const hit = findCjk(v, `${path}.${k}`)
      if (hit) return hit
    }
  }
  return null
}

/** 结构一致性：keys 相同、数组长度相同（数值/ID 不检查内容） */
function sameShape(source, translated, path = '') {
  if (Array.isArray(source)) {
    if (!Array.isArray(translated)) return `${path}: expected array`
    if (source.length !== translated.length) return `${path}: length ${source.length} -> ${translated.length}`
    for (let i = 0; i < source.length; i += 1) {
      const issue = sameShape(source[i], translated[i], `${path}[${i}]`)
      if (issue) return issue
    }
    return null
  }
  if (source && typeof source === 'object') {
    if (!translated || typeof translated !== 'object' || Array.isArray(translated)) return `${path}: expected object`
    const sk = Object.keys(source).sort()
    const tk = Object.keys(translated).sort()
    if (sk.join(',') !== tk.join(',')) return `${path}: keys mismatch ${sk.join(',')} vs ${tk.join(',')}`
    for (const k of sk) {
      const issue = sameShape(source[k], translated[k], path ? `${path}.${k}` : k)
      if (issue) return issue
    }
    return null
  }
  return null
}

async function translateUnit(name, source) {
  const file = `${CACHE}/${name}.json`
  if (existsSync(file)) return { name, data: JSON.parse(await readFile(file, 'utf8')) }
  const input = JSON.stringify(source)
  let lastError = ''
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const raw = await callModel(
        attempt === 1
          ? input
          : `${input}\n\nPrevious attempt failed: ${lastError}\nReturn ONLY the complete translated JSON with identical structure.`,
      )
      const data = parseJson(raw)
      const shape = sameShape(source, data)
      if (shape) throw new Error(`shape: ${shape}`)
      const cjk = findCjk(data)
      if (cjk) throw new Error(`untranslated Chinese at ${cjk}`)
      await writeFile(file, JSON.stringify(data))
      return { name, data }
    } catch (error) {
      lastError = String(error).slice(0, 300)
      await new Promise((r) => setTimeout(r, 1200 * attempt))
    }
  }
  throw new Error(`translate failed: ${name}: ${lastError}`)
}

const tasks = []
const add = (name, source) => tasks.push({ name, source })

if (!ONLY || ONLY === 'entities') {
  const batch = 5
  for (let i = 0; i < snapshot.entities.length; i += batch) {
    const chunk = snapshot.entities.slice(i, i + batch).map((e) => ({
      id: e.id,
      plain: e.plain,
      pro: e.pro,
      source: e.source,
      tags: e.tags,
      profile: e.profile,
    }))
    add(`entities-${String(i / batch).padStart(3, '0')}`, chunk)
  }
}
if (!ONLY || ONLY === 'relations') {
  const batch = 40
  for (let i = 0; i < snapshot.relations.length; i += batch) {
    const chunk = snapshot.relations.slice(i, i + batch).map((r) => ({ key: r.key, plain: r.plain, scene: r.scene }))
    add(`relations-${String(i / batch).padStart(3, '0')}`, chunk)
  }
}
if (!ONLY || ONLY === 'meta') {
  add('meta-tagline', { tagline: snapshot.meta.tagline })
  add('meta-levels', snapshot.meta.levels)
  add('meta-clusters', snapshot.meta.clusters)
  add('meta-types', snapshot.meta.types)
  add('meta-groups', snapshot.meta.groups)
  snapshot.views.forEach((v) => add(`view-${v.id}`, v))
  snapshot.paths.forEach((p) => add(`path-${p.id}`, p))
  for (let i = 0; i < snapshot.contrasts.length; i += 6) {
    add(`contrasts-${String(i / 6).padStart(2, '0')}`, snapshot.contrasts.slice(i, i + 6))
  }
  add('families', snapshot.productFamilies)
  for (let i = 0; i < snapshot.catalog.length; i += 10) {
    add(`catalog-${String(i / 10).padStart(2, '0')}`, snapshot.catalog.slice(i, i + 10))
  }
  for (let i = 0; i < snapshot.samples.length; i += 6) {
    add(`samples-${String(i / 6).padStart(2, '0')}`, snapshot.samples.slice(i, i + 6))
  }
  for (let i = 0; i < snapshot.sources.length; i += 10) {
    add(`sources-${String(i / 10).padStart(2, '0')}`, snapshot.sources.slice(i, i + 10))
  }
  snapshot.calculators.forEach((c) => add(`calc-${c.id}`, c))
  snapshot.models.forEach((m) => add(`model-${m.id}`, m))
}
console.log(`units: ${tasks.length} (concurrency ${CONCURRENCY}, model ${profile.model})`)
const results = new Map()
let done = 0
let failed = 0
async function worker(queue) {
  while (queue.length > 0) {
    const task = queue.shift()
    try {
      const out = await translateUnit(task.name, task.source)
      results.set(task.name, out.data)
      done += 1
      if (done % 5 === 0 || done === tasks.length) console.log(`  ${done}/${tasks.length}`)
    } catch (error) {
      failed += 1
      console.error(String(error))
    }
  }
}
const queue = [...tasks]
await Promise.all(Array.from({ length: CONCURRENCY }, () => worker(queue)))
console.log(`done=${done} failed=${failed}`)
if (failed === 0) {
  await writeFile(OUT, JSON.stringify(Object.fromEntries(results), null, 0))
  console.log(`wrote ${OUT}`)
}
