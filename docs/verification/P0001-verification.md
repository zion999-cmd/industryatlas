# P0001 验证记录（2026-12-06）

环境：macOS · Node v22.23.2 · npm 10.9.8 · Chromium（Playwright 1.65.2）

## 1. 类型与构建

```
$ npx tsc --noEmit
（无输出：0 error）

$ npm run build
✓ 71 modules transformed.
dist/index.html                   0.63 kB │ gzip:   0.46 kB
dist/assets/index-*.css          30.29 kB │ gzip:   6.20 kB
dist/assets/index-*.js          579.31 kB │ gzip: 196.62 kB
✓ built in 169ms
```

## 2. 知识数据校验（`npm run test`）

知识数据经 `validateDomain` 检查：重复 id、未知 cluster/type/level、悬空引用、
关系统型非法、自环、空视角、空列、未知路径节点、计算器默认参数不可算、占位文本、孤岛节点。

本次结果：

```
entities=246  relations=349
error = 0
warn  = 0
```

层级分布：L0 9 · L1 22 · L2 33 · L3 38 · L4 55 · 横切 17 · 跨层 72。
事实性质分布：fact 36 · common_usage 192 · assumption 13 · case_parameter 5。

## 3. 单元测试（`npm run test`）

```
Test Files  2 passed (2)
     Tests  24 passed (24)
  Duration  291ms
```

覆盖：索引双向性、视角节点去重与关系闭包、Copilot 合法/非法操作、操作不改知识数据、
`show_path` 不抢面板、回复解析（裸 JSON / 代码块 / 前后缀 / 坏 JSON）、探索历史与返回、
视角切换保留选中、5 个计算器的量级关系、格式化无 NaN、9 个视角布局唯一性与流程顺序。

## 4. 端到端测试（`npm run test:e2e`）

```
Running 9 tests using 1 worker
 ✓ 首屏可见完整产业结构，无控制台错误
 ✓ 点击节点获得档案，可沿关系连续探索并返回
 ✓ 切换视角不丢失当前探索对象
 ✓ 认知路径逐步推进
 ✓ 经济模型可实际计算并可调参
 ✓ 无模型服务时 Copilot 用本地规则联动地图
 ✓ Mock 模型回答触发合法操作并联动地图
 ✓ 非法操作被客户端拒绝，地图不受影响
 ✓ 模型服务不可用时降级为本地规则，地图仍可用

9 passed (8.8s)
```

Copilot 契约测试走的是真实链路：浏览器 → `/api/copilot` 代理 → `tests/mock-openai.mjs`
（OpenAI Chat Completions 兼容的本地 Mock）→ 结构化操作校验 → 地图状态。

## 5. 生产构建 smoke

```
$ node server/serve.mjs            # 127.0.0.1:4173
$ node scripts/prod-smoke（临时脚本）
{ "nodes": 47, "dossierHasScript": true, "errs": [] }
```

`GET /api/copilot/status` → `{"serverKeyConfigured":false,...}`
`POST /api/copilot`（无凭证）→ 400 `missing_credentials`（无凭证泄露）

构建产物中不存在任何 API Key 或环境变量名（`grep` 检查，仅有 `risk-allocation` 这类 id 的误报）。

## 6. 截图（`node scripts/screenshot.mjs`）

| 文件 | 内容 |
|---|---|
| `docs/screenshots/01-overview-structure.png` | 产业结构全景（5 层 + 横切，语义缩放在「结构」档） |
| `docs/screenshots/02-node-dossier.png` | 选中「视频生成」后的档案与关系 |
| `docs/screenshots/03-lifecycle.png` | 生产流程 27 步蛇形流水线，编号与顺序连线 |
| `docs/screenshots/04-money-flow.png` | 资金流向视角（谁付钱 → 钱形态 → 机制 → 谁收钱 → 何时到账） |
| `docs/screenshots/05-actors.png` | 参与主体五列分组 |
| `docs/screenshots/06-economics.png` | 经济模型抽屉（默认参数计算结果） |
| `docs/screenshots/07-copilot.png` | Copilot 本地规则回答 + 地图联动（切到商业模式视角 + 打开 9.9 路径） |
| `docs/screenshots/08-production-build.png` | 生产构建（`npm run serve`）实际渲染 |
| `docs/screenshots/09-platform-chain.png` | 内容平台的经营链路解剖（上游 → 产品 → 获客 → 客户 → 收入 → 成本 → 复购） |
| `docs/screenshots/10-cross-view-focus.png` | 跨视角定位：点「模型厂商」后自动切到参与主体视角并高亮 |
| `docs/screenshots/11-neighbor-expand.png` | Copilot 触发 depth=2 邻居展开，视角外节点带「视角外」标记 |

