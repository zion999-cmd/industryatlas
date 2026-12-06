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

## 7. 新克隆验证

在全新目录 clone `feat/p0004-level-exploration`（`95fc66b`）后执行：

```
npm ci                → ok
npx tsc --noEmit      → 0 error
npx vitest run        → 130 passed
npx playwright test   → 52 passed
npm run build         → ✓
```

两份知识底稿 SHA-256 与仓库内记录一致（见文首）。
