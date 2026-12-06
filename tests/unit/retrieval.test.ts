import { describe, expect, it } from 'vitest'
import domain from '../../src/domain'
import { buildAtlasIndex, pickViewForNode, viewContains, viewsContaining } from '../../src/core/atlas'
import { buildSystemPrompt } from '../../src/core/copilot'
import { buildKnowledgeBrief, retrieveEntities } from '../../src/core/retrieval'
import { initialState } from '../../src/core/state'

const atlas = buildAtlasIndex(domain)
const noSelection = initialState('structure')

describe('本地知识检索', () => {
  it('没有选中节点时，问题也能命中相关实体', () => {
    const hits = retrieveEntities(atlas, '9.9 元工具包怎么赚钱？', [], 8)
    const ids = hits.map((h) => h.entity.id)
    expect(ids).toContain('case-99-funnel')
    expect(ids).toContain('prompt-template-pack')
    expect(ids.length).toBeGreaterThanOrEqual(4)
  })

  it('免费观众与工具商问题分别命中不同主体', () => {
    const free = retrieveEntities(atlas, '免费观众为什么有商业价值？', [], 6).map((h) => h.entity.id)
    expect(free).toContain('free-audience')

    const tool = retrieveEntities(atlas, '工具商的盈利模式是什么？', [], 6).map((h) => h.entity.id)
    expect(tool).toContain('tool-vendor')
  })

  it('知识简报包含档案字段、经营链路、关系说明与事实性质', () => {
    const brief = buildKnowledgeBrief(atlas, noSelection, '9.9 元工具包怎么赚钱？')
    expect(brief.text).toContain('提示词工具包')
    expect(brief.text).toContain('如何收费')
    expect(brief.text).toContain('经营链路')
    expect(brief.text).toContain('案例参数')
    expect(brief.text).toContain('关系：')
    expect(brief.text.length).toBeLessThan(12000)
    expect(brief.entityIds.length).toBeGreaterThan(3)
  })
})

describe('Copilot 系统提示（无选中节点）', () => {
  const questions = ['9.9 元工具包怎么赚钱？', '免费观众为什么有商业价值？', '工具商的盈利模式是什么？']

  for (const question of questions) {
    it(`包含与「${question}」相关的详细知识而非只有节点名`, () => {
      const prompt = buildSystemPrompt(atlas, noSelection, question)
      expect(prompt).toContain('【知识简报】')
      expect(prompt).toContain('通俗：')
      expect(prompt).toContain('专业：')
      expect(prompt).toMatch(/档案：/)
      expect(prompt).toMatch(/事实性质：/)
      // 目录只是压缩后的 id=名称，真正的内容来自简报
      expect(prompt.length).toBeGreaterThan(6000)
      expect(prompt.length).toBeLessThan(20000)
    })
  }

  it('9.9 问题会带上漏斗链路与假设说明', () => {
    const prompt = buildSystemPrompt(atlas, noSelection, '9.9 元工具包怎么赚钱？')
    expect(prompt).toContain('9.9 元工具包的后端链路')
    expect(prompt).toContain('演示假设')
    expect(prompt).toContain('不得当成真实行业数据')
  })

  it('免费观众问题会带上注意力交换与「不等于净利润」的边界', () => {
    const prompt = buildSystemPrompt(atlas, noSelection, '免费观众为什么有商业价值？')
    expect(prompt).toContain('免费观众')
    expect(prompt).toContain('注意力')
    expect(prompt).toContain('不等于每位观众都贡献净利润')
  })
})

describe('视角定位', () => {
  it('每个实体都能找到至少一个可定位视角', () => {
    for (const entity of domain.entities) {
      expect(viewsContaining(atlas, entity.id).length, entity.id).toBeGreaterThan(0)
    }
  })

  it('pickViewForNode 优先返回覆盖该节点的最聚焦视角', () => {
    const viewId = pickViewForNode(atlas, 'free-audience', 'structure')
    expect(viewId).not.toBeNull()
    expect(viewContains(atlas, viewId!, 'free-audience')).toBe(true)

    const outside = pickViewForNode(atlas, 'case-free-audience-value', 'structure')
    expect(outside).not.toBeNull()
    expect(viewContains(atlas, outside!, 'case-free-audience-value')).toBe(true)
  })

  it('节点在当前视角时不做切换', () => {
    expect(pickViewForNode(atlas, 'video-gen', 'structure')).toBe('structure')
  })
})
