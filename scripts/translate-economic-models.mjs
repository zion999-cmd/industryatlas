#!/usr/bin/env node
// 离线翻译经济模型档案（仅开发期）；运行时不调用翻译服务。
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import { readPiProfile } from '../server/pi-config.mjs'

const SRC = 'src/domain/data/economic-models.data.json'
const OUT = 'src/i18n/generated/economic-models-en.json'
const CACHE = '/tmp/em-cache'
const CONCURRENCY = 4
await mkdir(CACHE, { recursive: true })

const source = JSON.parse(await readFile(SRC, 'utf8'))
const profile = await readPiProfile()
if (!profile) throw new Error('缺少本机 Pi provider 配置')

const SYSTEM = `You translate the economic knowledge archive of Industry Atlas (China short-drama + AI content industry) into precise, professional English.
Rules:
- Keep JSON structure, ids, model numbers (EM01...), formula operators, numbers, units, S01... references and arrows exactly.
- Translate natural-language variable names inside formulas, but keep math structure and numbers unchanged.
- Keep CNY/¥ amounts and China context; do not turn it into an overseas market.
- Preserve evidence hedging: demonstrations are assumptions, not market data.
- Return ONLY valid JSON, same keys and array lengths.
- Terms: contribution margin 单位贡献; break-even 盈亏平衡; CAC 获客成本; LTV 客户生命周期贡献; NRR 净收入留存; MRR 经常性收入; ROAS 投流回报; effective shot cost 有效镜头成本; utilization 利用率; paid media buying 投流; revenue sharing 分账; IAP 内购; IAA 广告变现; working capital 营运资本; cash conversion cycle 现金转换周期; bottleneck 瓶颈; WIP 在制品.`

const CJK = /[\u4e00-\u9fa5]/
const parse = (raw) => {
  const text = String(raw).trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '')
  const start = Math.min(...[text.indexOf('{'), text.indexOf('[')].filter((i) => i >= 0))
  const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'))
  return JSON.parse(text.slice(start, end + 1))
}

async function callModel(payload) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 180000)
  try {
    const res = await fetch(`${profile.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${profile.apiKey}` },
      body: JSON.stringify({
        model: profile.model,
        temperature: 0.15,
        max_tokens: 8000,
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: JSON.stringify(payload) },
        ],
      }),
      signal: controller.signal,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    const choice = data?.choices?.[0]
    if (choice?.finish_reason === 'length') throw new Error('truncated')
    return parse(choice?.message?.content ?? '')
  } finally {
    clearTimeout(timer)
  }
}

const pick = (m) => ({
  id: m.id,
  name: m.en,
  question: m.question,
  theory: m.theory,
  formula: m.formula,
  demo: m.demo,
  boundaries: m.boundaries,
  visualization: m.visualization,
  levelText: m.levelText,
})

let cursor = 0
let done = 0
async function worker() {
  while (cursor < source.models.length) {
    const model = source.models[cursor++]
    const file = `${CACHE}/${model.id}.json`
    if (existsSync(file)) { done++; continue }
    let attempt = 0
    for (;;) {
      try {
        const translated = await callModel(pick(model))
        if (translated.id !== model.id) throw new Error('id mismatch')
        const flat = JSON.stringify(translated)
        if (CJK.test(flat)) throw new Error('CJK left: ' + flat.slice(Math.max(0, flat.search(CJK) - 40), flat.search(CJK) + 60))
        await writeFile(file, JSON.stringify(translated, null, 1))
        done++
        console.log(`${done}/50 ${model.id}`)
        break
      } catch (error) {
        attempt++
        if (attempt >= 3) throw new Error(`${model.id}: ${error.message}`)
        await new Promise((r) => setTimeout(r, 1500))
      }
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker))
const models = source.models.map((m) => JSON.parse(readFileSync(`${CACHE}/${m.id}.json`, 'utf8')))
await writeFile(OUT, JSON.stringify({ models }, null, 1) + '\n')
console.log(`wrote ${OUT}`)
