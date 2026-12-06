import { CERTAINTY_LABEL, EVIDENCE_GRADE_LABEL, type Certainty, type EvidenceGrade } from '../core/types'
import { useLocale, type Locale } from './locale'

/**
 * 固定 UI 文案：中文原文即 key，英文值集中在 UI_EN。
 * 未收录的中文会在校验测试中失败，不会静默回退。
 */
import UI_EN from './generated/ui-en.json'

const EN = UI_EN as Record<string, string>

export function translate(locale: Locale, zh: string, params?: Record<string, string | number>): string {
  const template = locale === 'en' ? EN[zh] ?? zh : zh
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (_, key) => String(params[key] ?? `{${key}}`))
}

export function useT(locale: Locale) {
  return (zh: string, params?: Record<string, string | number>) => translate(locale, zh, params)
}

const CERTAINTY_EN: Record<Certainty, string> = {
  fact: 'Verified fact',
  common_usage: 'Common industry practice',
  assumption: 'Demonstration assumption',
  case_parameter: 'Case parameter',
  unverified: 'Unverified',
}

const EVIDENCE_EN: Record<EvidenceGrade, string> = {
  S: 'S · public source',
  R: 'R · reported / third-party index',
  M: 'M · mechanism',
  H: 'H · demonstration hypothesis',
  U: 'U · unknown',
}

export function certaintyLabel(value: Certainty, locale: Locale): string {
  return locale === 'en' ? CERTAINTY_EN[value] ?? value : CERTAINTY_LABEL[value]
}

export function evidenceLabel(value: EvidenceGrade, locale: Locale): string {
  return locale === 'en' ? EVIDENCE_EN[value] ?? value : EVIDENCE_GRADE_LABEL[value]
}

/** React 组件里最常用的入口：自动跟随当前语言。 */
export function useTr() {
  const [locale] = useLocale()
  return (zh: string, params?: Record<string, string | number>) => translate(locale, zh, params)
}