## 7. Copilot 真实模型调用状态

**未验证。** 本次环境没有可用的模型服务凭证：

- 契约、校验、降级路径均已用 Mock 与本地规则验证；
- 真实厂商模型（OpenAI 兼容接口）尚未发起过一次带凭证的调用；
- 因此不得将本记录表述为「真实模型验收通过」。

复现真实验证的方式（需要自带凭证）：

```bash
ATLAS_BASE_URL=https://api.openai.com/v1 \
ATLAS_MODEL=gpt-4o-mini \
ATLAS_API_KEY=sk-... \
npm run dev
# 打开右侧 Copilot，提问「9.9 元工具包怎么赚钱？」，确认
# 1) 回答来自模型；2) 地图切到商业模式视角并打开路径；3) 无非法操作。
```

## 8. 产品验收自检

| 验收项 | 状态 | 依据 |
|---|---|---|
| 立即看到完整产业结构 | ✅ | 01 截图、e2e「首屏」 |
| 理解主要节点位置与作用 | ✅ | 分层 + 分组标签 + 节点角标 + 读图提示 |
| 点击节点获得通俗且完整解释 | ✅ | 02 截图、e2e「点击节点」 |
| 在相关节点间连续探索 | ✅ | 关系列表跳转 + 底部历史 + 返回 |
| 切换视角不丢上下文 | ✅ | e2e「切换视角」+ 提示文案 |
| 看懂生产生命周期 | ✅ | 03 截图（27 步 + 顺序箭头） |
| 看懂提示词商/剧本商/工具商/平台的盈利逻辑 | ✅ | 各主体档案 + 经营链路 + 商业模式视角 |
| 看懂 9.9 → 加群 → 授课 → Token 的关系 | ✅ | `case-99-funnel` 链路 + 路径 + 计算器 |
| 看懂免费观众的价值交换 | ✅ | 价值交换视角 + `case-free-audience-value` + 路径 |
| 理解单点收入与全局利润的区别 | ✅ | `local-vs-global` 计算器 + `case-workflow-loss` |
| Copilot 提问并联动地图 | ✅（Mock / 本地规则） | e2e 第 6–9 项 |
| 无模型服务时正常使用 | ✅ | e2e「无模型服务时」 |


---

# 整改回归（P0001 定点整改，同日第二轮）

基线：`feat/p0001-atlas @ 45f414c`。本轮只修交互断点、上下文与凭证安全，未改动整体架构。

## A. 交互连续性

改动要点：

- `pickViewForNode`：按「同类节点占比 + 视角聚焦度」为节点选目标视角。
- `focusNode` 统一入口：档案关系跳转、经营链路跳转、历史返回（连视角一起恢复）、路径步骤（就地展开模式）、Copilot `focus_node`。
- `buildMapModel`：视角内布局 + 视角外节点按锚点环形摆放（最多 14 个，带「视角外」标记）；
  `expand_neighbors` 的 depth=1/2 通过邻居闭包真正落到画布上，只画「根↔邻居、挂载点↔子节点」的边。
- 所有有向关系渲染箭头（按关系类型着色），资金/技术/内容/权利/服务方向可见。
- 知识校验新增「实体必须属于至少一个视角」，当前 246/246 覆盖。

真实浏览器验证（`npx playwright test`，17 项全绿）：

```
✓ 首屏可见完整产业结构，无控制台错误
✓ 点击节点获得档案，可沿关系连续探索并返回
✓ 切换视角不丢失当前探索对象
✓ 认知路径逐步推进
✓ 经济模型可实际计算并可调参
✓ 无模型服务时 Copilot 用本地规则联动地图
✓ 从档案点击视角外节点：自动切视角并真正定位
✓ 历史返回会恢复到当时的视角与节点
✓ 资金关系带方向箭头（边 id = money-in-recharge-revenue-share，含 marker-end）
✓ 路径推进时节点、档案、步骤保持一致
✓ 路径选到视角外节点时就地展开，不丢失路径上下文
✓ expand_neighbors 真的把邻居节点和连线画到地图上（workflow-vendor 与 depth=2 的 task-queue 均可见）
✓ highlight_nodes 能处理当前视角之外的合法节点（advertiser 不在结构视角仍可见）
✓ 无选中节点时，Copilot 请求里带的是详细知识而不是节点名列表
✓ Mock 模型回答触发合法操作并联动地图
✓ 非法操作被客户端拒绝，地图不受影响
✓ 模型服务不可用时降级为本地规则，地图仍可用
```

