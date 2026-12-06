import type { AtlasIndex } from '../../core/atlas'
import type { AtlasAction, AtlasState } from '../../core/state'
import { useLocale } from '../../i18n/locale'
import { useTr } from '../../i18n/ui'

interface Props {
  atlas: AtlasIndex
  state: AtlasState
  dispatch: (action: AtlasAction) => void
  onOpenEconomics: () => void
  onOpenContrasts: () => void
  zoomTier: 'far' | 'mid' | 'near'
}

export function TopBar({ atlas, state, dispatch, onOpenEconomics, onOpenContrasts, zoomTier }: Props) {
  const t = useTr()
  const [locale, setLocale] = useLocale()

  return (
    <header className="topbar">
      <div className="brand">
        <span className="dot" />
        <h1>Industry Atlas</h1>
        <span className="domain">{t('产业认知地图')} · {atlas.domain.meta.name}</span>
      </div>

      <nav className="view-chips" aria-label={t('观察视角')}>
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
        <span className="zoom-indicator" title={t('语义缩放：缩小看骨架，放大看细节')}>
          {t('缩放')} · {zoomTier === 'far' ? t('全景') : zoomTier === 'mid' ? t('结构') : t('细节')}
        </span>
        <div className="locale-switch" data-testid="locale-switch">
          <button
            className={`locale-btn ${locale === 'zh-CN' ? 'active' : ''}`}
            onClick={() => setLocale('zh-CN')}
            data-testid="locale-zh"
          >
            中文
          </button>
          <button
            className={`locale-btn ${locale === 'en' ? 'active' : ''}`}
            onClick={() => setLocale('en')}
            data-testid="locale-en"
          >
            English
          </button>
        </div>
        <button className="ghost-btn" onClick={onOpenEconomics} data-testid="open-economics">
          {t('经济模型')}
        </button>
        <button className="ghost-btn" onClick={onOpenContrasts} data-testid="open-contrasts">
          {t('概念辨析')}
        </button>
        <button
          className="ghost-btn"
          onClick={() => {
            dispatch({ type: 'reset' })
          }}
          title={t('清空当前选择与路径')}
          data-testid="reset"
        >
          {t('重置')}
        </button>
      </div>
    </header>
  )
}
