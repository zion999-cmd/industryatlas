# P0001 知识覆盖核对（对照 `docs/knowledge/short-drama/knowledge-baseline.md`）

- 核对对象：项目负责人持久化的领域知识底稿（45 节 + 附录 A–D），文件 SHA-256 见文末。
- 核对方式：逐章节对照底稿正文，指出每个知识项在 `src/domain/data/` 中的落点、用户实际访问方式与状态。
- 产品现状：**392 个实体 / 564 条关系 / 12 个观察视角 / 30 组概念辨析 / 7 条认知路径 / 5 个计算器**。
- 状态词：完整覆盖 · 部分覆盖 · 缺失 · 需纠正 · 不适用（底稿中的产品设计说明，不转为知识节点）。
- 覆盖不等于实体数量：下面每一行都写明“用户从哪能看到”，而不是“存在一个同名节点”。

> 说明：底稿自身声明（完整性声明、附录 C）原始 DeepSeek 正文与部分 ChatGPT 长文未能恢复，
> 因此本核对**只对已取得的底稿正文负责**，不声称核验过未获得的原始对话。
> 底稿中属于工程/产品设计要求的内容（如“如何做交互”“不要建通用平台”）标记为「不适用」。

---

## 第一部分：认知目标与观察方法

| 底稿条目 | 实现位置 | 用户访问方式 | 状态 | 备注 |
|---|---|---|---|---|
| 01 产业认知地图是什么（认知 ≠ 制作教学 ≠ 创业推荐） | README 定位、`AGENTS.md` 产品主线、App 空态文案 | 首屏右栏空态、README | 完整 | 属产品定位，不建知识节点 |
| 01 区别产业认知 / 商业分析 / 商业咨询 | `value-capture`、`case-extension-paths` 档案、`profit-pool` 方法 | Copilot 提问、案例档案 | 完整 | 商业咨询数据采集明确不在范围内 |
| 02 十一个观察维度 | 12 个视角：结构 / 流程 / 技术 / 主体 / 商业模式 / 资金 / 价值 / 风险 / 经济 / 交易市场 / 产品与客户 / 分析方法 | 顶部视角切换、左栏「当前视角」 | 完整 | 视角数多于 11，因拆出「交易市场 / 产品与客户 / 分析方法」 |
| 02 一个平台同时承担多种角色 | `platform` 档案 + `multi-sided-market` + `control-rights` + 交易市场关系 | 点「内容平台」档案、资金/价值视角 | 完整 | |
| 03 对象类型与关系语义（17 类对象、18 种关系） | `meta.entityTypes`（19 类，含 market/product_role/method/unverified）+ `meta.relationGroups`（含 `trades_in`、`complements`、`substitutes`、`feeds_back`） | 左侧图例、连线标签、档案 | 完整 | 关系类型按底稿语义补充 |
| 03 同名对象不混用 | 30 组 `contrasts`（含“模型/能力/API/软件”“Prompt/Skill/MCP”等） | 顶部「概念辨析」、节点档案「与相近概念的区别」 | 完整 | 见第 42 节 |
| 03 关系必须有方向与场景 | 全部有向关系渲染箭头（资金/技术/内容/权利/服务），带语义标签 | 选中节点后的连线 | 完整 | e2e 已断言 `marker-end` 与边方向 |
| 04 节点知识档案字段 | `profile`（是什么/为什么/谁生产/谁使用/谁付费/输入输出/上游下游/收费/收益成本/风险/关联/案例）+ 按类型 `dossierFields` | 右栏节点档案 | 完整 | 非逐利主体不强填盈利字段（免费观众、开源贡献者） |

## 第二部分：产业全景 L0—L4

