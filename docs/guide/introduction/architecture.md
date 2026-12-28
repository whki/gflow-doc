# 架构概览

<div class="lead">
GFlow 以同一内核提供两种形态：<strong>GFlow Platform</strong> 是开箱即用的审批平台（宿主应用 + 桌面/移动前端 + 设计器），<strong>GFlow Engine</strong> 是可嵌入的 Go 库。平台经扩展契约层接入引擎，由 RuleGo 执行规则链、7 张 <code>wf_*</code> 表持久化状态；也可以只取引擎嵌入自有系统。
</div>

<ArchFigures />

## 两种形态，同一内核

- **GFlow Platform（商业平台）**：Go 单二进制宿主应用。宿主层承载审批应用（发起/待办/已办/抄送/统计）、四大设计器与智能体、组织权限与多租户、IM 通知与外部集成、审计、迁移执行器与定时维护；前端可嵌入二进制或独立托管，支持单机、Docker Compose、双实例 active-active 部署。
- **GFlow Engine（Apache-2.0 开源）**：纯 Go 库，负责流程定义与多版本、实例/任务状态机、审批语义（或签/会签/票签/顺序、加签/减签、转办/协办、退回/撤回/收回）、命令/查询 DTO 与运行/历史双轨归档。引擎不绑定用户体系、表单产品或界面语言。
- **扩展契约层**：宿主通过 Builder 注入 `IdentityService`、`FormPolicy`/`AttachmentPolicy`、`Stores`、`Locker`、`DialectProvider`、`RuleChainExecutor`、事件监听、`ActionInterceptor`、`MessageCatalog`/`LocaleProvider`/`Clock`、`MetricsListener` 等；未注入时回落默认 / Noop，不改变既有行为。完整清单见仓库 `gflow-engine/docs/extending.md`。
- **执行与存储**：流程定义是 RuleGo 规则链 DSL，由 RuleGo 节点驱动、按租户执行池运行，并负责并行 fork/join 恢复与节点重试；状态真相以数据库为准，落在 7 张 `wf_*` 表，支持 PostgreSQL / MySQL / 达梦 DM8。

## 一次审批的数据流

```mermaid
sequenceDiagram
    autonumber
    actor U as 发起人 / 审批人
    participant App as 应用层（GFlow 前端 / 宿主系统）
    participant E as GFlow Engine
    participant R as RuleGo 执行池
    participant DB as 数据库（7 张表）
    U->>App: 提交表单
    App->>E: RuntimeService.StartProcessInstanceByKey
    Note over E: 表单数据装入流程变量 msg / 表单策略校验
    E->>DB: 读 wf_process.definition_json（规则链 DSL）
    E->>R: DSL 交给执行池（按租户划分）
    R->>R: switch 网关按 EL 表达式匹配分支（msg.days > 3）
    R-->>E: 流转到 userTask
    E->>DB: 写 wf_task，按候选人配置解析 wf_task_assignee
    U->>App: 待办办理（通过 / 驳回 / 加签）
    App->>E: TaskService 完成任务并推进流程
    Note over E,R: automation / serviceTask / httpCall 自动执行<br/>aiAgent 按模型输出路由（低风险直通、高风险转人工）
    E->>DB: 流程结束：行迁入 wf_hi_instance / wf_hi_task，补记耗时与结论
```

1. **发起**：用户在 GFlow 前端提交表单，应用层调 `RuntimeService.StartProcessInstanceByKey`（或按流程定义 ID 发起），表单数据装入流程变量 `msg`。
2. **路由**：引擎加载 `wf_process.definition_json` 中的规则链 DSL，交给 RuleGo 执行池（按租户划分）。
3. **网关**：`switch` 节点按 EL 表达式（如 `msg.days > 3`）匹配分支决定流向。
4. **任务**：流转到 `userTask` 节点时，引擎在 `wf_task` 写入任务行，按候选人配置解析 `wf_task_assignee`，并经 `IdentityService` 展开角色/部门/负责人等审批人。
5. **办理**：审批人在前端对待办做出通过/驳回/加签等动作，`TaskService` 完成校验与状态流转并推进流程；动作拦截器与字段策略在入口及事务内生效。
6. **执行**：到达 `automation`（调规则链）、`serviceTask`（调 Go 函数）、`httpCall`（调外部接口）节点时**自动执行**后续动作——入账、开权限、发通知、回写 ERP；`aiAgent` 节点按模型输出路由（低风险直通、高风险转人工）。
7. **归档**：流程结束的瞬间，实例与任务行迁入 `wf_hi_instance` / `wf_hi_task`，补记耗时与结论。

## 关键设计决策

### 流程定义即规则链

流程 DSL 严格遵循 RuleGo `{ruleChain, metadata}` 标准：表单 schema、审批人、权限写在节点 `configuration` 与 `additionalInfo` 中，网关、并行分支直接复用 RuleGo 原生组件。**好处**：与 RuleGo 生态互通，已有的规则链可以直接当流程用，`automation` 节点反过来也能调用任意规则链。

### 运行时 / 历史双轨

进行中的实例和任务只保留「办理所需的最小字段集」，归档后补记 `duration`、`end_reason` 等。运行表永远小而热，历史表随便加索引做报表，两不相扰。详见[数据模型](/guide/data-model/)。

### 机制在引擎，策略在宿主

引擎核心不出现具体产品概念：组织身份、表单字段权限、通知渠道、界面语言/时区、数据库迁移执行都由宿主经扩展契约层提供。`GFlow Platform` 自带完整实现，其他宿主可按需替换；扩展点未注入时回落到默认实现或 Noop，升级引擎不强迫宿主改业务。

### 身份与引擎解耦

引擎不绑定任何用户体系。按角色/部门/部门负责人/直属上级发起的任务，办理人统一经 `service.IdentityService` 接口解析——生产环境注入宿主应用自己的实现即可对接真实组织架构，gflow 已内置完整实现（用户/角色/部门/岗位/多租户）。

### 多租户与部署形态

- 全链路 `tenant_id` 隔离：流程定义、实例、任务、历史、意见与候选人按租户隔离，规则链执行池按租户划分。
- 数据库支持 PostgreSQL、MySQL、达梦 DM8；双实例 active-active 依赖行锁串行化同一实例的写操作。
- 部署形态：单二进制（前端可嵌入）、nginx 前后端分离、Docker Compose；Redis 为可选组件（分布式锁、跨副本缓存失效广播）。
- 数据库迁移由宿主执行：GFlow Platform 使用版本化 SQL 与迁移账本，启动时先迁移再初始化引擎；引擎本身不自动改库。

### DSL 是唯一真相

UI 只是 DSL 的视图。设计器里配的每个节点、每条分支、每个字段权限，最终都落进 `definition_json`；任何 UI 状态丢失后都能从 DSL 完整重建。

## 延伸阅读

- [基于 GFlow 二次开发](/guide/introduction/secondary-development)：引擎扩展点、定制层次与交付内容
- [二次开发手册](/guide/introduction/customization-manual)：代码结构、加接口/页面、数据库迁移与测试
- [数据模型](/guide/data-model/)：7 张核心表
- [REST API](/guide/api)：认证、流程定义/实例/任务与外部集成
