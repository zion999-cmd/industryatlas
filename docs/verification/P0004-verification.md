# P0004 验证记录 — 产业层级完整探索

- 分支：`feat/p0004-level-exploration`
- 基线：`feat/p0003-i18n @ 1362b79`
- 知识底稿 SHA-256（未变）：
  - `knowledge-baseline.md` = `3d47123437c99fec7f4f3af15994ff79a7ff1b3acf535e3888bd078941398345`
  - `product-landscape.md` = `8abcceeec060f6c1e929136250b978b2cfe67bfc3183a7752cb87a0c75ab6c87`

## 1. 实际层级数量（由代码数据计算）

| 层级 | 知识总数 | 默认骨架纳入 | 展开后纳入 |
|---|---:|---:|---:|
| L0 基础设施层 | 11 | 8 | 11 |
| L1 模型能力层 | 30 | 9 | 30 |
| L2 工具与建造层 | 45 | 10 | 45 |
| L3 内容生产层 | 52 | 11 | 52 |
| L4 分发与变现层 | 70 | 18 | 70 |
| X 横切体系 | 237 | 0 | 按分组（9 组）累计 |

合计实体 445；横切 237 = 显式 X 17 + 无 levelId 的跨层实体 220。

## 2. 自动化验证

```
npx tsc --noEmit     → 0 error
npx vitest run       → 130 passed（新增 level 9 项 + P0003 收口 19 项）
npx playwright test  → 52 passed（新增层级探索 7 项）
npm run build        → ✓
```

新增 `tests/unit/level.test.ts`：

- 默认计数 L0 8/11、L1 9/30、L2 10/45、L3 11/52、L4 18/70、X 0/237；
- 展开后 `visible === total`，横切按分组计数，隐藏数正确；
- 非产业结构视角的计数是本视角纳入，不冒充结构视角；
- 展开集合包含该层全部实体且无重复；
- 多层级独立展开/收起、视角切换保留、Reset 清空；
- 展开/收起不改变 selectedId / pathId / trail；
- 布局含全部 11 / 70 个节点、ID 唯一、无矩形重叠；横切分组进入 X 带。

新增 `tests/e2e/level-exploration.spec.ts`（7 项）：

- 默认骨架与「纳入 / 总数」；地图内展开 L0（11 节点，含 `network`、`cloud-vendor`、`chip-maker`）；
- 新节点可打开档案；收起后恢复 8 骨架，选中节点作为「视角外」保留；
- 左侧与地图控件同步；L2 45/45；
- L4 完整展开 70 个不同实体；L1+L4 同时展开互不影响；
- X 抽屉按组浏览、`x-map-*` 单组上图、237 中的 55 个可上地图且不一次铺开；
- 语言切换保留展开与计数（英文 `11 / 11`）；Reset 恢复 8/11；
- 视角切换再返回保留展开。

## 3. 实际运行检查

- L4 完整展开：DOM 中 L4 节点 70 个、ID 唯一；矩形两两不重叠（单测与浏览器实测）。
- 多层级展开（L0+L1+L4）：节点 108+，边约 107 条（仍受主干关系与权重过滤），无持续动画。
- 横切分组：9 组，实体总数 237；单组上图后 X 带计数同步（如 business 55/237）。
- 视口：语言切换不改变 `.react-flow__viewport` transform；展开层级不强制重新 fitView，用户可自行平移/缩放。
- 语义缩放：主动展开的层级节点在 `far` 级仍显示，不被当作非锚点隐藏。

## 4. 截图

| 文件 | 内容 |
|---|---|
| `docs/screenshots/p0004-01-default.png` | 默认产业结构骨架 |
| `docs/screenshots/p0004-02-l0-expanded.png` | L0 完整展开 11/11 |
| `docs/screenshots/p0004-03-l4-expanded.png` | L4 完整展开 70/70（全景） |
| `docs/screenshots/p0004-04-x-groups.png` | 横切体系分组浏览 |
| `docs/screenshots/p0004-05-x-on-map.png` | 单个横切分组上图 |
| `docs/screenshots/p0004-06-en-expanded.png` | 英文界面下的层级展开与计数 |

生成脚本：`node scripts/screenshot-p0004.mjs`（需运行中的开发服务）。

## 5. 已知限制

- 全景查看 L4 时缩放很小（约 0.2），文字不可读，仅用于结构总览；需要阅读时放大即可（语义缩放会逐步显示非锚点）。
- 展开全部 L0–L4 会得到接近全量 445 实体中的 208 个层级内实体，画布很长；未做虚拟化，但当前规模下布局与渲染仍为一次性确定性计算。
- X 抽屉首屏只展开前两组，其余按需展开；未提供搜索/分页（237 个实体在 9 组内可滚动访问）。
- 左侧计数是「视角纳入」，缩小时肉眼看到的更少；界面已明确说明，不做视口级动态计数。
- 层级展开状态不写入 URL，也不跨浏览器会话持久化（与选择/视角一致）。
- 未做移动端适配；窄屏下左侧导航与地图控件仍按桌面布局。

