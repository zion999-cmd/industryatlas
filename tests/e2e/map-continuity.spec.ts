import { expect, test } from '@playwright/test'
import { nodeVisible } from './helpers'

test.describe('认知地图连续性', () => {
  test('从档案点击视角外节点：自动切视角并真正定位', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('view-structure').click()
    await nodeVisible(page, 'video-gen').click()
    await expect(nodeVisible(page, 'video-gen')).toBeVisible()

    // 「模型厂商」不在产业结构视角里
    const row = page.getByTestId('dossier').locator('[data-testid="relation-row"]', { hasText: '模型厂商' }).first()
    await row.click()

    await expect(nodeVisible(page, 'model-vendor')).toBeVisible()
    await expect(page.getByTestId('map-notice')).toContainText('已切到')
    await expect(page.getByTestId('dossier')).toContainText('模型厂商')
    // 视角确实变了
    const activeChip = page.locator('.chip.active')
    await expect(activeChip).not.toHaveText('产业结构')
  })

  test('历史返回会恢复到当时的视角与节点', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('view-structure').click()
    await nodeVisible(page, 'video-gen').click()
    await page.getByTestId('dossier').locator('[data-testid="relation-row"]', { hasText: '模型厂商' }).first().click()
    await expect(nodeVisible(page, 'model-vendor')).toBeVisible()

    await page.getByTestId('trail-back').click()
    await expect(nodeVisible(page, 'video-gen')).toBeVisible()
    await expect(page.locator('.chip.active')).toHaveText('产业结构')
    await expect(page.getByTestId('dossier')).toContainText('视频生成')
  })

  test('资金关系带方向箭头', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('view-money').click()
    await expect(nodeVisible(page, 'money-in-recharge')).toBeVisible()
    await nodeVisible(page, 'money-in-recharge').click()

    // 选中节点后应出现带箭头的有向关系
    const arrows = page.locator('.react-flow__edge path[marker-end]')
    await expect(arrows.first()).toBeVisible()
    expect(await arrows.count()).toBeGreaterThan(1)

    // 充值 → 充值流水 的资金流方向：边的 source 是 recharge
    const marked = await page.locator('.react-flow__edge').evaluateAll((edges) =>
      edges.map((e) => ({ id: e.getAttribute('data-id') ?? '', hasArrow: Boolean(e.querySelector('path[marker-end]')) })),
    )
    const rechargeOut = marked.find((e) => e.hasArrow && e.id.includes('money-in-recharge-revenue-share'))
    expect(rechargeOut, JSON.stringify(marked.map((m) => m.id).slice(0, 20))).toBeTruthy()
  })

  test('路径推进时节点、档案、步骤保持一致', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('path-where-100-yuan-goes').click()
    await expect(page.locator('.ps-index')).toHaveText('1/6')
    await expect(page.getByTestId('dossier')).toContainText('充值')

    await page.getByTestId('path-next').click()
    await expect(page.locator('.ps-index')).toHaveText('2/6')
    await expect(page.getByTestId('dossier')).toContainText('支付与收款')
    await expect(page.locator('.ps-q')).toContainText('付的钱会立刻到平台账上吗')

    await page.getByTestId('path-next').click()
    await expect(page.locator('.ps-index')).toHaveText('3/6')
    await expect(page.getByTestId('dossier')).toContainText('分账')
  })

  test('路径选到视角外节点时就地展开，不丢失路径上下文', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('path-prompt-as-product').click()
    await expect(page.locator('.ps-index')).toHaveText('1/6')
    // 第 4 步是 moat（不在商业模式视角里）
    await page.getByTestId('path-next').click()
    await page.getByTestId('path-next').click()
    await page.getByTestId('path-next').click()
    await expect(page.locator('.ps-index')).toHaveText('4/6')
    await expect(page.getByTestId('dossier')).toContainText('竞争壁垒')
    await expect(nodeVisible(page, 'moat')).toBeVisible()
    await expect(page.locator('.chip.active')).toHaveText('商业模式')
  })
})
