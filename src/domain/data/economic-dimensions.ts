export interface EconomicDimension {
  id: string
  nameZh: string
  nameEn: string
  modelIds: string[]
}

/** 八种经济认知维度：每个模型只归入一个主维度，避免复制模型数据。 */
export const economicDimensions: EconomicDimension[] = [
  {
    id: 'cost',
    nameZh: '成本结构',
    nameEn: 'Cost structure',
    modelIds: ['EM01', 'EM05', 'EM06', 'EM22', 'EM23', 'EM39', 'EM41'],
  },
  {
    id: 'unit',
    nameZh: '单位经济',
    nameEn: 'Unit economics',
    modelIds: ['EM02', 'EM03', 'EM04', 'EM07', 'EM08', 'EM26'],
  },
  {
    id: 'customer',
    nameZh: '客户与留存',
    nameEn: 'Customers & retention',
    modelIds: ['EM10', 'EM11', 'EM12', 'EM13', 'EM35', 'EM50'],
  },
  {
    id: 'cash',
    nameZh: '现金与营运',
    nameEn: 'Cash & working capital',
    modelIds: ['EM14', 'EM15', 'EM46'],
  },
  {
    id: 'investment',
    nameZh: '投入与风险',
    nameEn: 'Investment & risk',
    modelIds: ['EM16', 'EM17', 'EM27', 'EM28', 'EM37', 'EM48'],
  },
  {
    id: 'capacity',
    nameZh: '产能与瓶颈',
    nameEn: 'Capacity & bottlenecks',
    modelIds: ['EM18', 'EM19', 'EM20', 'EM21', 'EM40'],
  },
  {
    id: 'pricing',
    nameZh: '定价与价值捕获',
    nameEn: 'Pricing & value capture',
    modelIds: ['EM09', 'EM24', 'EM25', 'EM43'],
  },
  {
    id: 'monetization',
    nameZh: '变现与渠道',
    nameEn: 'Monetization & channels',
    modelIds: ['EM29', 'EM30', 'EM31', 'EM32', 'EM33', 'EM34', 'EM36', 'EM38', 'EM42', 'EM44', 'EM45', 'EM47', 'EM49'],
  },
]
