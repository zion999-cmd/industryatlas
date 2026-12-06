# P0002 验证记录（商品图谱接入）

- 分支：`feat/p0002-product-landscape`（自 `feat/p0001-atlas @ 2172ef0`）
- 知识底稿：`docs/knowledge/short-drama/product-landscape.md`（68,432 字节，SHA-256 `8abcceee…57ab6c87`）
- 关联基线：`knowledge-baseline.md`（SHA-256 `3d471234…398345`）

## 1. 数据规模

```
entities = 445（新增 46 个 product 实体 + 7 个 H 案例）
relations = 852（新增商品关系：produces / trades_in / priced_by / depends_on / substitutes / complements / upgrades_to）
views = 13（新增「产业商品」，六大族）
contrasts = 45（新增 15 组商品相关辨析）
productCatalog = 64 / marketSamples = 24 / sources = 26 / economicModels = 7
validateDomain: error = 0, warn = 0
```

## 2. 商品覆盖

- P01–P64：64/64 有实体与目录条目，全部可在「产业商品」视角定位（`validateDomain` 强制）。
- 复用既有实体（不重复建节点）：P01 prompt-pack、P03 sop-document、P16 workflow-file、
  P18 skill、P19 mcp、P20 automation-template、P22 all-in-one-workbench、P27 compute-rental、
  P30 model-gateway、P31 token-credits、P36 script、P37 ip-license、P38 storyboard、
  P39 character-bible、P40 style-bible、P59 cps-distribution、P62 data-analytics、P63 单集解锁/会员。
- 24 组市场样本与 26 个来源进入数据与档案；商品档案卡显示证据等级、样本、来源链接、不能推出的结论。
- 章节目录与逐项状态见 `docs/verification/P0002-knowledge-coverage.md`。

## 3. H01–H07（演示假设，数值由纯函数计算并由测试断言）

| 模型 | 断言值 |
|---|---|
| H01 | 单位贡献 54、平衡 200 单、获客 80 时 −1 |
| H02 | 售后 30、贡献 6、平衡 500；45 分钟时 −9 |
| H03 | 保留学费 35,910、获客 10,000、支持 3,600、差额 4,310 |
| H04 | 贡献 114；会员再含 100 成本时 14 |
| H05 | 贡献 1,080、差额 −120、打平 400 小时 / 55.56% |
| H06 | 3,000 收入、1,800 变动、700 差额、返工后 −100 |
| H07 | 工具 6,000 / 项目 8,000（不可直接比较） |

公式与参数保存在 `src/domain/data/product-economics.ts`，案例节点 `case-h01…h07` 在「分析方法」视角可访问。

## 4. 测试

```
npx tsc --noEmit     → 0 error
npx vitest run       → 80 passed（knowledge 7 / core 18 / calculators 15 / retrieval 11 / proxy 15 / products 14）
npx playwright test  → 31 passed（原 25 + 商品 6）
npm run build        → ✓
```

新增回归：

- `tests/unit/products.test.ts`（14）：64 条目录顺序与实体映射、六大族非空、样本/来源引用、商品实体字段、
  H01–H07 精确数值、economicModels 一致性、常见商品问题检索命中、商品档案/样本/证据进入知识简报。
- `tests/e2e/products.spec.ts`（6）：商品视角六大族与首屏、商品档案证据与来源链接、开源封装证据、
  卖文件 vs 卖承制的交易标的差异、H 案例可访问且标注假设、商品相关概念辨析可见。
- `copilot-contract.spec.ts` 探针新增 `productCatalog`、`productEvidence`，证明商品目录与样本进入模型请求。

## 5. 截图

新增 `docs/screenshots/16-products.png`、`17-product-dossier.png`、`18-product-economics.png`；
原有 `01–15` 按新数据重新生成。

## 6. Copilot 状态

- 商品目录、交易标的、证据等级、样本、来源编号、演示经济模型结果均进入 `buildKnowledgeBrief`；
- 检索可命中 Stable Diffusion 套壳、课程/训练营、ComfyUI 工作流、承制等常见问法；
- **真实模型调用仍未验证**（无凭证）。所有 Copilot 结论来自本地 Mock 与本地检索，不得表述为真实模型验收通过。

## 7. 已知限制

1. 底稿 §18 经营组合 A–J 与 §19 利润池为部分覆盖（机制、关系与判断维度，未逐条建表、未做实证排名）。
2. 商品价格、销量、退款、利润均未核实；产品只呈现方法、假设与「不能推出什么」。
3. 部分商品属于机制性类型（M），没有公开样本，档案中明确标注「不能当作在售 SKU 统计」。
4. 淘宝为第三方索引、京东为公开集合、闲鱼为媒体报道、抖音为官方文档；未混同为直接购买数据。
5. 未实现实时价格/库存、爬虫、推荐或交易能力（范围外）。
6. 一个实体可承载多个 P 条目（如 P63），以商品目录区分交易标的；不是 64 个独立节点的一一映射。


---

# 收口（商品知识语义）

基线 `771f6f2`。仅修正审查确认的语义问题，未扩大范围、未新增实体或计算器。

