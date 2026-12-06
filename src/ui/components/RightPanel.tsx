import type { AtlasIndex } from '../../core/atlas'
import { entityName } from '../../core/atlas'
import type { AtlasAction, AtlasState } from '../../core/state'
import { Copilot } from '../panels/Copilot'
import { Dossier } from '../panels/Dossier'
import { useTr } from '../../i18n/ui'

interface Props {
  atlas: AtlasIndex
  state: AtlasState
  dispatch: (action: AtlasAction) => void
  onOpenEconomicModel?: (id: string) => void
  economicContext?: { modelId: string; values: Record<string, number>; output: unknown } | null
}

export function RightPanel({ atlas, state, dispatch, onOpenEconomicModel, economicContext }: Props) {
  const t = useTr()
  const selectedName = state.selectedId ? entityName(atlas, state.selectedId) : null

  return (
    <aside className="right">
      <div className="right-tabs">
        <button
          className={`right-tab ${state.tab === 'dossier' ? 'active' : ''}`}
          onClick={() => dispatch({ type: 'setTab', tab: 'dossier' })}
          data-testid="tab-dossier"
        >
          {t('节点档案')}{selectedName ? ` · ${selectedName}` : ''}
        </button>
        <button
          className={`right-tab ${state.tab === 'copilot' ? 'active' : ''}`}
          onClick={() => dispatch({ type: 'setTab', tab: 'copilot' })}
          data-testid="tab-copilot"
        >
          {t('AI Copilot')}
        </button>
      </div>
      {/*
        两个面板始终挂载，只用 CSS 隐藏非当前标签：
        否则切到「节点档案」再切回来，Copilot 会被卸载，对话历史与草稿全部丢失。
      */}
      <div className={`right-body ${state.tab === 'copilot' ? 'is-copilot' : ''}`}>
        <div className="right-pane" hidden={state.tab !== 'dossier'}>
          <Dossier atlas={atlas} state={state} dispatch={dispatch} onOpenEconomicModel={onOpenEconomicModel} />
        </div>
        <div className="right-pane right-pane-copilot" hidden={state.tab !== 'copilot'}>
          <Copilot atlas={atlas} state={state} dispatch={dispatch} economicContext={economicContext} />
        </div>
      </div>
    </aside>
  )
}
