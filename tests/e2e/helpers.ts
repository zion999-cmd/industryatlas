import type { Page } from '@playwright/test'

/** 让页面在 localStorage 里带上 Mock 模型配置（会话级持久化键）。 */
export async function useMockModel(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      'industry-atlas.copilot.config.persisted',
      JSON.stringify({ baseUrl: 'http://127.0.0.1:4319/v1', model: 'mock-model', apiKey: 'test-key' }),
    )
  })
}

/** 读取某个节点是否在画布上出现 */
export const nodeVisible = (page: Page, id: string) => page.locator(`[data-node-id="${id}"]`)
