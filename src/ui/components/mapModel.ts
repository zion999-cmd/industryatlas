import type { AtlasIndex } from '../../core/atlas'
import { cachedViewNodeIds, neighborClosure } from '../../core/atlas'
import type { AtlasState } from '../../core/state'
import type { EntityId, ViewDef } from '../../core/types'
import { layoutView, type GroupBox, type PlacedNode } from '../layout'
import { getLocale } from '../../i18n/locale'
import { supportsLevelExpansion } from '../../core/level'
import { translate } from '../../i18n/ui'

export interface MapNodePlacement extends PlacedNode {
  /** 不在当前视角里、为了「能看见」而临时展开出来的节点 */
  extra?: boolean
}

export interface ChartLayoutResult {
  nodes: MapNodePlacement[]
  groups: GroupBox[]
  /** 当前可见的全部节点（视角内 + 临时展开） */
  nodeIds: EntityId[]
  /** 视角内的节点 */
  baseIds: EntityId[]
  extraIds: EntityId[]
  /** 视角外节点的挂载父节点（用于只画这条展开边） */
  parentOf: Record<EntityId, EntityId>
  width: number
  height: number
  /** 是否出现了「视角外」节点 */
  hasExtras: boolean
}

const EXTRA_LIMIT = 14
const RING_RADIUS = 172
const RING_STEP = 92

const collides = (a: PlacedNode, b: PlacedNode): boolean =>
  Math.abs(a.x - b.x) < a.width * 0.72 && Math.abs(a.y - b.y) < a.height * 0.8

/**
 * 计算地图模型：
 * 1. 先按视角做确定性布局；
 * 2. 再把「展开的邻居 / 高亮但不在视角内 / 当前选中但不在视角内」的节点
 *    挂在某个可见邻居周围（找不到锚点就排到下方的「视角外」通道）。
 *
 * 这样 expand_neighbors、highlight_nodes 和跨视角聚焦都能真的看见东西，
 * 同时默认状态仍然只显示视角内的节点，不会退化成「全量节点 + 全量连线」。
 */