| 底稿条目 | 实现位置 | 用户访问方式 | 状态 | 备注 |
|---|---|---|---|---|
| 05 五层结构 + 横切体系 | `structure` 视角（L0–L4 分层带 + 横切节点）、`meta.levels`、`cross` 集群 | 产业结构视角、左栏层级导航 | 完整 | 明示“不是所有企业必经的流水线” |
| 05 跨层经营与替代路径（可自部署、可直接调模型、平台自制） | 关系 `ai-studio depends_on compute-rental`、`ai-studio pays model-vendor`、`platform` 档案、`structure` 读图提示 | 主体档案 + 技术依赖视角 | 完整 | |
| 06 L0 九个节点 | `datacenter`、`accel-hardware`、`gpu-cluster`、`compute-rental`、`cloud-service`、`model-hosting`、`storage`、`cdn`、`network` | 产业结构 L0 带、技术依赖视角 | 完整 | 新增 `accel-hardware`（底稿单列硬件） |
| 06 算力计量不能一律写 Token | `model-token`、`api-key`、`token-credits`、`prepaid-balance` + 概念辨析 | 资金视角「会计口径」、概念辨析 | 完整 | |
| 06 自建与租用的取舍 | `compute-rental` 档案（固定投入 vs 利用率） | 节点档案 | 完整 | |
| 07 L1 能力表（27 项） | 27 个 `capability`：`llm` `multimodal-understanding` `embedding` `image-gen` `image-to-image` `image-to-video` `video-gen` `video-to-video` `tts` `asr` `voice-clone` `timbre-convert` `lip-sync` `music-gen` `sfx-gen` `source-separation` `motion-transfer` `pose-control` `depth-edge-control` `segmentation` `inpaint` `outpainting` `super-resolution` `frame-interp` `3d-gen` `safety-moderation` `quality-eval` | 技术依赖视角；任一能力档案 | 完整 | 新增图生图/图生视频/视频到视频/音源分离/深度控制/外延补全/安全检测 |
| 07 训练 / 微调 / 推理 | `model-training`、`fine-tuning`、`inference` + 概念辨析 | 技术依赖视角、概念辨析 | 完整 | |
| 07 LoRA 是参数高效微调的一类 | `lora` 档案 + `fine-tuning` 关系 | 技术依赖视角 | 完整 | |
| 07 模型升级导致旧提示词/参数失效 | `model-deprecation` 风险 + 关系 `workflow`/`prompt-template-pack` | 风险视角、档案 | 完整 | |
| 08 L2 工具与建造（含 DAG/状态机/并发/可观测/血缘/版本/评估/渲染） | `dag-orchestration` `state-machine` `concurrency` `log-tracing` `provenance-lineage` `versioning` `evaluation-harness` `rendering-delivery` 等 32 个工具 | 技术依赖视角、节点档案 | 完整 | |
| 08 工具产品交付形态（9 种） | `sop-document` `prompt-pack` `skill` `mcp` `workflow-file` `automation-template` `saas` `agent-app` + `private-deployment`（商业模式） | 技术依赖视角、商业模式视角 | 完整 | 桌面软件以 `software-license` + `tool-vendor` 承载 |
| 08 形态不等于价格/利润 | `case-prompt-product`、`case-workflow-loss`、`saas` 档案 | 案例 + 计算器 | 完整 | |
| 09 L3 生产流程（32 道工序） | 32 个 `process`，含新增 `greenlight`、`pre-production`、`3d-production`、`material-management`、`data-review` | 生产流程视角（编号 1–32） | 完整 | 已重排 `flowOrder` |
| 09 流程不是单向、返工回路 | 流程视角连线、`rework` 档案、`content-loop` | 流程视角、节点档案 | 完整 | |
| 10 传统岗位与 AI 能力对应（15 行） | 39 个 `role`（含 `screenwriter`、`director`、`art-director`、`editor`、`producer` 等）及“AI 可辅助环节”写在档案中 | 参与主体视角 → 岗位档案 | 部分覆盖 | 未按底稿逐行建立“岗位 → AI 替代哪部分 → 人仍需负责”的结构化对照表；内容散落在档案 |
| 10 新兴职能（AI 导演、提示词工程师等） | `talent-market`、`prompt-vendor`、`workflow-vendor` 档案 | 参与主体视角 | 部分覆盖 | 未单独建岗位节点 |
| 11 资产体系（16 类） | `story-bible` `character-bible` `style-bible` `shot-asset` `audio-asset` `rights-record` `operating-data` `channel-relationship` `script` `master-delivery` `marketing-assets` `archive-asset` `asset-accumulation` 等 | 商业模式视角「资产与沉淀」、镜头档案 | 完整 | 本次新增 8 个资产节点 |
| 11 资产可找到/版本/权利/复用 | `asset-management` `provenance-lineage` `versioning` `rights-record` | 技术依赖视角、资产档案 | 完整 | |
| 12 L4 分发与变现（含 MCN/CPS/CPA/账号矩阵/切片/支付/充值/内购/会员/广告/分账/结算/观众/数据） | `distribution` `platform` `platform-buy` `review` `filing` `organic-traffic` `paid-ads` `ad-platform` `mcn-org` `cps-distribution` `cpa-promotion` `account-matrix` `clip-content` `payment` `recharge` `single-episode-unlock` `membership` `ad-monetization` `revenue-share` `settlement` `free-audience` `paid-audience` `data-feedback` | 资金流向视角、分发相关档案 | 完整 | 新增 `cpa-promotion`、`single-episode-unlock` |
| 12 平台采购/分账/广告不可简单相加 | `platform` 档案 + `revenue-share` + `gmv`/`revenue` 辨析 | 资金视角 + 概念辨析 | 完整 | |

