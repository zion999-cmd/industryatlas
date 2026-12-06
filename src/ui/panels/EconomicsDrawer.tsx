import { useEffect, useMemo, useState } from 'react'
import type { AtlasIndex } from '../../core/atlas'
import { computeEconomicModel, type EconOutput } from '../../core/economic-models'
import { defaultValues, formatValue, runCalculator } from '../../core/economics'
import type { CalculatorDef, EconomicModelDef } from '../../core/types'
import { economicDimensions } from '../../domain/data/economic-dimensions'
import { economicModelConfigById, type EconFormat } from '../../domain/data/economic-model-configs'
import { certaintyLabel, useTr } from '../../i18n/ui'
import { useLocale } from '../../i18n/locale'
import { EconChart } from '../components/economic/EconChart'

interface Props {
  atlas: AtlasIndex
  onClose: () => void
  initialModelId?: string | null
  onOpenEntity?: (id: string) => void
  onAskCopilot?: (context: { modelId: string; values: Record<string, number>; output: EconOutput }) => void
  onContextChange?: (context: { modelId: string; values: Record<string, number>; output: EconOutput } | null) => void
}

function CalculatorCard({ calc }: { calc: CalculatorDef }) {
  const t = useTr()
  const [locale] = useLocale()
  const [values, setValues] = useState<Record<string, number>>(() => defaultValues(calc))
  const outputs = useMemo(() => runCalculator(calc, values), [calc, values])

  return (
    <div className="calc" data-testid={`calc-${calc.id}`}>
      <h4>{calc.name}</h4>
      <div className="calc-q">
        {calc.question} · <span className="tag warn">{certaintyLabel(calc.certainty, locale)}</span>
      </div>
      <div className="calc-params">
        {calc.params.map((param) => {
          const value = values[param.key] ?? param.defaultValue
          const step = param.step ?? 1
          return (
            <div className="calc-param" key={param.key}>
              <label htmlFor={`${calc.id}-${param.key}`}>
                <span>
                  {param.label}
                  {param.unit ? <span style={{ opacity: 0.7 }}> ({param.unit})</span> : null}
                </span>
                <span style={{ color: '#5eead4' }}>{value}</span>
              </label>
              <div className="pair">
                <input
                  type="range"
                  id={`${calc.id}-${param.key}`}
                  min={param.min ?? 0}
                  max={param.max ?? Math.max(param.defaultValue * 5, 100)}
                  step={step}
                  value={value}
                  onChange={(e) => setValues((v) => ({ ...v, [param.key]: Number(e.target.value) }))}
                />
                <input
                  type="number"
                  aria-label={t('{label}数值', { label: param.label })}
                  value={value}
                  step={step}
                  min={param.min}
                  max={param.max}
                  onChange={(e) => setValues((v) => ({ ...v, [param.key]: Number(e.target.value) }))}
                />
              </div>
            </div>
          )
        })}
      </div>
      <div className="calc-outputs">
        {calc.outputs.map((out) => {
          const value = outputs[out.key] ?? 0
          return (
            <div className={`calc-out ${value < 0 ? 'negative' : ''}`} key={out.key} data-testid={`out-${calc.id}-${out.key}`}>
              <div className="co-label">
                {out.label}
                {out.unit ? ` · ${out.unit}` : ''}
              </div>
              <div className="co-value">{formatValue(value, out.format, locale)}</div>
            </div>
          )
        })}
      </div>
      <ul className="calc-notes">
        {calc.notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  )
}

const FLAG_LABELS: Record<string, { zh: string; en: string }> = {
  'undefined-average-cost': { zh: '产量为 0 时平均成本无定义', en: 'Average cost is undefined when output is 0' },
  'unit-contribution-not-positive': { zh: '单位贡献不为正，无法靠增加销量打平', en: 'Unit contribution is not positive; selling more cannot break even' },
  'leverage-undefined-at-or-below-break-even': { zh: '在盈亏平衡点及以下，经营杠杆无定义', en: 'Operating leverage is undefined at or below break-even' },
  'no-new-customers': { zh: '新增客户为 0，获客成本无定义', en: 'No new customers; CAC is undefined' },
  'zero-monthly-contribution': { zh: '每客户月贡献为 0，回收期无定义', en: 'Monthly contribution is 0; payback is undefined' },
  'zero-churn-unbounded': { zh: '流失率为 0 时简化 LTV 无上限，此公式不适用', en: 'With zero churn the simplified LTV is unbounded; this formula does not apply' },
  'nrr-undefined-zero-start': { zh: '期初 MRR 为 0 时 NRR 无定义', en: 'NRR is undefined when starting MRR is 0' },
  'not-recovered-in-window': { zh: '在观察窗口内未回收投资', en: 'Investment is not recovered within the window' },
  'break-even-utilization-above-100': { zh: '打平所需利用率超过 100%，按当前价格与成本不可达', en: 'Break-even utilization exceeds 100%; unreachable at current price and cost' },
  'no-cross-point': { zh: '两条成本线没有交叉点（单位成本关系不满足）', en: 'The two cost lines do not cross (unit-cost ordering does not allow it)' },
  'required-conversion-above-100': { zh: '所需后端转化率超过 100%，当前结构不可行', en: 'Required back-end conversion exceeds 100%; infeasible under this structure' },
  'zero-success-rate': { zh: '合格率为 0，无法得到有效镜头', en: 'Success rate is 0; no usable shots can be produced' },
  'zero-paid-users': { zh: '转化后没有付费用户，CAC 无定义', en: 'No paying users after conversion; CAC is undefined' },
  'cohort-revenue-negative': { zh: '收缩与流失超过期初存量收入，存量不能为负', en: 'Contraction and churn exceed the starting cohort revenue; the cohort cannot go negative' },
  'crosspoint-above-capacity': { zh: '理论交叉点超过单设备可用小时，无法靠增加使用小时实现', en: 'The theoretical crossover exceeds the available hours per device; it cannot be reached by using more hours' },
  'backend-not-required': { zh: '前端贡献已覆盖固定成本，无需后端转化', en: 'Front-end contribution already covers fixed cost; no back-end conversion is required' },
  'no-backend-contribution': { zh: '后端贡献不为正，无法补足前端缺口', en: 'Back-end contribution is not positive and cannot close the front-end gap' },
}

function flagLabel(flag: string, locale: 'zh-CN' | 'en'): string {
  const entry = FLAG_LABELS[flag]
  return entry ? (locale === 'en' ? entry.en : entry.zh) : flag
}

function formatEcon(value: number | null, format: EconFormat, locale: 'zh-CN' | 'en'): string {
  if (value === null) return locale === 'en' ? 'n/a' : '不适用'
  const tag = locale === 'en' ? 'en-US' : 'zh-CN'
  switch (format) {
    case 'money':
      return `${value < 0 ? '-¥' : '¥'}${Math.abs(value).toLocaleString(tag, { maximumFractionDigits: 2 })}`
    case 'percent':
      return `${value.toFixed(2).replace(/\.00$/, '')}%`
    case 'ratio':
      return `${value.toFixed(2).replace(/\.00$/, '')}×`
    case 'months':
      return locale === 'en' ? `${value.toFixed(1).replace(/\.0$/, '')} mo` : `${value.toFixed(1).replace(/\.0$/, '')} 个月`
    case 'boolean':
      return locale === 'en' ? (value ? 'Yes' : 'No') : value ? '可达' : '不可达'
    default:
      return value.toLocaleString(tag, { maximumFractionDigits: 2 })
  }
}

export function EconomicsDrawer({ atlas, onClose, initialModelId, onOpenEntity, onAskCopilot, onContextChange }: Props) {
  const t = useTr()
  const [locale, setLocale] = useLocale()
  const [tab, setTab] = useState<'models' | 'calculators'>('models')
  const [dimension, setDimension] = useState<string>('all')
  const [level, setLevel] = useState<string>('all')
  const [interactiveOnly, setInteractiveOnly] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string>(initialModelId ?? 'EM49')
  const [pathId, setPathId] = useState<string | null>(null)
  const [values, setValues] = useState<Record<string, Record<string, number>>>({})

  const modelById = useMemo(() => new Map(atlas.domain.economicModelDefs.map((m) => [m.id, m])), [atlas])
  const selected = modelById.get(selectedId) ?? modelById.get('EM49')!
  const config = economicModelConfigById.get(selected.id)

  const initialValues = (id: string) => {
    const cfg = economicModelConfigById.get(id)
    return Object.fromEntries((cfg?.params ?? []).map((param) => [param.key, param.defaultValue]))
  }
  const currentValues = useMemo(
    () => values[selected.id] ?? initialValues(selected.id),
    [values, selected.id],
  )
  const output = useMemo(
    () => (config ? computeEconomicModel(selected, currentValues) : null),
    [config, selected, currentValues],
  )

  useEffect(() => {
    onContextChange?.(output ? { modelId: selected.id, values: currentValues, output } : null)
  }, [selected.id, currentValues, output, onContextChange])

  useEffect(() => {
    if (initialModelId) setSelectedId(initialModelId)
  }, [initialModelId])

  const setParam = (key: string, value: number) => {
    const spec = config?.params.find((param) => param.key === key)
    if (!spec) return
    // 空值/非法值不回退为静默 0；数值输入必须真正受 min/max 约束
    if (!Number.isFinite(value)) return
    const clamped = Math.min(spec.max, Math.max(spec.min, value))
    setValues((prev) => ({
      ...prev,
      [selected.id]: { ...(prev[selected.id] ?? initialValues(selected.id)), [key]: clamped },
    }))
  }

  const reset = () => setValues((prev) => ({ ...prev, [selected.id]: initialValues(selected.id) }))
  const applyScenario = (patch: Record<string, number>) =>
    setValues((prev) => ({
      ...prev,
      [selected.id]: { ...(prev[selected.id] ?? initialValues(selected.id)), ...patch },
    }))

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const dimIds = dimension === 'all' ? null : new Set(economicDimensions.find((d) => d.id === dimension)?.modelIds ?? [])
    return atlas.domain.economicModelDefs.filter((model) => {
      if (dimIds && !dimIds.has(model.id)) return false
      if (level !== 'all' && !model.levels.includes(level)) return false
      if (interactiveOnly && !model.interactive) return false
      if (!needle) return true
      return `${model.id} ${model.name} ${model.question} ${model.formula} ${model.en}`.toLowerCase().includes(needle)
    })
  }, [atlas, dimension, level, interactiveOnly, query])

  const path = atlas.domain.economicPaths.find((item) => item.id === pathId)
  const pathIndex = path ? path.modelIds.indexOf(selected.id) : -1
  const evidence = (kind: 'T' | 'M' | 'H') =>
    locale === 'en'
      ? kind === 'T' ? 'Theory' : kind === 'M' ? 'Mechanism' : 'Demo assumption'
      : kind === 'T' ? '理论基础' : kind === 'M' ? '机制推导' : '演示假设'

  const relatedModels = selected.related
    .map((id) => modelById.get(id))
    .filter((m): m is EconomicModelDef => Boolean(m))
  const relatedEntities = selected.entities
    .map((id) => atlas.entityById.get(id))
    .filter((e): e is NonNullable<typeof e> => Boolean(e))
  const sources = selected.sources
    .map((id) => atlas.domain.economicSources.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))

  const chartLabels =
    selected.id === 'EM49'
      ? locale === 'en'
        ? ['Generation', 'Other production', 'Paid media', 'Other variable', 'Fixed']
        : ['生成', '其他制作', '投流', '其他变动', '固定']
      : selected.id === 'EM42'
        ? locale === 'en' ? ['Impressions', 'Clicks', 'Payers'] : ['曝光', '点击', '付费']
        : selected.id === 'EM44'
          ? locale === 'en' ? ['Revenue', 'Cost', 'Contribution'] : ['收入', '成本', '贡献']
          : selected.id === 'EM13'
            ? locale === 'en' ? ['Start', 'New', 'Expansion', 'Contraction', 'Churn'] : ['期初', '新增', '扩张', '收缩', '流失']
            : selected.id === 'EM10'
              ? locale === 'en' ? ['CAC', 'Monthly contribution'] : ['获客成本', '月贡献']
              : selected.id === 'EM19'
                ? locale === 'en' ? ['Script', 'Generation', 'Editing'] : ['剧本', '生成', '剪辑']
                : selected.id === 'EM26'
                  ? locale === 'en' ? ['Price scenario', 'CAC scenario'] : ['售价情景', '获客情景']
                  : undefined

  return (
    <div className="drawer-backdrop" onClick={onClose} data-testid="economics-drawer">
      <div className="drawer econ-workspace" onClick={(event) => event.stopPropagation()}>
        <div className="drawer-head econ-head">
          <div>
            <h3>{t('经济模型工作区')}</h3>
            <span className="econ-sub">
              {t('{total} 个模型 · {interactive} 个可调参数 · 全部为演示假设', {
                total: atlas.domain.economicModelDefs.length,
                interactive: atlas.domain.economicModelDefs.filter((m) => m.interactive).length,
              })}
            </span>
          </div>
          <div className="econ-head-actions">
            <button
              className={`locale-btn ${locale === 'zh-CN' ? 'active' : ''}`}
              onClick={() => setLocale('zh-CN')}
              data-testid="econ-locale-zh"
            >
              中文
            </button>
            <button
              className={`locale-btn ${locale === 'en' ? 'active' : ''}`}
              onClick={() => setLocale('en')}
              data-testid="econ-locale-en"
            >
              English
            </button>
            <button className={`ghost-btn small ${tab === 'models' ? 'active' : ''}`} onClick={() => setTab('models')} data-testid="econ-tab-models">
              {t('模型目录')}
            </button>
            <button className={`ghost-btn small ${tab === 'calculators' ? 'active' : ''}`} onClick={() => setTab('calculators')} data-testid="econ-tab-calculators">
              {t('原有计算器')}
            </button>
            <button className="ghost-btn" onClick={onClose} data-testid="close-economics">
              {t('关闭')}
            </button>
          </div>
        </div>

        {tab === 'calculators' ? (
          <div className="drawer-body">
            <p className="notice">
              {t('所有数字都是可替换的假设参数，用于演示量级关系；没有任何行业统计或市场评分。')}
            </p>
            {atlas.domain.calculators.map((calc) => (
              <CalculatorCard key={calc.id} calc={calc} />
            ))}
          </div>
        ) : (
          <div className="econ-body">
            <aside className="econ-directory">
              <input
                className="econ-search"
                placeholder={t('搜索模型名称或术语')}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                data-testid="econ-search"
              />
              <div className="econ-filters">
                <button className={`econ-chip ${dimension === 'all' ? 'active' : ''}`} onClick={() => setDimension('all')}>
                  {t('全部维度')}
                </button>
                {economicDimensions.map((item) => (
                  <button
                    key={item.id}
                    className={`econ-chip ${dimension === item.id ? 'active' : ''}`}
                    onClick={() => setDimension(item.id)}
                  >
                    {locale === 'en' ? item.nameEn : item.nameZh}
                  </button>
                ))}
              </div>
              <div className="econ-filters">
                {['all', 'L0', 'L1', 'L2', 'L3', 'L4', 'X'].map((item) => (
                  <button
                    key={item}
                    className={`econ-chip ${level === item ? 'active' : ''}`}
                    onClick={() => setLevel(item)}
                  >
                    {item === 'all' ? t('全部层级') : item}
                  </button>
                ))}
                <label className="econ-toggle">
                  <input type="checkbox" checked={interactiveOnly} onChange={(e) => setInteractiveOnly(e.target.checked)} />
                  {t('仅可交互')}
                </label>
              </div>
              <div className="econ-count" data-testid="econ-count">
                {t('显示 {shown} / {total} 个模型', { shown: filtered.length, total: atlas.domain.economicModelDefs.length })}
              </div>

              {atlas.domain.economicPaths.length > 0 ? (
                <div className="econ-paths">
                  <h4>{t('经济认知路径')}</h4>
                  {atlas.domain.economicPaths.map((item) => (
                    <button
                      key={item.id}
                      className={`econ-path ${pathId === item.id ? 'active' : ''}`}
                      onClick={() => {
                        setPathId(item.id)
                        setSelectedId(item.modelIds[0])
                      }}
                      data-testid={`econ-path-${item.id}`}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="econ-list" data-testid="econ-model-list">
                {filtered.map((model) => (
                  <button
                    key={model.id}
                    className={`econ-item ${model.id === selected.id ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedId(model.id)
                      setPathId(null)
                    }}
                    data-testid={`econ-model-${model.id}`}
                  >
                    <span className="econ-id">{model.id}</span>
                    <span className="econ-name">{model.name}</span>
                    {model.interactive ? <span className="econ-dot" title={t('可调参数模型')} /> : null}
                  </button>
                ))}
              </div>
            </aside>

            <section className="econ-detail" data-testid="econ-detail">
              <div className="econ-eyebrow">
                <span className="tag accent">{selected.id}</span>
                <span className="tag">{selected.interactive ? t('可调参数模型') : t('静态经济档案')}</span>
                <span className="tag">{selected.levels.join(' / ')}</span>
                <span className="tag">{evidence(selected.theoryEvidence)}</span>
                <span className="tag warn">{evidence(selected.demoEvidence)}</span>
              </div>
              <h2>{selected.name}</h2>
              <p className="econ-question">{selected.question}</p>

              {path ? (
                <div className="econ-path-nav">
                  <span>
                    {t('经济路径：{name}', { name: path.name })} · {pathIndex + 1}/{path.modelIds.length}
                  </span>
                  <button
                    className="ghost-btn small"
                    disabled={pathIndex <= 0}
                    onClick={() => setSelectedId(path.modelIds[pathIndex - 1])}
                  >
                    {t('上一步')}
                  </button>
                  <button
                    className="ghost-btn small"
                    disabled={pathIndex >= path.modelIds.length - 1}
                    onClick={() => setSelectedId(path.modelIds[pathIndex + 1])}
                  >
                    {t('下一步')}
                  </button>
                </div>
              ) : null}

              {config && output ? (
                <>
                  <div className="econ-params">
                    {config.params.map((param) => {
                      const value = currentValues[param.key] ?? param.defaultValue
                      return (
                        <div className="econ-param" key={param.key}>
                          <label htmlFor={`econ-${selected.id}-${param.key}`}>
                            <span>{locale === 'en' ? param.labelEn : param.labelZh}</span>
                            <span className="econ-param-value">
                              {value} {locale === 'en' ? param.unitEn : param.unitZh}
                            </span>
                          </label>
                          <div className="pair">
                            <input
                              type="range"
                              id={`econ-${selected.id}-${param.key}`}
                              min={param.min}
                              max={param.max}
                              step={param.step}
                              value={value}
                              onChange={(event) => setParam(param.key, Number(event.target.value))}
                            />
                            <input
                              type="number"
                              aria-label={`${locale === 'en' ? param.labelEn : param.labelZh} ${t('数值')}`}
                              value={value}
                              min={param.min}
                              max={param.max}
                              step={param.step}
                              onChange={(event) => setParam(param.key, Number(event.target.value))}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {config.scenarios ? (
                    <div className="econ-scenarios">
                      <span>{t('底稿场景：')}</span>
                      {config.scenarios.map((scenario) => (
                        <button
                          key={scenario.id}
                          className="ghost-btn small"
                          onClick={() => applyScenario(scenario.patch)}
                          data-testid={`econ-scenario-${scenario.id}`}
                        >
                          {locale === 'en' ? scenario.labelEn : scenario.labelZh}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  <div className={`econ-results ${output.status !== 'ok' ? 'has-flag' : ''}`}>
                    {config.results.map((result) => (
                      <div className="econ-result" key={result.key} data-testid={`econ-out-${result.key}`}>
                        <div className="econ-result-label">{locale === 'en' ? result.labelEn : result.labelZh}</div>
                        <div className="econ-result-value">{formatEcon(output.results[result.key] ?? null, result.format, locale)}</div>
                        <div className="econ-result-unit">
                          {output.results[result.key] === null ? '' : locale === 'en' ? result.unitEn : result.unitZh}
                        </div>
                      </div>
                    ))}
                  </div>

                  {output.status !== 'ok' ? (
                    <p className="econ-warning" data-testid="econ-status">
                      {output.status === 'undefined'
                        ? t('结果无定义：分母为 0 或缺少可计算的口径，不能当成 0。')
                        : output.status === 'infeasible'
                          ? t('在当前参数下不可行（例如无法通过增加销量覆盖固定投入）。')
                          : t('输入不合法：请检查负数、比例范围或必填参数。')}
                    </p>
                  ) : null}
                  {output.flags?.length ? (
                    <p className="econ-note">{output.flags.map((flag) => flagLabel(flag, locale)).join('；')}</p>
                  ) : null}

                  {output.series?.length ? (
                    <EconChart
                      type={config.chart}
                      title={locale === 'en' ? config.chartTitleEn : config.chartTitleZh}
                      series={output.series}
                      locale={locale}
                      labels={chartLabels}
                    />
                  ) : null}

                  <div className="econ-actions">
                    <button className="ghost-btn small" onClick={reset} data-testid="econ-reset">
                      {t('恢复默认参数')}
                    </button>
                    <button className="ghost-btn small" onClick={() => output && onAskCopilot?.({ modelId: selected.id, values: currentValues, output })} data-testid="econ-ask-copilot">
                      {t('问 Copilot 解释当前模型')}
                    </button>
                  </div>
                </>
              ) : (
                <div className="econ-static">
                  <p className="econ-question">{t('这是静态经济档案：提供公式、演示案例与边界，不提供可调参数。')}</p>
                </div>
              )}

              <div className="econ-section">
                <h4>{t('计算口径与公式')}</h4>
                <pre className="econ-formula">{selected.formula}</pre>
              </div>
              <div className="econ-section">
                <h4>{t('底稿演示（H）')}</h4>
                <p>{selected.demo}</p>
              </div>
              <div className="econ-section">
                <h4>{t('适用条件与失效边界')}</h4>
                <p>{selected.boundaries}</p>
                <p className="econ-note">{t('推荐表达：{value}', { value: selected.visualization })}</p>
              </div>

              {relatedModels.length > 0 ? (
                <div className="econ-section">
                  <h4>{t('关联经济模型')}</h4>
                  <div className="econ-chips">
                    {relatedModels.map((model) => (
                      <button
                        key={model.id}
                        className="econ-chip"
                        onClick={() => {
                          setSelectedId(model.id)
                          setPathId(null)
                        }}
                        data-testid={`econ-related-${model.id}`}
                      >
                        {model.id} {model.name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {relatedEntities.length > 0 ? (
                <div className="econ-section">
                  <h4>{t('相关产业节点')}</h4>
                  <div className="econ-chips">
                    {relatedEntities.map((entity) => (
                      <button
                        key={entity.id}
                        className="econ-chip"
                        onClick={() => onOpenEntity?.(entity.id)}
                        data-testid={`econ-entity-${entity.id}`}
                      >
                        {entity.name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="econ-section">
                <h4>{t('来源')}</h4>
                {sources.length > 0 ? (
                  <ul className="econ-sources">
                    {sources.map((source) => (
                      <li key={source.id}>
                        <span className="econ-id">{source.id}</span>
                        <a href={source.url} target="_blank" rel="noreferrer noopener">
                          {source.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="econ-note">{t('该模型为机制推导（M），底稿未引用外部来源。')}</p>
                )}
                <p className="econ-note">
                  {t('理论/机制依据：{value}', { value: selected.theory })}
                </p>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
