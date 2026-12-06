import type { AtlasIndex } from '../../core/atlas'
import type { AtlasAction, AtlasState } from '../../core/state'

interface Props {
  atlas: AtlasIndex
  state: AtlasState
  dispatch: (action: AtlasAction) => void
  onOpenEconomics: () => void
  onOpenContrasts: () => void
  zoomTier: 'far' | 'mid' | 'near'
}

export function TopBar({ atlas, state, dispatch, onOpenEconomics, onOpenContrasts, zoomTier }: Props) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="dot" />
        <h1>Industry Atlas</h1>
        <span className="domain">产业认知地图 · {atlas.domain.meta.name}</span>
      </div>

      <nav className="view-chips" aria-label="观察视角">
        {atlas.domain.views.map((v) => (
          <button
            key={v.id}
            className={`chip ${v.id === state.viewId ? 'active' : ''}`}
            onClick={() => dispatch({ type: 'switchView', viewId: v.id })}
            title={v.question}
            data-testid={`view-${v.id}`}
          >
            {v.name}
          </button>
        ))}
      </nav>

      <div className="topbar-right">
        <span className="zoom-indicator" title="语义缩放：缩小看骨架，放大看细节">
          缩放 · {zoomTier === 'far' ? '全景' : zoomTier === 'mid' ? '结构' : '细节'}
        </span>
        <button className="ghost-btn" onClick={onOpenEconomics} data-testid="open-economics">
          经济模型
        </button>
        <button className="ghost-btn" onClick={onOpenContrasts} data-testid="open-contrasts">
          概念辨析
        </button>
        <button
          className="ghost-btn"
          onClick={() => {
            dispatch({ type: 'reset' })
          }}
          title="清空当前选择与路径"
        >
          重置
        </button>
      </div>
    </header>
  )
}
