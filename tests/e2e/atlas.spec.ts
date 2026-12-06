import { expect, test } from '@playwright/test'

test.describe('Industry Atlas 认知地图', () => {
  test('首屏可见完整产业结构，无控制台错误', async ({ page }) => {
    const errors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Industry Atlas' })).toBeVisible()

    // 9 个观察视角
    for (const view of [
      'structure',
      'lifecycle',
      'tech',
      'actors',
      'business',
      'money',
      'value',
      'risk',
      'economics',
    ]) {
      await expect(page.getByTestId(`view-${view}`)).toBeVisible()
    }

    // 产业结构的骨架节点
    for (const id of ['gpu-cluster', 'video-gen', 'video-production', 'platform', 'paid-audience']) {
      await expect(page.locator(`[data-node-id="${id}"]`)).toBeVisible()
    }
    await expect(page.getByText('本视角怎么读')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('点击节点获得档案，可沿关系连续探索并返回', async ({ page }) => {
    await page.goto('/')
    await page.locator('[data-node-id="video-gen"]').click()

    const dossier = page.getByTestId('dossier')
    await expect(dossier).toContainText('视频生成')
    await expect(dossier).toContainText('AI 短剧最贵')

    const relations = dossier.getByTestId('relation-row')
    expect(await relations.count()).toBeGreaterThan(3)

    // 沿关系跳转
    const firstRelation = relations.first()
    const targetName = await firstRelation.locator('.r-target').innerText()
    await firstRelation.click()
    await expect(dossier.locator('.dossier-head h3')).toHaveText(targetName)

    // 探索历史 + 返回
    const trailChips = page.locator('.trail-chip')
    expect(await trailChips.count()).toBeGreaterThanOrEqual(2)
    await page.getByTestId('trail-back').click()
    await expect(dossier.locator('.dossier-head h3')).toHaveText('视频生成')
  })

  test('切换视角不丢失当前探索对象', async ({ page }) => {
    await page.goto('/')
    await page.locator('[data-node-id="video-production"]').click()
    await expect(page.getByTestId('dossier')).toContainText('视频生成')

    await page.getByTestId('view-money').click()
    await expect(page.getByText('资金流向', { exact: false }).first()).toBeVisible()
    // 档案仍然保留刚才的节点
    await expect(page.getByTestId('dossier')).toContainText('视频生成')
    await expect(page.getByText('已保留当前探索对象')).toBeVisible()
  })

  test('认知路径逐步推进', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('path-how-a-drama-is-born').click()
    await expect(page.getByText('认知路径')).toBeVisible()
    await expect(page.locator('.ps-index')).toHaveText('1/8')
    await page.getByTestId('path-next').click()
    await expect(page.locator('.ps-index')).toHaveText('2/8')
    await expect(page.locator('.ps-q')).toContainText('剧本')
    await page.getByTestId('path-next').click()
    await expect(page.locator('.ps-index')).toHaveText('3/8')
  })

  test('经济模型可实际计算并可调参', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('open-economics').click()
    await expect(page.getByTestId('economics-drawer')).toBeVisible()
    await page.getByTestId('econ-tab-calculators').click()

    const shotCost = page.getByTestId('out-shot-cost-effectiveShotCost')
    await expect(shotCost).toBeVisible()
    // 底稿口径：2 元/次、25% 可用率、无其他成本 → 8 元/条
    await expect(shotCost).toContainText('8')
    const before = await shotCost.innerText()

    const priceInput = page.getByTestId('calc-shot-cost').getByLabel('单次生成价格数值')
    await priceInput.fill('30')
    await expect(shotCost).not.toHaveText(before)

    // 9.9 直接销售：含获客后单位贡献为负 → 实际平衡销量不可实现
    await expect(page.getByTestId('out-toolkit-direct-unitContribution')).toContainText('-')
    await expect(page.getByTestId('out-toolkit-direct-breakEvenSales')).toContainText('无法通过增加销量实现')
    await expect(page.getByTestId('out-toolkit-direct-theoreticalBreakEvenSales')).not.toHaveText('无法通过增加销量实现')

    // 前端后端底稿案例：-52,550 与 40.03%
    await expect(page.getByTestId('out-frontend-backend-afterFixed')).toContainText('52,550')
    await expect(page.getByTestId('out-frontend-backend-requiredConvertRate')).toContainText('40.03%')

    // 投流漏斗有曝光与付费用户
    await expect(page.getByTestId('out-ad-funnel-payers')).not.toHaveText('0')
  })

  test('无模型服务时 Copilot 用本地规则联动地图', async ({ page }) => {
    // 显式指向一个没有服务的端口：不依赖本机是否配置了 Pi / 服务端凭证
    await page.addInitScript(() => {
      sessionStorage.setItem(
        'industry-atlas.copilot.config',
        JSON.stringify({ baseUrl: 'http://127.0.0.1:4399/v1', model: 'dead-model', apiKey: 'test-key' }),
      )
    })
    await page.goto('/')
    await page.getByTestId('tab-copilot').click()
    await page.getByTestId('copilot-input').fill('9.9 元工具包怎么赚钱？')
    await page.getByTestId('copilot-send').click()

    await expect(page.getByText('本地规则回答').first()).toBeVisible({ timeout: 10_000 })
    await expect(page.locator('.ps-index')).toBeVisible()
    // Copilot 联动地图后仍停留在对话页，切回档案确认地图状态确实变了
    await page.getByTestId('tab-dossier').click()
    await expect(page.getByTestId('dossier')).toContainText('9.9 元工具包的后端链路')
  })

  test('切换「节点档案」与「AI Copilot」不丢失对话历史与输入草稿', async ({ page }) => {
    // 用不可达的端点强制本地规则回答，避免依赖本机模型配置
    await page.addInitScript(() => {
      sessionStorage.setItem(
        'industry-atlas.copilot.config',
        JSON.stringify({ baseUrl: 'http://127.0.0.1:4399/v1', model: 'dead-model', apiKey: 'test-key' }),
      )
    })
    await page.goto('/')
    await page.getByTestId('tab-copilot').click()
    await page.getByTestId('copilot-input').fill('9.9 元工具包怎么赚钱？')
    await page.getByTestId('copilot-send').click()
    await expect(page.getByText('本地规则回答').first()).toBeVisible({ timeout: 10_000 })

    // 留下一条未发送的草稿
    await page.getByTestId('copilot-input').fill('下一个问题：免费观众为什么值钱')

    await page.getByTestId('tab-dossier').click()
    await expect(page.getByTestId('dossier')).toBeVisible()
    await page.getByTestId('tab-copilot').click()

    // 历史仍在
    await expect(page.getByText('9.9 元工具包怎么赚钱？').first()).toBeVisible()
    await expect(page.getByText('本地规则回答').first()).toBeVisible()
    // 草稿仍在
    await expect(page.getByTestId('copilot-input')).toHaveValue('下一个问题：免费观众为什么值钱')
  })

  test('模型设置显示服务端生效配置，但不显示凭证', async ({ page }) => {
    await page.route('**/api/copilot/status', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          serverKeyConfigured: true,
          serverMode: 'server',
          source: 'pi',
          model: 'deepseek-flash',
          baseUrlHost: 'api.deepseek.com',
          provider: 'deepseek',
        }),
      }),
    )
    await page.goto('/')
    await page.getByTestId('tab-copilot').click()
    await page.getByTestId('copilot-settings').click()

    const card = page.getByTestId('server-config')
    await expect(card).toBeVisible()
    await expect(card).toContainText('本机 Pi')
    await expect(card).toContainText('deepseek')
    await expect(card).toContainText('deepseek-flash')
    await expect(card).toContainText('api.deepseek.com')
    await expect(card).toContainText('仅服务端，不显示')
    await expect(page.getByTestId('copilot-base-url')).toHaveAttribute('placeholder', '留空则使用服务端配置')
  })
})
