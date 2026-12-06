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
test.afterAll(() => mock?.kill())

test.describe('P0005 经济模型工作区', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('industry-atlas.locale', 'zh-CN'))
    await page.goto('/')
    await page.waitForTimeout(900)
    await page.getByTestId('open-economics').click()
    await expect(page.getByTestId('economics-drawer')).toBeVisible()
  })

  test('模型目录：50 个模型、8 维、层级、搜索与交互筛选', async ({ page }) => {
    await expect(page.getByTestId('econ-count')).toHaveText('显示 50 / 50 个模型')
    await expect(page.getByTestId('econ-model-EM01')).toBeVisible()
    await expect(page.getByTestId('econ-model-EM50')).toBeVisible()

    await page.getByTestId('econ-search').fill('EM30')
    await expect(page.getByTestId('econ-count')).toHaveText('显示 1 / 50 个模型')
    await expect(page.getByTestId('econ-model-EM30')).toBeVisible()
    await page.getByTestId('econ-search').fill('')

    await page.getByRole('button', { name: '现金与营运' }).click()
    await expect(page.getByTestId('econ-count')).toHaveText('显示 3 / 50 个模型')
    await page.getByRole('button', { name: '全部维度' }).click()

    await page.getByRole('button', { name: 'L0', exact: true }).click()
    const l0Count = await page.getByTestId('econ-count').textContent()
    expect(l0Count).not.toBe('显示 50 / 50 个模型')
    await page.getByRole('button', { name: '全部层级' }).click()

    await page.getByLabel('仅可交互').check()
    await expect(page.getByTestId('econ-count')).toHaveText('显示 20 / 50 个模型')
  })

  test('EM49 全部底稿场景由真实计算产生', async ({ page }) => {
    await expect(page.getByTestId('econ-detail')).toContainText('单部短剧端到端经营模型')
    const result = page.getByTestId('econ-out-operatingResult')
    await expect(result).toContainText('¥5,000')

    await page.getByTestId('econ-scenario-price-half').click()
    await expect(page.getByTestId('econ-out-generationCost')).toContainText('¥400')
    await expect(result).toContainText('¥5,400')

    await page.getByTestId('econ-scenario-base').click()
    await page.getByTestId('econ-scenario-success-50').click()
    await expect(page.getByTestId('econ-out-generationCost')).toContainText('¥400')
    await expect(result).toContainText('¥5,400')

    await page.getByTestId('econ-scenario-base').click()
    await page.getByTestId('econ-scenario-ad-minus-10').click()
    await expect(result).toContainText('¥10,000')

    await page.getByTestId('econ-scenario-combined').click()
    await expect(result).toContainText('¥10,400')
  })

  test('EM49 情景连续切换与修改后恢复基准', async ({ page }) => {
    const result = page.getByTestId('econ-out-operatingResult')
    const sequence: [string, string][] = [
      ['econ-scenario-base', '¥5,000'],
      ['econ-scenario-price-half', '¥5,400'],
      ['econ-scenario-base', '¥5,000'],
      ['econ-scenario-ad-minus-10', '¥10,000'],
      ['econ-scenario-success-50', '¥5,400'],
      ['econ-scenario-combined', '¥10,400'],
      ['econ-scenario-price-half', '¥5,400'],
      ['econ-scenario-base', '¥5,000'],
    ]
    for (const [id, expected] of sequence) {
      await page.getByTestId(id).click()
      await expect(result).toContainText(expected)
    }

    // 修改其他成本/镜头数/收入后点基准：必须恢复全部 8 个参数
    const production = page.getByLabel('其他制作成本 数值')
    await production.fill('99999')
    await page.getByLabel('有效镜头需求 数值').fill('1')
    await page.getByLabel('确认收入 数值').fill('1')
    await page.getByTestId('econ-scenario-base').click()
    await expect(production).toHaveValue('19200')
    await expect(result).toContainText('¥5,000')
  })

  test('数值输入 min/max 真正生效，非法输入不产生 NaN', async ({ page }) => {
    const price = page.getByLabel('单次生成价格 数值')
    await price.fill('999999')
    await expect(price).toHaveValue('10000')
    await price.fill('')
    await expect(price).toHaveValue('0')
    await expect(page.getByTestId('econ-out-operatingResult')).not.toContainText('NaN')

    // EM30：交叉点超过单设备可用小时 → 明确不可达
    await page.getByTestId('econ-model-EM30').click()
    await page.getByLabel('租用单价 数值').fill('0.55')
    await expect(page.getByTestId('econ-out-crossReachable')).toContainText('不可达')
    await expect(page.getByTestId('econ-detail')).toContainText('理论交叉点超过单设备可用小时')
  })

  test('四种经济图表：交叉曲线、现金时序、分解条形、敏感性', async ({ page }) => {
    await page.getByTestId('econ-model-EM30').click()
    await expect(page.locator('.econ-chart-svg')).toBeVisible()
    await expect(page.locator('.econ-chart')).toContainText('自购与租用成本交叉')
    await expect(page.locator('.econ-chart')).toContainText('自购月成本')

    await page.getByTestId('econ-model-EM14').click()
    await expect(page.locator('.econ-chart')).toContainText('利润与现金余额')

    await page.getByTestId('econ-model-EM44').click()
    await expect(page.locator('.econ-chart')).toContainText('广告收入与贡献')

    await page.getByTestId('econ-model-EM26').click()
    await expect(page.locator('.econ-chart')).toContainText('单变量敏感性')
  })

  test('切换语言保留当前参数与模型；英文界面完整', async ({ page }) => {
    const price = page.getByLabel('单次生成价格 数值')
    await price.fill('1')
    await expect(page.getByTestId('econ-out-operatingResult')).toContainText('¥5,400')

    await page.getByTestId('econ-locale-en').click()
    await expect(page.getByTestId('econ-detail')).toContainText('End-to-end Title Economics')
    await expect(page.getByTestId('econ-detail')).toContainText('Simplified operating result')
    await expect(page.getByTestId('econ-out-operatingResult')).toContainText('¥5,400')
    await expect(page.getByTestId('econ-detail')).not.toContainText('单部短剧')
    await expect(page.getByTestId('econ-count')).toContainText('Showing 50 / 50 models')
  })

  test('相关经济模型可从产业档案进入，也可回到产业节点', async ({ page }) => {
    await page.getByTestId('close-economics').click()
    await page.locator('[data-node-id="gpu-cluster"]').click()
    await expect(page.getByTestId('entity-econ-EM29')).toBeVisible()
    await page.getByTestId('entity-econ-EM29').click()
    await expect(page.getByTestId('econ-detail')).toContainText('GPU出租利用率')

    await page.getByTestId('econ-entity-gpu-cluster').click()
    await expect(page.getByTestId('economics-drawer')).toHaveCount(0)
    await expect(page.getByTestId('dossier')).toContainText('GPU 集群')
  })

  test('50 个模型全部可打开，交互模型默认参数均可计算', async ({ page }) => {
    for (let i = 1; i <= 50; i += 1) {
      const id = `EM${String(i).padStart(2, '0')}`
      await page.getByTestId(`econ-model-${id}`).click()
      await expect(page.getByTestId('econ-detail')).toContainText(id)
      await expect(page.getByTestId('econ-detail')).toContainText('计算口径与公式')
      if (['EM01','EM02','EM03','EM04','EM10','EM11','EM13','EM14','EM16','EM17','EM19','EM26','EM29','EM30','EM33','EM36','EM38','EM42','EM44','EM49'].includes(id)) {
        await expect(page.getByTestId('econ-status')).toHaveCount(0)
        await expect(page.locator('.econ-chart-svg')).toHaveCount(1)
      }
    }
  })

  test('静态模型有完整档案；关闭工作区恢复地图状态', async ({ page }) => {
    await page.getByTestId('econ-model-EM05').click()
    await expect(page.getByTestId('econ-detail')).toContainText('混合销售与贡献结构')
    await expect(page.getByTestId('econ-detail')).toContainText('计算口径与公式')
    await expect(page.getByTestId('econ-detail')).toContainText('适用条件与失效边界')
    await expect(page.getByTestId('econ-detail')).toContainText('静态经济档案')

    await page.getByTestId('close-economics').click()
    await expect(page.getByTestId('dossier')).not.toBeVisible()
    await page.locator('[data-node-id="video-gen"]').click()
    await page.getByTestId('open-economics').click()
    await page.getByTestId('close-economics').click()
    await expect(page.locator('[data-node-id="video-gen"]')).toHaveClass(/is-selected/)
    await expect(page.getByTestId('dossier')).toContainText('视频生成')
  })

  test('7 条经济认知路径可导航', async ({ page }) => {
    for (const id of [
      'econ-one-to-global',
      'econ-customer-value',
      'econ-compute-to-film',
      'econ-audience-revenue',
      'econ-profit-but-cash',
      'econ-local-to-global',
      'econ-invest-risk',
    ]) {
      await expect(page.getByTestId(`econ-path-${id}`)).toBeVisible()
    }
    await page.getByTestId('econ-path-econ-compute-to-film').click()
    await expect(page.getByTestId('econ-detail')).toContainText('GPU出租利用率')
    await expect(page.getByTestId('econ-detail')).toContainText('1/7')
    await page.getByRole('button', { name: '下一步' }).click()
    await expect(page.getByTestId('econ-detail')).toContainText('GPU自购与租用')
  })

  test('Copilot 获得当前模型、参数与结果上下文', async ({ page }) => {
    await useMockModel(page)
    await page.reload()
    await page.waitForTimeout(700)
    await page.getByTestId('open-economics').click()
    await page.getByTestId('econ-ask-copilot').click()
    await expect(page.getByTestId('tab-copilot')).toHaveClass(/active/)
    await page.getByTestId('copilot-input').fill('__ctxprobe__')
    await page.getByTestId('copilot-send').click()
    const probe = page.getByText(/PROBE/)
    await expect(probe).toBeVisible({ timeout: 15_000 })
    await expect(probe).toContainText('"econContext":true')
  })
})
