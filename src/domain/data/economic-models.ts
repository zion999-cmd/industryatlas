import type { EconomicModelDef, EconomicPath, SourceEntry } from '../../core/types'
import data from './economic-models.data.json'

export const economicModelDefs = data.models as EconomicModelDef[]
export const economicSources = data.sources as SourceEntry[]

/**
 * 底稿第 06 节的 7 条经济认知路径。
 * 只引用 EM 编号，不复制模型数据；与既有产业认知路径并存。
 */
export const economicPaths: EconomicPath[] = [
  {
    id: 'econ-one-to-global',
    name: '从一单到全局利润',
    en: 'From One Sale to Company Profit',
    question: '一单的贡献如何变成整家公司的经营结果？',
    modelIds: ['EM01', 'EM02', 'EM03', 'EM04', 'EM26'],
  },
  {
    id: 'econ-customer-value',
    name: '从客户到长期贡献',
    en: 'From Customer to Lifetime Value',
    question: '获客投入能不能被客户长期贡献收回？',
    modelIds: ['EM10', 'EM12', 'EM11', 'EM13', 'EM35'],
  },
  {
    id: 'econ-compute-to-film',
    name: '从算力到成片',
    en: 'From Compute to Finished Film',
    question: '算力、模型与制作如何决定成片成本？',
    modelIds: ['EM29', 'EM30', 'EM33', 'EM34', 'EM38', 'EM39', 'EM49'],
  },
  {
    id: 'econ-audience-revenue',
    name: '从观众到内容方收入',
    en: 'From Audience to Content Revenue',
    question: '观众的钱如何经过投流、广告与分账变成内容方收入？',
    modelIds: ['EM42', 'EM43', 'EM44', 'EM45', 'EM47', 'EM49'],
  },
  {
    id: 'econ-profit-but-cash',
    name: '盈利却缺钱',
    en: 'Profitable but Short of Cash',
    question: '账面有利润，为什么现金会断？',
    modelIds: ['EM02', 'EM14', 'EM15', 'EM46', 'EM50'],
  },
  {
    id: 'econ-local-to-global',
    name: '从局部最优到全局',
    en: 'From Local Optimum to System Output',
    question: '优化一个环节，什么时候会改善全局？',
    modelIds: ['EM18', 'EM19', 'EM21', 'EM37', 'EM49'],
  },
  {
    id: 'econ-invest-risk',
    name: '投入与风险',
    en: 'Investment and Risk',
    question: '如何比较投入、回报与最坏情况？',
    modelIds: ['EM08', 'EM16', 'EM17', 'EM27', 'EM28', 'EM48'],
  },
]
