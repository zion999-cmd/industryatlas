import { useMemo, useState } from 'react'
import type { AtlasIndex } from '../../core/atlas'
import { crossLevelGroups } from '../../core/level'
import type { AtlasAction, AtlasState } from '../../core/state'
import { certaintyLabel, useTr } from '../../i18n/ui'
import { useLocale } from '../../i18n/locale'

interface Props {
  atlas: AtlasIndex
  state: AtlasState
  dispatch: (action: AtlasAction) => void
  onClose: () => void
}

/** 横切体系按既有 Cluster 分组浏览；不新建分类，也不把 237 个节点一次铺到地图。 */
export function XBrowser({ atlas, state, dispatch, onClose }: Props) {
  const t = useTr()
  const [locale] = useLocale()
  const groups = useMemo(() => crossLevelGroups(atlas), [atlas])
  const [open, setOpen] = useState<string[]>(() => groups.slice(0, 2).map((g) => g.clusterId))

  return (
    <div className="drawer-backdrop" onClick={onClose} data-testid="x-browser">
      <div className="drawer" onClick={(event) => event.stopPropagation()}>
        <div className="drawer-head">
          <h3>{t('横切体系 X · 按分组浏览全部知识')}</h3>
          <button className="ghost-btn" onClick={onClose} data-testid="close-x-browser">
            {t('关闭')}
          </button>
        </div>
        <div className="drawer-body">
          <p className="notice">
            {t('横切知识跨所有层级，共 {count} 个实体。按现有分组查看；需要时可把某一组临时展开到地图上，不会一次铺开全部节点。', {
              count: groups.reduce((sum, group) => sum + group.entityIds.length, 0),
            })}
          </p>
          {groups.map((group) => {
            // 只有产业结构视角才真正把分组铺到地图上；其他视角的历史记录不算「已在地图」
            const onMap = state.viewId === 'structure' && state.expandedXClusters.includes(group.clusterId)
            const isOpen = open.includes(group.clusterId)
            const showGroup = () => {
              if (state.viewId !== 'structure') dispatch({ type: 'switchView', viewId: 'structure' })
              // 已处于展开记录时不再 toggle，避免「想展开却把它收起」
              if (!state.expandedXClusters.includes(group.clusterId)) {
                dispatch({ type: 'toggleXCluster', clusterId: group.clusterId })
              }
            }
            return (
              <div className="x-group" key={group.clusterId} data-testid={`x-group-${group.clusterId}`}>
                <div className="x-group-head">
                  <button
                    className="x-group-title"
                    onClick={() =>
                      setOpen((prev) =>
                        prev.includes(group.clusterId)
                          ? prev.filter((id) => id !== group.clusterId)
                          : [...prev, group.clusterId],
                      )
                    }
                    aria-expanded={isOpen}
                    data-testid={`x-group-toggle-${group.clusterId}`}
                  >
                    <span className="x-caret">{isOpen ? '▾' : '▸'}</span>
                    <span className="x-dot" style={{ background: group.color ?? '#5b7086' }} />
                    {group.label}
                    <span className="x-count">{group.entityIds.length}</span>
                  </button>
                  <button
                    className={`ghost-btn small ${onMap ? 'active' : ''}`}
                    onClick={() => {
                      if (onMap) {
                        dispatch({ type: 'toggleXCluster', clusterId: group.clusterId })
                        return
                      }
                      showGroup()
                    }}
                    data-testid={`x-map-${group.clusterId}`}
                  >
                    {onMap ? t('从地图收起') : t('在地图上展开本组')}
                  </button>
                </div>
                {isOpen ? (
                  <div className="x-entities">
                    {group.entityIds.map((id) => {
                      const entity = atlas.entityById.get(id)
                      if (!entity) return null
                      return (
                        <button
                          key={id}
                          className="x-entity"
                          data-testid={`x-entity-${id}`}
                          title={`${entity.plain} · ${certaintyLabel(entity.certainty, locale)}`}
                          onClick={() => {
                            if (state.viewId !== 'structure') dispatch({ type: 'switchView', viewId: 'structure' })
                            if (!state.expandedXClusters.includes(group.clusterId)) {
                              dispatch({ type: 'toggleXCluster', clusterId: group.clusterId })
                            }
                            dispatch({ type: 'select', nodeId: id, label: entity.name })
                            onClose()
                          }}
                        >
                          <span className="x-entity-name">{entity.name}</span>
                          <span className="x-entity-type">{atlas.typeById.get(entity.type)?.label ?? entity.type}</span>
                        </button>
                      )
                    })}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
