# Industry Atlas（产业认知地图）

让一个完全不懂行业的人，通过简单、直观的探索方式，看懂整个产业世界。

首个领域：**短剧与 AI 内容生产产业**。

Industry Atlas 采用独立观察者立场，不预设用户是创作者、投资者、工具开发者或创业者。它不是行业研究平台、不是短剧生产工具，也不是商业咨询报告生成器。

> 最高验收原则：让小白看懂整个产业世界，而不是证明我们建造了一个复杂的知识系统。

## 1. 快速开始

```bash
npm install
npm run dev          # http://127.0.0.1:5173
```

生产构建与本地服务：

```bash
npm run build        # 类型检查 + 构建到 dist/
npm run serve        # http://127.0.0.1:4173 （静态托管 dist + /api/copilot 代理）
```

### 一键启停（后台运行）

```bash
./scripts/start.sh --dev      # 开发模式（Vite，默认 127.0.0.1:5173，热更新）
./scripts/start.sh            # 生产模式（先构建，再 127.0.0.1:4173）
./scripts/start.sh --dev --port 5180 --host 127.0.0.1
./scripts/stop.sh             # 停止；10 秒未退出可加 --force

# 也可以用 npm
npm start -- --dev            # 等价于 ./scripts/start.sh --dev
npm stop                      # 等价于 ./scripts/stop.sh
```

- 后台进程 PID 写入 `.run/atlas.pid`，日志写入 `.run/atlas.log`（`.run/` 已被 gitignore）。
- 启动前会检查端口占用并给出占用进程；健康检查通过后才报告成功。
- 重复执行 `start.sh` 不会重复启动；`.env` 若存在会自动加载。

- 地图主体**完全离线可用**，不依赖任何模型服务。
- AI Copilot 需要模型服务时，通过本地最小代理转发（见第 4 节）。没有配置也能用本地规则回答。

## 2. 界面导览

| 区域 | 内容 |
|---|---|
| 顶部 | 项目名、当前领域、9 个观察视角、语义缩放等级、经济模型入口 |
| 左侧 | 当前视角说明、层级导航（L0–L4 + 横切）、7 条问题探索路径、图例与读图提示 |
| 中央 | 产业地图。默认只画主干关系，点击节点后才展开它与谁有关 |
| 右侧 | `节点档案`（通俗/专业解释、付费方、收费方式、经营链路、关系）+ `AI Copilot` |
| 底部 | 当前认知路径的每一步（问题 + 要点），或本次探索路径与返回 |

### 13 个观察视角

产业结构 · 生产流程 · 技术依赖 · 参与主体 · 商业模式 · 资金流向 · 价值交换 · 风险与控制 · 经济性 · 交易市场 · 产品与客户 · 分析方法 · **产业商品**

「产业商品」按六大商品族呈现 P01–P64 的商品目录：知识入行、工具封装、算力模型、创意权利、承制服务、传播观众。
每件商品都可查看实际交易标的、证据等级、市场观察样本、公开来源与「不能推出什么」。

另提供 **概念辨析** 抽屉（45 组），把 Token/积分、流水/收入、ROI/ROAS、Prompt/Skill/MCP 等易混概念放在一起解释。

视角切换**不会丢失**当前选中的节点，只改变「从哪个角度观察同一套知识实体」。

### 7 条问题探索路径

1. 一部短剧如何诞生？
2. 观众充值 100 元，钱流向了哪里？
3. 免费观众为什么具有商业价值？
4. 9.9 元工具包如何实现后端变现？
5. 一次 AI 视频生成涉及哪些主体？
6. 提示词如何成为商业产品？
7. 工作流做得很好，为什么仍可能亏损？

路径不是文章页，每一步都真实定位到地图节点，并同步切换视角。

### 经济模型（左下角 / 顶部按钮）

5 个可调参数的计算器，全部使用**假设参数**：

- AI 视频有效镜头成本
- 9.9 元商品直接销售经济性
- 前置获客与后端转化
- 付费投流转化漏斗
- 单点贡献与全局利润

## 3. 知识数据

| 指标 | 数量 |
|---|---|
| 知识实体 | 445 |
| 关系 | 852 |
| 观察视角 | 13 |
| 概念辨析 | 45 组 |
| 认知路径 | 7 |
| 经济计算器 | 5 |
| 商品目录 | 64（24 组市场样本 / 26 个公开来源） |
| 经营链路解剖 | 10 个主体/案例 |

层级分布：L0 11 · L1 30 · L2 45 · L3 52 · L4 70 · 横切 17 · 跨层主体与概念 167。
知识底稿独立保存在 `docs/knowledge/short-drama/knowledge-baseline.md`，逐章节覆盖情况见 `docs/verification/P0001-knowledge-coverage.md`。

所有知识带有事实性质标签：`可核实事实` / `行业通行做法` / `演示假设` / `案例参数` / `待确认`。案例数字全部标注为可替换的假设参数，不提供任何虚假市场评分。

知识数据位于 `src/domain/data/`，与 UI 完全分离；核心逻辑在 `src/core/`，不含任何短剧领域硬编码（L0–L4 由领域数据声明）。

