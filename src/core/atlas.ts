import type {
  ClusterMeta,
  Domain,
  Entity,
  EntityId,
  EntityTypeMeta,
  LevelMeta,
  Relation,
  RelationKindMeta,
  ViewDef,
  ViewId,
  GuidedPath,
  PathId,
} from './types'

export interface AtlasIndex {
  domain: Domain
  entityById: Map<EntityId, Entity>
  relationById: Map<string, Relation>
  /** 出边 */
  outgoing: Map<EntityId, Relation[]>
  /** 入边 */
  incoming: Map<EntityId, Relation[]>
  viewById: Map<ViewId, ViewDef>
  pathById: Map<PathId, GuidedPath>
  levelById: Map<string, LevelMeta>
  clusterById: Map<string, ClusterMeta>
  typeById: Map<string, EntityTypeMeta>
  kindById: Map<string, RelationKindMeta>
  /** 每个实体的邻居（无向化） */
  neighbors: Map<EntityId, EntityId[]>
}

export function buildAtlasIndex(domain: Domain): AtlasIndex {
  const entityById = new Map(domain.entities.map((e) => [e.id, e]))
  const outgoing = new Map<EntityId, Relation[]>()
  const incoming = new Map<EntityId, Relation[]>()
  const relationById = new Map<string, Relation>()
  const neighbors = new Map<EntityId, Set<EntityId>>()

  domain.entities.forEach((e) => neighbors.set(e.id, new Set()))

  domain.relations.forEach((rel, i) => {
    const id = rel.id ?? `rel-${i}-${rel.from}-${rel.to}`
    relationById.set(id, rel)
    if (!outgoing.has(rel.from)) outgoing.set(rel.from, [])
    if (!incoming.has(rel.to)) incoming.set(rel.to, [])
    outgoing.get(rel.from)!.push(rel)
    incoming.get(rel.to)!.push(rel)
    neighbors.get(rel.from)?.add(rel.to)
    neighbors.get(rel.to)?.add(rel.from)
  })

  const kindById = new Map<string, RelationKindMeta>()
  domain.meta.relationGroups.forEach((g) => g.kinds.forEach((k) => kindById.set(k.id, k)))

  return {
    domain,
    entityById,
    relationById,
    outgoing,
    incoming,
    viewById: new Map(domain.views.map((v) => [v.id, v])),
    pathById: new Map(domain.paths.map((p) => [p.id, p])),
    levelById: new Map(domain.meta.levels.map((l) => [l.id, l])),
    clusterById: new Map(domain.meta.clusters.map((c) => [c.id, c])),
    typeById: new Map(domain.meta.entityTypes.map((t) => [t.id, t])),
    kindById,
    neighbors: new Map([...neighbors].map(([k, v]) => [k, [...v]])),
  }
}

export function getEntity(atlas: AtlasIndex, id: EntityId): Entity | undefined {
  return atlas.entityById.get(id)
}

export function entityName(atlas: AtlasIndex, id: EntityId): string {
  return atlas.entityById.get(id)?.name ?? id
}

/** Relations touching a node, optionally filtered by kind. */
export function relationsOf(
  atlas: AtlasIndex,
  id: EntityId,
  kinds?: string[],
): Relation[] {
  const all = [...(atlas.outgoing.get(id) ?? []), ...(atlas.incoming.get(id) ?? [])]
  if (!kinds || kinds.length === 0) return all
  const set = new Set(kinds)
  return all.filter((r) => set.has(r.kind))
}

export function degree(atlas: AtlasIndex, id: EntityId): number {
  return (atlas.outgoing.get(id)?.length ?? 0) + (atlas.incoming.get(id)?.length ?? 0)
}

/** 视图节点集合：显式列出的 + 由 filter 推导的，去重保序。 */
export function viewNodeIds(atlas: AtlasIndex, view: ViewDef): EntityId[] {
  const ids: EntityId[] = []
  const seen = new Set<EntityId>()
  const push = (id: EntityId) => {
    if (atlas.entityById.has(id) && !seen.has(id)) {
      seen.add(id)
      ids.push(id)
    }
  }

  view.nodeIds?.forEach(push)

  const f = view.filter
  if (f) {
    atlas.domain.entities.forEach((e) => {
      if (f.levelIds && (!e.levelId || !f.levelIds.includes(e.levelId))) return
      if (f.clusterIds && !f.clusterIds.includes(e.clusterId)) return
      if (f.types && !f.types.includes(e.type)) return
      if (f.tags && !(e.tags ?? []).some((t) => f.tags!.includes(t))) return
      push(e.id)
    })
  }

  view.columns?.forEach((c) => c.nodeIds.forEach(push))

  return ids
}

