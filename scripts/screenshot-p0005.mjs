import { chromium } from '@playwright/test'

const base = process.env.ATLAS_URL ?? 'http://127.0.0.1:5173'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })

async function shot(name) {
  await page.screenshot({ path: `docs/screenshots/${name}.png` })
  console.log(name)
}

await page.addInitScript(() => localStorage.setItem('industry-atlas.locale', 'zh-CN'))
await page.goto(base)
await page.waitForTimeout(1000)
await page.getByTestId('open-economics').click()
await page.waitForTimeout(600)
await shot('p0005-01-directory')

await page.getByTestId('econ-model-EM30').click()
await page.waitForTimeout(400)
await shot('p0005-02-gpu-own-vs-rent')

await page.getByTestId('econ-model-EM14').click()
await page.waitForTimeout(400)
await shot('p0005-03-cash-flow')

await page.getByTestId('econ-model-EM02').click()
await page.waitForTimeout(400)
await shot('p0005-04-unit-economics')

await page.getByTestId('econ-model-EM49').click()
await page.getByTestId('econ-scenario-combined').click()
await page.waitForTimeout(400)
await shot('p0005-05-em49-scenario')

await page.getByTestId('econ-locale-en').click()
await page.getByTestId('econ-model-EM30').click()
await page.waitForTimeout(400)
await shot('p0005-06-english')

// Copilot：用真实本机模型回答当前 EM49 参数（若不可用则退回工作区截图，不伪造回答）
await page.getByTestId('econ-locale-zh').click()
await page.getByTestId('econ-model-EM49').click()
await page.getByTestId('econ-ask-copilot').click()
await page.getByTestId('copilot-input').fill('用三句话解释当前 EM49 模型的结果，并说明投流降低10%的假设边界。')
await page.getByTestId('copilot-send').click()
try {
  await page.getByText('正在查知识库与地图…').waitFor({ state: 'detached', timeout: 60000 })
  await page.waitForTimeout(1200)
  await shot('p0005-07-copilot-economics')
} catch {
  console.log('copilot answer timeout; skip 07')
}

await browser.close()