## 4. AI Copilot

Copilot 会读取当前领域知识、选中节点、当前视角、探索路径与历史，回答时区分「知识库已有 / 合理推导 / 未知」。

### 配置模型服务（OpenAI 兼容）

两种方式，任选其一：

**A. 界面配置（推荐本地使用）**

右侧 Copilot → 「模型设置」，填写服务地址、模型名、API Key。

- 凭证默认只存在当前标签页的 `sessionStorage`；**只有勾选「记住凭证」才会写入 `localStorage`**；
- 请求经 `/api/copilot` 本地代理转发，凭证不进入前端代码、构建产物或 Git 仓库。

代理对两种模式做了隔离：

| 模式 | 条件 | 地址 | 凭证 |
|---|---|---|---|
| 服务端模式 | 未填 API Key，服务端设置了 `ATLAS_API_KEY` | **只能是服务端 `ATLAS_BASE_URL`**，客户端传 `baseUrl` 会被拒绝 | 服务端环境变量 |
| 用户自定义模式 | 填写了 API Key | 必须由用户同时填写 | 用户自己的 Key，绝不继承服务端凭证 |

代理默认只接受同源或 `ATLAS_ALLOWED_ORIGINS` 白名单内的 `application/json` 请求；
`npm run serve` 默认绑定 `127.0.0.1`；上游错误正文不会转发给客户端。

**B. 服务端环境变量**

```bash
cp .env.example .env      # 按需填写（.env 已被 gitignore）
ATLAS_BASE_URL=https://api.openai.com/v1 \
ATLAS_MODEL=gpt-4o-mini \
ATLAS_API_KEY=sk-... \
npm run serve
```

**C. 复用本机 Pi 的 provider 配置（推荐本地开发）**

如果这台机器已经用 Pi 配置过模型（`~/.pi/agent/models.json`、`models-store.json`、`auth.json`），
服务端会**自动只读解析**当前 provider（`PI_PROVIDER` → `settings.json` 的 `defaultProvider`）
以及模型（`PI_MODEL` → `defaultModel`），把它的 `baseUrl` 与凭证用于 Copilot：

- 优先级：`ATLAS_*` / `OPENAI_*` 环境变量 > 本机 Pi 配置；
- 只支持 OpenAI 兼容（`api` 含 `openai`/`completions`）的 provider；
- 凭证只存在于服务端内存，不写入前端、构建产物、Git 或日志；
- 客户端仍然不能指定地址来使用服务端凭证（会返回 `config_conflict`）；
- 状态接口只返回 `source: "pi"`，不返回地址、模型或 Key。

可用 `GET /api/copilot/status` 自查：`{"serverKeyConfigured":true,"source":"pi"}`。

打开页面里的「模型设置」可以看到服务端**当前生效的配置**（来源、provider、模型、域名），
但不会显示凭证；输入框留空即代表使用服务端配置。

Copilot 通过结构化操作控制地图，**所有操作都在客户端校验**，未知节点 / 未知视角 / 非法参数一律拒绝，且 Copilot 不能修改知识数据：

| 操作 | 参数 | 说明 |
|---|---|---|
| `focus_node` | `nodeId` | 定位并打开某节点 |
| `highlight_nodes` | `nodeIds[]`（≤12）, `label?` | 高亮一组节点 |
| `expand_neighbors` | `nodeId`, `depth?`(1/2) | 展开邻居关系 |
| `switch_view` | `viewId` | 切换观察视角 |
| `show_path` | `pathId` | 打开认知路径并切到对应视角 |
| `compare_nodes` | `nodeIds[]`（2–4） | 并排对比节点 |

没有模型服务时，Copilot 使用**本地知识规则**回答（界面明确标注「本地规则回答（未连接模型）」），并同样通过校验后的操作联动地图。

## 5. 工程

```bash
npm run test         # Vitest：知识数据校验 + 核心逻辑 + 经济模型 + 布局
npm run test:e2e     # Playwright：真实浏览器端到端
npm run typecheck    # tsc --noEmit
node scripts/screenshot.mjs   # 生成 docs/screenshots（需先 npm run dev）
```

目录：

```
src/core/        Atlas Core：类型、索引、探索状态、Copilot 契约、经济模型、数据校验
src/domain/      领域知识数据（短剧与 AI 内容生产）+ 领域元数据
src/ui/          认知界面：React Flow 地图、档案、Copilot、经济模型
server/          最小 Copilot 代理 + 静态服务（无业务后端）
tests/           单元测试、端到端测试、Mock 模型服务
docs/            P0001 任务书、状态、架构决策、验证记录、运行截图
```

## 6. 已知限制

- 知识覆盖是「够用且真实」而非穷尽；个别细分工具与地区性规则未展开。
- 分层与关系是观察框架，同一主体可能同时属于多个位置（数据里通过关系而非层级表达）。
- Copilot 的**真实模型调用尚未在本环境验收**（无可用凭证）：契约测试使用本地 Mock，详见 `docs/verification/`。
- 桌面优先，未针对移动端做专门适配。
- 经济模型全部为演示参数，不能用于真实投资或定价决策。
