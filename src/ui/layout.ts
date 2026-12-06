import type { AtlasIndex } from '../core/atlas'
import { viewNodeIds } from '../core/atlas'
import type { Entity, ViewDef } from '../core/types'
import { getLocale } from '../i18n/locale'
import { translate } from '../i18n/ui'
import { supportsLevelExpansion } from '../core/level'

export interface PlacedNode {
  id: string
  x: number
  y: number
  width: number
  height: number
}

export interface GroupBox {
  id: string
  label: string
  hint?: string
  x: number
  y: number
  width: number
  height: number
  color?: string
  /** 产业结构层级带：用于展示「展示/总数」与展开入口 */
  level?: {
    id: string
    shown: number
    total: number
    hidden: number
    expanded: boolean
  }
}

export interface ViewLayoutResult {
  nodes: PlacedNode[]
  groups: GroupBox[]
  width: number
  height: number
}

const NODE_W = 150
const NODE_H = 60
const GAP_X = 18
const GAP_Y = 16

const pad = 24
/** 层带顶部为展开控件预留的高度（控件必须位于组节点盒内才能接收点击） */
const BAND_HEADER = 30

function placeRow(ids: string[], startX: number, y: number, out: PlacedNode[], perRow: number) {
  ids.forEach((id, i) => {
    const row = Math.floor(i / perRow)
    const col = i % perRow
    out.push({
      id,
      x: startX + col * (NODE_W + GAP_X),
      y: y + row * (NODE_H + GAP_Y),
      width: NODE_W,
      height: NODE_H,
    })
  })
  return Math.ceil(ids.length / perRow)
}

export interface LayoutOptions {
  /** 完整展开的层级（仅产业结构使用） */
  expandedLevels?: string[]
  /** 展开到地图上的横切 Cluster */
  expandedXClusters?: string[]
}

function stackLayout(atlas: AtlasIndex, view: ViewDef, options: LayoutOptions = {}): ViewLayoutResult {
  const baseIds = viewNodeIds(atlas, view)
  const ids = [...baseIds]
  const push = (id: string) => {
    if (!ids.includes(id)) ids.push(id)
  }
  for (const levelId of options.expandedLevels ?? []) {
    atlas.domain.entities
      .filter((entity) => (levelId === 'X' ? !entity.levelId || entity.levelId === 'X' : entity.levelId === levelId))
      .forEach((entity) => push(entity.id))
  }
  for (const clusterId of options.expandedXClusters ?? []) {
    atlas.domain.entities
      .filter((entity) => (!entity.levelId || entity.levelId === 'X') && entity.clusterId === clusterId)
      .forEach((entity) => push(entity.id))
  }
  const nodes: PlacedNode[] = []
  const groups: GroupBox[] = []
  const levels = [...atlas.domain.meta.levels].sort((a, b) => a.order - b.order)
  const perRow = 7
  const bandGap = 30
  let y = 0
  let maxWidth = 0

  for (const level of levels) {
    const inLevel = ids.filter((id) => {
      const e = atlas.entityById.get(id)
      if (!e) return false
      if (level.id === 'X') return !e.levelId || e.levelId === 'X'
      return e.levelId === level.id
    })
    if (inLevel.length === 0) continue
    const total = atlas.domain.entities.filter((entity) =>
      level.id === 'X' ? !entity.levelId || entity.levelId === 'X' : entity.levelId === level.id,
    ).length
    const shown = baseIds.filter((id) => inLevel.includes(id)).length

    // 同一层内按分组排序，视觉上成块
    const clusterOrder = new Map(atlas.domain.meta.clusters.map((c, i) => [c.id, i]))
    const sorted = [...inLevel].sort((a, b) => {
      const ea = atlas.entityById.get(a)!
      const eb = atlas.entityById.get(b)!
      const ca = clusterOrder.get(ea.clusterId) ?? 99
      const cb = clusterOrder.get(eb.clusterId) ?? 99
      return ca - cb
    })

    const rows = Math.ceil(sorted.length / perRow)
    const bandHeight = rows * (NODE_H + GAP_Y) + pad * 1.2 + BAND_HEADER
    const bandWidth = Math.min(sorted.length, perRow) * (NODE_W + GAP_X) + pad
    const expanded = level.id === 'X' ? (options.expandedXClusters ?? []).length > 0 : (options.expandedLevels ?? []).includes(level.id)
    const supportsExpansion = supportsLevelExpansion(view)
    groups.push({
      id: `band-${level.id}`,
      label: supportsExpansion ? `${level.id} ${level.label} · ${inLevel.length}/${total}` : `${level.id} ${level.label} · ${inLevel.length}`,
      hint: level.summary,
      // 只有产业结构才暴露层级展开控件与「纳入/总数」计数
      level: supportsExpansion
        ? {
            id: level.id,
            shown,
            total,
            hidden: Math.max(total - inLevel.length, 0),
            expanded,
          }
        : undefined,
      x: -pad / 2,
      y: y - pad / 2,
      width: bandWidth,
      height: bandHeight,
      color: atlas.clusterById.get(sorted[0] ? atlas.entityById.get(sorted[0])!.clusterId : 'infra')?.color,
    })
    placeRow(sorted, 0, y + 8 + BAND_HEADER, nodes, perRow)
    y += bandHeight + bandGap
    maxWidth = Math.max(maxWidth, bandWidth)
  }

  return { nodes, groups, width: maxWidth, height: y }
}

