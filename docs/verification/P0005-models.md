# P0005 经济模型覆盖记录

- EM 档案：50 个（EM01–EM50）
- 首期交互：20 个
- 静态档案：30 个
- 经济来源：16 条（S01–S16）

| 编号 | 名称 | 层级 | 类型 | 来源 | 相关实体 | 关联模型 |
|---|---|---|---|---|---|---|
| EM01 | 成本结构与单位成本 | X, L0, L1, L2, L3, L4 | 交互 | S01 | 3 | EM02, EM03, EM18 |
| EM02 | 单位贡献与经营结果 | X, L2, L3, L4 | 交互 | S01 | 3 | EM03, EM04, EM10, EM36 |
| EM03 | 盈亏平衡与目标利润 | X | 交互 | S01, S02 | 3 | EM02, EM04, EM18 |
| EM04 | 安全边际与经营杠杆 | X | 交互 | S03 | 3 | EM02, EM03, EM26 |
| EM05 | 混合销售与贡献结构 | X, L2, L4 | 静态 | S01 | 3 | EM02, EM21, EM25 |
| EM06 | 相关成本与沉没成本 | X | 静态 | S04 | 3 | EM07, EM08, EM16 |
| EM07 | 自制与外购 | X, L0, L1, L2, L3 | 静态 | S04, S05 | 3 | EM06, EM08, EM30, EM33 |
| EM08 | 机会成本与资源配置 | X | 静态 | S04 | 3 | EM06, EM07, EM21 |
| EM09 | 定价与需求弹性 | X, L2, L4 | 静态 | S01 | 3 | EM02, EM26 |
| EM10 | 获客成本与回收期 | X, L2, L4 | 交互 | S07 | 3 | EM11, EM12, EM43 |
| EM11 | 客户生命周期贡献 | X, L2, L4 | 交互 | S07 | 3 | EM10, EM12, EM13, EM26 |
| EM12 | 留存、流失与队列 | X, L2, L4 | 静态 | S07 | 3 | EM10, EM11, EM13 |
| EM13 | 经常性收入与净收入留存 | X, L2 | 交互 | S07, S08 | 3 | EM11, EM12, EM35 |
| EM14 | 现金流滚动预算 | X | 交互 | S09 | 3 | EM15, EM16, EM17, EM46 |
| EM15 | 营运资本与现金转换周期 | X | 静态 | S09, S10 | 3 | EM14, EM46 |
| EM16 | 投资回收期与简单ROI | X, L0, L2 | 交互 | S11 | 3 | EM17, EM30, EM37 |
| EM17 | 净现值与内部收益率 | X, L0, L2 | 交互 | S11, S12 | 3 | EM14, EM16, EM48 |
| EM18 | 产能与利用率 | X, L0, L3 | 静态 | S01 | 3 | EM01, EM19, EM29 |
| EM19 | 瓶颈与系统吞吐 | X, L3 | 交互 | S06 | 3 | EM18, EM20, EM21, EM40 |
| EM20 | 在制品与交付周期 | X, L3 | 静态 | S13 | 3 | EM19, EM40, EM46 |
| EM21 | 受限资源贡献 | X, L3 | 静态 | S06 | 3 | EM05, EM08, EM19 |
| EM22 | 规模经济与阶梯成本 | X, L0, L3 | 静态 | S01 | 3 | EM01, EM18, EM19 |
| EM23 | 学习曲线 | X, L3 | 静态 | M（无外部来源） | 3 | EM18, EM37, EM39 |
| EM24 | 利润池与价值捕获 | X | 静态 | M（无外部来源） | 3 | EM25, EM45, EM49 |
| EM25 | 纵向整合与内部交易 | X, L0, L1, L2, L3, L4 | 静态 | S04 | 3 | EM07, EM08, EM24 |
| EM26 | 敏感性与情景分析 | X | 交互 | S02 | 3 | EM02, EM03, EM27, EM49 |
| EM27 | 期望收益与损失概率 | X, L4 | 静态 | M（无外部来源） | 3 | EM26, EM28, EM48 |
| EM28 | 风险敞口与压力测试 | X | 静态 | M（无外部来源） | 3 | EM14, EM26, EM27, EM46 |
| EM29 | GPU出租利用率 | L0 | 交互 | S14 | 3 | EM03, EM18, EM30 |
| EM30 | GPU自购与租用 | L0 | 交互 | S14 | 3 | EM07, EM16, EM29, EM33 |
| EM31 | 存储与分发成本 | L0 | 静态 | S14 | 3 | EM01, EM39, EM44 |
| EM32 | 模型调用计费 | L1 | 静态 | M（无外部来源） | 3 | EM33, EM34, EM38 |
| EM33 | API与自部署成本交叉 | L1, L2 | 交互 | S14 | 3 | EM07, EM18, EM30, EM32 |
| EM34 | 多模型路由与升级成本 | L1, L2 | 静态 | M（无外部来源） | 3 | EM32, EM38, EM40 |
| EM35 | 软件订阅与买断 | L2 | 静态 | S07 | 3 | EM11, EM13, EM36 |
| EM36 | 低价商品及后端漏斗 | L2, L4 | 交互 | M（无外部来源） | 3 | EM02, EM03, EM10, EM11 |
| EM37 | 自动化与工作流投资回报 | L2, L3 | 静态 | S04 | 3 | EM08, EM16, EM19, EM23 |
| EM38 | 有效镜头成本与重试 | L1, L3 | 交互 | M（无外部来源） | 3 | EM32, EM34, EM39, EM40 |
| EM39 | 单部作品制作成本 | L3 | 静态 | M（无外部来源） | 3 | EM01, EM31, EM38, EM41, EM49 |
| EM40 | 质量返工与瓶颈成本 | L3 | 静态 | M（无外部来源） | 3 | EM19, EM20, EM38, EM39 |
| EM41 | 版权授权与摊销 | L3, L4 | 静态 | S15 | 3 | EM06, EM39, EM45 |
| EM42 | 投流漏斗与获客 | L4 | 交互 | M（无外部来源） | 3 | EM10, EM43, EM44 |
| EM43 | 投流回报与盈亏阈值 | L4 | 静态 | M（无外部来源） | 3 | EM02, EM10, EM42, EM49 |
| EM44 | IAA广告变现 | L4 | 交互 | S16 | 3 | EM31, EM42, EM45, EM47 |
| EM45 | IAP充值、分账与主体收入 | X, L4 | 静态 | S15 | 3 | EM14, EM24, EM41, EM47 |
| EM46 | 承制项目收付款与账期 | L3, L4 | 静态 | S09, S15 | 3 | EM14, EM15, EM39 |
| EM47 | 混合变现与用户价值 | L4 | 静态 | S16 | 3 | EM11, EM44, EM45, EM49 |
| EM48 | 内容项目组合与风险 | X, L4 | 静态 | M（无外部来源） | 3 | EM17, EM27, EM28, EM49 |
| EM49 | 单部短剧端到端经营模型 | X, L0, L1, L2, L3, L4 | 交互 | M（无外部来源） | 3 | EM26, EM38, EM39, EM43, EM47, EM48 |
| EM50 | 积分预收、消耗与履约 | X, L2 | 静态 | S15 | 3 | EM02, EM14, EM32, EM45 |

