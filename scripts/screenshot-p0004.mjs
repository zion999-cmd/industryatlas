import { chromium } from '@playwright/test'

const base = process.env.ATLAS_URL ?? 'http://127.0.0.1:5173'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 960 } })

async function shot(name) {
  await page.screenshot({ path: `docs/screenshots/${name}.png` })
  console.log(name)
}

await page.addInitScript(() => localStorage.setItem('industry-atlas.locale', 'zh-CN'))
await page.goto(base)
await page.waitForTimeout(1200)
await shot('p0004-01-default')

await page.getByTestId('group-expand-L0').click()
await page.waitForTimeout(700)
await shot('p0004-02-l0-expanded')

await page.getByTestId('group-collapse-L0').click()
await page.getByTestId('level-L4').click()
await page.waitForTimeout(900)
await page.locator('.react-flow__controls-fitview').click()
await page.waitForTimeout(700)
await shot('p0004-03-l4-expanded')

await page.getByTestId('level-L4').click()
await page.getByTestId('level-X').click()
await page.getByTestId('x-group-toggle-business').click()
await page.waitForTimeout(400)
await shot('p0004-04-x-groups')

await page.getByTestId('x-map-business').click()
await page.getByTestId('close-x-browser').click()
await page.waitForTimeout(600)
await shot('p0004-05-x-on-map')

await page.getByTestId('locale-en').click()
await page.getByTestId('level-L0').click()
await page.waitForTimeout(900)
await shot('p0004-06-en-expanded')

await browser.close()