## 第三部分：产品、参与主体和交易市场

| 底稿条目 | 实现位置 | 用户访问方式 | 状态 | 备注 |
|---|---|---|---|---|
| 13 产品形态（7 种 + 混合） | `live-action-drama` `ai-realistic-drama` `motion-comic` `ai-anime-drama` `3d-animation` `light-animation` `hybrid-production` | 产业结构 L4、商业模式「用途」列 | 完整 | 「沙雕动画」作为网络俗称写在 `light-animation` 档案 |
| 14 内容用途（8 种 + 互动） | `entertainment-drama` `ad-drama` `commerce-drama` `travel-drama` `edu-drama` `novel-funnel` `ip-derivative` `overseas-drama` `interactive-drama` | 商业模式视角「用途：谁买单」 | 完整 | |
| 14 形态 vs 用途不能混 | `contrasts` 未单列；`hybrid-production`/`entertainment-drama` 档案分别解释 | 档案 | 完整 | |
| 15 参与主体（含芯片、托管聚合、原著平台、本地化、代理、学员、免费/付费观众、监管） | 39 个 `role` | 参与主体视角（5 列分组） | 完整 | 新增 `chip-maker` `model-aggregator` `novel-platform` `localization-vendor` |
| 15 不能默认每个提示词商都做课程 | `prompt-vendor` chain 标注为「演示假设」+ `case-extension-paths` | 档案、案例 | 完整 | |
| 16 生产团体 / 消费团体 / 付费主体区分（9 行） | `contrasts`“付费用户/免费用户/客户/买单者”+ 各主体档案 `whoPays` | 概念辨析、档案 | 部分覆盖 | 未按底稿逐行建 9 类对象的独立对照表 |
| 17 交易市场（16 个） | 15 个 `market` 节点 + 复用 `talent-market` = 16 | 交易市场视角（4 列） | 完整 | 每个市场写明卖方/买方/标的/计价 |
| 17 标的不一定能自由转售 | `market` 档案统一风险提示 + `software-license-risk`、`ip-rights-market` | 市场档案 | 完整 | |

## 第四部分：商业模式与价值获取

