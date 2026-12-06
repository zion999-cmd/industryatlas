import { expect, test } from '@playwright/test'
import { spawn, type ChildProcess } from 'node:child_process'
import { useMockModel } from './helpers'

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

test.describe('中英双语', () => {
  test('切换英文、刷新后保持', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('locale-zh')).toHaveClass(/active/)
    await page.getByTestId('locale-en').click()

    await expect(page.getByTestId('open-economics')).toHaveText('Economic model')
    await expect(page.getByTestId('open-contrasts')).toHaveText('Concept comparison')
    await expect(page.getByTestId('view-structure')).toHaveText('Industry Structure')
    await expect(page.getByRole('heading', { name: 'Current view', exact: true })).toBeVisible()

    await page.reload()
    await expect(page.getByTestId('view-structure')).toHaveText('Industry Structure')
    await expect(page.getByTestId('locale-en')).toHaveClass(/active/)
  })

  test('切换语言不丢失选中节点、视角、路径与历史', async ({ page }) => {
    await page.goto('/')
    await page.locator('[data-node-id="video-gen"]').click()
    await page.getByTestId('view-money').click()
    await page.getByTestId('path-where-100-yuan-goes').click()
    const trailBefore = await page.locator('.trail-chip, .ps-index').count()

    await page.getByTestId('locale-en').click()
    await expect(page.getByTestId('view-money')).toHaveClass(/active/)
    await expect(page.locator('.ps-index')).toHaveText('1/6')
    await expect(page.getByTestId('dossier')).toBeVisible()
    await expect(page.locator('.trail-chip, .ps-index')).toHaveCount(trailBefore)

    await page.getByTestId('locale-zh').click()
    await expect(page.getByTestId('view-money')).toHaveClass(/active/)
    await expect(page.locator('.ps-index')).toHaveText('1/6')
  })

  test('英文节点档案：字段、事实标签与关系', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('locale-en').click()
    await page.locator('[data-node-id="video-gen"]').click()

    const dossier = page.getByTestId('dossier')
    await expect(dossier).toContainText('Video Generation')
    await expect(dossier).toContainText('What is it')
    await expect(dossier).toContainText('Common industry practice')
    await expect(dossier.locator('.r-kind').first()).toContainText(/Produces|Enables|Depends|Supplies|Consumes|Part/)
    await expect(dossier).not.toContainText('是什么')
  })

  test('英文商品证据卡使用英文并保留证据范围', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('locale-en').click()
    await page.getByTestId('view-products').click()
    await page.locator('[data-node-id="p15-oss-gui-repack"]').click()

    const card = page.getByTestId('product-P15')
    await expect(card).toContainText('Upstream technical evidence')
    await expect(card).toContainText('AUTOMATIC1111')
    await expect(card).toContainText('S · public source')
    await expect(card).toContainText('Cannot infer:')
  })

  test('英文经济模型标签，数值与中文一致', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('locale-en').click()
    await page.getByTestId('open-economics').click()
    await page.getByTestId('econ-tab-calculators').click()
    await expect(page.getByText('AI Video Effective Shot Cost')).toBeVisible()
    await expect(page.getByTestId('out-shot-cost-effectiveShotCost')).toContainText('8')
    await page.getByTestId('close-economics').click()

    await page.getByTestId('locale-zh').click()
    await page.getByTestId('open-economics').click()
    await page.getByTestId('econ-tab-calculators').click()
    await expect(page.getByText('AI 视频有效镜头成本')).toBeVisible()
    await expect(page.getByTestId('out-shot-cost-effectiveShotCost')).toContainText('8')
  })

  test('英文概念辨析与视角分列标题', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('locale-en').click()
    await page.getByTestId('open-contrasts').click()
    await expect(page.getByText('Industry / Industrial ecosystem / Market')).toBeVisible()
    await page.getByTestId('close-contrasts').click()

    await page.getByTestId('view-actors').click()
    await expect(page.getByText('Upstream suppliers', { exact: false })).toBeVisible()
  })

  test('英文界面下 Copilot 本地规则返回英文并联动地图', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('industry-atlas.locale', 'en')
      sessionStorage.setItem(
        'industry-atlas.copilot.config',
        JSON.stringify({ baseUrl: 'http://127.0.0.1:4399/v1', model: 'dead-model', apiKey: 'test-key' }),
      )
    })
    await page.goto('/')
    await page.getByTestId('tab-copilot').click()
    await page.getByTestId('copilot-input').fill('9.9 toolkit backend monetization')
    await page.getByTestId('copilot-send').click()

    await expect(page.getByText('Local rule answer (no model connected)').first()).toBeVisible({ timeout: 10_000 })
    await expect(page.locator('.ps-index')).toBeVisible()
    const reply = await page.locator('.msg.assistant').last().innerText()
    expect(reply).not.toMatch(/[\u4e00-\u9fa5]/)
  })

  test('英文模式下 Copilot 请求的 system prompt 与知识简报为英文', async ({ page }) => {
    await useMockModel(page)
    await page.addInitScript(() => localStorage.setItem('industry-atlas.locale', 'en'))
    await page.goto('/')
    await page.getByTestId('tab-copilot').click()
    await page.getByTestId('copilot-input').fill('__ctxprobe__ how does a 9.9 toolkit monetize?')
    await page.getByTestId('copilot-send').click()

    const reply = page.locator('.msg.assistant').last()
    await expect(reply).toContainText('PROBE', { timeout: 15_000 })
    const text = await reply.innerText()
    const probe = JSON.parse(text.slice(text.indexOf('PROBE ') + 6).split('\n')[0]) as Record<string, boolean>
    expect(probe.enPrompt).toBe(true)
    expect(probe.enBrief).toBe(true)
  })

  test('英文界面下 Copilot 结构化操作仍联动地图', async ({ page }) => {
    await useMockModel(page)
    await page.addInitScript(() => localStorage.setItem('industry-atlas.locale', 'en'))
    await page.goto('/')
    await page.getByTestId('view-structure').click()
    await page.getByTestId('tab-copilot').click()
    await page.getByTestId('copilot-input').fill('展开邻居看看')
    await page.getByTestId('copilot-send').click()

    await expect(page.locator('.op-badge', { hasText: 'Expand' }).first()).toBeVisible({ timeout: 15_000 })
    await expect(page.locator('[data-node-id="workflow-vendor"]')).toBeVisible()
  })
})

