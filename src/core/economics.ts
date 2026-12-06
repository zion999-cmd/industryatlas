import type { CalculatorDef } from './types'

export function formatValue(value: number, format?: string): string {
  switch (format) {
    case 'breakeven':
      // 单位贡献不为正时，销量再大也覆盖不了固定投入
      return Number.isFinite(value)
        ? Math.ceil(value).toLocaleString('zh-CN')
        : '无法通过增加销量实现'
    case 'percent':
    case 'percent2': {
      const digits = format === 'percent2' ? 2 : 1
      if (!Number.isFinite(value)) return '不可实现（分母为 0）'
      return value > 100
        ? `${value.toFixed(digits)}%（超过 100%，不可实现）`
        : `${value.toFixed(digits)}%`
    }
    default:
      break
  }
  if (!Number.isFinite(value)) return '—'
  switch (format) {
    case 'money': {
      const digits = Math.abs(value) < 100 ? 2 : 0
      const abs = Math.abs(value).toLocaleString('zh-CN', { maximumFractionDigits: digits })
      return value < 0 ? `-¥${abs}` : `¥${abs}`
    }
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