| 底稿条目 | 实现位置 | 用户访问方式 | 状态 | 备注 |
|---|---|---|---|---|
| 18 商业解剖方法（上游→…→资产沉淀→风险） | `profile.chain`（10 个主体/案例）+ 档案字段 | 节点档案「经营链路解剖」 | 完整 | |
| 18 不要求每个业务都有复购/后端 | `front-end-offer`/`back-end-offer` 档案、`case-99-funnel` gaps | 档案、案例 | 完整 | |
| 19 收费模式库（36 种） | 35 个 `business_model` + `tripwire-offer` 等 | 商业模式视角 | 完整 | 新增一次性销售/席位/套餐/私有部署/赞助/电商佣金/生态变现 |
| 19 营收模式 ≠ 商业模式 ≠ 利润模式 | `contrasts`“毛利/贡献/净利”、`revenue`/`gmv` 辨析 | 概念辨析 | 完整 | |
| 20 产品战略职能（11 种） | 11 个 `product_role` | 「产品与客户」视角 | 完整 | 明确“职能不是价格区间” |
| 20 价值阶梯 ≠ 漏斗 | `contrasts`“前端/后端/阶梯/漏斗” | 概念辨析 | 完整 | |
| 21 获客/线索/漏斗/前后端/社群/激活/留存/复购/续费/流失/同群/转换成本 | `lead` `sales-funnel` `front-end-offer` `back-end-offer` `activation` `churn` `cohort` `switching-cost` `retention-rate` `repurchase` `community-ops` | 「产品与客户」视角、指标视角 | 完整 | 续费以 `subscription` 档案 + 辨析条目承载 |
| 21 获客路径例子（9.9 → 群 → 教学 → 软件/额度 → 陪跑） | `case-99-funnel` chain + `case-99-backend` 路径 | 认知路径 + 案例档案 | 完整 | 明确“可能路径，非实际行为” |
| 22 每个主体的多条盈利路径（11 行） | 7 条 `chain`（提示词商/工作流商/工具商/模型厂商/承制方/课程商/投流）+ `case-extension-paths` + 主体档案 | 档案 + 案例 | 部分覆盖 | 剧本商/平台/素材商等仅有档案文字，未建完整多路径结构 |
| 22 免费观众/学员不能用“赚短剧钱”模板 | `free-audience` `aspiring-worker` 档案 | 参与主体视角 | 完整 | |
| 23 商业模式迁移 / 价值链延伸 / 纵向整合 / 相邻市场 / 收入组合 / 利润池 / 价值链升级 | `case-extension-paths`、`value-chain-upgrading`、`adjacent-market`、`profit-pool`、`vertical-integration`（以 `value-chain-analysis` 档案说明） | 案例 + 分析方法视角 | 部分覆盖 | 未为“纵向整合/水平扩展/收入组合”各建节点，写在方法与案例档案 |

## 第五部分：资金、信息、价值与控制权

| 底稿条目 | 实现位置 | 用户访问方式 | 状态 | 备注 |
|---|---|---|---|---|
| 24 六类资金来源路径 | `case-100-yuan-flow`、`paid-audience`/`advertiser`/`investor`/`platform-buy`/`brand-content-market` 关系 | 资金视角 + 案例 | 完整 | |
| 24 GMV/充值/消费/收入/分账基数/应收应付/对账/毛利/净利/现金流 | `gmv` `money-in-recharge` `consumption-flow` `revenue` `share-base` `reconciliation` `receivable-payable` `prepaid-balance` `gross-profit` `net-profit` `cash-flow` | 资金视角「会计口径」+ 概念辨析 | 完整 | |
| 24 同一节点既付款又收款 | `tool-vendor` 档案 + 资金关系（收订阅/付模型费） | 资金视角 | 完整 | |
| 25 八类信息流 | `data-feedback` `data-analytics` `log-tracing` `provenance-lineage` `operating-data` 等 | 价值视角 / 档案 | 完整 | |
| 25 三个闭环 | `content-loop` `tech-loop` `business-loop` | 价值视角「三个闭环」 | 完整 | 本次新增 |
| 25 归因/实验/幸存者偏差 | `data-review`、`data-analytics` 档案；`roas` 档案 | 档案 | 完整 | |
| 25 数据可得性 ≠ 所有权 | `data-asset`、`rights-record`、`free-audience` 风险 | 档案 | 完整 | |
| 26 价值链 vs 价值网络 | `contrasts`“价值链/生产流程/价值网络” + `value-network` | 概念辨析、价值视角 | 完整 | |
| 26 价值分析术语（创造/主张/交付/交换/捕获/分配/消费/流失/租金） | 9 个 `value` 概念节点 | 价值视角「价值分析术语」 | 完整 | |
| 26 免费观众三条可能链路 + 不等于利润 | `attention-exchange`、`case-free-audience-value`、概念辨析 | 路径 + 案例 + 概念辨析 | 完整 | 案例已换成底稿数字（10,000 次 × eCPM 20） |
| 26 开源贡献者 / 监管机构不能用利润解释 | `oss-contributor`、`regulator` 档案 | 参与主体视角 | 完整 | |
| 27 十个控制点 | `control-rights` + `platform`/`model-vendor`/`ip-holder`/`payment-provider` 关系 + 风险节点 | 风险视角、档案 | 部分覆盖 | 控制点以关系与档案表达，未逐点建独立节点 |
| 27 壁垒 / 议价 / 网络效应 / 规模经济 | `moat` `bargaining-power` + 概念辨析“规模经济/网络效应/竞争壁垒” | 经济性视角 + 概念辨析 | 完整 | 网络效应与规模经济以辨析条目承载 |
| 28 风险与跨境支撑（18 类） | 18 个 `risk`（含人格权益、软件许可、营销合规、消费者退款、合同责任） | 风险视角 | 完整 | |
| 28 权利关系六问（谁授予/用途/地域/期限/独家/转授权/分成） | `rights-record` 档案 + `ip-license` 关系 | 档案 | 完整 | |

