import { describe, expect, it } from 'vitest'
import domain from '../../src/domain'
import { buildAtlasIndex, viewContains } from '../../src/core/atlas'
import { atlasReducer, initialState } from '../../src/core/state'
import { expandedLevelIds, levelCounts, supportsLevelExpansion } from '../../src/core/level'
import { buildMapModel } from '../../src/ui/components/mapModel'
import { layoutView } from '../../src/ui/layout'
import { buildKnowledgeBrief, retrieveEntities } from '../../src/core/retrieval'
import { buildSystemPrompt, MAX_OPS, opsToActions, validateOp, applyOps } from '../../src/core/copilot'
import { localizeDomain } from '../../src/i18n/domain'
import type { AtlasState } from '../../src/core/state'

const atlas = buildAtlasIndex(domain)
const enAtlas = buildAtlasIndex(localizeDomain(domain, 'en'))
const structure = atlas.viewById.get('structure')!
const tech = atlas.viewById.get('tech')!

const expandedState = (overrides: Partial<AtlasState> = {}): AtlasState => ({
  ...initialState('structure'),
  expandedLevels: ['L0', 'L4'],
  expandedXClusters: ['business'],
  ...overrides,
})

describe('1. 层级展开只作用于 structure', () => {
  it('tech 视角不消费 expandedLevels / expandedXClusters', () => {
    const state = expandedState({ viewId: 'tech' })
    expect(supportsLevelExpansion(tech)).toBe(false)
    expect(expandedLevelIds(atlas, tech, state)).toEqual([])

    const defaultModel = buildMapModel(atlas, tech, initialState('tech'))
    const polluted = buildMapModel(atlas, tech, state)
    expect(polluted.nodeIds).toEqual(defaultModel.nodeIds)
    expect(polluted.groups.map((g) => g.level)).toEqual(defaultModel.groups.map((g) => g.level))
    expect(polluted.groups.every((g) => g.level === undefined)).toBe(true)
    // 不出现展开控件（level 元数据缺失）
    expect(layoutView(atlas, tech, { expandedLevels: ['L0'], expandedXClusters: ['business'] }).groups.every((g) => !g.level)).toBe(true)
  })

  it('structure 仍然消费同一份展开状态', () => {
    const state = expandedState()
    const ids = expandedLevelIds(atlas, structure, state)
    expect(ids.filter((id) => atlas.entityById.get(id)?.levelId === 'L0')).toHaveLength(11)
    const model = buildMapModel(atlas, structure, state)
    expect(model.nodeIds).toContain('network')
    expect(model.nodeIds).toContain('case-99-funnel')
  })

  it('计数与实际布局使用同一套展开语义', () => {
    const state = expandedState()
    const counts = new Map(levelCounts(atlas, structure, state).map((c) => [c.levelId, c]))
    const layout = layoutView(atlas, structure, {
      expandedLevels: state.expandedLevels,
      expandedXClusters: state.expandedXClusters,
    })
    const l0 = layout.nodes.filter((n) => atlas.entityById.get(n.id)?.levelId === 'L0').length
    expect(counts.get('L0')!.visible).toBe(l0)
    expect(counts.get('L0')!.visible).toBe(11)
    const techCounts = new Map(levelCounts(atlas, tech, state).map((c) => [c.levelId, c]))
    expect(techCounts.get('L0')!.visible).toBe(techCounts.get('L0')!.shown)
  })
})