## 6. 右侧面板宽度可调（同分支 UI 局部优化）

| 验收项 | 结果 |
|---|---|
| 默认宽度 | 396px（与优化前一致） |
| 拖动 | Pointer Events；向左拖变宽，地图实时收缩 |
| 宽度上下限 | ≥280px；≤工作区 60%；地图至少 320px |
| 双击 | 恢复 396px（窗口过窄时按约束恢复） |
| 持久化 | 写入 `localStorage.industry-atlas.right-panel-width`，刷新后恢复 |
| 共享宽度 | 档案 / Copilot 共用；Tab、语言、视角切换不重置 |
| 拖动安全 | `pointer capture` + `body.resizing-panel`：不可选文本、地图不响应指针；viewport transform 不变 |
| 窄窗口 | 1000px → 面板 ≤438、地图 ≥320；900px → 面板 ≤338、地图 ≥320 |
| 双语 | 分隔条 aria-label/title 中英文 |

新增测试：

- `tests/unit/panel-width.test.ts`（5 项）：默认值、最小/最大、60%、地图 320px、窄窗优先最小宽度。
- `tests/e2e/panel-resize.spec.ts`（6 项）：拖动/自适应/视口不变；上下限与双击；刷新/Tab/语言保持；窗口缩小；拖拽在窗口外结束不残留 `resizing-panel`；只点击分隔条不残留拖动状态。

截图：`docs/screenshots/p0004-07-panel-resized.png`。

拖动状态兜底：窗口级 `pointerup`/`pointercancel` 捕获、`blur` 与 `visibilitychange` 都会结束拖动并移除 `body.resizing-panel`，避免光标卡在 `col-resize`、地图/面板被 `pointer-events: none` 挡住。

复测：`tsc` 0 error；`vitest` 135 passed；`playwright` 58 passed；`build` ✓。

## 7. 全局稳定性收口（2026-12-07）

### 7.1 审查意见核实

| # | 意见 | 核实 | 证据 |
|---|---|---|---|
| 1 | 层级展开污染 tech 等 stack 视角 | **属实** | `mapModel` 无条件传 `expandedLevels`，`stackLayout` 无条件消费；tech 也是 stack |
| 2 | 横切分组跨视角展开失效 | **属实** | `XBrowser` 只 `toggleXCluster`，不切视角；历史已展开时再点会反向收起 |
| 3 | 探索历史恢复错误 | **属实** | `PathBar` 先 switchView 再用旧 state `focusNode`；`goBack` 只剩一条时清空选中但保留历史 |
| 4 | Copilot 多操作基于初始状态；无客户端上限 | **属实** | `opsToActions` 闭包用传入 state；`runOps` 未限 3，且丢弃了 `opsToActions` 返回的 rejected |
| 5 | validateOp 未用当前语言；AI/IP/UI 被分词过滤 | **部分属实** | 分词过滤属实；`validateOp` 本身支持 locale，但 Copilot 调用未传；中文模式未用英文别名字段 |
| 6 | 关联案例不可访问、未入简报 | **属实** | `cases` 在 `HIDDEN_FIELDS`，无展示；`buildKnowledgeBrief` 未读取 |
| 7 | 代理 Host 自证信任、无 Origin 全放行、环境变量/Pi 可错配 | **属实** | `checkRequestOrigin` 用 origin.host === headers.host；无 Origin 直接通过；配置按字段分别回退 |
| 8 | `npm run validate` 指向不存在脚本 | **属实** | `scripts/validate-knowledge.mjs` 不存在 |

同时核实关系数为 **858**（任务书写的 852 为旧值）；本轮未增删知识，858 保持不变。

### 7.2 修复与回归测试

1. **层级展开隔离**：`buildMapModel` 仅在 `supportsLevelExpansion(view)` 时传展开状态；stack 布局只有 structure 输出层级计数与 `level` 元数据。
   - `tests/unit/p0004-stability.test.ts`：tech 与默认布局完全一致、无 level 元数据、structure 恢复；
   - E2E：structure 展开 L0/L4/X → tech/money 无展开节点与控件 → 返回 structure 全部恢复。
2. **横切跨视角**：XBrowser 先切 structure 再确保展开；`onMap` 仅在 structure 下视为已上图；实体点击切 structure + 展开分组 + 选中。
   - E2E：money 首次展开、已展开历史下再次点击不收起、money 点击实体后节点选中与档案一致。
3. **历史恢复**：新增 `restoreTrail`，恢复 viewId/nodeId 并截断；`goBack` 最后一条同时清空历史；视角外节点仍以临时焦点上图。
   - 单测：早期面包屑、连续返回、最后一条、视角外节点；E2E：三视角探索 + 面包屑 + 返回。
