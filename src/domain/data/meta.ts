import type { DomainMeta } from '../../core/types'

/**
 * 短剧与 AI 内容生产产业的领域元数据。
 * 层级 L0–L4 是领域知识分类，只在这里声明，核心代码不硬编码。
 */
export const meta: DomainMeta = {
  id: 'short-drama',
  name: '短剧与 AI 内容生产',
  en: 'Short Drama & AI Content Production',
  tagline: '从一块 GPU 到一位免费观众，钱、内容、技术、权利是怎么转起来的。',
  levels: [
    {
      id: 'L0',
      label: '基础设施层',
      en: 'Infrastructure',
      order: 0,
      summary: '算力、存储、带宽。没有这一层，模型跑不动，成片传不出去。',
    },
    {
      id: 'L1',
      label: '模型能力层',
      en: 'Model Capability',
      order: 1,
      summary: '把算力变成「会写、会画、会说话、会动」的能力，按 token 或按秒卖。',
    },
    {
      id: 'L2',
      label: '工具与建造层',
      en: 'Tools & Building',
      order: 2,
      summary: '把零散模型能力组装成能重复交付的生产线：提示词、工作流、Agent、审核。',
    },
    {
      id: 'L3',
      label: '内容生产层',
      en: 'Content Production',
      order: 3,
      summary: '真正做出一部片子：选题、剧本、分镜、生成、剪辑、验收。',
    },
    {
      id: 'L4',
      label: '分发与变现层',
      en: 'Distribution & Monetization',
      order: 4,
      summary: '把片子送到观众面前并收钱：发行、平台、投流、充值、分账。',
    },
    {
      id: 'X',
      label: '横切体系',
      en: 'Cross-cutting',
      order: 5,
      summary: '贯穿所有层的事情：版权、标识、协作、结算、本地化、数据。',
    },
  ],
  clusters: [
    { id: 'infra', label: '基础设施', en: 'Infrastructure', summary: '算力与传输的物理底座', color: '#3b82f6' },
    { id: 'model', label: '模型能力', en: 'Model Capability', summary: '可被调用生成内容的能力单元', color: '#8b5cf6' },
    { id: 'build', label: '工具与建造', en: 'Tools & Building', summary: '把能力组装成可重复生产的手段', color: '#06b6d4' },
    { id: 'production', label: '内容生产', en: 'Production', summary: '一部片子从选题到母版的过程', color: '#f59e0b' },
    { id: 'distribution', label: '分发与变现', en: 'Distribution', summary: '把内容换成钱与水', color: '#ef4444' },
    { id: 'product', label: '产品形态', en: 'Product Form', summary: '卖给观众看的到底是哪种片子', color: '#ec4899' },
    { id: 'actors', label: '参与主体', en: 'Participants', summary: '产业里到底有哪些人和组织', color: '#10b981' },
    { id: 'business', label: '商业模式', en: 'Business Model', summary: '钱是怎么被收上来的', color: '#eab308' },
    { id: 'money', label: '资金与交易', en: 'Money & Deals', summary: '账单、结算与分账的实体形态', color: '#f97316' },
    { id: 'metrics', label: '经济性', en: 'Economics', summary: '判断一门生意好不好的尺子', color: '#a3e635' },
    { id: 'risk', label: '风险与控制', en: 'Risk & Control', summary: '什么会让这门生意突然归零', color: '#fb7185' },
    { id: 'cross', label: '横切体系', en: 'Cross-cutting', summary: '贯穿全产业的规则与配套', color: '#94a3b8' },
    { id: 'value', label: '价值网络', en: 'Value Network', summary: '内容、资金、技术、信息、权利、风险怎么流动', color: '#38bdf8' },
  ],
  entityTypes: [
    {
      id: 'infrastructure',
      label: '基础设施',
      glyph: '⚙',
      dossierFields: ['what', 'why', 'whoProduces', 'whoPays', 'pricing', 'risks'],
    },
    {
      id: 'capability',
      label: '模型能力',
      glyph: '✦',
      dossierFields: ['what', 'why', 'whoUses', 'whoPays', 'pricing', 'inputs', 'outputs', 'risks'],
    },
    {
      id: 'tool',
      label: '工具 / 建造手段',
      glyph: '⌘',
      dossierFields: ['what', 'why', 'whoProduces', 'whoUses', 'pricing', 'businessModel', 'risks'],
    },
    {
      id: 'process',
      label: '生产环节',
      glyph: '●',
      dossierFields: ['what', 'why', 'whoProduces', 'inputs', 'outputs', 'risks'],
    },
    {
      id: 'asset',
      label: '资产 / 素材',
      glyph: '▤',
      dossierFields: ['what', 'whoProduces', 'whoUses', 'pricing', 'risks'],
    },
    {
      id: 'role',
      label: '参与主体',
      glyph: '@',
      dossierFields: ['what', 'whoPays', 'inputs', 'outputs', 'upstream', 'downstream', 'economics', 'businessModel', 'risks'],
    },
    {
      id: 'product_form',
      label: '产品形态',
      glyph: '▣',
      dossierFields: ['what', 'whoProduces', 'whoUses', 'whoPays', 'economics', 'risks'],
    },
    {
      id: 'channel',
      label: '渠道 / 分发',
      glyph: '→',
      dossierFields: ['what', 'whoPays', 'pricing', 'economics', 'risks'],
    },
    {
      id: 'money',
      label: '收费与资金机制',
      glyph: '¥',
      dossierFields: ['what', 'whoPays', 'whoProduces', 'pricing', 'economics', 'risks'],
    },
    {
      id: 'business_model',
      label: '商业模式',
      glyph: '◇',
      dossierFields: ['what', 'why', 'whoPays', 'pricing', 'economics', 'businessModel', 'risks'],
    },
    {
      id: 'metric',
      label: '经济指标',
      glyph: '%',
      dossierFields: ['what', 'why', 'whoUses', 'economics'],
    },
    { id: 'risk', label: '风险 / 控制', glyph: '⚠', dossierFields: ['what', 'why', 'whoUses', 'risks'] },
    { id: 'concept', label: '概念', glyph: '◯', dossierFields: ['what', 'why', 'relatedConcepts'] },
    { id: 'audience', label: '观众', glyph: '◉', dossierFields: ['what', 'whoPays', 'inputs', 'outputs', 'economics'] },
    { id: 'governance', label: '规则 / 治理', glyph: '§', dossierFields: ['what', 'why', 'whoProduces', 'whoUses', 'risks'] },
    { id: 'case', label: '案例', glyph: '★', dossierFields: ['what', 'economics', 'businessModel', 'risks'] },
  ],
  relationGroups: [
    {
      id: 'structure',
      label: '结构关系',
      kinds: [
        { id: 'part_of', label: '组成', color: '#7c8ba1', sentence: '{from} 是 {to} 的一部分' },
        { id: 'produces', label: '产出', color: '#60a5fa', sentence: '{from} 产出 {to}' },
        { id: 'enables', label: '使能', color: '#38bdf8', sentence: '{from} 让 {to} 成为可能' },
        { id: 'depends_on', label: '依赖', color: '#8b5cf6', sentence: '{from} 依赖 {to}' },
        { id: 'supplies', label: '供给', color: '#22d3ee', sentence: '{from} 向 {to} 供给能力或物料' },
      ],
    },
    {
      id: 'commerce',
      label: '商业关系',
      kinds: [
        { id: 'sells_to', label: '卖向', color: '#f59e0b', sentence: '{from} 把东西卖给 {to}' },
        { id: 'pays', label: '付款', color: '#f97316', sentence: '{from} 付钱给 {to}' },
        { id: 'earns_from', label: '收入来源', color: '#84cc16', sentence: '{from} 从 {to} 身上收钱' },
        { id: 'serves', label: '服务', color: '#10b981', sentence: '{from} 为 {to} 提供服务' },
        { id: 'controls', label: '控制', color: '#f43f5e', sentence: '{from} 对 {to} 有控制权' },
      ],
    },
    {
      id: 'flows',
      label: '流动关系',
      kinds: [
        { id: 'flows_content', label: '内容流', color: '#f472b6', sentence: '内容从 {from} 流向 {to}' },
        { id: 'flows_money', label: '资金流', color: '#fbbf24', sentence: '钱从 {from} 流向 {to}', dashed: true },
        { id: 'flows_tech', label: '技术流', color: '#818cf8', sentence: '技术能力从 {from} 传到 {to}', dashed: true },
        { id: 'flows_info', label: '信息流', color: '#22d3ee', sentence: '数据与信息从 {from} 回到 {to}', dashed: true },
        { id: 'flows_right', label: '权利流', color: '#a78bfa', sentence: '使用权从 {from} 转移到 {to}', dashed: true },
        { id: 'flows_attention', label: '注意力流', color: '#fb923c', sentence: '{from} 把注意力投向 {to}', dashed: true },
      ],
    },
    {
      id: 'governance',
      label: '规则与风险',
      kinds: [
        { id: 'governs', label: '监管约束', color: '#fb7185', sentence: '{from} 约束 {to}' },
        { id: 'risk_shift', label: '风险转移', color: '#f87171', sentence: '{from} 把风险转移给 {to}', dashed: true },
        { id: 'competes_with', label: '竞争', color: '#64748b', sentence: '{from} 与 {to} 争夺同一批人和预算', dashed: true },
      ],
    },
    {
      id: 'evolution',
      label: '演进关系',
      kinds: [
        { id: 'upgrades_to', label: '延伸为', color: '#4ade80', sentence: '{from} 可以延伸为 {to}' },
        { id: 'optimizes', label: '优化', color: '#2dd4bf', sentence: '{from} 优化 {to} 的效率或成本' },
      ],
    },
  ],
}
