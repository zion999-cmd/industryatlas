import { expect, test } from '@playwright/test'

test.describe('P0004 稳定性收口', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('industry-atlas.locale', 'zh-CN'))
    await page.goto('/')
    await page.waitForTimeout(900)
  })

  test('层级展开不影响 tech / money，返回 structure 完整恢复', async ({ page }) => {
    await page.getByTestId('level-L0').click()
    await page.getByTestId('level-L4').click()
    await page.getByTestId('level-X').click()
    await page.getByTestId('x-group-toggle-business').click()
    await page.getByTestId('x-map-business').click()
    await page.getByTestId('close-x-browser').click()
    await expect(page.locator('.level-item .lv-count').first()).toHaveText('11 / 11')
    await expect(page.locator('.group-label').last()).toContainText('237')

    // tech：不消费层级/横切展开，不出现展开控件
    await page.getByTestId('view-tech').click()
    await expect(page.locator('[data-node-id="lightweight-animation"]')).toHaveCount(0)
    await expect(page.locator('[data-node-id="case-99-funnel"]')).toHaveCount(0)
    await expect(page.locator('[data-testid^="group-expand-"]')).toHaveCount(0)
    await expect(page.getByTestId('group-browse-x')).toHaveCount(0)
    const techLabels = await page.locator('.group-label').allTextContents()
    expect(techLabels.every((label) => !label.includes('/'))).toBe(true)

    // money 同样不受污染
    await page.getByTestId('view-money').click()
    await expect(page.locator('[data-testid^="group-expand-"]')).toHaveCount(0)
    await expect(page.locator('[data-node-id="case-99-funnel"]')).toHaveCount(0)

    // 返回 structure：展开记录仍在
    await page.getByTestId('view-structure').click()
    await expect(page.locator('.level-item .lv-count').first()).toHaveText('11 / 11')
    await expect(page.locator('.level-item .lv-count').nth(4)).toHaveText('70 / 70')
    await expect(page.locator('[data-node-id="case-99-funnel"]')).toBeVisible()
    await expect(page.getByTestId('group-collapse-L4')).toBeVisible()
  })

  test('从 money 视角展开横切分组：切回 structure 且不会反向收起', async ({ page }) => {
    await page.getByTestId('view-money').click()
    await page.getByTestId('level-X').click()
    await page.getByTestId('x-group-toggle-business').click()

    // 历史中没有展开记录 → 首次点击应展开并切到 structure
    await page.getByTestId('x-map-business').click()
    await expect(page.getByTestId('view-structure')).toHaveClass(/active/)
    await expect(page.getByTestId('x-map-business')).toContainText('从地图收起')
    await page.getByTestId('close-x-browser').click()
    await expect(page.locator('[data-node-id="case-99-funnel"]')).toBeVisible()

    // 再回到 money，按钮不应假装“已在地图”，点击也不能把已有展开收起
    await page.getByTestId('view-money').click()
    await page.getByTestId('level-X').click()
    await expect(page.getByTestId('x-map-business')).toContainText('在地图上展开本组')
    await page.getByTestId('x-map-business').click()
    await expect(page.getByTestId('view-structure')).toHaveClass(/active/)
    await expect(page.getByTestId('x-map-business')).toContainText('从地图收起')
    await page.getByTestId('close-x-browser').click()
    await expect(page.locator('[data-node-id="case-99-funnel"]')).toBeVisible()
    await expect(page.locator('.level-item .lv-count').nth(5)).not.toHaveText('0 / 237')
  })

  test('从 money 点击横切实体：节点真实可见、档案一致', async ({ page }) => {
    await page.getByTestId('view-money').click()
    await page.getByTestId('level-X').click()
    await page.getByTestId('x-group-toggle-business').click()
    await page.getByTestId('x-entity-case-99-direct').click()

    await expect(page.getByTestId('view-structure')).toHaveClass(/active/)
    await expect(page.locator('[data-node-id="case-99-direct"]')).toHaveClass(/is-selected/)
    await expect(page.getByTestId('dossier')).toContainText('单纯卖 9.9 元工具包')
    await expect(page.getByTestId('dossier')).toContainText('关联案例')
  })

  test('档案关联案例：展示名称并可跳转到对应实体', async ({ page }) => {
    await page.getByTestId('level-X').click()
    await page.getByTestId('x-group-toggle-business').click()
    await page.getByTestId('x-entity-case-99-direct').click()

    const link = page.getByTestId('case-link-case-99-funnel')
    await expect(link).toContainText('9.9')
    await link.click()
    await expect(page.getByTestId('dossier')).toContainText('9.9 元工具包的后端链路')
    await expect(page.getByTestId('case-link-case-99-direct')).toBeVisible()
  })

  test('点击早期面包屑精确恢复视角与节点，连续返回一致', async ({ page }) => {
    await page.locator('[data-node-id="video-gen"]').click()
    await page.getByTestId('view-money').click()
    await page.locator('[data-node-id="advertiser"]').click()
    await page.getByTestId('view-tech').click()
    await page.locator('[data-node-id="mcp"]').click()
    await expect(page.locator('.trail-chip')).toHaveCount(3)

    await page.locator('.trail-chip').first().click()
    await expect(page.getByTestId('view-structure')).toHaveClass(/active/)
    await expect(page.getByTestId('dossier')).toContainText('视频生成')
    await expect(page.locator('.trail-chip')).toHaveCount(1)

    // 再走一遍，连续返回
    await page.getByTestId('view-money').click()
    await page.locator('[data-node-id="advertiser"]').click()
    await page.getByTestId('trail-back').click()
    await expect(page.getByTestId('view-structure')).toHaveClass(/active/)
    await expect(page.getByTestId('dossier')).toContainText('视频生成')
    await expect(page.locator('.trail-chip')).toHaveCount(1)
  })

})
