# Industry Atlas · 产业认知地图

**看懂一个产业，而不只是了解它的名词。**

Industry Atlas 是一个面向产业学习与探索的交互式知识地图。它将产业结构、技术依赖、商品交易、商业模式、资金流向和经济机制组织在同一个认知空间中，帮助用户从整体结构逐渐深入到具体问题。

首个知识领域：**短剧与 AI 内容生产产业**。

支持中文与 English，核心知识地图及经济模型均可离线运行。

![Industry Atlas 产业经济模型工作区](docs/screenshots/p0005-01-directory.png)

## 为什么做 Industry Atlas？

当我们进入一个陌生行业时，最难的往往不是查找某个概念，而是不知道应该了解什么，以及不同知识之间有什么联系。

Industry Atlas 不预设用户是创作者、投资者或创业者，而是从独立观察者的角度回答三个问题：

- **产业如何组成？** 有哪些技术、产品、参与者和上下游关系？
- **商业如何运转？** 谁创造价值、谁付费、资金如何流动？
- **经营如何成立？** 成本、收入、产能和风险如何影响最终结果？

它不是短剧制作工具，也不是投资预测平台。它的目标是帮助人建立对产业的系统认知。

## 核心能力

| 能力 | 可以做什么 |
| --- | --- |
| 产业地图 | 按产业结构、生产流程、技术依赖、参与主体等不同视角探索知识 |
| 层级与横切探索 | 从基础设施到分发变现，逐层展开，并观察跨层商业及治理机制 |
| 知识档案 | 查看通俗解释、专业定义、上下游关系、经营方式、风险与证据 |
| 商品图谱 | 了解产业中可交易的商品、服务、交易标的及公开市场样本 |
| 认知路径 | 围绕具体问题逐步探索，而非按固定章节阅读 |
| 概念辨析 | 比较容易混淆的技术、商业和经济术语 |
| 经济模型 | 调整参数，观察成本、利润、现金流、产能和投资回收的变化 |
| AI Copilot | 结合当前知识与探索上下文进行解释、定位、比较和地图联动 |

同一套知识支持多种观察视角；切换视角或语言不需要重新建立知识结构。

## 从产业结构到经济机制

经济模型不只是计算器，而是用来理解经营条件及变量之间的关系。

当前工作区包含 50 个经济模型，其中 20 个支持交互计算，并提供 7 条经济认知路径。覆盖成本结构、单位经济性、获客与留存、资金周转、投资评价、产能瓶颈及产业变现等主题。

### 成本交叉：自购 GPU 还是租用？

![GPU 自购与租用成本比较](docs/screenshots/p0005-02-gpu-own-vs-rent.png)

### 现金流：为什么盈利也可能缺钱？

![现金流与累计利润](docs/screenshots/p0005-03-cash-flow.png)

### 端到端经营：局部降本对整体利润有什么影响？

![单部短剧端到端经营情景](docs/screenshots/p0005-05-em49-scenario.png)

所有经济示例均采用明确标注的演示假设，不代表真实企业经营数据、行业统计或收益预测。

## 快速开始

建议使用 Node.js 22.12+（或满足项目依赖要求的更新 LTS 版本）和 npm。

```bash
git clone -b feat/p0005-economic-models https://github.com/zion999-cmd/industryatlas.git
cd industryatlas
npm ci
npm run dev
```

