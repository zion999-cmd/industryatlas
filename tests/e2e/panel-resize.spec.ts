import { expect, test } from '@playwright/test'

const panelWidth = (page: import('@playwright/test').Page) =>
  page.locator('aside.right').evaluate((el) => Math.round(el.getBoundingClientRect().width))
const mapWidth = (page: import('@playwright/test').Page) =>
  page.locator('.map-wrap').evaluate((el) => Math.round(el.getBoundingClientRect().width))

async function drag(page: import('@playwright/test').Page, deltaX: number) {
  const box = await page.getByTestId('panel-resizer').boundingBox()
  if (!box) throw new Error('resizer not found')
  await page.mouse.move(box.x + 3, box.y + 300)
  await page.mouse.down()
  await page.mouse.move(box.x + 3 + deltaX, box.y + 300, { steps: 8 })
  await page.mouse.up()
  await page.waitForTimeout(150)
}

test.describe('右侧面板宽度可调', () => {
  test('默认 396px，拖动后地图自适应、viewport 不移动', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(900)
    expect(await panelWidth(page)).toBe(396)
    const mapBefore = await mapWidth(page)
    const viewportBefore = await page.locator('.react-flow__viewport').getAttribute('style')

    await drag(page, -120)
    expect(await panelWidth(page)).toBe(516)
    expect(await mapWidth(page)).toBe(mapBefore - 120)

    // 拖动不改变画布缩放/平移，也不残留选择状态
    expect(await page.locator('.react-flow__viewport').getAttribute('style')).toBe(viewportBefore)
    await expect(page.locator('body')).not.toHaveClass(/resizing-panel/)
    await expect(page.getByTestId('panel-resizer')).toHaveAttribute('aria-valuenow', '516')
  })

  test('宽度受上下限约束，双击恢复默认', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(800)
    await drag(page, -900)
    expect(await panelWidth(page)).toBe(960) // 1600 * 60%
    expect(await mapWidth(page)).toBeGreaterThanOrEqual(320)

    await drag(page, 900)
    expect(await panelWidth(page)).toBe(280)

    await page.getByTestId('panel-resizer').dblclick()
    await page.waitForTimeout(150)
    expect(await panelWidth(page)).toBe(396)
  })

  test('刷新后恢复宽度，档案/Copilot 与语言切换不重置', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(800)
    await drag(page, -80)
    expect(await panelWidth(page)).toBe(476)

    await page.getByRole('button', { name: 'AI Copilot' }).click()
    expect(await panelWidth(page)).toBe(476)
    await page.getByTestId('locale-en').click()
    expect(await panelWidth(page)).toBe(476)
    await expect(page.getByTestId('panel-resizer')).toHaveAttribute(
      'title',
      'Drag to resize the right panel; double-click to restore the default width',
    )

    await page.reload()
    await page.waitForTimeout(800)
    expect(await panelWidth(page)).toBe(476)
    await page.getByRole('button', { name: 'AI Copilot' }).click()
    expect(await panelWidth(page)).toBe(476)
  })

  test('拖拽在窗口外结束也不会卡住光标或地图点击', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(800)
    const box = await page.getByTestId('panel-resizer').boundingBox()
    if (!box) throw new Error('resizer not found')
    await page.mouse.move(box.x + 3, box.y + 300)
    await page.mouse.down()
    await page.mouse.move(10, 2, { steps: 6 })
    await page.mouse.up()
    await page.waitForTimeout(200)

    await expect(page.locator('body')).not.toHaveClass(/resizing-panel/)
    expect(await panelWidth(page)).toBe(960)

    // 地图恢复可点击，且光标不再是 col-resize
    await page.locator('[data-node-id="video-gen"]').click()
    await expect(page.getByTestId('dossier')).toContainText('视频生成')
    const cursor = await page.locator('.map-wrap').evaluate((el) => getComputedStyle(el).cursor)
    expect(cursor).not.toBe('col-resize')
  })

  test('只点击分隔条不拖动，也不会残留拖动状态', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(800)
    const box = await page.getByTestId('panel-resizer').boundingBox()
    if (!box) throw new Error('resizer not found')
    await page.mouse.click(box.x + 3, box.y + 300)
    await expect(page.locator('body')).not.toHaveClass(/resizing-panel/)
    expect(await panelWidth(page)).toBe(396)
    await page.locator('[data-node-id="video-gen"]').click()
    await expect(page.getByTestId('dossier')).toContainText('视频生成')
  })

  test('窗口缩小时不挤坏地图与面板', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 900 })
    await page.goto('/')
    await page.waitForTimeout(800)
    await drag(page, -900)
    const wide = await panelWidth(page)
    expect(wide).toBeLessThanOrEqual(438)
    expect(await mapWidth(page)).toBeGreaterThanOrEqual(320)

    await page.setViewportSize({ width: 900, height: 900 })
    await page.waitForTimeout(350)
    expect(await panelWidth(page)).toBeLessThanOrEqual(338)
    expect(await mapWidth(page)).toBeGreaterThanOrEqual(320)

    // 面板内容仍然可读、Resizer 仍可操作
    await expect(page.getByTestId('panel-resizer')).toBeVisible()
    await expect(page.locator('.right-tabs')).toBeVisible()
  })
})
