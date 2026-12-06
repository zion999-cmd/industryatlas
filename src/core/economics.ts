import type { CalculatorDef } from './types'

export function formatValue(value: number, format?: string): string {
  if (!Number.isFinite(value)) return '—'
  switch (format) {
    case 'money':
      return `¥${value.toLocaleString('zh-CN', { maximumFractionDigits: Math.abs(value) < 10 ? 2 : 0 })}`
    case 'percent':
      return `${value.toFixed(1)}%`
    case 'ratio':
      return `${value.toFixed(2)}×`
    case 'number':
      return value.toLocaleString('zh-CN', { maximumFractionDigits: 0 })
    default:
      return value.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
  }
}

export function runCalculator(
  calc: CalculatorDef,
  values: Record<string, number>,
): Record<string, number> {
  const safe: Record<string, number> = {}
  calc.params.forEach((p) => {
    const raw = values[p.key]
    safe[p.key] = Number.isFinite(raw) ? raw : p.defaultValue
  })
  return calc.compute(safe)
}

export function defaultValues(calc: CalculatorDef): Record<string, number> {
  const values: Record<string, number> = {}
  calc.params.forEach((p) => (values[p.key] = p.defaultValue))
  return values
}
