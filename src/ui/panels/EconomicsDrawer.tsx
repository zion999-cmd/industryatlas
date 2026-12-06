import { useMemo, useState } from 'react'
import type { AtlasIndex } from '../../core/atlas'
import { defaultValues, formatValue, runCalculator } from '../../core/economics'
import { type CalculatorDef } from '../../core/types'
import { useTr, certaintyLabel } from '../../i18n/ui'
import { useLocale } from '../../i18n/locale'

interface Props {
  atlas: AtlasIndex
  onClose: () => void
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

export function EconomicsDrawer({ atlas, onClose }: Props) {
  const t = useTr()
  return (
    <div className="drawer-backdrop" onClick={onClose} data-testid="economics-drawer">
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <h3>{t('经济模型 · 用假设参数自己算一遍')}</h3>
          <button className="ghost-btn" onClick={onClose} data-testid="close-economics">
            {t('关闭')}
          </button>
        </div>
        <div className="drawer-body">
          <p className="notice">
            {t('所有数字都是可替换的假设参数，用于演示量级关系；没有任何行业统计或市场评分。')}
          </p>
          {atlas.domain.calculators.map((calc) => (
            <CalculatorCard key={calc.id} calc={calc} />
          ))}
        </div>
      </div>
    </div>
  )
}
