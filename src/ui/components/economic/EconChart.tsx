import type { EconSeries } from '../../../core/economic-models'

interface Props {
  type: 'line' | 'cash' | 'bar' | 'sensitivity'
  title: string
  series: EconSeries[]
  locale: 'zh-CN' | 'en'
  labels?: string[]
}

const W = 560
const H = 230
const PAD = { left: 52, right: 16, top: 18, bottom: 30 }

function bounds(series: EconSeries[], includeZero: boolean) {
  const xs = series.flatMap((s) => s.points.map((p) => p.x))
  const ys = series.flatMap((s) => s.points.map((p) => p.y))
  let minY = Math.min(...ys, includeZero ? 0 : Number.POSITIVE_INFINITY)
  let maxY = Math.max(...ys, includeZero ? 0 : Number.NEGATIVE_INFINITY)
  if (minY === maxY) {
    minY -= 1
    maxY += 1
  }
  const span = maxY - minY
  minY -= span * 0.08
  maxY += span * 0.08
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY,
    maxY,
  }
}

function LineChart({ series, locale, includeZero }: { series: EconSeries[]; locale: 'zh-CN' | 'en'; includeZero?: boolean }) {
  const { minX, maxX, minY, maxY } = bounds(series, Boolean(includeZero))
  const sx = (x: number) => PAD.left + ((x - minX) / Math.max(maxX - minX, 1e-9)) * (W - PAD.left - PAD.right)
  const sy = (y: number) => H - PAD.bottom - ((y - minY) / Math.max(maxY - minY, 1e-9)) * (H - PAD.top - PAD.bottom)
  const colors = ['#5eead4', '#fbbf24', '#7dd3fc', '#f472b6']
  const zero = includeZero && minY < 0 && maxY > 0 ? sy(0) : null
  return (
    <svg className="econ-chart-svg" viewBox={`0 0 ${W} ${H}`} role="img">
      <line x1={PAD.left} y1={H - PAD.bottom} x2={W - PAD.right} y2={H - PAD.bottom} stroke="#2b3f52" />
      <line x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={H - PAD.bottom} stroke="#2b3f52" />
      {zero !== null ? <line x1={PAD.left} y1={zero} x2={W - PAD.right} y2={zero} stroke="#4b6478" strokeDasharray="4 4" /> : null}
      <text x={PAD.left - 6} y={PAD.top + 4} textAnchor="end" className="econ-axis">
        {Math.round(maxY).toLocaleString()}
      </text>
      <text x={PAD.left - 6} y={H - PAD.bottom} textAnchor="end" className="econ-axis">
        {Math.round(minY).toLocaleString()}
      </text>
      <text x={W - PAD.right} y={H - PAD.bottom + 18} textAnchor="end" className="econ-axis">
        {Math.round(maxX).toLocaleString()}
      </text>
      {series.map((s, i) => (
        <polyline
          key={s.key}
          fill="none"
          stroke={colors[i % colors.length]}
          strokeWidth={2}
          points={s.points.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')}
        />
      ))}
      {zero !== null ? <text x={PAD.left + 4} y={zero - 4} className="econ-axis">0</text> : null}
      <g className="econ-legend">
        {series.map((s, i) => (
          <g key={`l-${s.key}`} transform={`translate(${PAD.left + i * 140}, ${H - 8})`}>
            <rect width="8" height="8" y="-7" fill={colors[i % colors.length]} rx="2" />
            <text x="12" y="0" className="econ-axis">{locale === 'en' ? s.labelEn : s.labelZh}</text>
          </g>
        ))}
      </g>
    </svg>
  )
}

function BarChart({ series, locale, labels }: { series: EconSeries[]; locale: 'zh-CN' | 'en'; labels?: string[] }) {
  const points = series[0]?.points ?? []
  const max = Math.max(...points.map((p) => Math.abs(p.y)), 1)
  const barH = Math.min(26, (H - PAD.top - PAD.bottom) / Math.max(points.length, 1) - 8)
  return (
    <svg className="econ-chart-svg" viewBox={`0 0 ${W} ${H}`} role="img">
      {points.map((point, i) => {
        const y = PAD.top + i * ((H - PAD.top - PAD.bottom) / Math.max(points.length, 1))
        const width = (Math.abs(point.y) / max) * (W - PAD.left - PAD.right - 90)
        return (
          <g key={`${point.x}-${i}`}>
            <text x={PAD.left - 8} y={y + barH / 2 + 4} textAnchor="end" className="econ-axis">
              {labels?.[i] ?? point.x}
            </text>
            <rect x={PAD.left} y={y} width={width} height={barH} rx="4" fill="#5eead4" opacity="0.75" />
            <text x={PAD.left + width + 6} y={y + barH / 2 + 4} className="econ-axis">
              {point.y.toLocaleString()}
            </text>
          </g>
        )
      })}
      <text x={PAD.left} y={H - 6} className="econ-axis">
        {locale === 'en' ? series[0]?.labelEn : series[0]?.labelZh}
      </text>
    </svg>
  )
}

function SensitivityChart({ series, locale, labels }: { series: EconSeries[]; locale: 'zh-CN' | 'en'; labels?: string[] }) {
  const points = series[0]?.points ?? []
  const max = Math.max(...points.map((p) => Math.abs(p.y)), 1)
  const center = W / 2
  const scale = (W / 2 - 60) / max
  const barH = 26
  return (
    <svg className="econ-chart-svg" viewBox={`0 0 ${W} ${H}`} role="img">
      <line x1={center} y1={PAD.top} x2={center} y2={H - PAD.bottom} stroke="#4b6478" />
      {points.map((point, i) => {
        const y = PAD.top + 20 + i * (barH + 24)
        const width = Math.abs(point.y) * scale
        const x = point.y >= 0 ? center : center - width
        return (
          <g key={`${point.x}-${i}`}>
            <text x={center} y={y - 8} textAnchor="middle" className="econ-axis">
              {labels?.[i] ?? point.x}
            </text>
            <rect x={x} y={y} width={width} height={barH} rx="4" fill={point.y >= 0 ? '#5eead4' : '#f87171'} opacity="0.75" />
            <text x={point.y >= 0 ? x + width + 6 : x - 6} y={y + barH / 2 + 4} textAnchor={point.y >= 0 ? 'start' : 'end'} className="econ-axis">
              {point.y.toLocaleString()}
            </text>
          </g>
        )
      })}
      <text x={PAD.left} y={H - 6} className="econ-axis">
        {locale === 'en' ? series[0]?.labelEn : series[0]?.labelZh}
      </text>
    </svg>
  )
}

export function EconChart({ type, title, series, locale, labels }: Props) {
  if (series.length === 0) return null
  return (
    <figure className="econ-chart">
      <figcaption>{title}</figcaption>
      {type === 'bar' ? (
        <BarChart series={series} locale={locale} labels={labels} />
      ) : type === 'sensitivity' ? (
        <SensitivityChart series={series} locale={locale} labels={labels} />
      ) : (
        <LineChart series={series} locale={locale} includeZero={type === 'cash'} />
      )}
    </figure>
  )
}