## 第六部分：经济性、薄弱点与全局优化

| 底稿条目 | 实现位置 | 用户访问方式 | 状态 | 备注 |
|---|---|---|---|---|
| 29 单位经济性指标（30 项） | 46 个 `metric`（含新增 variable/average cost、ASP、AOV、ARPPU、payback、sunk cost、retention） | 经济性视角（4 列） | 完整 | |
| 29 Token / API Key / 积分 / 预付余额 / 转售 | `model-token` `api-key` `token-credits` `prepaid-balance` `credit-resale` + 辨析 | 资金视角 + 概念辨析 | 完整 | |
| 29 100 元积分不等于 100 元利润 | `case-99-funnel` 计算器 + `prepaid-balance` 档案 | 经济模型抽屉 | 完整 | |
| 30 广告与转化指标（18 项） | 12 个新指标（impression/reach/CPM/eCPM/CPC/CTR/CVR/CPI/完播/观看时长/退款率/填充率） | 经济性视角「广告与投放指标」 | 完整 | |
| 30 投流漏斗与自然流量非零成本 | `case-ad-funnel` 计算器、`organic-traffic` 档案 | 经济模型、档案 | 完整 | |
| 31 生成可用率与有效镜头成本公式 | `effective-shot-cost`、`case-ai-video-cost`、计算器 `shot-cost` | 节点档案 + 经济模型 | 完整 | |
| 31 「废片率 70–80%」「投流 70–85%」未核实 | `fragment-rate-assumption`、`ad-share-assumption`（`certainty: unverified`） | 分析方法视角「待核实参数」 | 完整 | 明确标注不得当行业事实 |
| 32 节点经济性档案的 15 个观察问题 | `profile` 字段 + 指标 + 方法（无评分、无排名） | 档案、分析方法视角 | 完整 | 不生成百分制评分 |
| 33 分析方法（13 种） | 9 个 `method` + `bottleneck`/`local-optimum`/`global-optimum`/`opportunity-cost` | 分析方法视角 | 完整 | |
| 33 完成节点 ≠ 完成闭环 | `case-workflow-loss` + `business-loop` | 案例 + 价值视角 | 完整 | |
| 33 演示性能力矩阵不生成真实评分 | 产品中无评分功能；`capability-gap` 档案说明 | — | 完整 | 明确排除 |
| 34 能力延伸路径（8 条） | `case-extension-paths` 档案列 8 条路径 + 所需能力 + 风险 | 商业模式视角 → 案例 | 完整 | 每条路径标明“需先验证需求与能力缺口” |

## 第七部分：案例与问题路径

| 底稿条目 | 实现位置 | 用户访问方式 | 状态 | 备注 |
|---|---|---|---|---|
| 35 案例 A 一部短剧如何诞生 | 路径 `how-a-drama-is-born` + 生产流程 32 工序 | 左栏路径 + 流程视角 | 完整 | |
| 36 案例 B 100 元流向 | `case-100-yuan-flow`（已按底稿改为 10/36/54/19） | 资金视角「完整案例」 | 完整 | 纯演示假设 |
| 37 案例 C 免费观众价值 | `case-free-audience-value`（10,000 次 × eCPM 20 = 200 元） | 价值视角 | 完整 | 已注明成本可能超过收益 |
| 38 案例 D 9.9 元四类路径 + 数学 | `case-99-direct` `case-99-funnel` `case-mainbiz-resell` `case-extension-paths` + 2 个计算器 | 路径 + 档案 + 经济模型 | 完整 | 4,950 / 506 份 / −52,550 / 2,402 元/人均已写入 |
| 38 不把潜在路径说成已实施事实 | 所有 9.9 案例 `certainty: case_parameter` + 文案「假设」 | 档案标签、经济模型提示 | 完整 | |
| 39 案例 E 工作流做得好却亏损 | `case-workflow-loss`（10,000 / 167 单 / 50 单 / −10 元） | 商业模式视角 | 完整 | |
| 40 案例 F 一次 AI 视频生成涉及谁 | 路径 `one-ai-video` + `video-gen`/`model-vendor`/`compute-rental` 关系 | 路径 | 完整 | |
| 41 案例 G 提示词如何成为商业产品 | `case-prompt-product` + 路径 `prompt-as-product` | 路径 + 案例 | 完整 | |

