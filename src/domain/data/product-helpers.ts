import type { Entity } from '../../core/types'

export interface ProductSeed {
  id: string
  name: string
  en: string
  /** 实际交易标的：一句说清买的是什么 */
  offering: string
  plain: string
  pro: string
  producers?: string
  users?: string
  payers?: string
  pricing?: string
  economics?: string
  businessModel?: string
  risks?: string[]
  related?: string[]
  tags?: string[]
  levelId?: string
  anchor?: boolean
  certainty?: Entity['certainty']
  source?: string
}

/**
 * P0002 商品实体统一构造。
 * 每个商品都写清「实际交易标的」，避免所有商品套同一模板。
 */
export const productEntity = (seed: ProductSeed): Entity => ({
  id: seed.id,
  name: seed.name,
  en: seed.en,
  type: 'product',
  levelId: seed.levelId,
  clusterId: 'merchandise',
  anchor: seed.anchor,
  certainty: seed.certainty ?? 'common_usage',
  source:
    seed.source ??
    '商品图谱 P0002 · 证据等级 M（机制性商品类型，存在性需按 OBS/S 编号核实，效果与盈利未验证）',
  tags: seed.tags,
  plain: seed.plain,
  pro: seed.pro,
  profile: {
    what: `实际交易标的：${seed.offering}`,
    why: seed.pro,
    whoProduces: seed.producers,
    whoUses: seed.users,
    whoPays: seed.payers,
    pricing: seed.pricing,
    economics: seed.economics,
    businessModel: seed.businessModel,
    risks: seed.risks,
    relatedConcepts: seed.related,
  },
})
