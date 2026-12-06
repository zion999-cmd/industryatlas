# ADR 0001 — Atlas 的三层分离与「地图优先」架构

- 状态：已采纳
- 日期：2026-12-06
- 背景：P0001 要求一个可用的产业认知地图，且 AI Copilot 从第一版进入核心架构，同时不得过早通用化。

## 决策

### 1. 三层分离，核心零领域假设

```
src/ui      Presentation —— 只负责「怎么展示与交互」
src/core    Atlas Core —— 实体/关系索引、视图解析、探索状态、Copilot 契约、经济模型、数据校验
src/domain  Domain Knowledge —— 短剧产业数据 + 领域元数据（层级、分组、类型、关系统型）
```

L0–L4 不是核心常量。`src/core` 只读 `domain.meta.levels`（带 `order` 与 `summary`），
因此「换领域」= 换 `src/domain`，不需要改核心。当前核心没有任何 `if (level === 'L3')` 之类分支。

**代价**：领域元数据必须自洽（每个实体引用合法 cluster/type/level），由 `validateDomain` 强制。

### 2. 知识即数据，关系必须「说人话」

- 一个实体只存在一份，被所有视图复用（`viewIds` / `filter` / `columns` 只做**引用**）。
- 每条关系必须写 `plain`（通俗说明）+ `kind`（语义类型）+ `certainty`（事实性质）。
- 关系类型分 5 组：结构、商业、流动、规则与风险、演进。颜色与虚线由元数据声明，UI 不硬编码。

**理由**：用户看不懂产业，往往不是因为节点少，而是因为「这条线是什么意思」没人解释。

### 3. 地图布局由「视角」决定，而不是一套通用图布局

四种布局：`stack`（分层）、`pipeline`（蛇形流水线，编号 1–27）、`columns`（分列，适合主体/资金/价值/风险/经济）、`radial`（保留）。

布局是确定性函数（`src/ui/layout.ts`），可单测：同一视角永远得到同一组坐标。
坐标固定也让「视角切换保留上下文」「语义缩放」变得可预测。

**放弃的方案**：力导向布局。它好看但每次结果不同，节点会漂移，初学者失去空间记忆。

### 4. 降噪优先的关系呈现

- 未选中节点：只画该视角的主干关系（`primaryKinds`，`weight ≤ 2`），透明度 0.26，不显示标签。
- 选中节点：只画与它相关的关系，显示语义标签，其他节点降透明度。
- 选中节点不在当前视角时：不降透明（否则整张图变灰），而是提示「已保留探索对象」。

**理由**：P0001 明确要求「不得默认展示全部关系形成密集连线」。

### 5. Copilot 是「操作地图的对话」，不是聊天框

- 模型输出 `{ reply, ops[] }`；`ops` 经 `validateOp` 白名单校验后才转成 `AtlasAction`。
- Copilot **不能**修改知识数据；非法 id / 未知视角 / 非法参数逐个拒绝并在对话中显示 `✗`。
- `show_path` 会顺带切换到路径声明的视角；聚焦类操作不抢走 Copilot 面板（`keepTab`）。
- 无模型时使用本地规则（`src/core/copilot-local.ts`），明确标注「非模型」。

**理由**：让「对话」真的能改变用户看到的东西，同时保证地图状态永远合法。

### 6. 最小代理，而不是后端

`server/copilot.mjs` 只做三件事：解析配置（请求体或环境变量）、转发到 OpenAI 兼容接口、映射错误。
开发态由 Vite 中间件挂载，生产态由 `server/serve.mjs` 挂载。没有数据库、没有会话、没有业务逻辑。

**凭证策略**：Key 不进入代码/构建产物/Git；只能在浏览器本地（用户自己填）或服务端环境变量里。
代理不回显 Key，错误信息只带状态码。

## 影响

- 新增知识：只改 `src/domain/data/*`，测试会拦住悬空引用与占位文本。
- 新增视角：声明 `layout` + `nodeIds|filter|columns` + `relationKinds` + `readingGuide`。
- 新增 Copilot 操作：`CopilotOp` 联合类型 + `validateOp` + `opsToActions` + 测试。
- 换领域：替换 `src/domain`，保留 `meta` 契约（levels/clusters/entityTypes/relationGroups）。
