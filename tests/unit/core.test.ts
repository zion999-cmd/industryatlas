import { describe, expect, it } from 'vitest'
import domain from '../../src/domain'
import { buildAtlasIndex, viewNodeIds, viewRelations, relationsOf } from '../../src/core/atlas'
import {
  applyOps,
  buildSystemPrompt,
  opsToActions,
  parseCopilotReply,
  validateOp,
} from '../../src/core/copilot'
import { atlasReducer, initialState } from '../../src/core/state'
import { defaultValues, formatValue, runCalculator } from '../../src/core/economics'
import { layoutView } from '../../src/ui/layout'

const atlas = buildAtlasIndex(domain)
const base = initialState('structure')

describe('Atlas Core：索引与视图', () => {
  it('邻居关系是双向的', () => {
    for (const [id, list] of atlas.neighbors) {
      for (const other of list) {
        expect(atlas.neighbors.get(other)).toContain(id)
      }
    }
  })

  it('视角节点去重且关系两端都在集合内', () => {
    for (const view of domain.views) {
      const ids = viewNodeIds(atlas, view)
      expect(new Set(ids).size).toBe(ids.length)
      for (const rel of viewRelations(atlas, view, ids)) {
        expect(ids).toContain(rel.from)
        expect(ids).toContain(rel.to)
      }
    }
  })

  it('关系查询同时返回出边与入边', () => {
    const rels = relationsOf(atlas, 'video-gen')
    expect(rels.some((r) => r.to === 'video-gen')).toBe(true)
    expect(rels.some((r) => r.from === 'video-gen')).toBe(true)
  })
})

describe('Copilot 操作契约校验', () => {
  it('接受合法操作', () => {
    expect(validateOp(atlas, { op: 'focus_node', nodeId: 'platform' }).ok).toBe(true)
    expect(validateOp(atlas, { op: 'switch_view', viewId: 'money' }).ok).toBe(true)
    expect(validateOp(atlas, { op: 'show_path', pathId: 'one-ai-video' }).ok).toBe(true)
    expect(validateOp(atlas, { op: 'expand_neighbors', nodeId: 'workflow', depth: 2 }).ok).toBe(true)
    expect(validateOp(atlas, { op: 'compare_nodes', nodeIds: ['platform', 'distributor'] }).ok).toBe(true)
  })

  it('拒绝未知节点、未知视角、未知路径与非法参数', () => {
    expect(validateOp(atlas, { op: 'focus_node', nodeId: 'nope' }).ok).toBe(false)
    expect(validateOp(atlas, { op: 'switch_view', viewId: 'nope' }).ok).toBe(false)
    expect(validateOp(atlas, { op: 'show_path', pathId: 'nope' }).ok).toBe(false)
    expect(validateOp(atlas, { op: 'expand_neighbors', nodeId: 'workflow', depth: 3 }).ok).toBe(false)
    expect(validateOp(atlas, { op: 'compare_nodes', nodeIds: ['platform'] }).ok).toBe(false)
    expect(validateOp(atlas, { op: 'highlight_nodes', nodeIds: [] }).ok).toBe(false)
    expect(validateOp(atlas, { op: 'delete_node', nodeId: 'platform' }).ok).toBe(false)
    expect(validateOp(atlas, null).ok).toBe(false)
    const tooMany = 'infra'.length
      ? domain.entities.slice(0, 20).map((e) => e.id)
      : []
    expect(validateOp(atlas, { op: 'highlight_nodes', nodeIds: tooMany }).ok).toBe(false)
  })

  it('操作被应用到地图状态且不修改知识数据', () => {
    const before = JSON.stringify(atlas.entityById.get('platform'))
    const { state, applied } = applyOps(atlas, base, [
      { op: 'focus_node', nodeId: 'platform' },
      { op: 'switch_view', viewId: 'money' },
      { op: 'highlight_nodes', nodeIds: ['advertiser', 'investor'], label: '测试高亮' },
    ])
    expect(applied.length).toBe(3)
    expect(state.selectedId).toBe('platform')
    expect(state.viewId).toBe('money')
    expect(state.highlightIds).toEqual(['advertiser', 'investor'])
    expect(JSON.stringify(atlas.entityById.get('platform'))).toBe(before)
  })

  it('show_path 会打开路径并选中第一步，同时不强行切换右侧面板', () => {
    const withCopilotTab = atlasReducer(base, { type: 'setTab', tab: 'copilot' })
    const { actions } = opsToActions(atlas, withCopilotTab, [{ op: 'show_path', pathId: 'one-ai-video' }])
    const next = actions.reduce(atlasReducer, withCopilotTab)
    expect(next.pathId).toBe('one-ai-video')
    expect(next.selectedId).toBe('prompt')
    expect(next.tab).toBe('copilot')
  })
})

