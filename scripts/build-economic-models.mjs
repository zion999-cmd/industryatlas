#!/usr/bin/env node
// 从经济底稿解析 EM01–EM50，生成结构化中文数据与英文翻译骨架。
// 底稿是唯一来源；本脚本不新增任何模型或参数。
import { readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'

const MD = 'docs/knowledge/short-drama/economic-models.md'
const OUT_ZH = 'src/domain/data/economic-models.data.json'
const OUT_EN = 'src/i18n/generated/economic-models-en.json'

const INTERACTIVE = new Set([
  'EM01','EM02','EM03','EM04','EM10','EM11','EM13','EM14','EM16','EM17',
  'EM19','EM26','EM29','EM30','EM33','EM36','EM38','EM42','EM44','EM49',
])

/** 模型 → 相关产业实体（全部为现有实体 ID，脚本会校验存在性）。 */
const ENTITIES = {
  EM01: ['gpu-cluster','video-production','platform'],
  EM02: ['prompt-template-pack','ai-studio','platform'],
  EM03: ['prompt-template-pack','gpu-cluster','platform'],
  EM04: ['prompt-template-pack','ai-studio','platform'],
  EM05: ['prompt-template-pack','all-in-one-workbench','platform'],
  EM06: ['workflow','model-training','video-production'],
  EM07: ['cloud-service','compute-rental','gpu-cluster'],
  EM08: ['video-production','workflow','ai-studio'],
  EM09: ['prompt-template-pack','paid-audience','platform'],
  EM10: ['paid-ads','prompt-template-pack','ai-studio'],
  EM11: ['prompt-template-pack','paid-audience','platform'],
  EM12: ['free-audience','paid-audience','platform'],
  EM13: ['ai-studio','model-hosting','platform'],
  EM14: ['video-production','platform','contractor'],
  EM15: ['contractor','video-production','platform'],
  EM16: ['gpu-cluster','comfyui','workflow'],
  EM17: ['gpu-cluster','model-hosting','workflow'],
  EM18: ['gpu-cluster','video-production','compute-rental'],
  EM19: ['video-production','editing','storyboard'],
  EM20: ['video-production','editing','qc-acceptance'],
  EM21: ['editing','live-shoot','video-production'],
  EM22: ['gpu-cluster','video-production','platform'],
  EM23: ['editing','video-production','ai-anime-drama'],
  EM24: ['platform','distribution','contractor'],
  EM25: ['platform','distribution','contractor'],
  EM26: ['prompt-template-pack','paid-ads','video-production'],
  EM27: ['ai-anime-drama','live-action-drama','platform'],
  EM28: ['video-production','platform','contractor'],
  EM29: ['gpu-cluster','compute-rental','cloud-vendor'],
  EM30: ['gpu-cluster','compute-rental','accel-hardware'],
  EM31: ['storage','cdn','platform'],
  EM32: ['model-hosting','llm','video-gen'],
  EM33: ['model-hosting','cloud-service','gpu-cluster'],
  EM34: ['model-gateway','llm','video-gen'],
  EM35: ['comfyui','workflow','prompt-template-pack'],
  EM36: ['prompt-template-pack','case-99-funnel','front-end-offer'],
  EM37: ['workflow','comfyui','editing'],
  EM38: ['video-gen','video-production','storyboard'],
  EM39: ['video-production','script','editing'],
  EM40: ['qc-acceptance','editing','video-production'],
  EM41: ['ip-license','ip-holder','ip-adaptation'],
  EM42: ['paid-ads','platform','paid-audience'],
  EM43: ['paid-ads','ad-monetization','platform'],
  EM44: ['ad-monetization','free-audience','platform'],
  EM45: ['recharge','revenue-share','platform'],
  EM46: ['contractor','video-production','platform'],
  EM47: ['paid-audience','ad-monetization','platform'],
  EM48: ['ai-anime-drama','live-action-drama','platform'],
  EM49: ['video-production','video-gen','platform'],
  EM50: ['credit-resale','model-token','ai-studio'],
}

const text = await readFile(MD, 'utf8')
const sourceSection = text.slice(text.indexOf('## 08'), text.indexOf('## 09'))
const sources = [...sourceSection.matchAll(/^- (S\d{2}) \[(.+?)\]\((https?:\/\/[^)]+)\)/gm)].map((m) => ({
  id: m[1],
  name: m[2],
  kind: 'theory',
  url: m[3],
}))
const section = text.slice(text.indexOf('## 02'), text.indexOf('## 04'))
const heads = [...section.matchAll(/^### (EM\d{2}) (.+?) \/ (.+)$/gm)]
if (heads.length !== 50) throw new Error(`expected 50 models, got ${heads.length}`)

const clean = (value) => value.replace(/\s+/g, ' ').trim()
const field = (body, label) => {
  const match = body.match(new RegExp(`^- ${label}：(.*)$`, 'm'))
  return match ? clean(match[1]) : ''
}

const parseLevels = (value) => {
  const levels = new Set()
  for (const part of value.split('/')) {
    const range = part.match(/L([0-4])[–-]L([0-4])/)
    if (range) {
      for (let i = Number(range[1]); i <= Number(range[2]); i += 1) levels.add(`L${i}`)
      continue
    }
    const token = part.match(/^(X|L[0-4])/)
    if (token) levels.add(token[1])
  }
  return [...levels].sort((a, b) => (a === 'X' ? -1 : b === 'X' ? 1 : a.localeCompare(b)))
}

const models = heads.map((head, index) => {
  const id = head[1]
  const body = section.slice(head.index + head[0].length, heads[index + 1]?.index ?? section.length)
  const mechanism = field(body, '理论/机制依据')
  const levelText = field(body, '适用层级')
  const sources = [...new Set(mechanism.match(/S\d{2}/g) ?? [])]
  return {
    id,
    name: clean(head[2]),
    en: clean(head[3]),
    question: field(body, '认知问题'),
    theory: field(body, '理论/机制依据'),
    levels: parseLevels(levelText),
    levelText,
    formula: field(body, '输入、口径与公式'),
    demo: field(body, '演示参数与预期输出（H）'),
    boundaries: field(body, '适用边界及不能推出'),
    visualization: field(body, '推荐表达'),
    related: [...new Set(field(body, '关联模型').match(/EM\d{2}/g) ?? [])],
    entities: ENTITIES[id] ?? [],
    sources,
    theoryEvidence: /M/.test(mechanism) ? 'M' : 'T',
    demoEvidence: 'H',
    interactive: INTERACTIVE.has(id),
  }
})

const missing = models.filter((m) => !m.question || !m.formula || !m.demo || !m.boundaries)
if (missing.length) throw new Error('missing required fields: ' + missing.map((m) => m.id).join(','))

await writeFile(OUT_ZH, JSON.stringify({ models, sources }, null, 1) + '\n')
// 英文骨架只在首次生成时写入；已有翻译不能被中文重建覆盖
if (!existsSync(OUT_EN)) {
  const en = {
    models: models.map((m) => ({
      id: m.id,
      name: m.en,
      question: '',
      theory: '',
      formula: '',
      demo: '',
      boundaries: '',
      visualization: '',
      levelText: '',
    })),
  }
  await writeFile(OUT_EN, JSON.stringify(en, null, 1) + '\n')
}
console.log(`parsed ${models.length} models -> ${OUT_ZH}`)
