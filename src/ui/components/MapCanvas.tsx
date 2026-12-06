import { useCallback, useEffect, useMemo, useRef } from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeMouseHandler,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { AtlasIndex } from '../../core/atlas'
import { entityName, viewNodeIds, viewRelations } from '../../core/atlas'
import type { AtlasAction, AtlasState, ZoomTier } from '../../core/state'
import type { ViewDef } from '../../core/types'
import { layoutView } from '../layout'
import { AtlasNode, GroupBox, type AtlasFlowNode, type GroupFlowNode } from './AtlasNode'

interface Props {
  atlas: AtlasIndex
  view: ViewDef
  state: AtlasState
  dispatch: (action: AtlasAction) => void
  onOpenDossier: () => void
}

const nodeTypes = { atlas: AtlasNode, groupBox: GroupBox }

function tierOf(zoom: number): ZoomTier {
  if (zoom < 0.5) return 'far'
  if (zoom < 0.95) return 'mid'
  return 'near'
}

function MapInner({ atlas, view, state, dispatch, onOpenDossier }: Props) {
  const { fitView, setCenter } = useReactFlow()
  const zoomTier = state.zoomTier
  const lastTier = useRef<ZoomTier>(zoomTier)

  const layout = useMemo(() => layoutView(atlas, view), [atlas, view])
  const viewIds = useMemo(() => viewNodeIds(atlas, view), [atlas, view])
  const relations = useMemo(() => viewRelations(atlas, view, viewIds), [atlas, view, viewIds])

  const pathNodeId = useMemo(() => {
    if (!state.pathId) return null
    const path = atlas.pathById.get(state.pathId)
    return path?.steps[state.pathStepIndex]?.nodeId ?? null
  }, [atlas, state.pathId, state.pathStepIndex])

  const rawFocusId = state.selectedId ?? pathNodeId
  const focusId = rawFocusId && viewIds.includes(rawFocusId) ? rawFocusId : null
  const neighborSet = useMemo(
    () => new Set(focusId ? atlas.neighbors.get(focusId) ?? [] : []),
    [atlas, focusId],
  )
  const highlightSet = useMemo(() => new Set(state.highlightIds), [state.highlightIds])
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
      data: { label: g.label, hint: g.hint, labelWidth: Math.min(g.width, 360) },
      style: { width: g.width, height: g.height, zIndex: 0 },
      draggable: false,
      selectable: false,
      focusable: false,
    }))

    const placed = layout.nodes.filter((p) => {
      if (zoomTier === 'far') {
        const entity = atlas.entityById.get(p.id)
        return Boolean(entity?.anchor) || p.id === focusId || highlightSet.has(p.id)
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
        !highlightSet.has(p.id)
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
          levelLabel: entity.levelId ?? '横切',
          isSelected: p.id === focusId,
          isNeighbor: neighborSet.has(p.id),
          isHighlight: highlightSet.has(p.id) && p.id !== focusId,
          isDim,
          step: view.layout === 'pipeline' ? entity.flowOrder : undefined,
        },
        zIndex: 2,
      }
    })

    return [...groupNodes, ...entityNodes]
  }, [atlas, layout, zoomTier, focusId, neighborSet, highlightSet])

  const edges = useMemo<Edge[]>(() => {
    const primary = new Set(view.primaryKinds ?? view.relationKinds)
    const result: Edge[] = []

    // 生产流程视角：按顺序补一条主线，让「左到右」的推进关系可见
    if (view.layout === 'pipeline') {
      const ordered = [...viewIds].sort(
        (a, b) => (atlas.entityById.get(a)?.flowOrder ?? 999) - (atlas.entityById.get(b)?.flowOrder ?? 999),
      )
      for (let i = 0; i < ordered.length - 1; i += 1) {
        result.push({
          id: `pipeline-${i}`,
          source: ordered[i],
          target: ordered[i + 1],
          type: 'default',
          style: { stroke: '#f59e0b', strokeWidth: 1.4, opacity: 0.55 },
          markerEnd: { type: 'arrowclosed' as never, color: '#f59e0b', width: 14, height: 14 },
          zIndex: 1,
        })
      }
    }

    for (const rel of relations) {
      const kindMeta = atlas.kindById.get(rel.kind)
      const touchesFocus =
        focusId !== null && (rel.from === focusId || rel.to === focusId)
      const onPath = pathEdges.has(`${rel.from}|${rel.to}`)
      const touchesHighlight = highlightSet.size > 0 && (highlightSet.has(rel.from) || highlightSet.has(rel.to))
      const inPathView = Boolean(state.pathId)

      let visible = false
      if (inPathView) visible = onPath
      else if (focusId) visible = touchesFocus || touchesHighlight
      else if (highlightSet.size > 0) visible = touchesHighlight
      else visible = primary.has(rel.kind) && (rel.weight ?? 2) <= 2

      if (!visible) continue

      const strong = touchesFocus || onPath || touchesHighlight
      const color = kindMeta?.color ?? '#5b7086'
      const label = strong ? kindMeta?.label : undefined

      result.push({
        id: `${rel.from}-${rel.to}-${rel.kind}-${result.length}`,
        source: rel.from,
        target: rel.to,
        type: 'default',
        label,
        labelShowBg: true,
        labelBgPadding: [4, 2],
        labelBgStyle: { fill: '#0c141d', fillOpacity: 0.9 },
        labelStyle: { fill: '#cfe0f0', fontSize: 9.5 },
        style: {
          stroke: color,
          strokeWidth: onPath ? 2 : strong ? 1.5 : 1,
          strokeDasharray: kindMeta?.dashed ? '5 4' : undefined,
          opacity: strong ? 0.9 : 0.26,
        },
        animated: onPath,
        zIndex: strong ? 3 : 1,
      })
    }
    return result
  }, [atlas, relations, focusId, highlightSet, pathEdges, state.pathId, view])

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

  useEffect(() => {
    if (!focusId) return
    const placed = layout.nodes.find((p) => p.id === focusId)
    if (!placed) return
    const timer = setTimeout(() => {
      setCenter(placed.x + placed.width / 2, placed.y + placed.height / 2, {
        zoom: 1,
        duration: 450,
      })
    }, 80)
    return () => clearTimeout(timer)
  }, [focusId, layout, setCenter])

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
