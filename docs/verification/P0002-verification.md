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
