// @ts-check
/** 生成中英双语截图（需要先 ./scripts/start.sh --dev） */
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const base = process.env.ATLAS_URL ?? 'http://127.0.0.1:5173'
const outDir = 'docs/screenshots'
await mkdir(outDir, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 960 } })
const shot = async (name) => {
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${outDir}/${name}.png` })
  console.log('saved', name)
}

for (const locale of ['zh', 'en']) {
  await page.addInitScript((value) => {
    localStorage.setItem('industry-atlas.locale', value)
    sessionStorage.setItem(
      'industry-atlas.copilot.config',
      JSON.stringify({ baseUrl: 'http://127.0.0.1:4399/v1', model: 'dead-model', apiKey: 'test-key' }),
    )
  }, locale === 'en' ? 'en' : 'zh-CN')
  await page.goto(base)
  await page.waitForSelector('[data-node-id="video-gen"]')
  await shot(`i18n-${locale}-01-home`)

  await page.locator('[data-node-id="video-gen"]').click()
  await shot(`i18n-${locale}-02-dossier`)

  await page.getByTestId('view-products').click()
  await page.waitForTimeout(600)
  await page.locator('[data-node-id="p15-oss-gui-repack"]').click()
  await shot(`i18n-${locale}-03-product-evidence`)

  await page.getByTestId('open-economics').click()
  await shot(`i18n-${locale}-04-economics`)
  await page.getByTestId('close-economics').click()

  await page.getByTestId('open-contrasts').click()
  await shot(`i18n-${locale}-05-contrasts`)
  await page.getByTestId('close-contrasts').click()

  await page.getByTestId('tab-copilot').click()
  await page
    .getByTestId('copilot-input')
    .fill(locale === 'en' ? '9.9 toolkit backend monetization' : '9.9 元工具包怎么赚钱？')
  await page.getByTestId('copilot-send').click()
  await page.waitForTimeout(1600)
  await shot(`i18n-${locale}-06-copilot`)
}

await browser.close()
