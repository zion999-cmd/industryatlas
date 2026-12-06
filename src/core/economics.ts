import type { CalculatorDef } from './types'
import type { Locale } from '../i18n/locale'
import { translate } from '../i18n/ui'

export function formatValue(value: number, format?: string, locale: Locale = 'zh-CN'): string {
  const tag = locale === 'en' ? 'en-US' : 'zh-CN'
  switch (format) {
    case 'breakeven':
      // 单位贡献不为正时，销量再大也覆盖不了固定投入
      return Number.isFinite(value)
        ? Math.ceil(value).toLocaleString(tag)
        : translate(locale, '无法通过增加销量实现')
    case 'percent':
    case 'percent2': {
      const digits = format === 'percent2' ? 2 : 1
      if (!Number.isFinite(value)) return translate(locale, '不可实现（分母为 0）')
      if (value > 100) {
        return locale === 'en'
          ? `${value.toFixed(digits)}% (${translate(locale, '超过 100%，不可实现')})`
          : `${value.toFixed(digits)}%（${translate(locale, '超过 100%，不可实现')}）`
      }
      return `${value.toFixed(digits)}%`
    }
    default:
      break
  }
  if (!Number.isFinite(value)) return '—'
  switch (format) {
    case 'money': {
      const digits = Math.abs(value) < 100 ? 2 : 0
      const abs = Math.abs(value).toLocaleString(tag, { maximumFractionDigits: digits })
      return value < 0 ? `-¥${abs}` : `¥${abs}`
    }
    case 'ratio':
      return `${value.toFixed(2)}×`
    case 'number':
      return value.toLocaleString(tag, { maximumFractionDigits: 0 })
    default:
      return value.toLocaleString(tag, { maximumFractionDigits: 2 })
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