## 来源

- S01 [OpenStax Managerial Accounting §3.1 Contribution Margin](https://openstax.org/books/principles-managerial-accounting/pages/3-1-explain-contribution-margin-and-calculate-contribution-margin-per-unit-contribution-margin-ratio-and-total-contribution-margin)
- S02 [OpenStax §3.2 Break-even](https://openstax.org/books/principles-managerial-accounting/pages/3-2-calculate-a-break-even-point-in-units-and-dollars)
- S03 [OpenStax §3.5 Margin of Safety and Operating Leverage](https://openstax.org/books/principles-managerial-accounting/pages/3-5-calculate-and-interpret-a-companys-margin-of-safety-and-operating-leverage)
- S04 [OpenStax §10.1 Relevant Information](https://openstax.org/books/principles-managerial-accounting/pages/10-1-identify-relevant-information-for-decision-making)
- S05 [OpenStax §10.3 Make or Buy](https://openstax.org/books/principles-managerial-accounting/pages/10-3-evaluate-and-determine-whether-to-make-or-buy-a-component)
- S06 [OpenStax §10.6 Constrained Resources](https://openstax.org/books/principles-managerial-accounting/pages/10-6-evaluate-and-determine-how-to-make-decisions-when-resources-are-constrained)
- S07 [Stripe SaaS metrics](https://stripe.com/resources/more/essential-saas-metrics)
- S08 [Stripe Net revenue retention](https://stripe.com/resources/more/net-revenue-retention)
- S09 [OpenStax Finance §19.1 Working Capital](https://openstax.org/books/principles-finance/pages/19-1-what-is-working-capital)
- S10 [OpenStax Finance Ch19 Summary](https://openstax.org/books/principles-finance/pages/19-summary)
- S11 [OpenStax Finance Ch16 Summary](https://openstax.org/books/principles-finance/pages/16-summary)
- S12 [OpenStax Finance §16.2 NPV](https://openstax.org/books/principles-finance/pages/16-2-net-present-value-npv-method)
- S13 [Little’s Law as Viewed on Its 50th Anniversary, reprint](https://projectproduction.org/journal/reprint-littles-law-as-viewed-on-its-50th-anniversary/)
- S14 [Google Cloud GPU pricing (计费机制参考)](https://cloud.google.com/products/compute/gpus-pricing)
- S15 [IFRS 15 Revenue from Contracts with Customers](https://www.ifrs.org/issued-standards/list-of-standards/ifrs-15-revenue-from-contracts-with-customers/)
- S16 [Google AdMob eCPM](https://support.google.com/admob/answer/15337570?hl=en)

## 说明

- 所有演示数值来自经济底稿第 02–05 节，标记 H；模型描述为 T（理论）或 M（机制推导）。
- M 类模型（如 EM23、EM24、EM27）底稿未引用外部来源，界面明确显示「机制推导（M），底稿未引用外部来源」，不虚构链接。
- 每个模型至少关联 3 个现有产业实体；未新增实体、关系或重复模型。
