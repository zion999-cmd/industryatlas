// @ts-check
/** 离线翻译固定 UI 文案（开发时一次性运行，结果提交为静态资源）。 */
import { readFile, writeFile } from 'node:fs/promises'
import { readPiProfile } from '../server/pi-config.mjs'

const keys = JSON.parse(await readFile('/tmp/ui-keys.json', 'utf8'))
const profile = await readPiProfile()
if (!profile) throw new Error('no pi profile')

const SYSTEM = `You translate UI strings for Industry Atlas, a Chinese short-drama / AI content industry knowledge map.
Input is a JSON array of Chinese UI strings. Output a JSON object mapping each exact Chinese string to natural, concise professional English.
Rules:
- Keep placeholders like {name}, {count}, {max}, {model}, {list}, {status}, {error}, {id}, {ids}, {level}, {label}, {depth}, {view}, {title}, {op} EXACTLY unchanged.
- Keep platform/product names (Douyin, Taobao, Xianyu, ComfyUI, Token, API Key, Pi) in standard form.
- Keep China context (¥, CNY). Do not add explanations.
- Preserve meaning and tone; UI labels should be short.
- Return ONLY the JSON object, no fences.`

async function call(text) {
  const res = await fetch(`${profile.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${profile.apiKey}` },
    body: JSON.stringify({
      model: profile.model,
      temperature: 0.1,
      max_tokens: 8000,
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: text },
      ],
    }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  if (data?.choices?.[0]?.finish_reason === 'length') throw new Error('truncated')
  return data?.choices?.[0]?.message?.content ?? ''
}

function parse(raw) {
  const t = String(raw).trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '')
  return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1))
}

const result = {}
const batches = []
for (let i = 0; i < keys.length; i += 40) batches.push(keys.slice(i, i + 40))
for (const [i, batch] of batches.entries()) {
  let done = false
  for (let attempt = 0; attempt < 3 && !done; attempt += 1) {
    try {
      const parsed = parse(await call(JSON.stringify(batch)))
      for (const k of batch) {
        const v = parsed[k]
        if (typeof v !== 'string' || !v.trim()) throw new Error(`missing: ${k}`)
        if (/[\u4e00-\u9fa5]/.test(v)) throw new Error(`CJK left: ${k}`)
        const ph = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')
        if (ph(k) !== ph(v)) throw new Error(`placeholder mismatch: ${k}`)
        result[k] = v
      }
      done = true
      console.log(`batch ${i + 1}/${batches.length} ok`)
    } catch (error) {
      console.error(`batch ${i + 1} attempt ${attempt + 1}: ${String(error).slice(0, 160)}`)
    }
  }
  if (!done) throw new Error(`batch ${i + 1} failed`)
}
await writeFile('src/i18n/generated/ui-en.json', JSON.stringify(result, null, 1))
console.log(`wrote ${Object.keys(result).length} keys`)
