import type { AtlasIndex } from '../../core/atlas'
import { entityName } from '../../core/atlas'
import type { AtlasAction, AtlasState } from '../../core/state'

interface Props {
  atlas: AtlasIndex
  state: AtlasState
  dispatch: (action: AtlasAction) => void
}

export function PathBar({ atlas, state, dispatch }: Props) {
  const path = state.pathId ? atlas.pathById.get(state.pathId) : undefined

  if (path) {
    const index = Math.min(state.pathStepIndex, path.steps.length - 1)
    const step = path.steps[index]
    return (
      <footer className="bottom-bar">
        <span className="bottom-label">认知路径</span>
        <div className="path-step">
          <span className="ps-index">
            {index + 1}/{path.steps.length}
          </span>
          <div className="ps-body">
            <div className="ps-q">{step.question}</div>
            <div className="ps-a">{step.insight}</div>
          </div>
        </div>
        <div className="path-nav">
          <button
            className="ghost-btn"
            disabled={index === 0}
            onClick={() => {
              const next = Math.max(index - 1, 0)
              dispatch({ type: 'pathStep', index: next })
              dispatch({ type: 'select', nodeId: path.steps[next].nodeId, label: entityName(atlas, path.steps[next].nodeId) })
            }}
          >
            上一步
          </button>
          <button
            className="ghost-btn"
            onClick={() => {
              const next = Math.min(index + 1, path.steps.length - 1)
              dispatch({ type: 'pathStep', index: next })
              dispatch({ type: 'select', nodeId: path.steps[next].nodeId, label: entityName(atlas, path.steps[next].nodeId) })
            }}
            data-testid="path-next"
          >
            下一步
          </button>
          <button className="ghost-btn" onClick={() => dispatch({ type: 'closePath' })}>
            退出路径
          </button>
        </div>
      </footer>
    )
  }

  return (
    <footer className="bottom-bar">
      <span className="bottom-label">探索路径</span>
      <div className="trail">
        {state.trail.length === 0 ? (
          <span className="rail-note">还没有开始探索。点任意节点，或用左侧的「问题探索路径」开始。</span>
        ) : (
          state.trail.map((entry, i) => (
            <span key={`${entry.nodeId}-${i}`} style={{ display: 'contents' }}>
              {i > 0 ? <span className="trail-sep">›</span> : null}
              <button
                className={`trail-chip ${i === state.trail.length - 1 ? 'current' : ''}`}
                onClick={() => dispatch({ type: 'select', nodeId: entry.nodeId, label: entry.label })}
              >
                {entry.label}
              </button>
            </span>
          ))
        )}
      </div>
      <button className="ghost-btn" onClick={() => dispatch({ type: 'goBack' })} disabled={state.trail.length === 0} data-testid="trail-back">
        返回
      </button>
    </footer>
  )
}
