# P0005 验证记录 — 产业经济认知模型体系

- 分支：`feat/p0005-economic-models`
- 基线：`c5b9b03`
- 底稿 SHA-256：
  - `knowledge-baseline.md` = `3d47123437c99fec7f4f3af15994ff79a7ff1b3acf535e3888bd078941398345`
  - `product-landscape.md` = `8abcceeec060f6c1e929136250b978b2cfe67bfc3183a7752cb87a0c75ab6c87`
  - `economic-models.md` = `1fb08637d389d1fca469743d7d81ca1c60c95727800b2129f6eec727a3d86c73`

## 1. 知识覆盖

- 50 个 EM 档案（EM01–EM50），20 个交互、30 个静态；字段完整（名称/英文名/问题/理论/公式/演示/边界/可视化/关联模型/实体/来源/证据）。
- 16 条经济来源；T 类模型均带来源，M 类模型明确标注「机制推导，无外部来源」，不虚构链接。
- 7 条经济路径；原有 7 条产业路径未修改。
- 明细见 `docs/verification/P0005-models.md`。

## 2. 计算验收（单元测试）

`tests/unit/economic-models.test.ts`（24 项）：

- EM01–EM04、EM10/11/13/14/16/17/19/26/29/30/33/36/38/42/44 按底稿示例逐项校验；
- EM49 全部基准与变化场景由函数计算：
  - 基准：400 次 / 800 生成 / 20000 制作 / 85000 综合成本 / 5000 结果；
  - 生成价格 −50%：400 / 19600 / 5400；
  - 合格率 50%：400 / 19600 / 5400；
  - 投流 −10%：10000；
  - 价格减半 + 投流 −10%：10400。
- 非法输入、零分母、不可行、无定义分别返回状态与 `null`，不归零；
- NRR 125%/150%、ROI 2300% 等合法超过 100%；
- 原有 5 个计算器回归测试未修改并继续通过。

## 3. 产品验收（E2E）

`tests/e2e/economic-workspace.spec.ts`（8 项）：

- 目录 50/50、8 维筛选、L0/X 层级筛选、仅交互 20、编号搜索；
- EM49 五个底稿场景；
- 四类图表（EM30 交叉曲线、EM14 现金时序、EM44 分解条形、EM26 敏感性）；
- 工作区内中英切换保留参数与结果；
- 静态模型（EM05）完整档案；
- 从 GPU 集群档案进入 EM29，再从模型返回产业节点；
- 7 条经济路径逐条可访问并前后导航；
- 「问 Copilot」传递 EM 编号、参数与结果；Mock 探针确认上下文字段；
- 关闭工作区后地图选中与视角不变；默认地图回归通过。

## 4. Copilot 与经济知识

- `retrieveEconomicModels()` 支持编号、名称、问题、公式、相关实体检索；
- 知识简报增加模型编号、公式、演示、边界、相关节点；
- 系统提示包含经济模型目录；工作区上下文包含当前参数与结果；
- 真实模型冒烟（`deepseek-flash`）回答 EM49 投流 −10% 的经营结果并说明假设边界，同时联动地图视图/高亮（见截图 `p0005-07`）。

## 5. 国际化

- 50 个模型英文档案无中文残留；语言切换不重置参数（E2E）；
- 工作区 UI、图表标题/图例、异常状态、场景按钮均双语；
- 英文覆盖校验与 UI 字典扫描继续通过。

## 6. 顺手收口

- `opsToActions()` 的 `pickViewForNode` 使用 `current.viewId`；新增顺序操作测试确认不会重复切视图。
- 代理运行期再次检查非本机绑定 + 服务端凭证，返回 503；Vite `host: true` 归一化为 `0.0.0.0` 并拒绝带凭证启动。新增单测。

## 7. 测试结果

```
npm ci               → ok
npx tsc --noEmit     → 0 error
npx vitest run       → 190 passed
npx playwright test  → 74 passed
npm run validate     → 445 实体 / 858 关系 / 13 视角 / 50 经济模型 / 0 error
npm run build        → ✓
```

## 8. 截图

- `docs/screenshots/p0005-01-directory.png`
- `p0005-02-gpu-own-vs-rent.png`
- `p0005-03-cash-flow.png`
- `p0005-04-unit-economics.png`
- `p0005-05-em49-scenario.png`
- `p0005-06-english.png`
- `p0005-07-copilot-economics.png`

## 9. 已知限制

- 30 个静态模型只提供档案/公式/示例，不含参数交互；
- EM17 的 IRR 保留底稿静态示例，不做数值求根；非传统现金流多解不在首期；
- EM11 使用常数流失简化模型，完整队列模型仅静态说明；
- 经济模型示例全部为 H 演示值，非行业数据；
- M 类模型无外部来源，界面已明确；
- 来源链接为理论/计费口径参考，非市场参数；
- 图形为固定 SVG 表达，不是通用图表/仿真引擎；
- 经济模型工作区在窄屏下仅做栅格收缩，未做移动端专门设计。

## 10. 新克隆验证

在全新目录 clone `feat/p0005-economic-models`（`d042fac`）后执行：

```
npm ci                → ok
npx tsc --noEmit      → 0 error
npx vitest run        → 190 passed
npx playwright test   → 74 passed
npm run validate      → 445 实体 / 858 关系 / 13 视角 / 50 EM / 16 来源 / 7 路径 / 0 error
npm run build         → ✓
```

三份知识底稿 SHA-256 与文首一致。

## 11. 构建产物与凭证

- `dist/` 扫描 `sk-[A-Za-z0-9]{12,}`、`ATLAS_API_KEY=`、`apiKey=`：无匹配；
- `.env` 仍被 gitignore；
- 未提交任何真实凭证。