describe('3. 探索历史恢复', () => {
  const walk = () => {
    let state = initialState('structure')
    state = atlasReducer(state, { type: 'select', nodeId: 'video-gen', label: '视频生成' })
    state = atlasReducer(state, { type: 'switchView', viewId: 'money' })
    state = atlasReducer(state, { type: 'select', nodeId: 'advertiser', label: '广告主' })
    state = atlasReducer(state, { type: 'switchView', viewId: 'tech' })
    state = atlasReducer(state, { type: 'select', nodeId: 'mcp', label: 'MCP' })
    return state
  }

  it('点击早期面包屑精确恢复记录的视角与节点，并截断后续历史', () => {
    const state = walk()
    const restored = atlasReducer(state, { type: 'restoreTrail', index: 0 })
    expect(restored.viewId).toBe('structure')
    expect(restored.selectedId).toBe('video-gen')
    expect(restored.trail).toHaveLength(1)

    const mid = atlasReducer(state, { type: 'restoreTrail', index: 1 })
    expect(mid.viewId).toBe('money')
    expect(mid.selectedId).toBe('advertiser')
    expect(mid.trail).toHaveLength(2)
  })

  it('历史里的视角外节点恢复后仍作为焦点出现在地图上', () => {
    let state = initialState('structure')
    // 结构视角下选中一个不在骨架里的横切案例（例如通过 Copilot / 局部展开）
    state = atlasReducer(state, { type: 'select', nodeId: 'case-99-funnel', label: '9.9 漏斗' })
    state = atlasReducer(state, { type: 'switchView', viewId: 'money' })
    state = atlasReducer(state, { type: 'select', nodeId: 'advertiser', label: '广告主' })

    const restored = atlasReducer(state, { type: 'restoreTrail', index: 0 })
    expect(restored.viewId).toBe('structure')
    expect(restored.selectedId).toBe('case-99-funnel')
    expect(viewContains(atlas, 'structure', 'case-99-funnel')).toBe(false)
    const model = buildMapModel(atlas, structure, restored)
    expect(model.nodeIds).toContain('case-99-funnel')
  })

  it('连续返回与最后一条记录保持一致', () => {
    let state = walk()
    state = atlasReducer(state, { type: 'goBack' })
    expect(state.viewId).toBe('money')
    expect(state.selectedId).toBe('advertiser')
    expect(state.trail).toHaveLength(2)

    state = atlasReducer(state, { type: 'goBack' })
    expect(state.viewId).toBe('structure')
    expect(state.selectedId).toBe('video-gen')
    expect(state.trail).toHaveLength(1)

    state = atlasReducer(state, { type: 'goBack' })
    expect(state.selectedId).toBeNull()
    expect(state.trail).toHaveLength(0)
    expect(state.viewId).toBe('structure')
  })
})

describe('4. Copilot 多操作按顺序演进', () => {
  it('switch_view → focus_node 基于新视角判断，不再重复切视角', () => {
    const start = initialState('structure')
    const { actions, applied } = opsToActions(atlas, start, [
      { op: 'switch_view', viewId: 'money' },
      { op: 'focus_node', nodeId: 'advertiser' },
    ])
    const switches = actions.filter((a) => a.type === 'switchView')
    expect(switches).toHaveLength(1)
    expect(switches[0]).toMatchObject({ viewId: 'money' })
    expect(actions.some((a) => a.type === 'select' && a.nodeId === 'advertiser')).toBe(true)
    expect(applied.filter((line) => line.includes('切到'))).toHaveLength(1)
  })

  it('show_path → focus_node 保持在路径视角内', () => {
    const start = initialState('structure')
    const { actions } = opsToActions(atlas, start, [
      { op: 'show_path', pathId: 'where-100-yuan-goes' },
      { op: 'focus_node', nodeId: 'advertiser' },
    ])
    const switches = actions.filter((a) => a.type === 'switchView')
    expect(switches).toHaveLength(1) // 只有 show_path 自带的 money
    expect(actions.some((a) => a.type === 'showPath')).toBe(true)
    expect(actions.some((a) => a.type === 'select' && a.nodeId === 'advertiser')).toBe(true)
  })

  it('focus_node → highlight_nodes 在同一视角内高亮', () => {
    const start = initialState('structure')
    const { actions } = opsToActions(atlas, start, [
      { op: 'focus_node', nodeId: 'video-gen' },
      { op: 'highlight_nodes', nodeIds: ['video-gen', 'image-gen'] },
    ])
    expect(actions.filter((a) => a.type === 'switchView')).toHaveLength(0)
    expect(actions.some((a) => a.type === 'highlight')).toBe(true)
  })

  it('超过三个操作只执行前三个并明确提示', () => {
    const ops = [
      { op: 'focus_node' as const, nodeId: 'video-gen' },
      { op: 'focus_node' as const, nodeId: 'image-gen' },
      { op: 'focus_node' as const, nodeId: 'prompt' },
      { op: 'focus_node' as const, nodeId: 'script' },
    ]
    const { applied, rejected } = opsToActions(atlas, initialState('structure'), ops)
    expect(applied).toHaveLength(MAX_OPS)
    expect(rejected.join(' ')).toContain('最多执行')
    const appliedState = applyOps(atlas, initialState('structure'), ops)
    expect(appliedState.state.selectedId).toBe('prompt')
  })

  it('合法与非法混合：非法被拒绝，合法按序执行', () => {
    const start = initialState('structure')
    const results = [
      validateOp(atlas, { op: 'focus_node', nodeId: 'video-gen' }),
      validateOp(atlas, { op: 'focus_node', nodeId: 'not-a-node' }),
      validateOp(atlas, { op: 'switch_view', viewId: 'money' }),
    ]
    const valid = results.flatMap((r) => (r.ok ? [r.op] : []))
    const rejected = results.flatMap((r) => (r.ok ? [] : [r.reason]))
    expect(rejected).toHaveLength(1)
    const applied = applyOps(atlas, start, valid)
    expect(applied.state.viewId).toBe('money')
    expect(applied.state.selectedId).toBe('video-gen')
  })

  it('英文提示：非法、超额与视角原因均为英文', () => {
    const invalid = validateOp(enAtlas, { op: 'focus_node', nodeId: 'nope' }, 'en')
    expect(invalid.ok).toBe(false)
    if (!invalid.ok) expect(invalid.reason).not.toMatch(/[\u4e00-\u9fa5]/)

    const { rejected } = opsToActions(
      enAtlas,
      { ...initialState('structure'), viewId: 'structure' },
      [
        { op: 'focus_node', nodeId: 'video-gen' },
        { op: 'focus_node', nodeId: 'image-gen' },
        { op: 'focus_node', nodeId: 'prompt' },
        { op: 'focus_node', nodeId: 'script' },
      ],
      'en',
    )
    expect(rejected.join(' ')).not.toMatch(/[\u4e00-\u9fa5]/)
    expect(rejected.join(' ')).toContain('At most 3')
  })
})

