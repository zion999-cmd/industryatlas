import { useCallback, useEffect, useMemo, useRef } from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeMouseHandler,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { AtlasIndex } from '../../core/atlas'
import { entityName, neighborClosure } from '../../core/atlas'
import { getLocale } from '../../i18n/locale'
import { translate } from '../../i18n/ui'
import type { AtlasAction, AtlasState, ZoomTier } from '../../core/state'
import type { EntityId } from '../../core/types'
import { buildMapModel, pipelineOrder } from './mapModel'
import { expandedLevelIds } from '../../core/level'
import type { ViewDef } from '../../core/types'
import { AtlasNode, GroupBox, type AtlasFlowNode, type GroupFlowNode } from './AtlasNode'

interface Props {
  atlas: AtlasIndex
  view: ViewDef
  state: AtlasState
  dispatch: (action: AtlasAction) => void
  onOpenDossier: () => void
  onOpenXBrowser: () => void
}

const nodeTypes = { atlas: AtlasNode, groupBox: GroupBox }

function tierOf(zoom: number): ZoomTier {
  if (zoom < 0.5) return 'far'
  if (zoom < 0.95) return 'mid'
  return 'near'
}

function MapInner({ atlas, view, state, dispatch, onOpenDossier, onOpenXBrowser }: Props) {
  const { fitView, setCenter } = useReactFlow()
  const lastTier = useRef<ZoomTier>(state.zoomTier)

  const baseLayout = useMemo(
    () => buildMapModel(atlas, view, state),
    [atlas, view, state],
  )
  const layout = baseLayout

  const pathNodeId = useMemo(() => {
    if (!state.pathId) return null
    const path = atlas.pathById.get(state.pathId)
    return path?.steps[state.pathStepIndex]?.nodeId ?? null
  }, [atlas, state.pathId, state.pathStepIndex])

  const focusId = state.selectedId ?? pathNodeId
  const neighborSet = useMemo(
    () => new Set(focusId ? atlas.neighbors.get(focusId) ?? [] : []),
    [atlas, focusId],
  )
  const highlightSet = useMemo(() => new Set(state.highlightIds), [state.highlightIds])
  const extraSet = useMemo(() => new Set(layout.extraIds), [layout.extraIds])
  // 用户主动展开的层级节点必须始终可见，不能被语义缩放当成「非锚点」藏起来
  const expandedSet = useMemo(
    () => new Set(expandedLevelIds(atlas, view, state)),
    [atlas, view, state],
  )

  const pathEdges = useMemo(() => {
    if (!state.pathId) return new Set<string>()
    const path = atlas.pathById.get(state.pathId)
    if (!path) return new Set<string>()
    const set = new Set<string>()
    for (let i = 0; i < path.steps.length - 1; i += 1) {
      set.add(`${path.steps[i].nodeId}|${path.steps[i + 1].nodeId}`)
    }
    return set
  }, [atlas, state.pathId])

  const nodes = useMemo<Node[]>(() => {
    const groupNodes: GroupFlowNode[] = layout.groups.map((g) => ({
      id: g.id,
      type: 'groupBox',
      position: { x: g.x, y: g.y },
      data: {
        label: g.label,
        hint: g.hint,
        labelWidth: Math.min(g.width, 360),
        level: g.level,
        onToggleLevel: (levelId: string) => dispatch({ type: 'toggleLevel', levelId }),
        onBrowseX: onOpenXBrowser,
      },
      style: { width: g.width, height: g.height, zIndex: 0 },
      draggable: false,
      selectable: false,
      focusable: false,
    }))

    const placed = layout.nodes.filter((p) => {
      if (p.extra) return true
      if (state.zoomTier === 'far') {
        const entity = atlas.entityById.get(p.id)
        return Boolean(entity?.anchor) || p.id === focusId || highlightSet.has(p.id) || expandedSet.has(p.id)
      }
      return true
    })

    const entityNodes: AtlasFlowNode[] = placed.map((p) => {
      const entity = atlas.entityById.get(p.id)!
      const cluster = atlas.clusterById.get(entity.clusterId)
      const typeMeta = atlas.typeById.get(entity.type)
      const isDim =
        Boolean(focusId) &&
        p.id !== focusId &&
        !neighborSet.has(p.id) &&
        !highlightSet.has(p.id) &&
        !(p.extra && neighborSet.has(p.id))
      return {
        id: p.id,
        type: 'atlas',
        position: { x: p.x, y: p.y },
        width: p.width,
        height: p.height,
        data: {
          entity,
          color: cluster?.color ?? '#64748b',
          typeGlyph: typeMeta?.glyph ?? '·',
          levelLabel: entity.levelId ?? translate(getLocale(), '横切'),
          isSelected: p.id === focusId,
          isNeighbor: neighborSet.has(p.id),
          isHighlight: highlightSet.has(p.id) && p.id !== focusId,
          isDim,
          step: view.layout === 'pipeline' ? entity.flowOrder : undefined,
          isExtra: Boolean(p.extra),
        },
        zIndex: 2,
      }
    })

    return [...groupNodes, ...entityNodes]
  }, [atlas, layout, state.zoomTier, focusId, neighborSet, highlightSet, expandedSet, view.layout, dispatch, onOpenXBrowser])

  const edges = useMemo<Edge[]>(() => {
    const primary = new Set(view.primaryKinds ?? view.relationKinds)
    const viewKinds = new Set(view.relationKinds)
    const visible = new Set([...layout.nodeIds, ...extraSet])
    const expandedRoots = new Set(Object.keys(state.expandedDepth))
    const expandedClosure = new Set<EntityId>(
      expandedRoots.size > 0
        ? neighborClosure(atlas, [...expandedRoots], 2, 80).filter((id) => visible.has(id))
        : [],
    )
    const result: Edge[] = []
    const arrow = (color: string, strong: boolean) => ({
      type: MarkerType.ArrowClosed,
      color,
      width: strong ? 14 : 10,
      height: strong ? 14 : 10,
    })

    // 生产流程视角：只在视角内的工序之间补主线；临时展开的非工序节点不能插进流水线
    if (view.layout === 'pipeline') {
      const ordered = pipelineOrder(atlas, layout.baseIds)
      for (let i = 0; i < ordered.length - 1; i += 1) {
        result.push({
          id: `pipeline-${i}`,
          source: ordered[i],
          target: ordered[i + 1],
          type: 'default',
          style: { stroke: '#f59e0b', strokeWidth: 1.2, opacity: 0.5 },
          markerEnd: arrow('#f59e0b', false),
          zIndex: 1,
        })
      }
    }

    for (const rel of atlas.domain.relations) {
      if (!visible.has(rel.from) || !visible.has(rel.to)) continue
      const kindMeta = atlas.kindById.get(rel.kind)
      const touchesFocus = focusId !== null && (rel.from === focusId || rel.to === focusId)
      const onPath = pathEdges.has(`${rel.from}|${rel.to}`)
      const touchesHighlight =
        highlightSet.size > 0 && (highlightSet.has(rel.from) || highlightSet.has(rel.to))
      // 展开时只画「根节点 ↔ 邻居」以及「视角外节点 ↔ 它的挂载点」，避免拉出满天连线
      const rootEdge =
        expandedRoots.size > 0 &&
        ((expandedRoots.has(rel.from) && expandedClosure.has(rel.to)) ||
          (expandedRoots.has(rel.to) && expandedClosure.has(rel.from)))
      const parentEdge =
        layout.parentOf[rel.from] === rel.to || layout.parentOf[rel.to] === rel.from
      const inExpansion = rootEdge || parentEdge

      let show = false
      if (state.pathId) show = onPath
      else if (focusId) show = touchesFocus || touchesHighlight || inExpansion
      else if (highlightSet.size > 0) show = touchesHighlight
      else if (expandedRoots.size > 0) show = inExpansion
      else show = primary.has(rel.kind) && (rel.weight ?? 2) <= 2

      if (!show) continue

      // 展开与局部节点允许显示视角外的关系类型，但仍限定在可见节点之间
      if (!viewKinds.has(rel.kind) && !inExpansion) continue

      const strong = touchesFocus || onPath || touchesHighlight || rootEdge
      const color = kindMeta?.color ?? '#5b7086'
      const directed = rel.directed !== false

      result.push({
        id: `${rel.from}-${rel.to}-${rel.kind}-${result.length}`,
        source: rel.from,
        target: rel.to,
        type: 'default',
        label: strong ? kindMeta?.label : undefined,
        labelShowBg: true,
        labelBgPadding: [4, 2],
        labelBgStyle: { fill: '#0c141d', fillOpacity: 0.9 },
        labelStyle: { fill: '#cfe0f0', fontSize: 9.5 },
        style: {
          stroke: color,
          strokeWidth: onPath ? 2 : strong ? 1.5 : 1,
          strokeDasharray: kindMeta?.dashed ? '5 4' : undefined,
          opacity: strong ? 0.9 : inExpansion ? 0.34 : 0.26,
        },
        markerEnd: directed ? arrow(color, strong) : undefined,
        animated: onPath,
        zIndex: strong ? 3 : 1,
      })
    }
    return result
  }, [atlas, layout, extraSet, state.pathId, state.expandedDepth, focusId, highlightSet, pathEdges, view])

  const onNodeClick: NodeMouseHandler = useCallback(
    (_event, node) => {
      if (node.type === 'groupBox') return
      const entity = atlas.entityById.get(node.id)
      if (!entity) return
      dispatch({ type: 'select', nodeId: entity.id, label: entity.name })
      onOpenDossier()
    },
    [atlas, dispatch, onOpenDossier],
  )

  const onMove = useCallback(
    (_event: unknown, viewport: { zoom: number }) => {
      const tier = tierOf(viewport.zoom)
      if (tier !== lastTier.current) {
        lastTier.current = tier
        dispatch({ type: 'setTier', tier })
      }
    },
    [dispatch],
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: { top: 0.13, right: 0.04, bottom: 0.05, left: 0.04 }, duration: 300, maxZoom: 1.05 })
    }, 180)
    return () => clearTimeout(timer)
  }, [view.id, fitView])

  // 只对「换了焦点」重新取景；语言切换会重建 Domain / AtlasIndex / layout，
  // 但同一视角、同一焦点不应移动画布，否则用户会丢失空间记忆。
  const layoutRef = useRef(layout)
  layoutRef.current = layout
  const lastFocusKey = useRef<string | null>(null)
  useEffect(() => {
    if (!focusId) return
    const key = `${view.id}|${focusId}`
    if (lastFocusKey.current === key) return
    const current = layoutRef.current
    const placed = current.nodes.find((p) => p.id === focusId)
    if (!placed) return
    lastFocusKey.current = key
    const inBase = current.baseIds.includes(focusId)
    const timer = setTimeout(() => {
      if (inBase) {
        const zoom = current.nodeIds.length > 30 ? 0.82 : 1
        setCenter(placed.x + placed.width / 2, placed.y + placed.height / 2, { zoom, duration: 450 })
      } else {
        // 选中节点属于「视角外」时，不把镜头拉到角落，而是让整个视角 + 该节点都可见
        fitView({ padding: 0.09, duration: 400, maxZoom: 1 })
      }
    }, 80)
    return () => clearTimeout(timer)
  }, [focusId, view.id, setCenter, fitView])



  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodeClick={onNodeClick}
      onMove={onMove}
      onPaneClick={() => dispatch({ type: 'clearSelection' })}
      minZoom={0.15}
      maxZoom={2}
      proOptions={{ hideAttribution: true }}
      defaultEdgeOptions={{ type: 'default' }}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable
      panOnScroll
      selectionOnDrag={false}
      zoomOnDoubleClick={false}
    >
      <Background variant={BackgroundVariant.Dots} gap={26} size={1} color="#1b2836" />
      <Controls showInteractive={false} position="bottom-right" />
    </ReactFlow>
  )
}

export function MapCanvas(props: Props) {
  return (
    <ReactFlowProvider>
      <MapInner {...props} />
    </ReactFlowProvider>
  )
}

export { entityName }