4. **Copilot 顺序与上限**：`opsToActions` 维护 `current` 状态；`MAX_OPS = 3`；超额 rejected 透传到对话。
   - 单测：switch_view→focus_node、show_path→focus_node、focus_node→highlight、超额、合法/非法混合、英文提示；
   - E2E：Mock 返回 4 个操作 → 只执行 3 个并显示英文 `At most 3 map operations`；非法节点英文提示。
5. **英文检索**：短缩写白名单（AI/IP/UI/API/MCP/ROI/ROAS/CPM/CPC/CPA/CTR/TTS/ASR/LLM/GPU/SDK/UGC/PGC/AIGC/SaaS/RAG/KPI/LTV/ARPU/MRR/DAU/MAU/GMV/SKU/SEO/3D/2D）；中文模式匹配 `entity.en` 别名；完整单词边界。
   - 单测：AI/IP/MCP 命中、中文模式 MCP、无任意子串误命中、中文回归。
6. **关联案例**：Dossier 新增「关联案例」（名称 + 事实性质，点击 `focusNode`）；简报补最多 2 个案例，预算 7600 严格截断。
   - 单测：case-99-direct 简报含 case-99-funnel、英文简报无中文、提示长度受限；
   - E2E：从 X 打开 case-99-direct → 关联案例 → 跳转 case-99-funnel。
7. **代理安全**（`server/security.mjs`）：
   - Host 白名单（本机别名 + 当前端口；`ATLAS_TRUSTED_HOSTS` 可追加）；
   - Origin 必须属于可信 Origin 或 `ATLAS_ALLOWED_ORIGINS`；`cross-site` 拒绝；
   - 无 Origin 仅在绑定 loopback 时允许；
   - `assertSafeBind`：非 loopback + 服务端凭证（环境变量或 Pi）→ 拒绝启动；
   - 环境变量 `ATLAS_API_KEY` 与 `ATLAS_BASE_URL` 必须成对，禁止与 Pi 跨来源拼装；用户自带凭证模式不受影响。
8. **validate**：新增 `scripts/validate-knowledge.mjs`，通过 Vite SSR 加载领域数据执行 `validateDomain`；当前 445/858/13/0 error。

### 7.3 安全验证（虚构凭证 / 本地 Mock）

| 场景 | 结果 |
|---|---|
| 本机可信 Host + 同源 Origin | 200 |
| 非可信 Host（Origin 与 Host 一致） | 403 `host_not_allowed` |
| 非法 Origin | 403 `origin_not_allowed` |
| 跨站 `Sec-Fetch-Site: cross-site` | 403 |
| 无 Origin 的本机脚本 | 允许（仅 loopback 绑定） |
| 非本机绑定 + 无 Origin | 403 `origin_required` |
| `HOST=0.0.0.0` 且存在服务端凭证 | 启动失败 |
| 环境变量只有 Key 或只有 Base URL | 500 `server_misconfigured` |
| 用户自带凭证 + 服务端配置错配 | 正常用户模式，不受影响 |
| 服务端 Key 发往客户端地址 | 400 `config_conflict`（未发起上游请求） |
| 上游错误不泄露正文/凭证 | 502 泛化消息 |

生产服务实测（`PORT=4180`）：可信 `200`、evil Host `403 host_not_allowed`、evil Origin `403 origin_not_allowed`。
未使用任何真实 Key 向非可信地址发请求。

### 7.4 知识完整性 / 构建产物

- `npm run validate`：445 实体 / 858 关系 / 13 视角 / 64 商品 / 26 来源 / 7 模型 / 0 error。
- 两份知识底稿 SHA-256 未变（见文首）。
- `dist/` 扫描 `sk-[A-Za-z0-9]{12,}`、`ATLAS_API_KEY=`、`apiKey=`：无匹配。
- Git 工作区无 `.env`、无凭证文件。

### 7.5 测试

```
npm ci               → ok
npx tsc --noEmit     → 0 error
npx vitest run       → 164 passed
npx playwright test  → 65 passed
npm run validate     → 0 error
npm run build        → ✓
```

## 8. 新克隆验证

在全新目录 clone `feat/p0004-level-exploration` 的稳定性收口提交 `c1160ca` 后执行：

```
npm ci                → ok
npx tsc --noEmit      → 0 error
npx vitest run        → 164 passed
npx playwright test   → 65 passed
npm run validate      → 0 error
npm run build         → ✓
```

两份知识底稿 SHA-256 与仓库内记录一致（见文首）。

## 9. 真实模型验证状态

安全整改后在开发服务（loopback + 同源 Origin）执行了一次真实 Pi provider 冒烟：

```
POST /api/copilot → mode=server, model=deepseek-flash, content="OK"
```

证明 Host/Origin 校验不会阻断正常本机调用，且服务端 Key 未出现在响应中。
本轮未重新进行完整的中英文多轮联动评测，不以该单次结果代表全环境验收。