describe('5. 英文短缩写与别名检索', () => {
  it('AI / IP / UI 等知识库常用缩写参与检索', () => {
    for (const [question, target] of [
      ['AI video generation', 'video-gen'],
      ['IP licensing and rights', 'ip-license'],
      ['MCP tool server', 'mcp'],
    ] as const) {
      const ids = retrieveEntities(enAtlas, question, [], 8, 'en').map((h) => h.entity.id)
      expect(ids, question).toContain(target)
    }
  })

  it('中文模式下英文缩写/别名也能命中', () => {
    const ids = retrieveEntities(atlas, 'MCP 是什么？', [], 6).map((h) => h.entity.id)
    expect(ids).toContain('mcp')
  })

  it('短缩写按完整单词匹配，不做任意子串命中', () => {
    const hits = retrieveEntities(enAtlas, 'rail sail mail', [], 8, 'en')
    expect(hits.some((hit) => hit.hits.some((reason) => reason.includes('name:ai')))).toBe(false)
  })

  it('完整术语仍正常命中，中文检索行为未变', () => {
    const en = retrieveEntities(enAtlas, 'revenue share settlement', [], 8, 'en').map((h) => h.entity.id)
    expect(en.length).toBeGreaterThan(0)
    const zh = retrieveEntities(atlas, '免费观众为什么有商业价值？', [], 6).map((h) => h.entity.id)
    expect(zh).toContain('free-audience')
  })
})

describe('6. 档案关联案例进入简报', () => {
  it('选中 case-99-direct 时知识简报包含它引用的案例与事实性质', () => {
    const state: AtlasState = { ...initialState('structure'), selectedId: 'case-99-direct' }
    const brief = buildKnowledgeBrief(atlas, state, '9.9 元工具包怎么赚钱？').text
    expect(brief).toContain('case-99-funnel')
    expect(brief).toContain('事实性质')
    expect(brief.length).toBeLessThan(12000)
  })

  it('英文简报中的案例同样为英文', () => {
    const state: AtlasState = { ...initialState('structure'), selectedId: 'case-99-direct' }
    const brief = buildKnowledgeBrief(enAtlas, state, 'How does the 9.9 toolkit make money?', {}, 'en').text
    expect(brief).toContain('case-99-funnel')
    expect(brief).not.toMatch(/[\u4e00-\u9fa5]/)
  })

  it('系统提示仍受预算约束并包含案例说明', () => {
    const state: AtlasState = { ...initialState('structure'), selectedId: 'case-99-direct' }
    const prompt = buildSystemPrompt(atlas, state, '9.9 元工具包怎么赚钱？')
    expect(prompt).toContain('case-99-funnel')
    expect(prompt.length).toBeLessThan(20000)
  })
})
