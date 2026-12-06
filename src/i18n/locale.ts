import { useSyncExternalStore } from 'react'

export type Locale = 'zh-CN' | 'en'
const STORAGE_KEY = 'industry-atlas.locale'
const listeners = new Set<() => void>()

function detect(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'zh-CN') return saved
  } catch {
    /* ignore */
  }
  return 'zh-CN'
}

let current: Locale = typeof window === 'undefined' ? 'zh-CN' : detect()

export function getLocale(): Locale {
  return current
}

export function setLocale(locale: Locale): void {
  if (locale === current) return
  current = locale
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    /* ignore */
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** 语言切换只改变表达，不触碰任何业务状态。 */
export function useLocale(): [Locale, (locale: Locale) => void] {
  const locale = useSyncExternalStore(subscribe, getLocale, () => 'zh-CN' as Locale)
  return [locale, setLocale]
}