## B. Copilot 知识上下文

新增 `src/core/retrieval.ts`（纯本地，无向量库 / 无外部服务）：

- 问题分词（中文二元组 + 英文词）→ 名称/英文名/标签/解释正文加权打分；
- 选中节点、高亮、当前路径步骤作为种子；
- 生成知识简报：分类、事实性质、来源状态、通俗/专业解释、档案字段、经营链路（含可能缺失）、关系（含方向与语义）、相关路径；
- 预算 9000 字符，先保档案再保关系。

无选中节点时的探针测试（Mock 回读系统提示）：

```json
{"brief": true, "case99": true, "freeAudience": true, "toolVendor": true,
 "profileFields": true, "chain": true, "certainty": true}
```

三个样例问题的请求规模：9.9 元 12.6k 字符 · 免费观众 11.3k · 工具商 13.4k（含 id 目录）。

## C. 代理安全

单元/集成测试 15 项（`tests/unit/proxy.test.ts`，起假上游 + 假代理走真实 HTTP）：

```
✓ 服务端模式：只使用服务端地址与模型
✓ 服务端模式允许改模型名，拒绝客户端改地址（config_conflict，且不发起上游请求）
✓ 用户模式：用用户 Key，服务端 Key 不会被发送
✓ 用户模式缺少地址/模型 → 拒绝（不继承服务端配置）
✓ 拒绝非法协议、URL 内嵌账号、非法类型
✓ 没有凭证 → missing_credentials
✓ 同源通过；跨站 / 白名单外 / Sec-Fetch-Site: cross-site 拒绝
✓ 非 JSON 请求体 → 415
✓ 非法 messages / 非法 config → 400
✓ 上游 500 → 502，响应中不含上游正文与任何凭证
✓ 状态接口不暴露地址与凭证
```

其他：`npm run serve` 默认 `127.0.0.1`；凭证默认只进 `sessionStorage`，
勾选「记住凭证」才写 `localStorage`；`.env.example` 增加 `ATLAS_ALLOWED_ORIGINS` 与 `HOST`。

## D. 内容修正

- `RAG`：改为「关键词 / 向量 / 混合检索皆可」，不再把向量检索说成前提。
- `Embedding`：说明它是向量检索的基础，但 RAG 不强制使用向量检索。
- `GPU 集群 / 算力租赁`：补充「推理也可在 CPU/NPU 等加速器上执行」。
- `免费观众` 与 `case-free-audience-value`：明确「价值 ≠ 收入 ≠ 每位观众的净利润」。
- 产业结构视角读图提示：补充「层与层之间没有固定收费关系」。
- 参与主体视角：新增 12 条主体间关系（剧本商、工具商、课程商、平台、观众、模型厂商等），
  并把 `sells_to / pays / serves` 设为主显示关系；主体关系不再只藏在档案文字里。

## E. 本轮验证汇总

```
npx tsc --noEmit   → 0 error
npx vitest run     → 50 passed（4 files：knowledge 6 / core 24 / retrieval 11 / proxy 15）
npx playwright test→ 17 passed
npm run build      → ✓（582 kB js / 30 kB css）
fresh clone 复测    → 安装、类型、单测、e2e 全绿
```

## F. Copilot 真实模型状态（未变）

**仍未验证。** 本环境没有可用凭证；所有 Copilot 结论来自 Mock 与本地规则，
不得表述为真实模型验收通过。复现方式见本文件第 7 节。

---

# 第三轮：知识基线接入（同日）

依据：`docs/knowledge/short-drama/knowledge-baseline.md`（138,329 字节，SHA-256 `3d47123437c99fec7f4f3af15994ff79a7ff1b3acf535e3888bd078941398345`）。

## A. 数据与结构

```
entities=392  relations=564  views=12  contrasts=30  paths=7  calculators=5
validateDomain: error=0 warn=0
```

- 新增 146 个实体、215 条关系、30 组概念辨析、3 个视角、5 道生产工序。
- 校验新增：概念辨析引用合法性、实体必须属于至少一个视角。
- 所有新增知识均可从 12 个视角、概念辨析抽屉、路径或 Copilot 访问（覆盖文档逐节列出）。

## B. 类型与构建

