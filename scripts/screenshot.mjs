// @ts-check
/**
 * 生成实际运行截图（docs/screenshots）。需要先启动 dev server：
 *   npm run dev
 *   node scripts/screenshot.mjs
 */
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { spawn } from 'node:child_process'

const base = process.env.ATLAS_URL ?? 'http://127.0.0.1:5173'
const outDir = 'docs/screenshots'

// 启动 Mock 模型，用于拍「邻居展开」的 Copilot 联动截图（不发真实请求）
const mock = spawn('node', ['tests/mock-openai.mjs'], { stdio: 'ignore', env: { ...process.env, MOCK_MODEL_PORT: '4319' } })
await new Promise((r) => setTimeout(r, 600))

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 960 }, deviceScaleFactor: 1 })
await page.addInitScript(() => {
  localStorage.setItem(
    'industry-atlas.copilot.config.persisted',
    JSON.stringify({ baseUrl: 'http://127.0.0.1:4319/v1', model: 'mock-model', apiKey: 'screenshot-mock' }),
  )
})
await mkdir(outDir, { recursive: true })

const shot = async (name) => {
  await page.waitForTimeout(650)
  await page.screenshot({ path: `${outDir}/${name}.png` })
  console.log('saved', `${outDir}/${name}.png`)
}

/** 切到某个视角并重置选中的历史包袱，保证截图是干净的第一眼 */
const gotoView = async (viewId) => {
  await page.getByTestId(`view-${viewId}`).click()
  await page.waitForTimeout(400)
  await page.getByRole('button', { name: '重置' }).click()
  await page.waitForTimeout(300)
  await page.locator('.react-flow__controls-fitview').click()
  await page.waitForTimeout(900)
}

await page.goto(base)
await page.waitForSelector('[data-node-id="video-gen"]')
await shot('01-overview-structure')

await page.locator('[data-node-id="video-gen"]').click()
await shot('02-node-dossier')

await gotoView('lifecycle')
await shot('03-lifecycle')

await gotoView('money')
await shot('04-money-flow')

await gotoView('actors')
await shot('05-actors')

await page.getByTestId('view-structure').click()
await page.waitForTimeout(700)
await page.locator('[data-node-id="platform"]').click()
await shot('09-platform-chain')

// 跨视角定位：从「视频生成」点到一个不在当前视角的「模型厂商」
await page.getByTestId('view-structure').click()
await page.waitForTimeout(500)
await page.getByRole('button', { name: '重置' }).click()
await page.locator('.react-flow__controls-fitview').click()
await page.waitForTimeout(900)
await page.locator('[data-node-id="video-gen"]').click()
await page.waitForTimeout(500)
await page.getByTestId('dossier').locator('[data-testid="relation-row"]', { hasText: '模型厂商' }).first().click()
await shot('10-cross-view-focus')

// 邻居展开：Copilot 指令触发 depth=2
await page.getByTestId('view-structure').click()
await page.waitForTimeout(400)
await page.getByRole('button', { name: '重置' }).click()
await page.locator('.react-flow__controls-fitview').click()
await page.waitForTimeout(900)
await page.getByTestId('tab-copilot').click()
await page.getByTestId('copilot-input').fill('展开邻居看看')
await page.getByTestId('copilot-send').click()
await page.waitForTimeout(1600)
await shot('11-neighbor-expand')

try {
  // 知识底稿接入后的新视角与新入口
  await gotoView('markets')
  await shot('12-markets')

  await gotoView('strategy')
  await shot('13-product-strategy')

  await gotoView('analysis')
  await shot('14-analysis')

  await page.getByTestId('open-contrasts').click()
  await page.waitForTimeout(500)
  await shot('15-contrasts')
  await page.getByTestId('close-contrasts').click()

  await gotoView('products')
  await shot('16-products')

  await page.locator('[data-node-id="p15-oss-gui-repack"]').click()
  await page.waitForTimeout(700)
  await shot('17-product-dossier')

  await gotoView('analysis')
  await shot('18-product-economics')

  await page.getByTestId('open-economics').click()
  await page.waitForTimeout(400)
  await shot('06-economics')
  await page.getByTestId('close-economics').click()

  await page.getByTestId('tab-copilot').click()
  await page.getByTestId('copilot-input').fill('9.9 元工具包怎么赚钱？')
  await page.getByTestId('copilot-send').click()
  await page.waitForTimeout(1200)
  await shot('07-copilot')
} finally {
  await browser.close()
  mock.kill()
}