function pipelineLayout(atlas: AtlasIndex, view: ViewDef): ViewLayoutResult {
  const ids = viewNodeIds(atlas, view).sort((a, b) => {
    const ea = atlas.entityById.get(a)!
    const eb = atlas.entityById.get(b)!
    return (ea.flowOrder ?? 999) - (eb.flowOrder ?? 999)
  })
  const nodes: PlacedNode[] = []
  const groups: GroupBox[] = []
  const perRow = 5
  const rows = Math.ceil(ids.length / perRow)
  const width = perRow * (NODE_W + GAP_X)
  const height = rows * (NODE_H + GAP_Y + 12)

  ids.forEach((id, i) => {
    const row = Math.floor(i / perRow)
    const colInRow = i % perRow
    const col = row % 2 === 0 ? colInRow : perRow - 1 - colInRow
    nodes.push({
      id,
      x: col * (NODE_W + GAP_X),
      y: row * (NODE_H + GAP_Y + 12),
      width: NODE_W,
      height: NODE_H,
    })
  })

  groups.push({
    id: 'band-pipeline',
    label: translate(getLocale(), '内容生产流水线'),
    hint: translate(getLocale(), '从左到右的顺序只是常见做法，真实项目会反复返工'),
    x: -pad / 2,
    y: -pad * 1.6,
    width: width + pad,
    height: height + pad,
  })

  return { nodes, groups, width, height }
}

function columnsLayout(atlas: AtlasIndex, view: ViewDef): ViewLayoutResult {
  const columns = view.columns ?? []
  const nodes: PlacedNode[] = []
  const groups: GroupBox[] = []
  const columnGap = 34
  let x = 0
  let maxHeight = 0

  columns.forEach((col, ci) => {
    const ids = col.nodeIds.filter((id) => atlas.entityById.has(id))
    const height = Math.max(ids.length, 1) * (NODE_H + GAP_Y) + 8
    groups.push({
      id: `col-${ci}`,
      label: col.title,
      hint: col.hint,
      x: x - 14,
      y: -46,
      width: NODE_W + 28,
      height: height + 40,
    })
    ids.forEach((id, i) => {
      nodes.push({
        id,
        x,
        y: i * (NODE_H + GAP_Y),
        width: NODE_W,
        height: NODE_H,
      })
    })
    x += NODE_W + columnGap
    maxHeight = Math.max(maxHeight, height)
  })

  return { nodes, groups, width: x, height: maxHeight }
}

function radialLayout(atlas: AtlasIndex, view: ViewDef): ViewLayoutResult {
  const columns = view.columns ?? []
  const nodes: PlacedNode[] = []
  const groups: GroupBox[] = []
  const hubId = columns[0]?.nodeIds[0] ?? viewNodeIds(atlas, view)[0]
  if (!hubId) return { nodes, groups, width: 0, height: 0 }

  nodes.push({ id: hubId, x: -NODE_W / 2, y: -NODE_H / 2, width: NODE_W, height: NODE_H })
  groups.push({
    id: 'band-hub',
    label: translate(getLocale(), '中心'),
    x: -NODE_W / 2 - 30,
    y: -NODE_H / 2 - 40,
    width: NODE_W + 60,
    height: NODE_H + 70,
  })

  const rings: { ids: string[]; radius: number }[] = []
  const placed = new Set<string>([hubId])
  const takeNew = (ids: string[]) =>
    ids.filter((id) => {
      if (placed.has(id) || !atlas.entityById.has(id)) return false
      placed.add(id)
      return true
    })
  const hubExtras = takeNew((columns[0]?.nodeIds ?? []).slice(1))
  if (hubExtras.length > 0) rings.push({ ids: hubExtras, radius: 210 })
  columns.slice(1).forEach((col, ringIndex) => {
    rings.push({
      ids: takeNew(col.nodeIds),
      radius: 340 + ringIndex * 200,
    })
  })

  rings.forEach(({ ids, radius }) => {
    const count = ids.length
    ids.forEach((id, i) => {
      const angle = (i / Math.max(count, 1)) * Math.PI * 2 - Math.PI / 2
      nodes.push({
        id,
        x: Math.cos(angle) * radius - NODE_W / 2,
        y: Math.sin(angle) * radius - NODE_H / 2,
        width: NODE_W,
        height: NODE_H,
      })
    })
  })

  const outer = 340 + Math.max(columns.length - 2, 0) * 200 + 180
  return {
    nodes,
    groups,
    width: outer * 2,
    height: outer * 2,
  }
}

export function layoutView(atlas: AtlasIndex, view: ViewDef, options: LayoutOptions = {}): ViewLayoutResult {
  switch (view.layout) {
    case 'pipeline':
      return pipelineLayout(atlas, view)
    case 'columns':
      return columnsLayout(atlas, view)
    case 'radial':
      return radialLayout(atlas, view)
    case 'stack':
    default:
      return stackLayout(atlas, view, options)
  }
}

export const NODE_SIZE = { width: NODE_W, height: NODE_H }

export function entityLevelLabel(atlas: AtlasIndex, entity: Entity): string {
  if (!entity.levelId) return translate(getLocale(), '横切')
  return atlas.levelById.get(entity.levelId)?.label ?? entity.levelId
}
