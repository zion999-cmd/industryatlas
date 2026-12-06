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
entities=246  relations=337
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