## 第八部分：辅助认知内容与产品呈现约束

| 底稿条目 | 实现位置 | 用户访问方式 | 状态 | 备注 |
|---|---|---|---|---|
| 42 概念辨析（33 组） | 30 组 `contrasts` | 顶部/左栏「概念辨析」、节点档案 | 完整 | 33 组中部分合并（如 IAP/IAA/SVOD/IAAP 一组、复购/续费/留存一组），未丢失区别 |
| 43 行业变化与待验证方向 | 2 个 `unverified` 参数 + `docs/status.md` 限制说明 | 分析方法视角、状态文档 | 部分覆盖 | 未把推测性行业预测写成节点；底稿本身要求“明确条件” |
| 44 交互呈现要求（分层/语义缩放/局部关系/档案/路径/Copilot） | 12 视角 + 语义缩放 + 关系降噪 + 路径 + Copilot 操作契约 | 全站 | 完整 | |
| 44 Copilot 不得用模型自身知识冒充知识库 | `buildKnowledgeBrief` 只注入知识库数据 + 提示词明确区分事实/推导/未知 | Copilot 回答 | 完整 | |
| 45 产品认知自检 18 问 | 逐问见下方“自检问题映射” | 路径/概念辨析/Copilot/市场视角 | 完整 | |

## 附录

| 底稿条目 | 实现位置 | 状态 | 备注 |
|---|---|---|---|
| A 交付定位（底稿独立于代码） | `docs/knowledge/short-drama/knowledge-baseline.md` 原样入库；未改写 | 完整 | 本次未修改底稿任何内容 |
| B 覆盖矩阵最小字段 | 本文档（章节/知识项/实现位置/访问方式/状态/备注） | 完整 | 状态词与底稿建议的对应关系：完整/部分/缺失/需纠正 |
| C 未恢复与未验证来源 | `docs/status.md`「已知限制」、`unverified` 节点、本文档“需纠正与待确认” | 完整 | 明确未核验原始 DeepSeek 正文与早期长文 |
| D 非研究原则 | 产品范围与文档；未新增研究/采集/通用平台 | 完整 | |

---

## 自检问题映射（底稿 §45）

| 底稿问题 | 用户怎么看到答案 |
|---|---|
| 行业中有哪些人和技术？ | 产业结构视角（L0–L4）+ 参与主体视角（39 主体） |
| 一部短剧如何诞生？ | 路径「一部短剧如何诞生？」+ 生产流程 32 步 |
| 算力、模型、软件和工作流是什么关系？ | 技术依赖视角 + 概念辨析“模型/能力/API/软件” |
| Prompt、Skill、MCP、Agent、Workflow 区别？ | 概念辨析抽屉 |
| 一次 AI 视频生成有哪些成本和主体？ | 路径「一次 AI 视频生成涉及哪些主体？」+ `case-ai-video-cost` |
| 提示词如何成为商业产品？ | 路径「提示词如何成为商业产品？」+ `case-prompt-product` |
| 剧本商、工具商、课程商分别如何赚钱？ | 参与主体档案（经营链路）+ 商业模式视角 |
| 为什么 Token 和平台积分不是一回事？ | 概念辨析“模型 Token / API Key / 平台积分” |
| 为什么有 9.9 元工具包？为什么加群、授课、卖 Token？ | 路径「9.9 元工具包如何实现后端变现？」+ `case-99-funnel` |
| 500 份 9.9 元能不能覆盖研发成本？ | 经济模型「9.9 元商品直接销售」（4,950 元 / 506 份） |
| 为什么免费观众也有价值？ | 路径「免费观众为什么具有商业价值？」+ 价值视角 + `case-free-audience-value` |
| 充值 100 元后钱流向哪里？ | 路径「观众充值 100 元…」+ `case-100-yuan-flow` |
| 广告主和投流方是什么关系？ | 交易市场「广告流量市场」+ 概念辨析“投流/广告变现” |
| 有了好工具为什么还可能亏损？ | 路径「工作流做得很好，为什么仍可能亏损？」+ `case-workflow-loss` |
| 已有工作流能力还能连接哪些业务？ | 商业模式视角 → `case-extension-paths` |
| 平台为什么有影响力？权利人为什么重要？ | 风险视角 `control-rights` + `ip-rights-market` + 关系 |
| 出海需要考虑什么？ | `overseas-drama`、`overseas-localization`、`cross-border-payment`、`localization-vendor` |
| 哪些是事实，哪些只是例子？ | 每个节点的事实性质标签 + 案例/假设标注 + 2 个待核实参数 |