/** 视图内可见关系：两端都在视图节点集合内，且类型被该视角关注。 */
export function viewRelations(atlas: AtlasIndex, view: ViewDef, nodeIds: EntityId[]): Relation[] {
  const set = new Set(nodeIds)
  const kinds = new Set(view.relationKinds)
  return atlas.domain.relations.filter(
    (r) => set.has(r.from) && set.has(r.to) && (kinds.size === 0 || kinds.has(r.kind)),
  )
}

export function relationSentence(atlas: AtlasIndex, rel: Relation): string {
  const kind = atlas.kindById.get(rel.kind)
  const from = entityName(atlas, rel.from)
  const to = entityName(atlas, rel.to)
  if (!kind) return `${from} → ${to}`
  return kind.sentence.replace('{from}', from).replace('{to}', to)
}

export function pathById(atlas: AtlasIndex, id: PathId): GuidedPath | undefined {
  return atlas.pathById.get(id)
}

/* ── 视角定位与局部展开 ───────────────────────────────── */

const viewNodeCache = new WeakMap<AtlasIndex, Map<ViewId, EntityId[]>>()

/** 视角节点集合（带缓存，用于「这个节点在哪个视角里」这类高频查询）。 */
export function cachedViewNodeIds(atlas: AtlasIndex, viewId: ViewId): EntityId[] {
  let cache = viewNodeCache.get(atlas)
  if (!cache) {
    cache = new Map()
    viewNodeCache.set(atlas, cache)
  }
  const hit = cache.get(viewId)
  if (hit) return hit
  const view = atlas.viewById.get(viewId)
  const ids = view ? viewNodeIds(atlas, view) : []
  cache.set(viewId, ids)
  return ids
}

export function viewContains(atlas: AtlasIndex, viewId: ViewId, nodeId: EntityId): boolean {
  return cachedViewNodeIds(atlas, viewId).includes(nodeId)
}

export function viewsContaining(atlas: AtlasIndex, nodeId: EntityId): ViewId[] {
  return atlas.domain.views
    .filter((v) => cachedViewNodeIds(atlas, v.id).includes(nodeId))
    .map((v) => v.id)
}

/**
 * 为一个节点挑选「能在地图上定位它」的视角。
 * 当前视角包含它时保持不动；否则选覆盖它的、节点最少的视角（最聚焦）。
 */
export function pickViewForNode(
  atlas: AtlasIndex,
  nodeId: EntityId,
  preferredViewId?: ViewId,
): ViewId | null {
  if (preferredViewId && viewContains(atlas, preferredViewId, nodeId)) return preferredViewId
  const candidates = viewsContaining(atlas, nodeId)
  if (candidates.length === 0) return null
  const entity = atlas.entityById.get(nodeId)
  // 计分：同类节点在视角里的占比越高越「对口」，同时轻微偏好更聚焦（节点更少）的视角
  const score = (viewId: ViewId) => {
    const ids = cachedViewNodeIds(atlas, viewId)
    if (!entity) return -ids.length
    const sameCluster = ids.filter((id) => atlas.entityById.get(id)?.clusterId === entity.clusterId).length
    return (sameCluster / Math.max(ids.length, 1)) * 100 - ids.length * 0.02
  }
  return candidates.sort((a, b) => score(b) - score(a))[0]
}

/** 以某节点为中心做限定层数的邻居扩展（用于 expand_neighbors 与局部展开）。 */
export function neighborClosure(
  atlas: AtlasIndex,
  roots: EntityId[],
  depth: number,
  limit = 40,
): EntityId[] {
  const seen = new Set<EntityId>(roots)
  let frontier = [...roots]
  for (let d = 0; d < depth; d += 1) {
    const next: EntityId[] = []
    for (const id of frontier) {
      for (const neighbor of atlas.neighbors.get(id) ?? []) {
        if (seen.has(neighbor)) continue
        seen.add(neighbor)
        next.push(neighbor)
        if (seen.size >= limit) return [...seen]
      }
    }
    frontier = next
  }
  return [...seen]
}
