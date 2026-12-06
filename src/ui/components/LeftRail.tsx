import type { AtlasIndex } from '../../core/atlas'
import type { AtlasAction, AtlasState } from '../../core/state'
import { useTr } from '../../i18n/ui'
import { focusNode } from '../lib/navigate'
import { levelCounts, supportsLevelExpansion } from '../../core/level'

interface Props {
  atlas: AtlasIndex
  state: AtlasState
  dispatch: (action: AtlasAction) => void
  onOpenEconomics: () => void
  onOpenContrasts: () => void
  onOpenXBrowser: () => void
}

export function LeftRail({ atlas, state, dispatch, onOpenEconomics, onOpenContrasts, onOpenXBrowser }: Props) {
  const t = useTr()
  const view = atlas.viewById.get(state.viewId)!
  const levels = [...atlas.domain.meta.levels].sort((a, b) => a.order - b.order)
  const counts = new Map(levelCounts(atlas, view, state).map((count) => [count.levelId, count]))
  const canExpand = supportsLevelExpansion(view)

  const focusLevel = (levelId: string) => {
    if (levelId === 'X') {
      onOpenXBrowser()
      return
    }
    if (!canExpand) dispatch({ type: 'switchView', viewId: 'structure' })
    dispatch({ type: 'toggleLevel', levelId })
  }

  const legendKinds = view.relationKinds
    .map((k) => atlas.kindById.get(k))
    .filter((k): k is NonNullable<typeof k> => Boolean(k))
    .filter((k) => new Set(view.primaryKinds ?? view.relationKinds).has(k.id))

  return (
    <aside className="rail">
      <section className="section current-view">
        <h2 className="section-title">{t('当前视角')}</h2>
        <div className="cv-name">{view.name}</div>
        <div className="cv-question">{view.question}</div>
        <div className="cv-hint">{view.hint}</div>
      </section>

      <section className="section">
        <h2 className="section-title">{t('认知地图导航')}</h2>
        <div className="level-list">
          {levels.map((level) => {
            const count = counts.get(level.id)
            const visible = count?.visible ?? 0
            const total = count?.total ?? 0
            const expanded = count?.expanded ?? false
            return (
              <button
                key={level.id}
                className={`level-item ${expanded ? 'expanded' : ''}`}
                onClick={() => focusLevel(level.id)}
                title={t('{label}：当前视角纳入 {visible} / 该层知识总数 {total}。点击展开或收起该层。', {
                  label: level.label,
                  visible,
                  total,
                })}
                data-testid={`level-${level.id}`}
              >
                <span className="lv">{level.id}</span>
                <span className="lv-name">{level.label}</span>
                <span className="lv-count" aria-label={t('视角展示 {visible} / 知识总数 {total}', { visible, total })}>
                  {visible} / {total}
                </span>
                <span className="lv-toggle" aria-hidden>
                  {level.id === 'X' ? '⋯' : expanded ? '−' : '+'}
                </span>
              </button>
            )
          })}
        </div>
        <p className="rail-note" style={{ marginTop: 8 }}>
          {t('数字是「当前视角纳入 / 该层知识总数」，不是肉眼可见数量（缩小会隐藏非锚点）。点 L0–L4 展开或收起整层；X 横切体系按分组浏览。')}
        </p>
      </section>

      <section className="section">
        <h2 className="section-title">{t('问题探索路径')}</h2>
        <div className="path-list">
          {atlas.domain.paths.map((path) => (
            <button
              key={path.id}
              className={`path-item ${state.pathId === path.id ? 'active' : ''}`}
              onClick={() => {
                if (path.viewId) dispatch({ type: 'switchView', viewId: path.viewId })
                dispatch({ type: 'showPath', pathId: path.id })
                const first = path.steps[0]
                if (first) focusNode(atlas, state, dispatch, first.nodeId, { quiet: true, mode: 'local' })
              }}
              data-testid={`path-${path.id}`}
            >
              <span className="p-title">{path.title}</span>
              <span className="p-promise">{path.promise}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="section-title">{t('概念辨析')}</h2>
        <button className="path-item" onClick={onOpenContrasts} data-testid="rail-contrasts">
          <span className="p-title">{t('打开概念辨析')}</span>
          <span className="p-promise">
            {t('Token / 积分 / 流水 / 收入 / 毛利 / 漏斗 / 阶梯……这些词到底差在哪')}
          </span>
        </button>
      </section>

      <section className="section">
        <h2 className="section-title">{t('经济模型')}</h2>
        <button className="path-item" onClick={onOpenEconomics} data-testid="rail-economics">
          <span className="p-title">{t('打开计算器')}</span>
          <span className="p-promise">
            {t('有效镜头成本、9.9 元经济性、前端后端、投流漏斗、全局利润')}
          </span>
        </button>
      </section>

      <section className="section">
        <h2 className="section-title">{t('当前视角的连线含义')}</h2>
        <div className="legend-list">
          {legendKinds.map((k) => (
            <span key={k.id} className="legend-item">
              <span className="legend-swatch" style={{ background: k.color, opacity: k.dashed ? 0.7 : 1 }} />
              {k.label}
            </span>
          ))}
        </div>
        <p className="rail-note" style={{ marginTop: 8 }}>
          {t('点选节点后，只显示与它直接相关的关系；未选中时线是淡的，避免满屏连线。')}
        </p>
      </section>

      <section className="section">
        <h2 className="section-title">{t('本视角怎么读')}</h2>
        <div className="read-guide">
          {view.readingGuide.map((line) => (
            <div key={line} className="read-guide-line">
              · {line}
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="section-title">{t('事实性质')}</h2>
        <div className="legend-list">
          <span className="legend-item">{t('可核实事实 / 行业通行做法')}</span>
          <span className="legend-item" style={{ color: '#fbbf24' }}>
            {t('假设 / 案例参数：数字仅用于演示')}
          </span>
        </div>
      </section>
    </aside>
  )
}
