import { expect, test } from '@playwright/test'
import { nodeVisible } from './helpers'

test.describe('知识底稿接入后的可达性', () => {
  test('交易市场视角可以看见市场节点与买卖双方', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('view-markets').click()
    await expect(nodeVisible(page, 'compute-market')).toBeVisible()
    await expect(nodeVisible(page, 'content-consumption-market')).toBeVisible()
    await expect(page.getByText('资源与技术市场')).toBeVisible()

    await nodeVisible(page, 'compute-market').click()
    const dossier = page.getByTestId('dossier')
    await expect(dossier).toContainText('算力市场')
    await expect(dossier).toContainText('云服务商')
    await expect(dossier).toContainText('实例、卡时')
  })

  test('概念辨析抽屉可打开并跳转到对应节点', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('open-contrasts').click()
    await expect(page.getByTestId('contrasts-drawer')).toBeVisible()
    await expect(page.getByText('Prompt / Context Engineering / Skill / MCP')).toBeVisible()
    await expect(page.getByText('Token / API Key / 平台积分')).toBeVisible()

    await page.getByTestId('contrasts-drawer').getByRole('button', { name: 'MCP', exact: true }).click()
    await expect(page.getByTestId('contrasts-drawer')).toHaveCount(0)
    await expect(page.getByTestId('dossier')).toContainText('MCP')
  })

  test('节点档案里直接看到与相近概念的区别', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('view-tech').click()
    await nodeVisible(page, 'prompt').click()
    const dossier = page.getByTestId('dossier')
    await expect(dossier).toContainText('与相近概念的区别')
    await expect(dossier).toContainText('Context Engineering')
    await expect(dossier).toContainText('Skill')
  })

  test('会计口径与计费单位在资金视角可见', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('view-money').click()
    for (const id of ['gmv', 'revenue', 'model-token', 'api-key']) {
      await expect(nodeVisible(page, id)).toBeVisible()
    }
    await nodeVisible(page, 'model-token').click()
    await expect(page.getByTestId('dossier')).toContainText('计量单位')
  })

  test('产品职能与客户生命周期可以在地图上读到', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('view-strategy').click()
    await expect(nodeVisible(page, 'qualification-product')).toBeVisible()
    await expect(nodeVisible(page, 'sales-funnel')).toBeVisible()
    await nodeVisible(page, 'qualification-product').click()
    await expect(page.getByTestId('dossier')).toContainText('筛选')
  })

  test('分析方法与待核实参数可访问，且明确标注', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('view-analysis').click()
    await nodeVisible(page, 'fragment-rate-assumption').click()
    const dossier = page.getByTestId('dossier')
    await expect(dossier).toContainText('待核实')
    await expect(dossier).toContainText('不得写成行业通用事实')
  })
})
