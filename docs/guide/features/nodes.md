# 节点说明

<div class="lead">
流程由节点组成：在画布上拖入节点、点击节点在右侧抽屉里配置。本文按"什么时候用、怎么配、运行时行为、注意什么"说明每类节点。
</div>

## BPM 审批节点

### 发起节点（起点）

流程的起点标记，由设计器自动生成。抽屉里可修改节点显示名称，并配置**发起范围**：全员可发起（默认）/ 指定成员 / 指定角色。范围由后端强校验——范围外的用户发起会被拒绝（403），发起页对应流程置灰；指定范围内不能为空，否则流程发布后无人能发起。

### 审批节点（userTask）

核心节点：流程走到这里时给审批人创建待办，审批通过才继续往下走。

**谁来审批（`approver`，九种类型）**：

| type | 说明 |
|---|---|
| `user` 指定成员 | `userIds` 固定名单，发布前必须选好人 |
| `role` 指定角色 | 运行时按 `roleIds` 展开成员，产生"待认领"任务 |
| `dept` 指定部门 | 运行时按 `deptIds` 展开成员，产生"待认领"任务 |
| `manager` 部门负责人 | 按 `scope` 解析：缺省/`primary` 从发起人主部门沿部门树向上取第一个非本人且启用的负责人，`levels=N` 取第 N 级（默认 1，仅 `primary` 生效）；`firstLevel` 取主部门所在一级（顶层）部门负责人；`specified` 取 `deptIds` 所列各部门负责人并去重。找不到时按 `emptyApproverPolicy` 处理 |
| `directManager` 直属上级 | 沿人员资料中的直属上级链（`users.manager_id`）取第 `levels` 级（默认 1）；不存在、已停用或为本人时自动上溯，找不到时按 `emptyApproverPolicy` 处理 |
| `multiLevelManager` 连续多级部门负责人 | 沿部门负责人链展开：`levels > 0` 取第 1~N 级全部参与审批；`levels < 0` 逐级向上直到最上层 |
| `multiLevelDirectManager` 连续多级直属上级 | 沿人员直属上级链展开，`levels` 语义同 `multiLevelManager` |
| `initiatorSelect` 发起人自选 | `expression` 为表达式模板（如 `${msg.selectedUsers}`），发起时从流程变量解析审批人，必须至少解析出 1 人，支持多选 |
| `initiatorSelf` 发起人本人 | 审批人就是发起人自己 |

> **部门负责人**（取部门树 `departments.leader_id`）与**直属上级**（取用户资料 `users.manager_id`，可在用户管理维护或由通讯录同步回填）是两套独立关系。部门负责人按主部门解析，一人多部门时只认主部门。

**多人怎么算过（`approveMode`）**：`single` 单人（缺省）/ `any` 或签（任一通过）/ `all` 会签（全员通过，一票否决）/ `sequential` 顺序审批（按顺序逐个审）/ `vote` 票签（按 `voteRule` 阈值通过：`majority` 过半 / `percent` 百分比 / `count` 固定票数，未配时按过半）。详见[审批语义](/guide/features/approval-semantics)。

**其他配置**：

