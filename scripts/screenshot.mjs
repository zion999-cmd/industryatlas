// @ts-check
/**
 * 生成实际运行截图（docs/screenshots）。需要先启动 dev server：
 *   npm run dev
 *   node scripts/screenshot.mjs
 */
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const base = process.env.ATLAS_URL ?? 'http://127.0.0.1:5173'
const outDir = 'docs/screenshots'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 960 }, deviceScaleFactor: 1 })
await mkdir(outDir, { recursive: true })

const shot = async (name) => {
  await page.waitForTimeout(650)
  await page.screenshot({ path: `${outDir}/${name}.png` })
  console.log('saved', `${outDir}/${name}.png`)
}

await page.goto(base)
await page.waitForSelector('[data-node-id="video-gen"]')
await shot('01-overview-structure')

await page.locator('[data-node-id="video-gen"]').click()
await shot('02-node-dossier')

await page.getByTestId('view-lifecycle').click()
await page.waitForTimeout(900)
await shot('03-lifecycle')

await page.getByTestId('view-money').click()
await page.waitForTimeout(900)
await shot('04-money-flow')

await page.getByTestId('view-actors').click()
await page.waitForTimeout(900)
await shot('05-actors')

await page.getByTestId('view-structure').click()
await page.waitForTimeout(700)
await page.locator('[data-node-id="platform"]').click()
await shot('09-platform-chain')

await page.getByTestId('open-economics').click()
await page.waitForTimeout(400)
await shot('06-economics')
await page.getByTestId('close-economics').click()

await page.getByTestId('tab-copilot').click()
await page.getByTestId('copilot-input').fill('9.9 元工具包怎么赚钱？')
await page.getByTestId('copilot-send').click()
await page.waitForTimeout(1200)
await shot('07-copilot')

await browser.close()
