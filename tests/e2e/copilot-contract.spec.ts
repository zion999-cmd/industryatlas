import { spawn, type ChildProcess } from 'node:child_process'
import { expect, test } from '@playwright/test'
import { useMockModel } from './helpers'

/**
 * Copilot 契约测试：真实走「界面 → /api/copilot 代理 → OpenAI 兼容接口 → 结构化操作 → 地图」。
 * 模型服务是本地 Mock（tests/mock-openai.mjs），因此这只证明契约可用，
 * 不代表真实模型能力或真实厂商接入已验收。
 */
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

test.beforeEach(async ({ page }) => {
  await useMockModel(page)
})

test('Mock 模型回答触发合法操作并联动地图', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('tab-copilot').click()
  await page.getByTestId('copilot-input').fill('9.9 元工具包怎么赚钱？')
  await page.getByTestId('copilot-send').click()

  await expect(page.getByText('模型回答').first()).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('筛选入口')).toBeVisible()
  await expect(page.locator('.op-badge', { hasText: '定位「9.9 元工具包的后端链路」' })).toBeVisible()
  await expect(page.locator('.ps-index')).toBeVisible()
})

test('非法操作被客户端拒绝，地图不受影响', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('tab-copilot').click()
  await page.getByTestId('copilot-input').fill('未知节点测试')
  await page.getByTestId('copilot-send').click()

  await expect(page.getByText('模型回答').first()).toBeVisible({ timeout: 15_000 })
  await expect(page.locator('.op-badge.rejected').first()).toBeVisible()
  await expect(page.locator('.op-badge.rejected').first()).toContainText('未知节点')
  await expect(page.locator('.op-badge', { hasText: '高亮 2 个节点' })).toBeVisible()
})

test('模型服务不可用时降级为本地规则，地图仍可用', async ({ page }) => {
  // 指向一个没有服务的端口，模拟模型不可用（不杀掉共享的 Mock）
  await page.addInitScript(() => {
    localStorage.setItem(
      'industry-atlas.copilot.config.persisted',
      JSON.stringify({ baseUrl: 'http://127.0.0.1:4399/v1', model: 'dead-model', apiKey: 'test-key' }),
    )
  })
  await page.goto('/')
  await page.getByTestId('tab-copilot').click()
  await page.getByTestId('copilot-input').fill('9.9 元工具包怎么赚钱？')
  await page.getByTestId('copilot-send').click()

  await expect(page.getByText('已自动降级为本地规则回答')).toBeVisible({ timeout: 20_000 })
  await page.getByTestId('tab-dossier').click()
  await expect(page.getByTestId('dossier')).toContainText('9.9 元工具包的后端链路')
})

test('expand_neighbors 真的把邻居节点和连线画到地图上', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('view-structure').click()
  await expect(page.locator('[data-node-id="workflow"]')).toBeVisible()

  // 记录展开前的可见节点数
  const before = await page.locator('[data-node-id]').count()
  // 展开前不存在任何与「工作流生产商」相关的边
  expect(await page.locator('.react-flow__edge[data-id*="workflow-vendor"]').count()).toBe(0)

  await page.getByTestId('tab-copilot').click()
  await page.getByTestId('copilot-input').fill('展开邻居看看')
  await page.getByTestId('copilot-send').click()
  await expect(page.locator('.op-badge', { hasText: '展开「工作流」' })).toBeVisible({ timeout: 15_000 })

  // depth=1 的邻居（工作流生产商不在产业结构视角里）
  await expect(page.locator('[data-node-id="workflow-vendor"]')).toBeVisible()
  // depth=2 才可达的节点也必须出现（任务队列只与调度、视频生成相连）
  await expect(page.locator('[data-node-id="task-queue"]')).toBeVisible()
  // 「视角外」标记说明它们是临时展开的，不是默认显示
  await expect(page.locator('[data-node-id="task-queue"] .n-extra')).toBeVisible()

  const after = await page.locator('[data-node-id]').count()
  expect(after).toBeGreaterThan(before)

  // 连线真的出现了，而且是有方向的箭头
  const vendorEdges = page.locator('.react-flow__edge[data-id*="workflow-vendor"]')
  expect(await vendorEdges.count()).toBeGreaterThan(0)
  await expect(vendorEdges.first().locator('path[marker-end]')).toHaveCount(1)
  expect(await page.locator('.react-flow__edge[data-id*="task-queue"]').count()).toBeGreaterThan(0)
})

