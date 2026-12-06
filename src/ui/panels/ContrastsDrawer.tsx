import type { AtlasIndex } from '../../core/atlas'
import { entityName } from '../../core/atlas'
import type { AtlasAction, AtlasState } from '../../core/state'
import { focusNode } from '../lib/navigate'
import { useTr } from '../../i18n/ui'

interface Props {
  atlas: AtlasIndex
  state: AtlasState
  dispatch: (action: AtlasAction) => void
  onClose: () => void
}

/**
 * 概念辨析抽屉：把知识底稿第 42 节里成组的易混概念放在一起看。
 * 目的不是增加节点，而是让小白分清这些词到底差在哪。
 */
export function ContrastsDrawer({ atlas, state, dispatch, onClose }: Props) {
  const t = useTr()
  return (
    <div className="drawer-backdrop" onClick={onClose} data-testid="contrasts-drawer">
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <h3>{t('概念辨析 · 相近但不同的词')}</h3>
          <button className="ghost-btn" onClick={onClose} data-testid="close-contrasts">
            {t('关闭')}
          </button>
        </div>
        <div className="drawer-body">
          <p className="notice">
            {t('这些概念最容易被混着用。点带下划线的词可以直接定位到地图上的节点；辨析本身不产生任何评分或结论。')}
          </p>
          {atlas.domain.contrasts.map((contrast) => (
            <div className="contrast-card" key={contrast.id} style={{ marginBottom: 10 }}>
              <div className="contrast-title">{contrast.title}</div>
              <div className="contrast-question">{contrast.question}</div>
              {contrast.items.map((item) => (
                <div className="contrast-item" key={`${contrast.id}-${item.label}`}>
                  {item.entityId ? (
                    <button
                      className="contrast-label"
                      onClick={() => {
                        focusNode(atlas, state, dispatch, item.entityId!)
                        onClose()
                      }}
                    >
                      {item.label}
                    </button>
                  ) : (
                    <span className="contrast-label">{item.label}</span>
                  )}
                  <span className="contrast-text">{item.distinction}</span>
                </div>
              ))}
              {contrast.summary ? <div className="contrast-summary">{contrast.summary}</div> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export { entityName }
