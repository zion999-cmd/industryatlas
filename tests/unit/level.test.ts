import { describe, expect, it } from 'vitest'
import domain from '../../src/domain'
import { buildAtlasIndex } from '../../src/core/atlas'
import { atlasReducer, initialState } from '../../src/core/state'
import { crossLevelGroups, expandedLevelIds, levelCounts, levelEntityIds } from '../../src/core/level'
import { layoutView } from '../../src/ui/layout'

const atlas = buildAtlasIndex(domain)
const structure = atlas.viewById.get('structure')!
const columns = atlas.viewById.get('money')!

const withLevels = (levels: string[], x: string[] = []) => ({
  ...initialState('structure'),
  expandedLevels: levels,
  expandedXClusters: x,
})

describe('P0004 层级计数', () => {
  it('默认骨架只展示代表性节点，并给出真实总数', () => {
    const counts = new Map(levelCounts(atlas, structure, initialState('structure')).map((c) => [c.levelId, c]))
    expect(counts.get('L0')).toMatchObject({ total: 11, shown: 8, visible: 8, hidden: 3 })
    expect(counts.get('L1')).toMatchObject({ total: 30, shown: 9, hidden: 21 })
    expect(counts.get('L2')).toMatchObject({ total: 45, shown: 10, hidden: 35 })
    expect(counts.get('L3')).toMatchObject({ total: 52, shown: 11, hidden: 41 })
    expect(counts.get('L4')).toMatchObject({ total: 70, shown: 18, hidden: 52 })
    expect(counts.get('X')).toMatchObject({ total: 237, shown: 0, visible: 0 })
  })

  it('展开后展示数量等于该层知识总数，横切按分组计入', () => {
    const state = withLevels(['L0', 'L4'], ['business'])
    const counts = new Map(levelCounts(atlas, structure, state).map((c) => [c.levelId, c]))
    expect(counts.get('L0')).toMatchObject({ visible: 11, hidden: 0, expanded: true })
    expect(counts.get('L4')).toMatchObject({ visible: 70, hidden: 0, expanded: true })
    const business = crossLevelGroups(atlas).find((g) => g.clusterId === 'business')!
    expect(counts.get('X')!.visible).toBe(business.entityIds.length)
    expect(counts.get('X')!.hidden).toBeGreaterThan(100)
  })

  it('非产业结构视角的计数是「本视角展示 / 全部知识」，不冒充产业结构数量', () => {
    const counts = new Map(levelCounts(atlas, columns, withLevels(['L0'])).map((c) => [c.levelId, c]))
    expect(counts.get('L0')!.visible).toBe(0)
    expect(counts.get('L0')!.total).toBe(11)
  })

  it('展开集合包含该层全部实体，且没有重复', () => {
    const ids = expandedLevelIds(atlas, structure, withLevels(['L0', 'L4']))
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.filter((id) => atlas.entityById.get(id)?.levelId === 'L4')).toHaveLength(70)
    expect(levelEntityIds(atlas, 'L0')).toHaveLength(11)
  })
})

describe('P0004 层级状态', () => {
  it('可分别展开多个层级，切换视角保留，Reset 清空', () => {
    let state = initialState('structure')
    state = atlasReducer(state, { type: 'toggleLevel', levelId: 'L0' })
    state = atlasReducer(state, { type: 'toggleLevel', levelId: 'L2' })
    expect(state.expandedLevels).toEqual(['L0', 'L2'])

    state = atlasReducer(state, { type: 'toggleLevel', levelId: 'L0' })
    expect(state.expandedLevels).toEqual(['L2'])

    state = atlasReducer(state, { type: 'switchView', viewId: 'money' })
    expect(state.expandedLevels).toEqual(['L2'])
    state = atlasReducer(state, { type: 'switchView', viewId: 'structure' })
    expect(state.expandedLevels).toEqual(['L2'])

    state = atlasReducer(state, { type: 'reset' })
    expect(state.expandedLevels).toEqual([])
    expect(state.expandedXClusters).toEqual([])
  })

  it('展开/收起不改变选中节点、路径、历史与对话标签', () => {
    let state = initialState('structure')
    state = atlasReducer(state, { type: 'select', nodeId: 'video-gen', label: '视频生成' })
    state = atlasReducer(state, { type: 'showPath', pathId: 'how-a-drama-is-born' })
    state = atlasReducer(state, { type: 'toggleLevel', levelId: 'L0' })
    state = atlasReducer(state, { type: 'toggleXCluster', clusterId: 'business' })
    expect(state.selectedId).toBe('video-gen')
    expect(state.pathId).toBe('how-a-drama-is-born')
    expect(state.trail.map((t) => t.nodeId)).toEqual(['video-gen'])
    expect(state.expandedLevels).toEqual(['L0'])
  })
})

describe('P0004 展开布局', () => {
  const noOverlap = (nodes: { x: number; y: number; width: number; height: number }[]) => {
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i]
        const b = nodes[j]
        if (a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height) {
          return false
        }
      }
    }
    return true
  }

  it('L0 展开后布局包含全部 11 个实体，且互不重叠', () => {
    const base = layoutView(atlas, structure)
    const tiny = layoutView(atlas, structure, { expandedLevels: ['L0'] })
    expect(base.nodes).toHaveLength(56)
    expect(tiny.nodes.length).toBeGreaterThan(base.nodes.length)
    const l0 = tiny.nodes.filter((n) => atlas.entityById.get(n.id)?.levelId === 'L0')
    expect(l0).toHaveLength(11)
    expect(noOverlap(tiny.nodes)).toBe(true)
    expect(tiny.height).toBeGreaterThanOrEqual(base.height)
    // L0 从 2 行变 2 行，带高不变；后续层级位置自然跟随
    expect(tiny.groups.find((g) => g.level?.id === 'L0')!.level).toMatchObject({ shown: 8, total: 11, hidden: 0 })
  })

  it('L4 完整展开 70 个节点，不受 12/14 限制', () => {
    const layout = layoutView(atlas, structure, { expandedLevels: ['L4'] })
    const l4 = layout.nodes.filter((n) => atlas.entityById.get(n.id)?.levelId === 'L4')
    expect(l4).toHaveLength(70)
    expect(new Set(layout.nodes.map((n) => n.id)).size).toBe(layout.nodes.length)
    expect(noOverlap(layout.nodes)).toBe(true)
  })

  it('横切分组展开的节点排进 X 带，不与其它层重叠', () => {
    const group = crossLevelGroups(atlas)[0]
    const layout = layoutView(atlas, structure, { expandedXClusters: [group.clusterId] })
    const band = layout.groups.find((g) => g.level?.id === 'X')!
    expect(band.level).toMatchObject({ total: 237, hidden: 237 - group.entityIds.length })
    const inBand = layout.nodes.filter((n) => group.entityIds.includes(n.id))
    expect(inBand.length).toBe(group.entityIds.length)
    expect(noOverlap(layout.nodes)).toBe(true)
  })
})