export function buildMapModel(atlas: AtlasIndex, view: ViewDef, state: AtlasState): ChartLayoutResult {
  // 只有产业结构支持完整层级展开；其他 stack 视角（如 tech）不得消费这些状态
  const levelOptions = supportsLevelExpansion(view)
    ? { expandedLevels: state.expandedLevels, expandedXClusters: state.expandedXClusters }
    : {}
  const base = layoutView(atlas, view, levelOptions)
  const baseIds = base.nodes.map((n) => n.id)
  const baseSet = new Set(baseIds)

  const wanted: EntityId[] = []
  const want = (id: EntityId | null | undefined) => {
    if (!id) return
    if (baseSet.has(id) || wanted.includes(id)) return
    if (!atlas.entityById.has(id)) return
    if (wanted.length >= EXTRA_LIMIT) return
    wanted.push(id)
  }

  // 优先级：当前选中 → 当前路径步骤（含前后一步）→ 高亮 → 展开的根 → 展开出的邻居。
  // 邻居展开不能把「用户正在看的节点」挤出额度。
  want(state.selectedId)
  if (state.pathId) {
    const path = atlas.pathById.get(state.pathId)
    if (path) {
      const index = state.pathStepIndex
      want(path.steps[index]?.nodeId)
      want(path.steps[index - 1]?.nodeId)
      want(path.steps[index + 1]?.nodeId)
    }
  }
  state.highlightIds.forEach(want)

  const roots = Object.keys(state.expandedDepth)
  roots.forEach(want)
  if (roots.length > 0) {
    const maxDepth = Math.max(...Object.values(state.expandedDepth))
    neighborClosure(atlas, roots, maxDepth, EXTRA_LIMIT + 8).forEach((id) => {
      if (!roots.includes(id)) want(id)
    })
  }

  const placed: MapNodePlacement[] = base.nodes.map((n) => ({ ...n }))
  const byId = new Map(placed.map((n) => [n.id, n]))
  const extras: MapNodePlacement[] = []
  const parentOf: Record<string, string> = {}

  const maxBaseY = base.nodes.reduce((acc, n) => Math.max(acc, n.y + n.height), 0)
  let lane = 0

  for (const id of wanted) {
    // 优先挂到视角内的锚点上，避免「视角外节点连成一串」飘到远处
    const neighbors = atlas.neighbors.get(id) ?? []
    const baseAnchor = neighbors
      .filter((n) => baseSet.has(n))
      .map((n) => byId.get(n))
      .find((p): p is MapNodePlacement => Boolean(p))
    const anyAnchor = neighbors
      .map((n) => byId.get(n))
      .find((p): p is MapNodePlacement => Boolean(p))
    const anchor = baseAnchor ?? anyAnchor ?? null

    let position: { x: number; y: number } | null = null
    if (anchor) {
      // 依次尝试右、下、右下、左下、左、右上、上（上方向放最后，避免被画布顶端裁掉）
      const angles = [0, Math.PI / 2, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, -Math.PI / 3, -Math.PI / 2]
      for (let slot = 0; slot < 14 && !position; slot += 1) {
        const radius = RING_RADIUS + Math.floor(slot / angles.length) * RING_STEP
        const angle = angles[slot % angles.length] + Math.floor(slot / angles.length) * 0.35
        const candidate = {
          x: anchor.x + Math.cos(angle) * radius,
          y: Math.max(anchor.y + Math.sin(angle) * radius, 0),
        }
        const box: PlacedNode = {
          id,
          x: candidate.x,
          y: candidate.y,
          width: base.nodes[0]?.width ?? 150,
          height: base.nodes[0]?.height ?? 60,
        }
        if (!placed.some((p) => collides(p, box))) position = candidate
      }
    }

    if (!position) {
      position = { x: lane * 178, y: maxBaseY + 150 }
      lane += 1
    }

    const node: MapNodePlacement = {
      id,
      x: position.x,
      y: position.y,
      width: base.nodes[0]?.width ?? 150,
      height: base.nodes[0]?.height ?? 60,
      extra: true,
    }
    if (anchor && anchor.id !== id) parentOf[id] = anchor.id
    placed.push(node)
    extras.push(node)
    byId.set(id, node)
  }

  const groups = [...base.groups]
  if (extras.length > 0) {
    const laneExtras = extras.filter((n) => n.y >= maxBaseY + 100)
    if (laneExtras.length > 0) {
      groups.push({
        id: 'band-extras',
        label: translate(getLocale(), '视角外的节点'),
        hint: translate(getLocale(), '为了让你能看见，临时展开在这里'),
        x: -20,
        y: maxBaseY + 108,
        width: laneExtras.length * 178 + 40,
        height: 96,
      })
    }
  }

  return {
    nodes: placed,
    groups,
    nodeIds: placed.map((n) => n.id),
    baseIds,
    extraIds: extras.map((n) => n.id),
    parentOf,
    width: base.width,
    height: base.height,
    hasExtras: extras.length > 0,
  }
}

/**
 * 生产流程的推进顺序：只包含「视角内且有 flowOrder」的工序节点。
 * 临时展开的非工序节点不会插进流水线，避免出现 1 → 2 → 临时节点 → 3 的错误主线。
 */
export function pipelineOrder(atlas: AtlasIndex, ids: EntityId[]): EntityId[] {
  return ids
    .filter((id) => atlas.entityById.get(id)?.flowOrder !== undefined)
    .sort(
      (a, b) =>
        (atlas.entityById.get(a)?.flowOrder ?? Number.MAX_SAFE_INTEGER) -
        (atlas.entityById.get(b)?.flowOrder ?? Number.MAX_SAFE_INTEGER),
    )
}

export { cachedViewNodeIds }
