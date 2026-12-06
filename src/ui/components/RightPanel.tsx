import type { AtlasIndex } from '../../core/atlas'
import { entityName } from '../../core/atlas'
import type { AtlasAction, AtlasState } from '../../core/state'
import { Copilot } from '../panels/Copilot'
import { Dossier } from '../panels/Dossier'

interface Props {
  atlas: AtlasIndex
  state: AtlasState
  dispatch: (action: AtlasAction) => void
}

export function RightPanel({ atlas, state, dispatch }: Props) {
  const selectedName = state.selectedId ? entityName(atlas, state.selectedId) : null

  return (
    <aside className="right">
      <div className="right-tabs">
        <button
          className={`right-tab ${state.tab === 'dossier' ? 'active' : ''}`}
          onClick={() => dispatch({ type: 'setTab', tab: 'dossier' })}
          data-testid="tab-dossier"
        >
          节点档案{selectedName ? ` · ${selectedName}` : ''}
        </button>
        <button
          className={`right-tab ${state.tab === 'copilot' ? 'active' : ''}`}
          onClick={() => dispatch({ type: 'setTab', tab: 'copilot' })}
          data-testid="tab-copilot"
        >
          AI Copilot
        </button>
      </div>
      <div className="right-body" style={state.tab === 'copilot' ? { padding: 0, overflow: 'hidden' } : undefined}>
        {state.tab === 'dossier' ? <Dossier atlas={atlas} state={state} dispatch={dispatch} /> : null}
        {state.tab === 'copilot' ? (
          <div style={{ height: '100%', minHeight: 0 }}>
            <Copilot atlas={atlas} state={state} dispatch={dispatch} />
          </div>
        ) : null}
      </div>
    </aside>
  )
}