```
npx tsc --noEmit    → 0 error
npx vitest run      → 51 passed（knowledge 7 / core 18 / retrieval 11 / proxy 15）
npx playwright test → 23 passed
npm run build       → ✓ 596 kB js / 31 kB css
```

## C. 新增回归

`tests/e2e/knowledge-access.spec.ts`（6 项，全部通过）：

```
✓ 交易市场视角可以看见市场节点与买卖双方
✓ 概念辨析抽屉可打开并跳转到对应节点
✓ 节点档案里直接看到与相近概念的区别
✓ 会计口径与计费单位在资金视角可见
✓ 产品职能与客户生命周期可以在地图上读到
✓ 分析方法与待核实参数可访问，且明确标注
```

Copilot 探针（`__ctxprobe__`）新增 `contrast: true`，证明概念辨析进入模型上下文；
原有 17 项 e2e 与 50 项单测全部继续通过。

## D. 截图

新增 `docs/screenshots/12-markets.png`、`13-product-strategy.png`、`14-analysis.png`、`15-contrasts.png`；
`01/03/04/05/06/07/09/10/11` 已按新数据重新生成。

## E. 真实模型状态

**未验证。** 本轮未获得任何真实模型凭证，所有 Copilot 结论仍来自 Mock 与本地规则，
不得表述为真实模型验收通过。

## F. 与底稿的偏差与待确认

见 `docs/verification/P0001-knowledge-coverage.md` 的「需纠正与待确认」与「未覆盖 / 已知限制」两节，
包括：底稿原始 DeepSeek 正文未取得、部分表格（岗位映射/消费付费对象/多路径/控制点）为部分覆盖、
案例数字已按底稿改写、两道新增工序导致 `flowOrder` 重排。


---

# 第四轮：计算逻辑与交互边界收口（同日）

基线 `6145aa5`。只修正审查确认的缺陷，未扩大范围。

## A. 经济计算器

- `shot-cost`：口径改为 `(1 / 可用率) × (1 + 额外重跑轮次)`，可用率已含随机废片；
  默认 2 元/次、25%、无其他成本 → **8 元/条**（4 次尝试、1.6 元/秒、96 元/分钟）。
- `toolkit-direct`：实际平衡销量 `固定投入 /（售价 − 退款 − 渠道费 − 交付 − CAC）`；
  单位贡献 ≤ 0 时输出 `Infinity`，界面显示「无法通过增加销量实现」；
  「理论下限销量（不计获客）」独立命名（默认 588；底稿无变动成本口径 506）。
- `frontend-backend`：打平转化率 `(固定投入 − 前端贡献) / (前端单数 × 每人后端贡献)`；
  默认案例 **4,950 / 7,500 / −52,550 / 2,402 元/人 / 40.03%**；
  零销量、零转化、零后端贡献返回不可实现；>100% 标注「超过 100%，不可实现」。
- `formatValue` 新增 `breakeven` 与 `percent2`；金额负数显示为 `-¥52,550`。

## B. 案例一致性

- `case-100-yuan-flow`：删除「平台拿走一大半」，改为 100 = 渠道 10 + 平台 36 + 内容方 54，
  明确 54 是分账收入、19 是简化贡献、净利润还需扣税与摊销。
- `case-free-audience-value`：广告收入改为「可结算展示次数 ÷ 1000 × eCPM」，
  并区分收入、成本、贡献利润、净利润；10,000 次 × eCPM 20 = 200 元。

## C. 地图交互边界

- `buildMapModel` 优先级：选中节点 → 路径当前步骤（含前后一步）→ 高亮 → 展开根 → 邻居闭包；
  展开邻居再多也不会把用户正在看的节点挤出额度。
- `pipelineOrder`：生产流程主线只包含视角内且有 `flowOrder` 的工序；
  临时展开的非工序节点不再插入流水线（新增 e2e 断言主线边数为 31）。

## D. 测试

```
npx tsc --noEmit    → 0 error
npx vitest run      → 66 passed（knowledge 7 / core 18 / calculators 15 / retrieval 11 / proxy 15）
npx playwright test → 25 passed（原 23 + 展开额度优先级 + 流程主线各 1）
npm run build       → ✓
```

新增 `tests/unit/calculators.test.ts`（15 项）：精确数值断言（8 / 34 / 506 / 588 / 4,950 / 7,500 / −52,550 / 2,402 / 40.03%），
以及零销量、零转化、零后端贡献、转化率 >100%、可用率与重试不重复计算等边界。

## E. 真实模型状态

**未验证**（仍无凭证）。所有 Copilot 结论来自 Mock 与本地规则。
