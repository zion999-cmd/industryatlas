import { spawn, type ChildProcess } from 'node:child_process'
import { expect, test } from '@playwright/test'

/**
 * Copilot 契约测试：真实走「界面 → /api/copilot 代理 → OpenAI 兼容接口 → 结构化操作 → 地图」。
 * 模型服务是本地 Mock（tests/mock-openai.mjs），因此这只证明契约可用，
 * 不代表真实模型能力或真实厂商接入已验收。
 */
let mock: ChildProcess | undefined

test.beforeAll(async () => {
  mock = spawn('node', ['tests/mock-openai.mjs'], {
    cwd: process.cwd(),
    stdio: 'ignore',
    env: { ...process.env, MOCK_MODEL_PORT: '4319' },
  })
  await new Promise((resolve) => setTimeout(resolve, 700))
})

test.afterAll(() => {
  mock?.kill()
})

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'industry-atlas.copilot.config',
      JSON.stringify({ baseUrl: 'http://127.0.0.1:4319/v1', model: 'mock-model', apiKey: 'test-key' }),
    )
  })
})

test('Mock 模型回答触发合法操作并联动地图', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('tab-copilot').click()
  await page.getByTestId('copilot-input').fill('9.9 元工具包怎么赚钱？')
  await page.getByTestId('copilot-send').click()

  await expect(page.getByText('模型回答').first()).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('筛选入口')).toBeVisible()
  await expect(page.getByText('✓ 定位「9.9 元工具包的后端链路」')).toBeVisible()
  await expect(page.locator('.ps-index')).toBeVisible()
})

test('非法操作被客户端拒绝，地图不受影响', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('tab-copilot').click()
  await page.getByTestId('copilot-input').fill('未知节点测试')
  await page.getByTestId('copilot-send').click()

  await expect(page.getByText('模型回答').first()).toBeVisible({ timeout: 15_000 })
  await expect(page.locator('.op-badge.rejected').first()).toBeVisible()
  await expect(page.locator('.op-badge.rejected').first()).toContainText('未知节点')
  // 合法的 highlight 操作仍被应用
  await expect(page.locator('.op-badge', { hasText: '高亮 2 个节点' })).toBeVisible()
})

test('模型服务不可用时降级为本地规则，地图仍可用', async ({ page }) => {
  mock?.kill()
  await page.goto('/')
  await page.getByTestId('tab-copilot').click()
  await page.getByTestId('copilot-input').fill('9.9 元工具包怎么赚钱？')
  await page.getByTestId('copilot-send').click()

  await expect(page.getByText('已自动降级为本地规则回答')).toBeVisible({ timeout: 20_000 })
  await page.getByTestId('tab-dossier').click()
  await expect(page.getByTestId('dossier')).toContainText('9.9 元工具包的后端链路')
})
