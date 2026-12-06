import { expect, test } from '@playwright/test'

test.describe('产业商品图谱（P0002）', () => {
  test('商品视角按六大族展示，且首屏不铺开全部节点', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('view-products').click()
    for (const family of ['知识、资源与入行', '工具封装与流程', '算力、模型与额度', '创意、资产与权利', '代制作、承制与出海', '传播、设施与观众']) {
      await expect(page.getByText(family, { exact: false }).first()).toBeVisible()
    }
    await expect(page.locator('[data-node-id="p07-recorded-course"]')).toBeVisible()
    await expect(page.locator('[data-node-id="workflow-file"]')).toBeVisible()
    await expect(page.locator('[data-node-id="p48-production-contract"]')).toBeVisible()
  })

  test('商品档案写明交易标的、市场样本、来源与不能推出的结论', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('view-products').click()
    await page.locator('[data-node-id="p07-recorded-course"]').click()

    const dossier = page.getByTestId('dossier')
    await expect(dossier).toContainText('录播课程')
    await expect(dossier).toContainText('实际交易标的')
    await expect(page.getByTestId('product-P07')).toContainText('市场存在证据')
    await expect(page.getByTestId('product-P07')).toContainText('OBS-07')
    await expect(page.getByTestId('product-P07')).toContainText('仍未知')
    const link = page.getByTestId('product-P07').locator('a.source-link').first()
    await expect(link).toHaveAttribute('href', /^https?:\/\//)
  })

  test('开源封装商品能看到开源来源证据与许可提示', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('view-products').click()
    await page.locator('[data-node-id="p15-oss-gui-repack"]').click()
    const card = page.getByTestId('product-P15')
    await expect(card).toContainText('S 公开来源观察')
    await expect(card).toContainText('上游技术证据')
    await expect(card).toContainText('技术可获取不等于某商家使用了它')
    await expect(card).toContainText('S21')
    await expect(card).toContainText('不能推出')
    await expect(page.getByTestId('dossier')).toContainText('许可')
  })

  test('卖文件与卖承制是两种不同交易标的', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('view-products').click()
    await page.locator('[data-node-id="workflow-file"]').click()
    const fileOffering = await page.getByTestId('product-P16').locator('.product-offering').innerText()

    await page.getByTestId('view-products').click()
    await page.locator('[data-node-id="p48-production-contract"]').click()
    const serviceOffering = await page.getByTestId('product-P48').locator('.product-offering').innerText()

    expect(fileOffering).not.toBe(serviceOffering)
    expect(fileOffering).toContain('节点图')
    expect(serviceOffering).toContain('成片')
  })

  test('H01–H07 演示模型可在分析方法视角访问，并标注假设', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('view-analysis').click()
    await page.locator('[data-node-id="case-h05-gpu-utilization"]').click()
    const dossier = page.getByTestId('dossier')
    await expect(dossier).toContainText('演示假设')
    await expect(dossier).toContainText('打平利用率')
    await expect(dossier).toContainText('55.56')
  })

  test('概念辨析包含商品相关术语', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('open-contrasts').click()
    await expect(page.getByText('Prompt Pack / SOP / Skill / Workflow File')).toBeVisible()
    await expect(page.getByText('开源 / 免费软件 / 商业许可')).toBeVisible()
    await page.getByTestId('close-contrasts').click()
  })
})