- 超时（`timeout`）：`dueInMinutes` 截止时长 + `action` 逾期动作（`remind` 提醒 / `autoApprove` 自动通过 / `autoReject` 自动拒绝），另有提醒调度三键：`remindLeadMinutes` 到期前预警、`remindDailyAt` 每日定点提醒、`remindRepeat` 逾期按间隔重复提醒（详见[审批语义](/guide/features/approval-semantics#超时-timeout)），相对每个任务创建时刻计时，由平台逾期巡检统一处理
- 驳回（`reject`）：`strategy` 取 `terminate` 终止流程（缺省）/ `toStarter` 回发起人 / `toPrev` 上一节点 / `toNode` 指定节点（配 `target`，目标须为当前节点的上游且本实例已执行过）；跳转目标不可达或未执行时按节点 Reject/Failure 出边兜底，无出边则终止
- 自审（`selfApproval`）：审批人恰好是发起人时——`none` 不过滤（缺省）/ `skip` 移除发起人 / `autoApprove` 系统按通过自动办结 / `delegateToManager` 转交直属上级（未设置时回退部门负责人，解析不到时移除发起人并走 `emptyApproverPolicy`）/ `delegateToDeptManager` 转交部门负责人（解析不到时移除发起人并走 `emptyApproverPolicy`）
- 审批人为空兜底（`emptyApproverPolicy`）：解析不到审批人时——`tenant_admin` 转交租户管理员（缺省）/ `auto_approve` 系统按通过办结 / `park` 挂起待指派（管理员在任务监控里直接指派）
- 字段权限：控制该审批人对表单字段的 可编辑 / 只读 / 隐藏（提交时只读和隐藏字段不会被覆盖）
- 动作权限：转办、协办、加签、回退、催办等按钮的显隐；流程级另有收回（`recall`，缺省开启，同时作用于审批人在途收回与已完结实例收回）与管理员代审（`proxyAudit`，缺省开启，显式关闭后该流程不可代审）开关

### 抄送节点（ccTask）

把流程知会给相关人员，**不阻塞流程**。抄送名单 `ccUserIds` 支持两种写法：静态 userId 列表；或 `${msg.xxx}` 表单变量表达式模板项——发起时按流程变量求值，结果为字符串取单值、为数组则自动摊平逐个抄送（如 `"${msg.ccList}"`，由发起人在发起页决定抄给谁，名单为空时不抄送）。

两类写法可以写在同一个列表里**叠加**：设计器的抄送节点中「指定成员」与「发起人自选」可同时配置，运行时合并抄送，重复的人只抄送一次。

**表单权限**：控制抄送人查看详情时能看到的表单字段（只读 / 隐藏，默认全部只读）。抄送是知会性质，没有"编辑"语义。

### AI 智能体节点（aiAgent）

调用智能体对申请做初审：按输出末尾的 `AI_DECISION` 标记自动路由，判定不出来或调用失败时**默认转人工兜底**（给兜底负责人建待办，人工同意后流程继续，不会重复调用 AI）。上下文（表单/附件/流程信息/前序意见/发起人）按勾选拼装，完整 AI 输出始终保留在流程变量 `_ai` 供人查看。详见[智能体（AI 审批）](/guide/features/ai-approval)。

## 系统动作节点

### HTTP 调用（httpCall）

流程中同步调用外部接口（查物流、查汇率等）。

- 地址、请求头、请求体都支持 `${msg.字段}` 变量，输入框上方可点击插入表单字段
- **请求失败（超时 / 非 2xx）会终止整个流程实例，无自动重试**——调不稳定的第三方接口请谨慎
- 响应合并两个配置：
  - **输出模式（`flattenOutput`）**：隔离（缺省，完整响应只放在流程变量 `_http`，不碰表单）/ 平铺（写 `true`，响应顶层字段并入流程变量，**与表单同名的字段会覆盖申请人填写的内容**，查接口补数据时常用）
  - **字段映射（`outputMappings`）**：把响应字段提取成指定流程变量，两种模式下都生效、优先级最高

### 服务任务（serviceTask）

调用平台注册的 Go 函数（如查征信、算评分）。选中函数后参数表单按函数声明自动渲染，文本参数支持 `${msg.字段}` 模板并可点击插入变量。函数执行失败会终止整个流程实例。函数由平台开发者注册，集成方注册方法见[引擎文档·服务任务函数注册](https://github.com/rulego/gflow-engine)。

### 自动化（automation）

触发一条自动化规则链（发通知、写日志等），**触发后不等结果、不回流输出**。注意：目标链触发失败会终止整个流程实例，请确保所选自动化稳定可用；已选目标被下线时抽屉会提示。

### 子流程（subProcess）

启动另一条已发布流程作为子流程：**主流程在此挂起**，等子流程实例走完后继续。候选列表为当前租户激活中的流程（自动排除当前流程自身，防止自引用）；流程变量默认全部传入子实例。

### 延迟（delay）

流程在此挂起指定时长后自动继续。

## 分支与汇聚

**条件分支**——自上而下匹配条件，命中即走对应分支，全不命中走「默认分支」（只能设在末位分支）：

```mermaid
flowchart TB
    s((发起)) --> c{"按分支条件<br/>自上而下匹配"}
    c -- "days ≤ 3" --> a[部门负责人审批]
    c -- "days > 3" --> b[总监审批]
    c -- "都不命中" --> d[默认分支]
    a --> e((结束))
    b --> e
    d --> e
```

条件字段支持可视化选择：表单字段、发起人主部门组织树（「仅本部门 / 含全部下级」）、发起人直属上级（「是 / 不是」）、流程实例 ID 等内置变量；多条件「且 / 或」组合。**路由**是在一个节点上配置多组「或/且」条件路由，条件字段联想同上。

**并行分支（fork）/ 包容分支（inclusive）**——fork 全部同时走，inclusive 只激活条件命中的分支：

```mermaid
flowchart TB
    s((发起)) --> f{fork 并行}
    f --> p1[出纳付款]
    f --> p2[财务复核]
    f --> p3[行政备案]
    p1 --> j{join 合流<br/>等全部分支}
    p2 --> j
    p3 --> j
    j --> e((结束))
```

**合流（join）**——等待并行分支完成后汇聚；并行 / 汇聚存在边界限制（如部分分支失败时的行为），详见引擎仓库文档 parallel-limitations。

## 连线与分支（DSL 视角）

```json
{ "fromId": "node_s1", "toId": "node_manager_approval", "type": "manager_approval" }
```

- `switch` 之后：`type` = 命中的分支名
- 审批/服务节点之后：`Success` / `Failure`（拒绝时优先按节点 `reject` 驳回配置跳转，跳转失败才落到 `Failure` 出边）
- 分支汇合处用 `join` 节点；每条 DSL 必须有可达的 `end` 节点（设计器与部署都会自动补全）

## 附录：userTask 引擎字段速查

面向直接编写 DSL 的开发者；设计器保存时会同时写入 `setType`/`examineMode` 等前端字段，引擎只读下列字段，二者并存互不干扰。

```json
{
  "id": "node_manager_approval",
  "type": "userTask",
  "name": "经理审批",
  "configuration": {
    "taskName": "经理审批",
    "approver": { "type": "user", "userIds": ["480356539643727872"] },
    "approveMode": "single",
    "selfApproval": "none",
    "emptyApproverPolicy": "tenant_admin",
    "reject": { "strategy": "toStarter" },
    "timeout": { "dueInMinutes": 60, "action": "remind" }
  },
  "additionalInfo": {
    "actionPermissions": { "transfer": true, "return": true, "addSign": true, "urge": true },
    "formPermissions": { "field1": "r", "field2": "w", "field3": "h" }
  }
}
```

- `approver`：审批人，`type` 取 `user` / `role` / `dept` / `manager` / `directManager` / `multiLevelManager` / `multiLevelDirectManager` / `initiatorSelect` / `initiatorSelf`，按类型消费 `userIds` / `roleIds` / `deptIds` / `levels`（`manager`/`directManager` 取第 N 级；`multiLevelManager`/`multiLevelDirectManager` 正数取第 1~N 级、负数直到最上层）/ `scope`（仅 `manager`：`primary` 缺省 / `firstLevel` / `specified`）/ `expression`（`initiatorSelect` 填 `${msg.xxx}` 表达式模板，gflow 写 `${msg.selectedUsers}`）
- `approveMode`：`single`（缺省）/ `any` / `all` / `sequential` / `vote`；`vote` 配 `voteRule`：`{ "type": "majority|percent|count", "value": N }`（percent 取 1~100，count 为票数、超过审批人数按全员通过且静态 `user` 名单部署期校验拒绝，majority 不消费 value，缺省按过半）
- `selfApproval`：`none`（缺省）/ `skip` / `autoApprove` / `delegateToManager` / `delegateToDeptManager`
- `emptyApproverPolicy`：审批人解析为空集合时的兜底——`tenant_admin`（缺省，转交租户管理员；发起人是唯一管理员时自动通过）/ `auto_approve`（系统按通过办结并留痕）/ `park`（挂起待指派）；任务变量写 `fallback_*` 四件套留痕
- `reject`：`{ "strategy": "terminate|toStarter|toPrev|toNode", "target": "nodeId" }`，`terminate` 缺省；`toNode` 必填 `target`（链中存在的节点 ID），目标不可达按 Reject/Failure 出边兜底
- `timeout`：`{ "dueInMinutes": 60, "action": "remind|autoApprove|autoReject" }`，相对每个任务创建时刻计时，由宿主逾期巡检执行
- 部署/更新时配置非法（未知取值、必填缺失、互斥组合）会被直接拒绝并给出节点级错误信息

更多见[流程 DSL 规范](/guide/dsl)。
