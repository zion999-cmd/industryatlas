import type { AtlasIndex } from '../../core/atlas'
import { cachedViewNodeIds, entityName, pickViewForNode, viewContains } from '../../core/atlas'
import type { AtlasAction, AtlasState } from '../../core/state'
import type { EntityId, ViewId } from '../../core/types'
import { getLocale } from '../../i18n/locale'
import { translate } from '../../i18n/ui'

type Dispatch = (action: AtlasAction) => void

/**
 * 聚焦一个节点，并保证它在地图上真的能被看到。
 *
 * - 节点在当前视角里：直接选中。
 * - 不在当前视角：切换到覆盖它的最聚焦视角，并说明为什么切换。
 * - 没有任何视角覆盖（未来的新数据）：就地局部展开，绝不静默「档案变了地图没动」。
 */
export function focusNode(
  atlas: AtlasIndex,
  state: AtlasState,
  dispatch: Dispatch,
  nodeId: EntityId,
  options: { keepTab?: boolean; quiet?: boolean; mode?: 'switch' | 'local' } = {},
): void {
  const name = entityName(atlas, nodeId)
  const mode = options.mode ?? 'switch'

  if (mode === 'local' && !viewContains(atlas, state.viewId, nodeId)) {
    // 认知路径模式：不离开当前视角，把目标节点就地展开显示
    dispatch({ type: 'select', nodeId, label: name, keepTab: options.keepTab })
    if (!options.quiet) {
      dispatch({
        type: 'notice',
        message: translate(getLocale(), '「{name}」不在当前视角，已在图上就地展开。', { name }),
      })
    }
    return
  }

  if (viewContains(atlas, state.viewId, nodeId)) {
    dispatch({ type: 'select', nodeId, label: name, keepTab: options.keepTab })
    if (!options.quiet) dispatch({ type: 'notice', message: null })
    return
  }

  const targetViewId = pickViewForNode(atlas, nodeId, state.viewId)
  if (targetViewId) {
    dispatch({ type: 'switchView', viewId: targetViewId })
    dispatch({ type: 'select', nodeId, label: name, keepTab: options.keepTab })
    if (!options.quiet) {
      const viewName = atlas.viewById.get(targetViewId)?.name ?? targetViewId
      dispatch({
        type: 'notice',
        message: translate(getLocale(), '已切到「{view}」视角，因为「{name}」不在当前视角里。', {
          view: viewName,
          name,
        }),
      })
    }
    return
  }

  dispatch({ type: 'select', nodeId, label: name, keepTab: options.keepTab })
  dispatch({ type: 'expandNeighbors', nodeId, depth: 1 })
  if (!options.quiet) {
    dispatch({
    type: 'notice',
    message: translate(getLocale(), '「{name}」没有归属视角，已在地图上就地展开。', { name }),
  })
  }
}

/**
 * 高亮一组节点。当前视角覆盖不全时，先切到覆盖度更高的视角；
 * 仍不在视角内的节点会作为「视角外」节点被局部展开显示（不改变整张图）。
 */
export function highlightNodes(
  atlas: AtlasIndex,
  state: AtlasState,
  dispatch: Dispatch,
  nodeIds: EntityId[],
  label?: string | null,
): void {
  const currentCoverage = nodeIds.filter((id) => viewContains(atlas, state.viewId, id)).length
  let bestView: ViewId | null = state.viewId
  let bestCoverage = currentCoverage

  if (currentCoverage < nodeIds.length) {
    for (const view of atlas.domain.views) {
      const ids = cachedViewNodeIds(atlas, view.id)
      const coverage = nodeIds.filter((id) => ids.includes(id)).length
      if (coverage > bestCoverage) {
        bestCoverage = coverage
        bestView = view.id
      }
    }
  }

  if (bestView && bestView !== state.viewId) {
    dispatch({ type: 'switchView', viewId: bestView })
    const viewName = atlas.viewById.get(bestView)?.name ?? bestView
    dispatch({
      type: 'notice',
      message: translate(getLocale(), '已切到「{view}」视角以显示要高亮的节点。', { view: viewName }),
    })
  }
  dispatch({ type: 'highlight', nodeIds, label: label ?? null })
}

/** 供 Dossier / PathBar / LeftRail 使用的便捷版本。 */
export const navigator = (atlas: AtlasIndex, state: AtlasState, dispatch: Dispatch) => ({
  focus: (nodeId: EntityId) => focusNode(atlas, state, dispatch, nodeId),
  highlight: (nodeIds: EntityId[], label?: string | null) =>
    highlightNodes(atlas, state, dispatch, nodeIds, label),
})
