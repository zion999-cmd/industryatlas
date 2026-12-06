import type { EntityId, PathId, ViewId } from './types'

export type ZoomTier = 'far' | 'mid' | 'near'
export type RightPanelTab = 'dossier' | 'copilot'

export interface TrailEntry {
  nodeId: EntityId
  viewId: ViewId
  label: string
}

export interface AtlasState {
  viewId: ViewId
  selectedId: EntityId | null
  compareIds: EntityId[]
  highlightIds: EntityId[]
  highlightLabel: string | null
  /** 已展开邻居的节点：展开后显示其邻居之间的关系说明 */
  expandedIds: EntityId[]
  pathId: PathId | null
  pathStepIndex: number
  trail: TrailEntry[]
  zoomTier: ZoomTier
  tab: RightPanelTab
  /** 视角切换后，选中节点不在该视角时的提示 */
  notice: string | null
  /** Copilot 建议但未通过校验的操作错误（开发/演示可见） */
  lastOpError: string | null
}

export const initialState = (viewId: ViewId): AtlasState => ({
  viewId,
  selectedId: null,
  compareIds: [],
  highlightIds: [],
  highlightLabel: null,
  expandedIds: [],
  pathId: null,
  pathStepIndex: 0,
  trail: [],
  zoomTier: 'mid',
  tab: 'dossier',
  notice: null,
  lastOpError: null,
})

export type AtlasAction =
  | { type: 'select'; nodeId: EntityId; label: string; keepTab?: boolean }
  | { type: 'goBack' }
  | { type: 'clearSelection' }
  | { type: 'switchView'; viewId: ViewId; label?: string }
  | { type: 'setTier'; tier: ZoomTier }
  | { type: 'setTab'; tab: RightPanelTab }
  | { type: 'highlight'; nodeIds: EntityId[]; label?: string | null }
  | { type: 'expandNeighbors'; nodeId: EntityId }
  | { type: 'collapseNeighbors'; nodeId: EntityId }
  | { type: 'compare'; nodeIds: EntityId[] }
  | { type: 'clearCompare' }
  | { type: 'showPath'; pathId: PathId }
  | { type: 'pathStep'; index: number }
  | { type: 'closePath' }
  | { type: 'notice'; message: string | null }
  | { type: 'opError'; message: string | null }
  | { type: 'reset' }

const pushTrail = (trail: TrailEntry[], entry: TrailEntry): TrailEntry[] => {
  const last = trail[trail.length - 1]
  if (last && last.nodeId === entry.nodeId) return trail
  return [...trail, entry].slice(-30)
}

export function atlasReducer(state: AtlasState, action: AtlasAction): AtlasState {
  switch (action.type) {
    case 'select': {
      if (state.selectedId === action.nodeId) {
        return { ...state, tab: action.keepTab ? state.tab : 'dossier', notice: null }
      }
      return {
        ...state,
        selectedId: action.nodeId,
        tab: action.keepTab ? state.tab : 'dossier',
        highlightIds: [],
        highlightLabel: null,
        notice: null,
        trail: pushTrail(state.trail, {
          nodeId: action.nodeId,
          viewId: state.viewId,
          label: action.label,
        }),
      }
    }
    case 'goBack': {
      if (state.trail.length < 2) {
        return { ...state, selectedId: null, notice: null }
      }
      const trail = state.trail.slice(0, -1)
      const prev = trail[trail.length - 1]
      return { ...state, trail, selectedId: prev.nodeId, notice: null, tab: 'dossier' }
    }
    case 'clearSelection':
      return { ...state, selectedId: null, highlightIds: [], highlightLabel: null }
    case 'switchView': {
      if (state.viewId === action.viewId) return state
      return {
        ...state,
        viewId: action.viewId,
        notice: state.selectedId ? '已保留当前探索对象，只切换了观察视角。' : null,
      }
    }
    case 'setTier':
      return state.zoomTier === action.tier ? state : { ...state, zoomTier: action.tier }
    case 'setTab':
      return state.tab === action.tab ? state : { ...state, tab: action.tab }
    case 'highlight':
      return {
        ...state,
        highlightIds: action.nodeIds,
        highlightLabel: action.label ?? null,
      }
    case 'expandNeighbors':
      return state.expandedIds.includes(action.nodeId)
        ? state
        : { ...state, expandedIds: [...state.expandedIds, action.nodeId] }
    case 'collapseNeighbors':
      return {
        ...state,
        expandedIds: state.expandedIds.filter((id) => id !== action.nodeId),
      }
    case 'compare':
      return { ...state, compareIds: action.nodeIds, tab: 'dossier' }
    case 'clearCompare':
      return { ...state, compareIds: [] }
    case 'showPath':
      return {
        ...state,
        pathId: action.pathId,
        pathStepIndex: 0,
        notice: null,
      }
    case 'pathStep':
      return { ...state, pathStepIndex: action.index }
    case 'closePath':
      return { ...state, pathId: null, pathStepIndex: 0 }
    case 'notice':
      return { ...state, notice: action.message }
    case 'opError':
      return { ...state, lastOpError: action.message }
    case 'reset':
      return initialState(state.viewId)
    default:
      return state
  }
}
