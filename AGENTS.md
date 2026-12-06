# AGENTS.md — Industry Atlas 工程协作要求

## 产品主线（不可漂移）

1. **目标用户是完全不懂产业的人**。任何功能先问：这能不能让小白更快看懂这个产业？
2. 独立观察者立场：不预设用户是创作者、投资者、工具开发者或创业者；不推销课程、工具、投资建议。
3. 产品驱动，不是研究驱动。不以知识条目数量、文档数量或代码量作为进度。
4. 不把 P0001 扩展成：自动化研究 Agent、知识采集平台、多 Agent 系统、通用知识图谱服务、账号权限体系、收费后台、多领域管理后台。

## 架构约定

- 三层分离：`src/ui`（Presentation）→ `src/core`（Atlas Core）→ `src/domain`（领域知识）。
- **核心不得硬编码短剧领域概念**。L0–L4 层级、分组、关系统型、实体类型全部由 `src/domain/data/meta.ts` 声明。
- 领域知识必须是独立数据（`src/domain/data/*.ts`），不得写进组件。
- 关系必须有通俗说明和事实性质；不得默认建立「固定交易关系」。
- 知识数据不得出现占位文本（`TODO`、`待补充`、Lorem Ipsum、空字段）。`tests/unit/knowledge.test.ts` 会把关。
- 任何金额、转化率、市场数字必须标注为 `假设` / `案例参数` / `待确认`，禁止伪造市场评分。
- Copilot 只能通过 `CopilotOp` 操作地图，操作必须经 `validateOp` 校验；Copilot 不写知识数据。

## UI 约定

- 默认不展示全部关系（避免密集连线）；选中节点后只显示相关关系。
- 视角切换保留当前探索对象。
- 语义缩放：缩小看骨架（只留锚点节点），放大看细节。
- 所有面板文案用简体中文，术语首次出现要给通俗解释。
- 新增视角/路径时必须更新 `readingGuide` 与左栏导航。

## 安全

- 禁止把 API Key 写入代码、构建产物、Git、示例或截图。
- 模型调用只走 `server/copilot.mjs`（开发态由 Vite 中间件挂载，生产态由 `server/serve.mjs` 挂载）。
- 代理不得回显凭证；错误信息不得包含 Key。

## 验证要求

提交前必须通过：

```bash
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

新增知识 → 必须仍然通过 `validateDomain`（无悬空引用、无孤岛、无断裂路径）。
新增 Copilot 操作 → 必须补 `validateOp` 的合法/非法用例。
不允许把 Mock 模型的测试结果表述为「真实模型验收通过」。

## 文档

- 产品状态：`docs/status.md`（保持真实，写清楚未完成项）
- 任务书：`docs/proposals/P0001.md`
- 架构决策：`docs/adr/`
- 验证记录：`docs/verification/`
- 截图：`docs/screenshots/`（用 `scripts/screenshot.mjs` 生成，不手工摆拍）
