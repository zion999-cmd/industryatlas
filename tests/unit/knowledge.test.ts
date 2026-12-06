import { describe, expect, it } from 'vitest'
import shortDramaDomain from '../../src/domain'
import { buildAtlasIndex, viewNodeIds, viewRelations } from '../../src/core/atlas'
import { validateDomain } from '../../src/core/validate'

const atlas = buildAtlasIndex(shortDramaDomain)

describe('知识数据完整性', () => {
  it('没有结构错误', () => {
    const errors = validateDomain(shortDramaDomain, atlas).filter((i) => i.level === 'error')
    if (errors.length > 0) {
      console.error(errors.map((e) => `[${e.code}] ${e.message}`).join('\n'))
    }
    expect(errors).toEqual([])
  })

  it('覆盖十一项认知维度所需的实体规模', () => {
    expect(shortDramaDomain.entities.length).toBeGreaterThan(360)
    expect(shortDramaDomain.relations.length).toBeGreaterThan(500)
    expect(shortDramaDomain.views.length).toBe(13)
    expect(shortDramaDomain.paths.length).toBe(7)
    expect(shortDramaDomain.calculators.length).toBe(5)
  })

  it('每个层级都有实体，且默认视角都有节点与关系', () => {
    for (const level of shortDramaDomain.meta.levels) {
      const count = shortDramaDomain.entities.filter((e) => e.levelId === level.id).length
      expect(count, `层级 ${level.id}`).toBeGreaterThan(0)
    }
    for (const view of shortDramaDomain.views) {
      const nodes = viewNodeIds(atlas, view)
      expect(nodes.length, `视角 ${view.id} 节点数`).toBeGreaterThan(3)
      const rels = viewRelations(atlas, view, nodes)
      expect(rels.length, `视角 ${view.id} 关系数`).toBeGreaterThan(0)
    }
  })

  it('所有知识文本都不是占位内容', () => {
    for (const e of shortDramaDomain.entities) {
      expect(e.plain.length).toBeGreaterThan(11)
      expect(e.pro.length).toBeGreaterThan(19)
    }
  })

  it('案例与技术性内容明确标注事实性质', () => {
    const cases = shortDramaDomain.entities.filter((e) => e.type === 'case')
    expect(cases.length).toBeGreaterThanOrEqual(6)
    for (const c of cases) {
      expect(['assumption', 'case_parameter', 'unverified']).toContain(c.certainty)
    }
  })

  it('概念辨析覆盖相近概念且引用合法', () => {
    expect(shortDramaDomain.contrasts.length).toBeGreaterThanOrEqual(25)
    for (const contrast of shortDramaDomain.contrasts) {
      expect(contrast.items.length, contrast.id).toBeGreaterThanOrEqual(2)
      for (const item of contrast.items) {
        expect(item.distinction.length, `${contrast.id}/${item.label}`).toBeGreaterThan(4)
        if (item.entityId) expect(atlas.entityById.has(item.entityId), `${contrast.id}/${item.entityId}`).toBe(true)
      }
    }
  })

  it('每个关系统型至少被使用一次', () => {
    for (const group of shortDramaDomain.meta.relationGroups) {
      for (const kind of group.kinds) {
        const used = shortDramaDomain.relations.some((r) => r.kind === kind.id)
        expect(used, `关系统型 ${kind.id}`).toBe(true)
      }
    }
  })
})