---

## 需纠正与待确认（本次发现）

| 项目 | 处理 |
|---|---|
| 底稿声明原始 DeepSeek 正文与部分 ChatGPT 长文未恢复 | 未做任何补造；本文档只覆盖已取得底稿，状态如实记录 |
| 旧 `case-100-yuan-flow` 使用的分账比例（0.6% 渠道 / 50% 平台）与底稿演示（10 元渠道 + 40/60 分 90）不一致 | 已按底稿改写为 100 = 10 + 36 + 54，内容方再扣 35 → 19 |
| 旧 `case-free-audience-value` 使用“60 分钟/eCPM 30”口径 | 已按底稿改为“10,000 次展示 × eCPM 20 = 200 元” |
| 旧 9.9 案例写“每单亏约 20 元”，底稿强调“低价不等于亏损引流” | 已替换为底稿口径（4,950 元流水、506 份覆盖 5,000 元固定投入、联合模式 −52,550 元） |
| 旧 `case-workflow-loss` 无具体数字 | 已补底稿演示：10,000 固定投入、167 单平衡、50 单仅 3,000 元、+70 CAC 后 −10 元/单 |
| 旧 `case-ai-video-cost` 的 3 元/10% 假设与底稿示例不同 | 已按底稿改为 2 元/25% → 8 元一条；50% → 4 元 |
| 底稿将“文生视频 / 图生视频 / 视频到视频”列为不同能力 | 保留 `video-gen` 并新增 `image-to-video`、`video-to-video`、`image-to-image` 等独立节点 |
| 底稿单列 L0 硬件 | 新增 `accel-hardware` 与 `chip-maker` |
| 新增 5 道生产工序导致 `flowOrder` 重叠 | 已重排 1–32，流程视角按顺序呈现 |
| 底稿 33 组概念辨析 | 收敛为 30 组（相近条目合并展示，但每条区别保留） |

## 未覆盖 / 已知限制

1. **岗位级映射表**（§10）只以岗位档案承载，未做“传统岗位 → AI 辅助环节 → 人仍需负责”的结构化对照表。
2. **§16 生产/消费/付费的 9 类对象表**、**§22 每个主体的多路径表**、**§27 十个控制点**为部分覆盖：内容在档案/关系/概念辨析里，但未逐行建模。
3. **§23 纵向整合、水平扩展、收入组合**未单独建节点，写在 `value-chain-analysis` 与 `case-extension-paths` 档案中。
4. **§43 行业变化与预测**按要求只保留机制性表述与两个待核实参数，未生成任何行业预测或排名。
5. 底稿提到的原始资料（DeepSeek 正文、早期 ChatGPT 长文）未取得，无法逐条对照，本核对不覆盖这些未取得内容。
6. 交易市场的“标的是否可自由转售”只做统一风险提示，未逐市场判断具体合同与许可。

## 证据

- 截图：`docs/screenshots/12-markets.png`（交易市场）、`13-product-strategy.png`（产品职能与客户生命周期）、`14-analysis.png`（分析方法与待核实参数）、`15-contrasts.png`（概念辨析）、`01/03/04/05`（结构/流程/资金/主体）。
- 自动化：`tests/e2e/knowledge-access.spec.ts`（6 项：市场、概念辨析跳转、档案辨析、会计口径、产品职能、待核实标注）；
  `tests/e2e/copilot-contract.spec.ts` 中 `contrast` 探针证明概念辨析进入模型上下文。
- 底稿文件 SHA-256：`3d47123437c99fec7f4f3af15994ff79a7ff1b3acf535e3888bd078941398345`（2026-12-06 实测，138,329 字节）。
