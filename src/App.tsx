import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import shortDramaDomain from './domain'
import { localizeDomain } from './i18n/domain'
import { buildAtlasIndex } from './core/atlas'
import { atlasReducer, initialState } from './core/state'
import { validateDomain } from './core/validate'
import { LeftRail } from './ui/components/LeftRail'
import { MapCanvas } from './ui/components/MapCanvas'
import { RightPanel } from './ui/components/RightPanel'
import { TopBar } from './ui/components/TopBar'
import { EconomicsDrawer } from './ui/panels/EconomicsDrawer'
import { ContrastsDrawer } from './ui/panels/ContrastsDrawer'
import { XBrowser } from './ui/panels/XBrowser'
import { useLocale } from './i18n/locale'
import { useTr } from './i18n/ui'
import { PathBar } from './ui/panels/PathBar'
import './styles/app.css'

export default function App() {
  const [locale] = useLocale()
  const t = useTr()
  const domain = useMemo(() => localizeDomain(shortDramaDomain, locale), [locale])
  const atlas = useMemo(() => buildAtlasIndex(domain), [domain])
  const [state, dispatch] = useReducer(atlasReducer, initialState(shortDramaDomain.views[0].id))
  const [economicsOpen, setEconomicsOpen] = useState(false)
  const [contrastsOpen, setContrastsOpen] = useState(false)
  const [xBrowserOpen, setXBrowserOpen] = useState(false)
  const view = atlas.viewById.get(state.viewId) ?? atlas.domain.views[0]

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = locale === 'en' ? 'Industry Atlas · Cognitive Map' : 'Industry Atlas · 产业认知地图'
  }, [locale])

  // 开发态把知识数据错误暴露出来，避免静默腐坏
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const errors = validateDomain(shortDramaDomain, atlas).filter((i) => i.level === 'error')
    if (errors.length > 0) {
      // eslint-disable-next-line no-console
      console.error('[atlas] 知识数据校验失败', errors)
    }
  }, [atlas])

  useEffect(() => {
    if (!state.notice) return
    const timer = setTimeout(() => dispatch({ type: 'notice', message: null }), 4200)
    return () => clearTimeout(timer)
  }, [state.notice])

  const openDossier = useCallback(() => {
    if (state.tab !== 'dossier') dispatch({ type: 'setTab', tab: 'dossier' })
  }, [state.tab])

  return (
    <div className="app-shell">
      <TopBar
        atlas={atlas}
        state={state}
        dispatch={dispatch}
        onOpenEconomics={() => setEconomicsOpen(true)}
        onOpenContrasts={() => setContrastsOpen(true)}
        zoomTier={state.zoomTier}
      />

      <div className="workbench">
        <LeftRail
          atlas={atlas}
          state={state}
          dispatch={dispatch}
          onOpenEconomics={() => setEconomicsOpen(true)}
          onOpenContrasts={() => setContrastsOpen(true)}
          onOpenXBrowser={() => setXBrowserOpen(true)}
        />

        <main className="map-wrap">
          <MapCanvas
            atlas={atlas}
            view={view}
            state={state}
            dispatch={dispatch}
            onOpenDossier={openDossier}
            onOpenXBrowser={() => setXBrowserOpen(true)}
          />

          {state.notice ? (
            <div
              className="notice toast"
              onClick={() => dispatch({ type: 'notice', message: null })}
              data-testid="map-notice"
            >
              {t(state.notice)}
            </div>
          ) : null}
        </main>

        <RightPanel atlas={atlas} state={state} dispatch={dispatch} />
      </div>

      <PathBar atlas={atlas} state={state} dispatch={dispatch} />

      {economicsOpen ? <EconomicsDrawer atlas={atlas} onClose={() => setEconomicsOpen(false)} /> : null}
      {contrastsOpen ? (
        <ContrastsDrawer atlas={atlas} state={state} dispatch={dispatch} onClose={() => setContrastsOpen(false)} />
      ) : null}
      {xBrowserOpen ? (
        <XBrowser atlas={atlas} state={state} dispatch={dispatch} onClose={() => setXBrowserOpen(false)} />
      ) : null}
    </div>
  )
}
