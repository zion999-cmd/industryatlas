import { describe, expect, it } from 'vitest'
import { clampPanelWidth, DEFAULT_PANEL_WIDTH, MIN_PANEL_WIDTH } from '../../src/ui/lib/panelWidth'

describe('右侧面板宽度约束', () => {
  it('默认宽度保持不变', () => {
    expect(DEFAULT_PANEL_WIDTH).toBe(396)
    expect(clampPanelWidth(396, 1600)).toBe(396)
  })

  it('不小于 280px', () => {
    expect(clampPanelWidth(120, 1600)).toBe(MIN_PANEL_WIDTH)
    expect(clampPanelWidth(0, 1600)).toBe(MIN_PANEL_WIDTH)
    expect(clampPanelWidth(Number.NaN, 1600)).toBe(DEFAULT_PANEL_WIDTH)
  })

  it('不超过工作区 60%', () => {
    expect(clampPanelWidth(2000, 1600)).toBe(960)
  })

  it('为中央地图保留至少 320px', () => {
    // 1000 - 236(rail) - 6(splitter) - 320(map) = 438
    expect(clampPanelWidth(2000, 1000)).toBe(438)
    // 900 - 562 = 338
    expect(clampPanelWidth(2000, 900)).toBe(338)
  })

  it('窗口过窄时优先保证面板最小宽度', () => {
    expect(clampPanelWidth(2000, 800)).toBe(MIN_PANEL_WIDTH)
  })
})