describe('Copilot 回复解析', () => {
  it('解析裸 JSON、代码块与前后缀文本', () => {
    const bare = parseCopilotReply('{"reply":"hi","ops":[]}')
    expect(bare.reply).toBe('hi')

    const fenced = parseCopilotReply('好的，如下：\n```json\n{"reply":"a","ops":[{"op":"focus_node","nodeId":"platform"}]}\n```\n以上')
    expect(fenced.ops).toHaveLength(1)

    const plain = parseCopilotReply('我不确定，但可以看看分账。')
    expect(plain.reply).toContain('分账')
    expect(plain.ops).toEqual([])

    const broken = parseCopilotReply('{"reply": "x", "ops": [')
    expect(broken.ops).toEqual([])
  })

  it('系统提示包含当前上下文与操作契约', () => {
    const state = atlasReducer(base, { type: 'select', nodeId: 'platform', label: '内容平台' })
    const prompt = buildSystemPrompt(atlas, state)
    expect(prompt).toContain('focus_node')
    expect(prompt).toContain('switch_view')
    expect(prompt).toContain('内容平台')
    expect(prompt).toContain('9.9 元工具包的后端链路')
  })
})

describe('探索状态', () => {
  it('记录历史并可返回', () => {
    let s = atlasReducer(base, { type: 'select', nodeId: 'platform', label: '内容平台' })
    s = atlasReducer(s, { type: 'select', nodeId: 'recharge', label: '充值' })
    expect(s.trail.map((t) => t.nodeId)).toEqual(['platform', 'recharge'])
    s = atlasReducer(s, { type: 'goBack' })
    expect(s.selectedId).toBe('platform')
  })

  it('切换视角保留选中对象', () => {
    const s = atlasReducer(base, { type: 'select', nodeId: 'platform', label: '内容平台' })
    const next = atlasReducer(s, { type: 'switchView', viewId: 'risk' })
    expect(next.selectedId).toBe('platform')
    expect(next.notice).toContain('保留')
  })
})

describe('经济模型计算', () => {
  it('有效镜头成本按可用率与重试计算', () => {
    const calc = domain.calculators.find((c) => c.id === 'shot-cost')!
    const values = { ...defaultValues(calc), pricePerGen: 3, usableRate: 20, retryCycles: 1, laborCost: 4 }
    const out = runCalculator(calc, values)
    // 额外 1 轮 → 2 / 0.2 = 10 次尝试 × 3 元 + 4 = 34
    expect(out.effectiveShotCost).toBeCloseTo(34, 5)
    expect(out.wasteRatio).toBeCloseTo(80, 5)
    expect(out.costPerMinute).toBeCloseTo((34 / 5) * 60, 5)
  })

  it('9.9 元直接销售在默认参数下为亏损', () => {
    const calc = domain.calculators.find((c) => c.id === 'toolkit-direct')!
    const out = runCalculator(calc, defaultValues(calc))
    expect(out.unitContribution).toBeLessThan(0)
    expect(out.monthlyProfit).toBeLessThan(0)
  })

  it('前端获客与后端转化能给出打平转化率', () => {
    const calc = domain.calculators.find((c) => c.id === 'frontend-backend')!
    const out = runCalculator(calc, defaultValues(calc))
    expect(out.frontRevenue).toBeCloseTo(4950, 0)
    expect(out.backProfit).toBeCloseTo(7500, 0)
    expect(out.afterFixed).toBeCloseTo(-52550, 0)
    expect(out.requiredPerPayer).toBeGreaterThan(2000)
  })

  it('投流漏斗的量级关系正确', () => {
    const calc = domain.calculators.find((c) => c.id === 'ad-funnel')!
    const out = runCalculator(calc, {
      ...defaultValues(calc),
      spend: 10000,
      cpm: 40,
      ctr: 3,
      cvr: 2,
      arppu: 120,
      refund: 10,
    })
    expect(out.impressions).toBeCloseTo(250000, 0)
    expect(out.clicks).toBeCloseTo(7500, 0)
    expect(out.payers).toBeCloseTo(150, 0)
    expect(out.cac).toBeCloseTo(66.67, 1)
  })

  it('格式化不产生 NaN', () => {
    expect(formatValue(1234.5, 'money')).toContain('1,235')
    expect(formatValue(0.42, 'ratio')).toBe('0.42×')
    expect(formatValue(12.34, 'percent')).toBe('12.3%')
  })
})

describe('地图布局', () => {
  it('每个视角都能产出唯一坐标集合', () => {
    for (const view of domain.views) {
      const layout = layoutView(atlas, view)
      const ids = layout.nodes.map((n) => n.id)
      expect(ids.length).toBe(viewNodeIds(atlas, view).length)
      expect(new Set(ids).size).toBe(ids.length)
      expect(layout.groups.length).toBeGreaterThan(0)
    }
  })

  it('生产流程按 flowOrder 排列', () => {
    const view = atlas.viewById.get('lifecycle')!
    const layout = layoutView(atlas, view)
    const orders = layout.nodes.map((n) => atlas.entityById.get(n.id)!.flowOrder ?? 0).sort((a, b) => a - b)
    expect(orders[0]).toBe(1)
    expect(orders[orders.length - 1]).toBe(32)
    // 第一行按顺序排列（蛇形布局的第一行不会反向）
    const firstRow = layout.nodes
      .filter((n) => n.y === 0)
      .sort((a, b) => a.x - b.x)
      .map((n) => atlas.entityById.get(n.id)!.flowOrder ?? 0)
    expect(firstRow).toEqual([1, 2, 3, 4, 5])
  })
})