## 1. 经济案例术语

- H05：公式改为 `贡献利润 = 售出小时 ×（售价 − 变动成本）；经营差额 = 贡献利润 − 固定投入`；
  输出标签改为「贡献利润」「经营差额（扣固定投入后）」，并在约束中说明两者不能混称净利润。
- H06：案例通俗解释由「毛利 700 元」改为「返工前差额 700 元」。
- 七组参数、计算函数与结果未修改（测试仍断言 54/200、6/500/−9、35,910/4,310、114/14、1,080/−120/55.56%、3,000/700/−100、6,000/8,000）。

## 2. 商品关系语义

商品行改为三类依赖：

- `requires` → `depends_on`（缺少即无法交付）；
- `optional` → `enables`（可选实现之一，可换技术或人工）；
- `risks` → `governs`（许可/合规约束，风险指向商品）。

具体修正：

| 修正 | 结果 |
|---|---|
| 开源 GUI 封装不必然依赖 ComfyUI | `p15 → comfyui` 不再是 depends_on；改为 `comfyui → p15 enables`，并注明可基于 AUTOMATIC1111 等 |
| 自动化模板不必然依赖 n8n | `automation-template → n8n` 改为 `n8n → automation-template enables` |
| 垂直单工序软件不必然依赖 LLM | 改为 `llm → p21 enables`，注明可用规则或专用模型 |
| 工作站整机 vs 芯片供应 | 芯片厂商不再「生产」工作站；改为 `accel-hardware supplies p26`（整机集成），芯片厂商仍是 `produces accel-hardware` |
| 软件许可风险不是技术依赖 | 白标软件改为 `software-license-risk governs p23`，不再 depends_on |
| 其他可选技术 | p13/p16/p33/p41/p43/p44/p49/p50/p52/p53 等按同一规则改为可选实现 |

真正必要的依赖仍然保留：`p29 → inference`、`workflow-file → comfyui`、`p60 → platform/payment`、`p64 → ad-monetization` 等。

## 3. 市场证据边界

新增 `evidenceScope`：

- `technology`：上游技术存在（P15 ← AUTOMATIC1111 / Toonflow 仓库与许可文本）；
- `market`：同类商品/服务在公开渠道被观察到（商品索引、官方产品页、报道中的报价等）；
- `business`：媒体报道的经营行为（P12 就业服务、P47 接单/工作室迁移）。

商品证据卡按范围显示不同标题与「不能推出」：

- technology：技术可获取不等于某商家使用了它，也不证明许可已履行或存在收入；
- market：商品存在或标价不代表效果、销量、实际成交价或商家利润；
- business：报道中的经营行为不等于已核实收入、利润或可持续性。

## 4. 回归测试

```
npx tsc --noEmit     → 0 error
npx vitest run       → 82 passed（products 16，含依赖语义与证据范围断言）
npx playwright test  → 31 passed（P15 卡片断言「上游技术证据」与「技术可获取不等于…」）
npm run build        → ✓
```

新增断言：

- `p15 → comfyui` 不是 depends_on，`comfyui → p15` 是 enables；
- `automation-template → n8n`、`p21 → llm`、`p23 → software-license-risk` 不再是 depends_on；
- `accel-hardware supplies p26`，`chip-maker produces p26` 不存在；
- 有样本的商品必须有 `evidenceScope`；
- H05 公式/标签含「贡献利润」与「经营差额 = 贡献利润 − 固定投入」；H06 通俗解释不含「毛利」。

## 4.1 UI 修复：Copilot 面板切换

- 现象：在 Copilot 提问后切到「节点档案」，再切回 Copilot，对话历史与输入草稿丢失。
- 原因：右侧面板按标签条件渲染，切走时 `Copilot` 组件被卸载，本地 state 随之清空。
- 修复：两个面板始终挂载，用 `hidden` 切换可见性；Copilot 容器改为 flex 自适应高度。
- 回归：`atlas.spec.ts` 新增「切换节点档案与 Copilot 不丢失对话历史与输入草稿」（先提问、留下草稿、来回切换、断言历史与草稿仍在）。

## 5. 真实模型状态

2026-12-06 增加「复用本机 Pi provider」后，完成一次**真实模型端到端验证**：

- 配置来源：`~/.pi/agent`（provider `deepseek`，模型 `deepseek-flash`，baseUrl `https://api.deepseek.com`），只读解析；
- 验证方式：dev server → `/api/copilot`（server 模式）→ 真实模型 → `{reply, ops}` → 客户端校验 → 地图联动；
- 结果：回答引用了 `case-99-funnel` / `case-99-direct` / `prompt-template-pack` 等知识库内容，
  区分了「演示假设」与「未知」，并成功执行「切到商业模式视角、定位、高亮、展开邻居」；
- 截图：`docs/screenshots/19-copilot-real.png`；
- 凭证未出现在前端、构建产物、Git、日志或状态接口中（状态接口只返回 `source: "pi"`）。

注意：这是**本机环境**的一次验证，不代表所有部署环境的模型质量或可用性。