test.describe('P0004 稳定性：英文 Copilot 反馈', () => {
  test.beforeEach(async ({ page }) => {
    await useMockModel(page)
  })

  test('英文模式下非法节点提示为英文', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('locale-en').click()
    await page.getByTestId('tab-copilot').click()
    await page.getByTestId('copilot-input').fill('未知节点测试')
    await page.getByTestId('copilot-send').click()

    const rejected = page.locator('.op-badge.rejected').first()
    await expect(rejected).toBeVisible({ timeout: 15_000 })
    await expect(rejected).toContainText('Unknown node')
    await expect(rejected).not.toContainText('未知节点')
  })

  test('超过三个操作只执行前三个，并给出英文提示', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('locale-en').click()
    await page.getByTestId('tab-copilot').click()
    await page.getByTestId('copilot-input').fill('too many ops')
    await page.getByTestId('copilot-send').click()

    const badges = page.locator('.op-badge')
    await expect(badges.first()).toBeVisible({ timeout: 15_000 })
    await expect(page.locator('.op-badge.rejected')).toContainText('At most 3 map operations')
    await expect(page.getByTestId('dossier')).toContainText('Prompt')
  })
})

test.describe('P0003 收口', () => {
  test('切换语言不移动画布 viewport', async ({ page }) => {
    await page.goto('/')
    await page.locator('[data-node-id="video-gen"]').click()
    // 等聚焦动画结束
    await page.waitForTimeout(900)
    const before = await page.locator('.react-flow__viewport').getAttribute('style')
    const selectedBefore = await page.locator('[data-node-id="video-gen"]').getAttribute('class')

    await page.getByTestId('locale-en').click()
    await page.waitForTimeout(500)
    const after = await page.locator('.react-flow__viewport').getAttribute('style')
    const selectedAfter = await page.locator('[data-node-id="video-gen"]').getAttribute('class')

    expect(after).toBe(before)
    expect(selectedAfter).toContain('selected')
    expect(selectedBefore).toContain('selected')
  })

  test('英文会话中切换视角提示为英文', async ({ page }) => {
    await page.goto('/')
    await page.locator('[data-node-id="video-gen"]').click()
    await page.getByTestId('locale-en').click()
    await page.getByTestId('view-money').click()
    const notice = page.getByTestId('map-notice')
    await expect(notice).toContainText('Kept the current object')
    await expect(notice).not.toContainText('已保留')
  })

  test('英文经济计算器：标签、单位与金额为英文，数值不变', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('locale-en').click()
    await page.getByTestId('open-economics').click()
    await page.getByTestId('econ-tab-calculators').click()
    const drawer = page.getByTestId('economics-drawer')
    await expect(drawer).toContainText('Economic model')
    await expect(drawer).not.toContainText('元/')
    await expect(drawer).not.toContainText('关闭')
    // 基线数值与中文一致（¥ 保留）
    await expect(drawer).toContainText('¥8')
    await expect(drawer).toContainText('CNY/clip')

    // 把售价调到 0，单位贡献为负：英文异常结果不能回退中文
    const card = page.getByTestId('calc-toolkit-direct')
    await card.locator('input[type="number"]').first().fill('0')
    await expect(card).toContainText('Cannot be reached by selling more units')
    await expect(card).not.toContainText('无法通过增加销量实现')

    await page.getByTestId('close-economics').click()
    await page.getByTestId('locale-zh').click()
    await page.getByTestId('open-economics').click()
    await page.getByTestId('econ-tab-calculators').click()
    await expect(page.getByTestId('economics-drawer')).toContainText('元/条')
    await expect(page.getByTestId('economics-drawer')).toContainText('¥8')
  })
})
