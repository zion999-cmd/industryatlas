/**
 * Atlas Core types — domain-agnostic.
 *
 * L0..L4 are short-drama domain classifications supplied by the domain data
 * (see `src/domain/data/levels.ts`). Core code must never branch on literal
 * level ids: it only reads `levelOrder`, `levelLabel` and the like from the
 * domain meta.
 */

export type LevelId = string
export type ClusterId = string
export type ViewId = string
export type PathId = string
export type EntityId = string

/** How trustworthy a piece of knowledge is. Never present an assumption as fact. */
export type Certainty =
  | 'fact' // 公开可核实的事实（法规、平台公开规则等）
  | 'common_usage' // 行业里普遍如此，但无统一统计口径
  | 'assumption' // 本产品使用的假设，仅用于演示
  | 'case_parameter' // 案例参数，数字可替换
  | 'unverified' // 待确认，尚无可靠来源

export const CERTAINTY_LABEL: Record<Certainty, string> = {
  fact: '可核实事实',
  common_usage: '行业通行做法',
  assumption: '演示假设',
  case_parameter: '案例参数',
  unverified: '待确认',
}

/** Entity kinds are data, not schema: the domain supplies the list and its icons. */
export type EntityType = string

/** 商品证据等级（P0002）：S 公开来源 / R 报道或第三方索引 / M 机制 / H 演示假设 / U 未知 */
export type EvidenceGrade = 'S' | 'R' | 'M' | 'H' | 'U'

export const EVIDENCE_GRADE_LABEL: Record<EvidenceGrade, string> = {
  S: 'S 公开来源观察',
  R: 'R 报道或第三方索引',
  M: 'M 通用机制',
  H: 'H 演示假设',
  U: 'U 未知/待核实',
}

export interface Profile {
  /** 是什么 */
  what?: string
  /** 为什么存在 */
  why?: string
  /** 谁在生产 / 提供 */
  whoProduces?: string
  /** 谁在使用 */
  whoUses?: string
  /** 谁在付费，为什么付 */
  whoPays?: string
  /** 输入 */
  inputs?: string[]
  /** 输出 */
  outputs?: string[]
  /** 上游 */
  upstream?: string
  /** 下游 */
  downstream?: string
  /** 如何收费 */
  pricing?: string
  /** 收益与成本 */
  economics?: string
  /** 商业模式要点 */
  businessModel?: string
  /** 风险 */
  risks?: string[]
  /** 关联概念（实体 id） */
  relatedConcepts?: EntityId[]
  /** 典型案例（实体 id） */
  cases?: EntityId[]
  /** 经营链路解剖，见 BusinessChain */
  chain?: BusinessChain
  /** 商品的市场证据（存在性、样本与来源），不代表效果或盈利已被验证 */
  marketEvidence?: {
    grade: EvidenceGrade
    sampleIds?: string[]
    sourceIds?: string[]
    /** 这些证据不能推出什么 */
    cannotConclude?: string
  }
}

export type ChainStageId =
  | 'upstream'
  | 'offering'
  | 'acquisition'
  | 'customer'
  | 'revenue'
  | 'cost'
  | 'retention'

export interface ChainStage {
  stage: ChainStageId
  /** 该阶段在地图上对应的节点 */
  nodeIds: EntityId[]
  /** 一句话说明这一段发生了什么 */
  note: string
}

export interface BusinessChain {
  stages: ChainStage[]
  /** 这条链路里可能缺失的环节 */
  gaps?: string[]
  /** 能力延伸方向 */
  extensions?: string[]
  certainty: Certainty
}

export interface Entity {
  id: EntityId
  name: string
  en: string
  type: EntityType
  /** 栈内层级；跨层主体/概念可以没有层级 */
  levelId?: LevelId
  /** 地图分组 */
  clusterId: ClusterId
  /** 通俗解释：给完全不懂的人 */
  plain: string
  /** 专业解释：给出行业里的准确说法与边界 */
  pro: string
  profile?: Profile
  certainty: Certainty
  /** 来源或来源状态说明 */
  source?: string
  /** 首屏降噪时仍然显示的骨架节点 */
  anchor?: boolean
  /** 生产流程中的顺序（仅 pipeline 类视图使用） */
  flowOrder?: number
  /** 观察视角成员资格（不填则按 cluster/level 推导） */
  viewIds?: ViewId[]
  tags?: string[]
}

export type RelationKind = string

export interface Relation {
  id?: string
  from: EntityId
  to: EntityId
  kind: RelationKind
  /** false = 无方向（互相作用），默认 true */
  directed?: boolean
  /** 通俗关系说明：两个节点之间到底发生了什么 */
  plain: string
  /** 适用场景，例如“资金流视角”“投流模式” */
  scene?: string
  certainty: Certainty
  /** 1 主干关系（首屏可见），2 一般关系，3 细节关系 */
  weight?: 1 | 2 | 3
}

export interface LevelMeta {
  id: LevelId
  label: string
  en: string
  order: number
  /** 这一层在产业里干什么 */
  summary: string
}

export interface ClusterMeta {
  id: ClusterId
  label: string
  en: string
  summary: string
  /** 地图上的强调色 */
  color: string
}

export interface EntityTypeMeta {
  id: EntityType
  label: string
  /** 单字/双字标记，用于节点角标 */
  glyph: string
  /** 档案里优先展示的字段 */
  dossierFields: (keyof Profile)[]
}

export type RelationKindMeta = {
  id: RelationKind
  label: string
  /** 箭头颜色 */
  color: string
  /** 视觉线型 */
  dashed?: boolean
  /** 说人话的句式，例如 “{from} 把内容卖给 {to}” */
  sentence: string
}

