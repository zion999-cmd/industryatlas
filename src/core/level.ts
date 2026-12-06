import type { AtlasIndex } from './atlas'
import { viewNodeIds } from './atlas'
import type { AtlasState } from './state'
import type { Entity, EntityId, LevelId, ViewDef } from './types'

/** X 层包含显式标记为 X 的实体，以及没有指定 levelId 的跨层实体。 */
export function isCrossLevel(entity: Entity): boolean {
  return !entity.levelId || entity.levelId === 'X'
}

export function levelEntityIds(atlas: AtlasIndex, levelId: LevelId): EntityId[] {
  return atlas.domain.entities
    .filter((entity) => (levelId === 'X' ? isCrossLevel(entity) : entity.levelId === levelId))
    .map((entity) => entity.id)
}

export interface LevelCounts {
  levelId: LevelId
  /** 该层全部知识实体 */
  total: number
  /** 当前视角骨架里包含的该层实体 */
  shown: number
  /** 当前地图实际呈现的该层实体（骨架 + 已展开） */
  visible: number
  /** 还能再展开出来的数量 */
  hidden: number
  /** 当前是否处于展开状态 */
  expanded: boolean
}

/** 只有产业结构（stack）视角支持按层展开。 */
export function supportsLevelExpansion(view: ViewDef): boolean {
  return view.id === 'structure' && view.layout === 'stack'
}

export function expandedLevelIds(atlas: AtlasIndex, view: ViewDef, state: AtlasState): EntityId[] {
  if (!supportsLevelExpansion(view)) return []
  const ids: EntityId[] = []
  for (const levelId of state.expandedLevels) ids.push(...levelEntityIds(atlas, levelId))
  for (const clusterId of state.expandedXClusters) {
    ids.push(
      ...atlas.domain.entities
        .filter((entity) => isCrossLevel(entity) && entity.clusterId === clusterId)
        .map((entity) => entity.id),
    )
  }
  return ids
}

export function levelCounts(atlas: AtlasIndex, view: ViewDef, state: AtlasState): LevelCounts[] {
  const base = new Set(viewNodeIds(atlas, view))
  const expanded = new Set(expandedLevelIds(atlas, view, state))
  return [...atlas.domain.meta.levels]
    .sort((a, b) => a.order - b.order)
    .map((level) => {
      const all = levelEntityIds(atlas, level.id)
      const shown = all.filter((id) => base.has(id)).length
      const visible = all.filter((id) => base.has(id) || expanded.has(id)).length
      return {
        levelId: level.id,
        total: all.length,
        shown,
        visible,
        hidden: Math.max(all.length - visible, 0),
        expanded: level.id === 'X' ? state.expandedXClusters.length > 0 : state.expandedLevels.includes(level.id),
      }
    })
}

export interface CrossClusterGroup {
  clusterId: string
  label: string
  color?: string
  entityIds: EntityId[]
}

/** 横切知识按既有 Cluster 分组（不新建分类体系）。 */
export function crossLevelGroups(atlas: AtlasIndex): CrossClusterGroup[] {
  const order = new Map(atlas.domain.meta.clusters.map((cluster, i) => [cluster.id, i]))
  const groups = new Map<string, EntityId[]>()
  for (const entity of atlas.domain.entities) {
    if (!isCrossLevel(entity)) continue
    const list = groups.get(entity.clusterId) ?? []
    list.push(entity.id)
    groups.set(entity.clusterId, list)
  }
  return [...groups.entries()]
    .map(([clusterId, entityIds]) => {
      const cluster = atlas.clusterById.get(clusterId)
      return { clusterId, label: cluster?.label ?? clusterId, color: cluster?.color, entityIds }
    })
    .sort((a, b) => (order.get(a.clusterId) ?? 99) - (order.get(b.clusterId) ?? 99))
}
