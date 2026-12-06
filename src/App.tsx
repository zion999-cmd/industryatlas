import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import shortDramaDomain from './domain'
import { localizeDomain } from './i18n/domain'
import { buildAtlasIndex } from './core/atlas'
import { atlasReducer, initialState } from './core/state'
import { validateDomain } from './core/validate'
import { LeftRail } from './ui/components/LeftRail'
import { MapCanvas } from './ui/components/MapCanvas'
import { RightPanel } from './ui/components/RightPanel'
import { TopBar } from './ui/components/TopBar'
import { PanelResizer } from './ui/components/PanelResizer'
import { EconomicsDrawer } from './ui/panels/EconomicsDrawer'
import { ContrastsDrawer } from './ui/panels/ContrastsDrawer'
import { XBrowser } from './ui/panels/XBrowser'
import type { EconOutput } from './core/economic-models'
import { useLocale } from './i18n/locale'
import { useTr } from './i18n/ui'
import { focusNode } from './ui/lib/navigate'
import { PathBar } from './ui/panels/PathBar'
import { clampPanelWidth, readPanelWidth, writePanelWidth } from './ui/lib/panelWidth'
import './styles/app.css'

export default function App() {
  const [locale] = useLocale()
  const t = useTr()
  const domain = useMemo(() => localizeDomain(shortDramaDomain, locale), [locale])
  const atlas = useMemo(() => buildAtlasIndex(domain), [domain])
  const [state, dispatch] = useReducer(atlasReducer, initialState(shortDramaDomain.views[0].id))
  const [economicsOpen, setEconomicsOpen] = useState(false)
  const [economicsModelId, setEconomicsModelId] = useState<string | null>(null)
  const [economicContext, setEconomicContext] = useState<{ modelId: string; values: Record<string, number>; output: EconOutput } | null>(null)
  const [contrastsOpen, setContrastsOpen] = useState(false)
  const [xBrowserOpen, setXBrowserOpen] = useState(false)
  const [panelWidth, setPanelWidth] = useState(() => readPanelWidth())
  const workbenchRef = useRef<HTMLDivElement>(null)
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

  // 窗口缩小时重新约束宽度，避免中央地图被挤坏
  useEffect(() => {
    const onResize = () => {
      const width = workbenchRef.current?.clientWidth ?? window.innerWidth
      setPanelWidth((current) => clampPanelWidth(current, width))
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const commitPanelWidth = useCallback((next: number) => {
    setPanelWidth(next)
    writePanelWidth(next)
  }, [])

  const openDossier = useCallback(() => {
    if (state.tab !== 'dossier') dispatch({ type: 'setTab', tab: 'dossier' })
  }, [state.tab])

  return (
    <div className="app-shell">
      <TopBar
        atlas={atlas}
        state={state}
        dispatch={dispatch}
        onOpenEconomics={() => {
          setEconomicsModelId(null)
          setEconomicsOpen(true)
        }}
        onOpenContrasts={() => setContrastsOpen(true)}
        zoomTier={state.zoomTier}
      />

      <div
        className="workbench"
        ref={workbenchRef}
        style={{ ['--right-panel-width' as string]: `${panelWidth}px` }}
      >
        <LeftRail
          atlas={atlas}
          state={state}
          dispatch={dispatch}
          onOpenEconomics={() => {
            setEconomicsModelId(null)
            setEconomicsOpen(true)
          }}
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

        <PanelResizer
          width={panelWidth}
          workbenchRef={workbenchRef}
          onChange={setPanelWidth}
          onCommit={commitPanelWidth}
        />

        <RightPanel
          atlas={atlas}
          state={state}
          dispatch={dispatch}
          economicContext={economicContext}
          onOpenEconomicModel={(id) => {
            setEconomicsModelId(id)
            setEconomicsOpen(true)
          }}
        />
      </div>

      <PathBar atlas={atlas} state={state} dispatch={dispatch} />

      {economicsOpen ? (
        <EconomicsDrawer
          atlas={atlas}
          initialModelId={economicsModelId}
          onClose={() => {
            setEconomicsOpen(false)
            setEconomicsModelId(null)
            setEconomicContext(null)
          }}
          onContextChange={setEconomicContext}
          onAskCopilot={(context) => {
            setEconomicContext(context)
            dispatch({ type: 'setTab', tab: 'copilot' })
            setEconomicsOpen(false)
            setEconomicsModelId(null)
          }}
          onOpenEntity={(id) => {
            focusNode(atlas, state, dispatch, id)
            setEconomicsOpen(false)
            setEconomicsModelId(null)
          }}
        />
      ) : null}
      {contrastsOpen ? (
        <ContrastsDrawer atlas={atlas} state={state} dispatch={dispatch} onClose={() => setContrastsOpen(false)} />
      ) : null}
      {xBrowserOpen ? (
        <XBrowser atlas={atlas} state={state} dispatch={dispatch} onClose={() => setXBrowserOpen(false)} />
      ) : null}
    </div>
  )
}