访问 [http://127.0.0.1:5173](http://127.0.0.1:5173)。

生产模式：

```bash
npm run build
npm run serve
```

访问 [http://127.0.0.1:4173](http://127.0.0.1:4173)。

也可在 macOS / Linux 使用后台启停脚本：

```bash
npm start -- --dev
npm stop
```

生产后台运行使用 `npm start`，日志位于 `.run/atlas.log`。

无需配置 API Key 即可使用知识地图、经济模型及 Copilot 本地规则回答。

## AI Copilot

Copilot 可以结合知识档案、当前地图视角、探索路径与经济模型上下文进行问答。它能够控制地图的定位、高亮、邻居展开、视角切换和节点比较，但不能修改知识数据。

![Copilot 经济模型解释](docs/screenshots/p0005-07-copilot-economics.png)

连接 OpenAI 兼容模型服务有三种方式：

- **界面配置：** 打开 AI Copilot → 模型设置，填写服务地址、模型名称和自己的 API Key。凭证默认保存在当前标签页会话中。
- **本机 Pi：** 在已配置兼容 provider 的机器上，服务端可以只读复用本机 Pi 的模型配置。界面留空即可使用服务端配置。
- **环境变量：** 配置完整的服务端地址和凭证，例如通过终端设置以下环境变量，再执行 `npm run dev` 或 `npm run serve`。

```bash
export ATLAS_BASE_URL=https://api.openai.com/v1
export ATLAS_MODEL=gpt-4o-mini
export ATLAS_API_KEY='<your-api-key>'
```

使用后台启动脚本时，也可将配置写入本地 `.env`（参考 [.env.example](.env.example)）。不要提交真实凭证；环境变量的地址与 Key 必须成对配置，不与 Pi 凭证混用。

本项目默认仅监听本机地址。代理包含 Host / Origin 校验及凭证隔离机制，禁止在非本机绑定下使用服务端凭证。当前没有公网认证或多租户能力，请勿直接部署到公网。

没有模型服务时，将明确降级为本地规则回答。

## 知识体系

知识与呈现逻辑分离。当前领域采用五层产业结构及横切观察维度：

| 层级 | 观察对象 |
| --- | --- |
| L0 · 基础设施 | 算力、云服务、存储与网络 |
| L1 · 模型能力 | 文本、图像、视频、音频及理解能力 |
| L2 · 工具建造 | Prompt、Skill、MCP、Agent、工作流及工具产品 |
| L3 · 内容生产 | 剧本、资产、制作流程、人员与交付 |
| L4 · 分发变现 | 平台、观众、投流、广告、付费与分账 |
| X · 横切体系 | 跨层主体、商业模式、价值、资金、风险与治理 |

知识内容区分可核实事实、行业通行做法、演示假设、案例参数及待确认事项。商品样本附带来源和证据边界，不将商品存在性等同于销量、效果或盈利。

完整知识底稿：

- [产业认知知识底稿](docs/knowledge/short-drama/knowledge-baseline.md)
- [产业商品图谱](docs/knowledge/short-drama/product-landscape.md)
- [经济认知模型](docs/knowledge/short-drama/economic-models.md)

英文版表达同一套知识，保留原有市场背景和人民币口径，而不是独立的海外产业数据库。

![English economic workspace](docs/screenshots/p0005-06-english.png)

## 项目结构

技术栈：React、TypeScript、Vite、React Flow、Node.js、Vitest、Playwright。

```text
src/
  core/        知识索引、探索状态、经济计算及 Copilot 契约
  domain/      领域知识及结构化数据
  i18n/        双语资源
  ui/          地图、知识档案、经济模型及交互组件
server/        本地静态服务与模型代理
scripts/       启停、知识生成与校验工具
tests/         单元测试与浏览器端到端测试
docs/          知识底稿、任务规划、验证记录与截图
```

知识底稿与应用数据不是实时同步的数据库；修改底稿后仍需整理相应结构化数据、更新翻译及验证，再重新构建。

开发校验：

```bash
npm run validate
npm run typecheck
npm run test
npx playwright install chromium
npm run test:e2e
npm run build
```

更多工程资料见 [项目状态](docs/status.md)、[Proposal](docs/proposals/) 与 [验证记录](docs/verification/)。

## 当前边界

- 首个领域聚焦短剧与 AI 内容生产，知识覆盖并非穷尽。
- 桌面端优先，尚未针对移动端优化。
- 经济模型用于认知和情景分析，不替代实际财务、投资或经营决策。
- Copilot 的回答能力取决于所接入的模型，不能视为经过全面验证的行业专家系统。

**Industry Atlas — 从知识结构到产业认知。**