test('展开占满额度时，高亮的视角外节点仍然可见', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('view-structure').click()
  await page.getByTestId('tab-copilot').click()
  await page.getByTestId('copilot-input').fill('展开邻居看看')
  await page.getByTestId('copilot-send').click()
  await expect(page.locator('.op-badge', { hasText: '展开「工作流」' })).toBeVisible({ timeout: 15_000 })

  await page.getByTestId('copilot-input').fill('高亮远处的节点')
  await page.getByTestId('copilot-send').click()
  await expect(page.locator('.op-badge', { hasText: '高亮 3 个节点' }).last()).toBeVisible({ timeout: 15_000 })

  for (const id of ['case-99-funnel', 'free-audience', 'paid-audience']) {
    await expect(page.locator(`[data-node-id="${id}"]`)).toBeVisible()
  }
})

test('生产流程主线不会被临时展开的非工序节点污染', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('view-lifecycle').click()
  await page.getByTestId('tab-copilot').click()
  await page.getByTestId('copilot-input').fill('展开工序看看')
  await page.getByTestId('copilot-send').click()
  await expect(page.locator('.op-badge', { hasText: '展开「视频生成」' })).toBeVisible({ timeout: 15_000 })

  // 视角内 32 道工序 → 31 条主线边；临时节点不得插入
  await expect(page.locator('.react-flow__edge[data-id^="pipeline-"]').first()).toBeVisible()
  expect(await page.locator('.react-flow__edge[data-id^="pipeline-"]').count()).toBe(31)
})

test('highlight_nodes 能处理当前视角之外的合法节点', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('view-structure').click()
  await expect(page.locator('[data-node-id="free-audience"]')).toBeVisible()

  await page.getByTestId('tab-copilot').click()
  await page.getByTestId('copilot-input').fill('高亮视角外的观众节点')
  await page.getByTestId('copilot-send').click()
  await expect(page.locator('.op-badge', { hasText: '高亮 3 个节点' })).toBeVisible({ timeout: 15_000 })

  // 广告主不在 structure 视角里：要么视角被切到能覆盖它的视角，要么局部展开显示
  await expect(page.locator('[data-node-id="advertiser"]')).toBeVisible()
  await expect(page.locator('[data-node-id="free-audience"]')).toBeVisible()
  await expect(page.locator('[data-node-id="paid-audience"]')).toBeVisible()
})

test('无选中节点时，Copilot 请求里带的是详细知识而不是节点名列表', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('tab-copilot').click()
  await page.getByTestId('copilot-input').fill('__ctxprobe__ 9.9 元工具包与免费观众、工具商，Token 和平台积分的区别')
  await page.getByTestId('copilot-send').click()

  const reply = page.locator('.msg.assistant').last()
  await expect(reply).toContainText('PROBE', { timeout: 15_000 })
  const text = await reply.innerText()
  const probe = JSON.parse(text.slice(text.indexOf('PROBE ') + 'PROBE '.length).split('\n')[0]) as Record<string, boolean>
  expect(probe.brief).toBe(true)
  expect(probe.case99).toBe(true)
  expect(probe.freeAudience).toBe(true)
  expect(probe.toolVendor).toBe(true)
  expect(probe.profileFields).toBe(true)
  expect(probe.chain).toBe(true)
  expect(probe.certainty).toBe(true)
  // 新增知识：概念辨析也要进入模型上下文
  expect(probe.contrast).toBe(true)
  expect(probe.productCatalog).toBe(true)
  expect(probe.productEvidence).toBe(true)
})
