import { expect, test } from '@playwright/test'

test.describe('P0004 产业层级完整探索', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('industry-atlas.locale', 'zh-CN'))
    await page.goto('/')
    await page.waitForTimeout(900)
  })

  test('默认骨架保留，左侧显示「展示 / 总数」', async ({ page }) => {
    const counts = ['8 / 11', '9 / 30', '10 / 45', '11 / 52', '18 / 70', '0 / 237']
    for (const [index, text] of counts.entries()) {
      await expect(page.locator('.level-item .lv-count').nth(index)).toHaveText(text)
    }
    await expect(page.locator('.group-label').first()).toContainText('L0 基础设施层 · 8/11')
    await expect(page.locator('[data-node-id="network"]')).toHaveCount(0)
    await expect(page.locator('[data-node-id="gpu-cluster"]')).toBeVisible()
  })

  test('地图内展开 L0：出现全部 11 个节点，收起恢复骨架', async ({ page }) => {
    await page.getByTestId('group-expand-L0').click()
    await expect(page.locator('.group-label').first()).toContainText('L0 基础设施层 · 11/11')
    await expect(page.locator('[data-node-id="network"]')).toBeVisible()
    await expect(page.locator('[data-node-id="chip-maker"]')).toBeVisible()
    await expect(page.locator('[data-node-id="lightweight-animation"]')).toHaveCount(0)

    // 新节点仍可点开完整档案
    await page.locator('[data-node-id="network"]').click()
    await expect(page.getByTestId('dossier')).toContainText('网络与带宽')

    await page.getByTestId('group-collapse-L0').click()
    await expect(page.locator('.group-label').first()).toContainText('L0 基础设施层 · 8/11')
    await expect(page.locator('[data-node-id="chip-maker"]')).toHaveCount(0)
    // 收起层包含当前选中节点：节点作为临时焦点保留，档案不丢
    await expect(page.locator('[data-node-id="network"]')).toHaveCount(1)
    await expect(page.locator('[data-node-id="network"] .n-extra')).toContainText('视角外')
    await expect(page.getByTestId('dossier')).toContainText('网络与带宽')
  })

  test('左侧导航与地图控件状态同步', async ({ page }) => {
    await page.getByTestId('level-L2').click()
    await expect(page.getByTestId('level-L2')).toHaveClass(/expanded/)
    await expect(page.locator('.level-item .lv-count').nth(2)).toHaveText('45 / 45')
    await expect(page.getByTestId('group-collapse-L2')).toBeVisible()

    await page.getByTestId('level-L2').click()
    await expect(page.getByTestId('level-L2')).not.toHaveClass(/expanded/)
    await expect(page.locator('.level-item .lv-count').nth(2)).toHaveText('10 / 45')
  })

  test('L4 完整展开 70 个节点，不受 12/14 限制', async ({ page }) => {
    await page.getByTestId('level-L4').click()
    await expect(page.locator('.level-item .lv-count').nth(4)).toHaveText('70 / 70')
    await expect(page.locator('.group-label').nth(4)).toContainText('70/70')

    const l4 = await page.evaluate(() =>
      [...document.querySelectorAll('.atlas-node')]
        .filter((node) => node.querySelector('.n-top span:nth-child(2)')?.textContent === 'L4')
        .map((node) => node.getAttribute('data-node-id')),
    )
    expect(l4.length).toBe(70)
    expect(new Set(l4).size).toBe(70)

    // 多个层级可同时展开，互不顶掉
    await page.getByTestId('level-L1').click()
    await expect(page.locator('.level-item .lv-count').nth(1)).toHaveText('30 / 30')
    await expect(page.locator('.level-item .lv-count').nth(4)).toHaveText('70 / 70')
  })

  test('横切体系按分组浏览，全部可访问且不一次铺开', async ({ page }) => {
    await page.getByTestId('level-X').click()
    await expect(page.getByTestId('x-browser')).toBeVisible()
    const groups = page.locator('.x-group')
    await expect(groups.first()).toBeVisible()
    expect(await groups.count()).toBeGreaterThan(5)

    // 展开一个分组查看实体
    await page.getByTestId('x-group-toggle-business').click()
    const entity = page.getByTestId('x-entity-case-99-funnel')
    await expect(entity).toBeVisible()
    // 默认不铺到地图
    await expect(page.locator('[data-node-id="case-99-funnel"]')).toHaveCount(0)

    await page.getByTestId('x-map-business').click()
    await expect(page.getByTestId('x-map-business')).toContainText('从地图收起')
    await page.getByTestId('close-x-browser').click()

    await expect(page.locator('.group-label').last()).toContainText('237')
    await expect(page.locator('[data-node-id="case-99-funnel"]')).toBeVisible()
    await expect(page.locator('.level-item .lv-count').nth(5)).not.toHaveText('0 / 237')

    // 分组展开后可直接点实体查看档案
    await page.locator('[data-node-id="case-99-funnel"]').click()
    await expect(page.getByTestId('dossier')).toContainText('9.9')
  })

  test('语言切换保留层级展开与计数，Reset 恢复骨架', async ({ page }) => {
    await page.getByTestId('level-L0').click()
    await page.getByTestId('level-L4').click()
    await expect(page.locator('.level-item .lv-count').first()).toHaveText('11 / 11')

    await page.getByTestId('locale-en').click()
    await expect(page.locator('.level-item .lv-count').first()).toHaveText('11 / 11')
    await expect(page.locator('.group-label').first()).toContainText('L0 Infrastructure · 11/11')
    await expect(page.locator('[data-node-id="network"]')).toBeVisible()

    await page.getByTestId('reset').click()
    await expect(page.locator('.level-item .lv-count').first()).toHaveText('8 / 11')
    await expect(page.locator('.group-label').first()).toContainText('8/11')
    await expect(page.locator('[data-node-id="network"]')).toHaveCount(0)
  })

  test('切换视角再返回，层级展开状态保留', async ({ page }) => {
    await page.getByTestId('level-L0').click()
    await page.getByTestId('view-money').click()
    await expect(page.getByTestId('view-money')).toHaveClass(/active/)
    await page.getByTestId('view-structure').click()
    await expect(page.locator('.level-item .lv-count').first()).toHaveText('11 / 11')
    await expect(page.locator('[data-node-id="network"]')).toBeVisible()
  })
})
