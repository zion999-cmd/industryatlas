export const DEFAULT_PANEL_WIDTH = 396
export const MIN_PANEL_WIDTH = 280
export const MAP_MIN_WIDTH = 320
export const RAIL_WIDTH = 236
export const RESIZER_WIDTH = 6
export const PANEL_WIDTH_KEY = 'industry-atlas.right-panel-width'

/**
 * 约束右侧面板宽度：
 * - 不小于 280px；
 * - 不超过工作区的 60%；
 * - 中央地图至少保留 MAP_MIN_WIDTH（窗口过窄时以 280 为优先，不挤坏面板）。
 */
export function clampPanelWidth(width: number, workbenchWidth: number): number {
  const safe = Number.isFinite(width) ? width : DEFAULT_PANEL_WIDTH
  const available = Number.isFinite(workbenchWidth) && workbenchWidth > 0 ? workbenchWidth : DEFAULT_PANEL_WIDTH * 2
  const maxByShare = available * 0.6
  const maxByMap = available - RAIL_WIDTH - RESIZER_WIDTH - MAP_MIN_WIDTH
  const max = Math.max(MIN_PANEL_WIDTH, Math.min(maxByShare, maxByMap))
  return Math.round(Math.min(Math.max(safe, MIN_PANEL_WIDTH), max))
}

export function readPanelWidth(): number {
  if (typeof window === 'undefined') return DEFAULT_PANEL_WIDTH
  try {
    const raw = window.localStorage.getItem(PANEL_WIDTH_KEY)
    if (!raw) return DEFAULT_PANEL_WIDTH
    const value = Number(raw)
    return Number.isFinite(value) ? clampPanelWidth(value, window.innerWidth) : DEFAULT_PANEL_WIDTH
  } catch {
    return DEFAULT_PANEL_WIDTH
  }
}

export function writePanelWidth(width: number): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(PANEL_WIDTH_KEY, String(Math.round(width)))
  } catch {
    // 隐私模式/配额不足时静默失败，不影响当前会话
  }
}