export interface RelationKindGroupMeta {
  id: string
  label: string
  kinds: RelationKindMeta[]
}

export type ViewLayout = 'stack' | 'pipeline' | 'columns' | 'radial'

export interface ViewColumn {
  title: string
  hint?: string
  nodeIds: EntityId[]
}

export interface ViewDef {
  id: ViewId
  name: string
  en: string
  /** 小白会问的问题 */
  question: string
  /** 切换视角时的一句话导航 */
  hint: string
  layout: ViewLayout
  /** 显式节点集合；为空则用 filter 推导 */
  nodeIds?: EntityId[]
  filter?: {
    levelIds?: LevelId[]
    clusterIds?: ClusterId[]
    types?: EntityType[]
    tags?: string[]
  }
  /** 该视角重点呈现的关系类型 */
  relationKinds: RelationKind[]
  /** 主线关系（着色） */
  primaryKinds?: RelationKind[]
  columns?: ViewColumn[]
  /** 视角的读图说明 */
  readingGuide: string[]
}

export interface PathStep {
  nodeId: EntityId
  /** 这一步要回答的问题 */
  question: string
  /** 这一步的答案要点 */
  insight: string
}

export interface GuidedPath {
  id: PathId
  title: string
  /** 一句话承诺：走完这条路径会明白什么 */
  promise: string
  /** 打开这条路径时切换到哪个观察视角 */
  viewId?: ViewId
  steps: PathStep[]
  certainty: Certainty
}

export interface CalculatorParam {
  key: string
  label: string
  unit?: string
  defaultValue: number
  min?: number
  max?: number
  step?: number
  hint?: string
}

export interface CalculatorOutput {
  key: string
  label: string
  unit?: string
  /** 展示格式：money / percent / number / shots */
  format?: 'money' | 'percent' | 'percent2' | 'number' | 'ratio' | 'shots' | 'breakeven'
  hint?: string
}

export interface CalculatorDef {
  id: string
  name: string
  /** 这个计算器回答什么问题 */
  question: string
  params: CalculatorParam[]
  outputs: CalculatorOutput[]
  compute: (values: Record<string, number>) => Record<string, number>
  /** 读结果时的提醒 */
  notes: string[]
  certainty: Certainty
}

export interface DomainMeta {
  id: string
  name: string
  en: string
  tagline: string
  levels: LevelMeta[]
  clusters: ClusterMeta[]
  entityTypes: EntityTypeMeta[]
  relationGroups: RelationKindGroupMeta[]
}

/** 概念辨析：把容易混用的相近概念放在一起解释，而不是合并成一个节点。 */
export interface ContrastItem {
  /** 概念名（未建实体时也能展示） */
  label: string
  /** 对应实体（可选，用于跳转） */
  entityId?: EntityId
  /** 与同组其他概念的关键区别 */
  distinction: string
}

export interface Contrast {
  id: string
  title: string
  /** 这组辨析要回答的问题 */
  question: string
  items: ContrastItem[]
  /** 一句话总结差异 */
  summary?: string
  certainty: Certainty
}

export interface ProductFamily {
  id: string
  label: string
  en: string
  summary: string
}

/** P0002：商品图谱条目（P01–P64），一条商品可以映射到一个或多个实体 */
export interface ProductCatalogEntry {
  id: string
  name: string
  familyId: string
  entityIds: EntityId[]
  grade: EvidenceGrade
  sampleIds?: string[]
  sourceIds?: string[]
  /** 实际交易标的（与实体档案互补，避免所有商品套同一模板） */
  offering: string
  /** 证据范围：technology=上游技术存在；market=同类商品/服务存在；business=经营行为被报道 */
  evidenceScope?: 'technology' | 'market' | 'business'
  note?: string
}

/** P0002：公开市场观察样本（OBS-01–OBS-24） */
export interface MarketSample {
  id: string
  channel: string
  grade: EvidenceGrade
  observed: string
  supports: string
  unknown: string
  sourceIds: string[]
}

/** P0002：公开来源登记（S01–S26） */
export interface SourceEntry {
  id: string
  name: string
  kind: string
  url: string
}

/** P0002：演示性经济模型（H01–H07），全部为假设，不是市场报价 */
export interface EconomicModelDef {
  id: string
  name: string
  en: string
  question: string
  theory: string
  levels: LevelId[]
  formula: string
  demo: string
  boundaries: string
  visualization: string
  related: string[]
  entities: EntityId[]
  sources: string[]
  theoryEvidence: 'T' | 'M'
  demoEvidence: 'H'
  interactive: boolean
}

export interface EconomicPath {
  id: string
  name: string
  en: string
  question: string
  modelIds: string[]
}

export interface EconomicModel {
  id: string
  title: string
  question: string
  params: { label: string; value: number; unit: string }[]
  formula: string
  results: { label: string; value: number; unit: string }[]
  constraints: string[]
  entityId?: EntityId
}

export interface Domain {
  meta: DomainMeta
  entities: Entity[]
  relations: Relation[]
  views: ViewDef[]
  paths: GuidedPath[]
  calculators: CalculatorDef[]
  contrasts: Contrast[]
  productFamilies: ProductFamily[]
  productCatalog: ProductCatalogEntry[]
  marketSamples: MarketSample[]
  sources: SourceEntry[]
  economicModels: EconomicModel[]
  economicModelDefs: EconomicModelDef[]
  economicPaths: EconomicPath[]
  economicSources: SourceEntry[]
}
