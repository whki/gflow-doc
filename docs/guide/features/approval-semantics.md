# 中国式审批语义

<div class="lead">
加签、驳回、会签、转办、撤回——这些让国外 BPMN 引擎头疼的本土语义，在 GFlow Engine 里是一等公民。全部动作在 <code>wf_task</code> 上闭环，经 REST API 与 Go API 暴露。
</div>

<script setup>
const matrixGroups = [
  {
    title: '审批方式',
    items: ['单人审批 single', '或签 any（任一通过）', '会签 all（一票否决）', '顺序审批 sequential', '票签 vote（比例/票数）', '系统任务', '抄送'],
  },
  {
    title: '票签阈值',
    items: ['过半 majority（缺省）', '百分比 percent', '固定票数 count'],
  },
  {
    title: '办理中动作',
    items: ['加签', '减签', '转办', '协办', '签收/抢单', '退回上一节点', '撤回', '评论', '附件'],
  },
  {
    title: '审批人类型',
    items: ['指定成员', '部门负责人', '直属上级', '角色', '指定部门', '连续多级部门负责人', '连续多级直属上级', '发起人自选', '发起人本人'],
  },
  {
    title: '实例级操作',
    items: ['挂起', '恢复', '终止', '撤回申请', '超时催办', '优先级', '流程跟踪'],
  },
  {
    title: '自审策略（审批人=发起人）',
    items: ['不过滤 none（缺省）', '移除发起人 skip', '保留发起人 autoApprove', '转直属上级', '转部门负责人'],
  },
]
</script>

<CheckMatrix :groups="matrixGroups" />

## 审批方式（approveMode）

节点 `configuration.approveMode` 取值（`wf_task.approval_type` 同值落库），枚举为大小写敏感的精确取值：

| approveMode | 通过规则 | 说明 |
|---|---|---|
| `single` 单人 | 办理人处理即出结果 | 缺省值；assignee 为单个办理人 |
| `any` 或签 | **任一人通过即过**，一票拒绝即驳 | 多候选人同时收到，先办先得 |
| `all` 会签 | 全员通过，一票否决 | 全员并行办理，人人出结果 |
| `sequential` 顺序审批 | 前一人办理完，下一人才收到任务 | 引擎按需逐个创建单人任务，前一人不出结果后一人不可见 |
| `vote` 票签 | 按 `voteRule` 阈值出结果 | 全员并行表决，适合评审表决场景，见下表 |

`system` / `cc` 为引擎内部使用的审批类型（系统自动任务与抄送任务），`userTask` 节点不接受这两个配置值。

三种多人方式的任务流转差异：

**或签 any** —— 多人同时可见，先办先得：

```mermaid
flowchart LR
    s[任务下发] --> m[A / B / C 同时可见] --> r["任一人办理即出结果"]
```

**会签 all / 票签 vote** —— 全员并行办理，出齐后聚合：

```mermaid
flowchart LR
    s[任务下发] --> m[全员并行办理] --> r["会签全员通过才过（一票否决）<br/>票签按 voteRule 聚合出结果"]
```

**顺序审批 sequential** —— 串行逐人办理，前一人不出结果后一人不可见：

```mermaid
flowchart LR
    s[任务下发] --> a[A 办理] --> b[B 办理] --> c[C 办理] --> r[最后一人出结果]
```

## 票签阈值（voteRule）

`approveMode: vote` 时的通过阈值写在 `configuration.voteRule`，落库到 `wf_task.approval_rule`（JSON）：

| 字段 | 类型 | 说明 |
|---|---|---|
| `type` | string | 阈值类型：`majority` / `percent` / `count` |
| `value` | float | 规则值：`percent` 取 1~100；`count` 为票数；`majority` 不消费 |

`type` 阈值明细（未配 `voteRule` 时缺省按 `majority`）：

| type | 通过条件 | 拒绝条件 |
|---|---|---|
| `majority` | 过半通过（`total/2+1`） | 多数拒绝 |
| `percent` | 通过票占比 ≥ `value`（向上取整：3 人 60% 需 2 票） | 剩余票不可能达标即驳 |
| `count` | 通过票数 ≥ `value`（超过审批人数时按全员通过收敛；静态指定成员名单在部署期即校验拒绝） | 剩余票不可能达标即驳 |

典型组合：

```json
// 票签 · 过半通过（缺省，可省略 voteRule）
{ "type": "majority" }

// 票签 · 60% 通过（评审表决）
{ "type": "percent", "value": 60 }

// 票签 · 至少 3 票通过
{ "type": "count", "value": 3 }
```

> `vote` 为全员并行表决，先签收先办（见下文签收/抢单）；需要逐个办理时用 `approveMode: sequential`。

## 审批人含发起人时（自审策略）

审批链路中出现发起人本人时，按节点配置的 `selfApproval` 处理：

| selfApproval | 行为 |
|---|---|
| `none` | 缺省，不过滤，发起人照常出现在审批人中 |
| `skip` | 移除发起人，直接到下一节点（`initiatorSelf` 审批人配 `skip` 会无人可审，部署期校验拒绝）；角色/部门候选池中发起人是成员时同样从候选中剔除 |
| `autoApprove` | 发起人的任务创建即由系统按通过办结，审批记录注明「发起人自动通过」；或签场景下发起人的票计入或签判定；角色/部门候选池的 single/any 节点中发起人是成员时，同样按发起人本人票自动通过，不留下待签收任务 |
| `delegateToManager` | 发起人的任务转交其直属上级（人员资料 `users.manager_id`；未设置直属上级时回退部门负责人链）；角色/部门候选池中发起人是成员时替换为直属上级参与候选；解析不到委托目标时移除发起人，交由 `emptyApproverPolicy` 兜底，不会静默退回自审 |
| `delegateToDeptManager` | 发起人的任务转交部门负责人；角色/部门候选池中发起人是成员时替换为部门负责人参与候选；解析不到部门负责人时同样移除发起人并走 `emptyApproverPolicy` |

## 审批人解析

任务按节点 `configuration.approver` 的 `type` 发起，候选人池（`wf_task_assignee`）只存原始引用，查询时经 `IdentityService` 展开：

| approver.type | 解析方式 |
|---|---|
| `user` | `userIds` 直接给用户 ID |
| `role` / `dept` | 按角色/部门查用户，产生待认领任务 |
| `manager`（部门负责人） | 按 `scope` 解析：缺省/`primary` 从发起人主部门沿部门树向上取第一个非本人且启用的部门负责人，`levels=N` 取第 N 级（默认 1，仅 `primary` 生效）；`firstLevel` 取发起人主部门所在一级（顶层）部门负责人；`specified` 取 `deptIds` 所列各部门负责人并去重 |
| `directManager`（直属上级） | 沿人员资料中的直属上级链（`users.manager_id`）解析，`levels=N` 取第 N 级（缺省 1）；直属上级不存在、已停用或为本人时自动上溯；找不到时按节点 `emptyApproverPolicy` 处理 |
| `multiLevelManager`（连续多级部门负责人） | 沿发起人主部门所在部门树逐级取各部门负责人展开：`levels > 0` 取第 1~N 级全部参与审批，`levels < 0` 逐级向上直到最上层 |
| `multiLevelDirectManager`（连续多级直属上级） | 沿人员直属上级链展开，`levels` 语义同 `multiLevelManager` |
| `initiatorSelect` | 发起人提交时自选：`expression` 表达式模板（如 `${msg.selectedUsers}`）从流程变量解析审批人 |
| `initiatorSelf` | 发起人本人（自审场景） |

> 部门负责人链与人员直属上级是两套独立关系：前者取部门树的 `departments.leader_id`，后者取用户资料的 `users.manager_id`。部门负责人（含连续多级）均锚定发起人主部门所在部门树解析，一人多部门时只认主部门，不按各级负责人的主部门重新起算。两类审批人解析不到可用人选时都按节点 `emptyApproverPolicy` 兜底。

## 审批人为空兜底（emptyApproverPolicy）

解析结果为**空集合**（角色下暂无成员、发起人未自选到人、自审过滤后无人、部门负责人或直属上级解析不到等）时，节点按 `configuration.emptyApproverPolicy` 兜底，实例按策略兜底处理，不会因审批人为空而失败：

| 策略 | 行为 |
|---|---|
| `tenant_admin`（缺省） | 转交租户管理员办理：唯一管理员直接建单任务，多名管理员产生待认领任务；解析不到管理员时降级 `park`。发起人自己就是唯一管理员时改为自动通过（防自批绕过） |
| `auto_approve` | 任务照建后由系统以发起人名义按通过办结，审批记录注明兜底来源；无发起人时降级 `park`。会签/票签场景合成单票结构（`any` 1 票即过），避免原阈值把自动通过判成自动拒绝 |
| `park` | 任务照建并停泊待指派：候选为空时写入 `__parked__` 占位（封死被任意同租户用户认领的口子），等待管理员在任务监控中直接指派或补候选人 |

兜底发生时任务变量写入 `fallback_policy` / `fallback_from` / `fallback_reason` / `fallback_time` 四件套留痕（口径对齐 `reassign_*`），详情页与通知据此展示"这单为何绕过了原审批人配置"。自动通过钩子只认带 `fallback_reason` 的任务，常规流转里"审批人恰好是发起人"的任务不受影响。

## 办理中的动作

| 动作 | 一句话语义 | 留痕 |
|---|---|---|
| 加签 | 中途插入新审批人先审，全审完自己再出结果 | `parent_id + sequence_order` 子任务链 |
| 减签 | 移除**自己加签且未办理**的加签人 | 子任务 `sign_added_by` 标记 + `ReduceSign` 事件 |
| 退回 | 退到任意已办的上游节点重办，表单与变量随行带回 | 票作废 `returned`，目标节点重建 |
| 转办 | 彻底移交，原审批人出局 | `transfer_from` / `transfer_reason` / `transfer_time` |
| 协办 | 他人先行把关，原审批人终审 | `owner` / `delegate_from`，归还通知 |
| 意见附件 | 通过 / 驳回 / 回退随意见附凭证 | `wf_task_comment.attachments` |
| 签收 / 抢单 | 角色 / 部门候选池先到先得 | `claimed_at` |
| 收回 | 撤回自己最近投出的一票重新待审 | 票标记 `recalled`，时间轴「已收回」 |
| 撤回（发起人） | 整单撤回，在途任务全部作废 | `end_reason` 带 `withdrawn` 前缀 |

### 加签 / 减签

审批中途动态插入审批人（加签）或移除未办理的加签人（减签）。加签为**前加签**语义：新加签人先审，加签子任务全部完成后原审批人再出结果。引擎通过 `wf_task.parent_id + sequence_order` 维护任务父子链，加签产生子任务，主任务等待链上任务全部完成。

```mermaid
flowchart TB
    m["主任务 · 张三<br/>（按钮置灰等待）"] --> c1["子任务 · 李四"]
    c1 --> c2["子任务 · 王五"]
    c2 --> m2["链上全部完成<br/>张三出结果，流程继续"]
```

减签只允许移除**自己加签且尚未办理**的子任务：加签时引擎在子任务变量写入 `sign_added_by` 留痕（引擎保留键，审批提交 / 变量 API 同名键一律剥离，无法伪造），减签时要求标记等于操作人。流程配置产生的会签 / 票签子任务没有该标记，不能通过减签移除——单个参与人不能改写表决分母，把全员会签减成通过或减光终止实例；调整配置审批人由管理员改派或发起人撤回重提。已出结果的审批人不可移除。减签后按剩余票重算，已满足阈值则直接出结果流转；减签不能把节点减到 0 人（校验拒绝并回滚）。减签经 `ReduceSign` 事件留痕（审计 / 通知用）。

### 退回

可退回到**已办的上游审批节点**重新办理：

- 退回目标为任意一个已办的上游 `userTask`（重走区域不跨并行网关），不能直接退发起人
- 被退回任务归档为 `returned`，目标节点任务重建，表单数据与变量随行带回
- 需要「退回发起人」时，给节点配驳回 `reject.strategy: toStarter`（见[驳回](#驳回-reject)）

### 转办 / 协办

两个动作都把任务交给别人，差别在**最终由谁出结果**（面向用户的操作说明见[审批动作指南](/guide/features/approval-actions)）：

- **转办**：任务转给他人办理，办理人变更，原审批人出局，新办理人审批即流转。留痕写入任务变量 `transfer_from` / `transfer_reason` / `transfer_time`
- **协办**：协办人先行把关，`owner` 保留原拥有人、`delegate_from` 落表留痕。协办人通过 / 拒绝后任务**不流转**，自动归还原审批人并通知（`TaskEventResolved`），审批意见保留在时间线；原审批人再审一次才出结果。协办禁止指派给自己；协办中协办人只能提交意见、评论和上传附件，转办 / 再协办 / 加签 / 减签 / 回退 / 催办 / 取消签收均被拒绝；归还后原审批人可再次发起协办
- **收回协办**（`POST /workflow/tasks/{id}/resolve`，协办人退回同一接口）：原审批人可随时收回协办中的任务，任务回到其名下并派发 `TaskEventResolved`（`OwnerRecalled=true`，`ToUsers` 为被收回的协办人）。详情接口向原审批人下发 `actionPermissions.resolve` 与 `delegatedTaskId`，协办人的当前任务带 `currentUserActivityTask.delegated=true`
- **离岗与超时**：协办人离岗时，离岗代理 / 交接的系统改投保留协办关系（管理员改派则终止协办关系，新受理人即最终办理人；系统改投回原审批人本人时协办关系同样结束）；节点超时计时自任务创建起算、不因协办暂停，协办人到期未办理时系统按节点策略直接定局并在意见里注明，超时提醒同时发给原审批人

### 意见附件

通过 / 驳回 / 回退提交意见时可附带凭证文件（节点 `actionPermissions.uploadAttachment` 开关控制，缺省关）。附件引用以 JSON 数组随意见行**同事务**写入 `wf_task_comment.attachments`（`[{filename,path,size}]`，NULL = 无附件），文件本体落平台文件存储，读取经鉴权接口、不暴露直链；转办 / 协办 / 加签 / 减签等流转动作不接受附件（服务端拒绝），附件只属于「出意见」的动作。

### 签收 / 抢单

角色/部门候选任务先到先签：候选池中任何人可签收（`claimed_at` 记录时间），签收后其他人不可再办。协办中的任务不能取消签收（协办人提交意见即归还，也可调用 `/resolve` 直接退回）。

### 收回

审批人撤销自己最近投出的一票（通过或驳回）重新待审（面向用户的操作说明见[审批动作指南](/guide/features/approval-actions)）。引擎守卫全集：本人最近一票（通过或驳回）、该票非管理员代审产生、无更晚办理记录（同会签轮次的同伴投票除外）、实例仍停泊在 `active`/`pending` 的 userTask 上、收回路径上无自动化节点（沿 Success 出边 BFS，未知节点类型 fail-closed）。收回执行时：自己之后的在途任务归档（`end_reason` 前缀「审批人收回」）、该票标记 `recalled` 并在时间线显示「已收回」、收回人任务重建（沿用父任务 / 审批规则 / 顺序位次，剔除旧 `approved`/`comment` 变量防静默自动通过）。已完结实例的**终态收回**：末节点审批人在窗口期内（流程级 `recallWindowDays`，缺省 7 天）可整单重开——实例按原主键复活为运行中、重入末节点整轮重审，新待办落回末节点审批人；发起人与管理员无终态收回资格。

### 撤回

发起人可**撤回**在途申请：实例终止（状态 `terminated`，`end_reason` 记「申请人撤回」），在途任务作废——含并行分支的跨节点任务，作废票统一归档 `withdrawn` 前缀的 `end_reason`（前端时间线 / 已办据此显示「已作废（撤回）」，不与实例终止混淆），任务行与实例行均从运行表物理删除，审批人待办即时消失。之后可修改表单重新发起。

## 实例级操作

| 操作 | 实例状态 | 说明 |
|---|---|---|
| 挂起 / 恢复 | `suspended` → `active` | 暂停全部未办任务，恢复时单节点恢复不丢父上下文 |
| 终止 | `terminated` | 管理员强杀，记录 `end_reason` |
| 完成 | `completed` | 正常走完 end 节点，归档入历史表 |

**后续审批节点预测（`upcoming`）**：活态实例的详情响应带 `upcoming` 字段——从活跃节点沿 Success 出边向前遍历，按节点配置解析并预测后续审批节点（`nodeId` / `nodeName` / `approverType` / `assignees` / `unresolved`），支持部门负责人（含各 `scope`）、直属上级、连续多级等全部审批人类型。预测非承诺：转办、加签都可能改变实际走向；条件分支无法按当前变量确定性求值时截断，发起人自选在变量未落定时 `unresolved` 为 `initiatorSelect`，解析不到可用审批人时 `unresolved` 为 `noAssignee`。

## 超时（timeout）

节点的 `configuration.timeout`（`dueInMinutes` 截止时长 + `action` 动作 + 提醒调度键）决定催办与逾期处理方式，时长**相对每个任务创建时刻**计算，由宿主的逾期巡检执行（gflow 平台每 30 分钟定时扫描 `wf_task.due_date` 已超期的在途任务）：

- `remind`（默认）：经内置通知中心发站内提醒，不改变任务状态
- `autoApprove`：以系统身份自动通过逾期任务，流程继续
- `autoReject`：以系统身份自动拒绝，按节点驳回配置流转

提醒调度三键（v1.6.0 起，设计器超时区直接配置，非法组合部署期拒绝）：

| 键 | 行为 | 约束 |
|---|---|---|
| `remindLeadMinutes` | 到期前 N 分钟先预警一次（`due_soon` 提醒） | 须小于 `dueInMinutes`，且不超出引擎扫描窗口上限；与 `remindDailyAt` 互斥 |
| `remindDailyAt` | 每日定点提醒（`HH:mm`），从现在到到期每天一次 | 与 `remindLeadMinutes` 互斥 |
| `remindRepeat` | 到期后按间隔重复提醒（正整数 + `s/m/h/d`，如 `4h`） | 仅 `action: remind` 有重复语义 |

`due_date` 也可经 `TaskService.SetDueDate` Go API 手工设置。多实例节点（顺序审批）的每个后续子任务按**各自创建时刻**重新求值 `dueInMinutes`，避免整条链共用同一个静态截止时间。直接嵌引擎（无 gflow 平台）时，巡检逻辑需宿主自行实现（参考 gflow 的逾期扫描器）。

## 驳回（reject）

节点的 `configuration.reject` 决定审批拒绝后流程的去向：

```json
{ "strategy": "toNode", "target": "node_supplement" }
```

四种去向一目了然：

```mermaid
flowchart LR
    r((审批人拒绝)) --> s{"reject.strategy"}
    s -- "terminate（缺省）" --> t[实例终止]
    s -- "toStarter" --> a["发起人「待修改」任务<br/>改表单重新提交或放弃"]
    s -- "toPrev" --> p[上一审批节点重办]
    s -- "toNode" --> n[target 指定的已办上游节点]
    p --> o((重审后继续流转))
    n --> o
```

| strategy | 行为 |
|---|---|
| `terminate` | 终止实例（缺省） |
| `toStarter` | 退回发起人：流程停在发起人的「待修改」任务上，发起人修改表单后重新提交或放弃（见下）。链首下游存在并行网关（fork/join/inclusive）时不支持，部署期拒绝 |
| `toPrev` | 跳到上一个 `userTask` 节点重办。回退路径穿过并行网关（fork/join/inclusive）时不支持，部署期拒绝 |
| `toNode` | 跳到 `target` 指定节点（必填，须为链中存在的节点 ID、当前节点的上游节点，且在本实例已执行过；链首 `startTask` 按退回发起人处理。回退路径穿过并行网关 fork/join/inclusive 的跨并行分支回退不支持，部署期拒绝；未执行目标运行期按 Reject/Failure 出边兜底或终止） |

跨并行分支回退被全面禁止的原因：重入 fork/inclusive 会向各分支重复派发任务，重入 join 会因兄弟分支的消息不再到来而永久等待。该限制在部署期强制执行；存量定义若绕过校验落库，运行期回跳时也会降级为沿 Reject/Failure 出边或终止实例，不会双派发。

跳转目标不可达（条件不满足、边不存在等）时，按节点的 Reject / Failure 出边兜底；连出边都没有则终止实例。多个审批人模式下任一人拒绝即触发驳回（或签先到先得，会签一票否决）。

### 退回发起人（toStarter）

`toStarter` 不直接跳回开始节点重走，而是给发起人建一张**「待修改」任务**后停住：

- 任务挂在开始节点上（`taskDefKey` 为开始节点 ID），办理人为发起人；发起人已离岗时按离岗代理规则改投给代理人，由代理人修改提交。任务变量带保留键 `_starterResubmit`，值为退回原因（审批人的驳回意见或智能体的拒绝理由），经任务 / 实例变量接口不可写入
- 退回时重走区域内上一轮的任务归档作废，区域内的子流程子实例一并作废
- **重新提交**（`POST /workflow/tasks/{id}/resubmit-returned`）：提交的表单值合并进任务快照（整张表单可改，不做字段权限过滤），任务归档为 `end_reason=resubmitted`，事务提交后流程从开始节点重新驱动，审批节点重新出任务
- **放弃**（`POST /workflow/tasks/{id}/abandon-returned`）：任务归档为 `end_reason=abandoned`，实例按「申请人撤回：放弃修改」终止，之后可从本单重新发起
- 停在待修改期间：这张任务不能经审批接口办理，也不能代审、转办、协办、回退，不计入收回资格；详情接口不向办理人下发审批动作与发起人的撤回、催办、暂停按钮位；实例不能重驱动。实例挂起期间重新提交与放弃都不可用
- 详情接口下发 `actionPermissions.starterResubmit` / `starterAbandon` 与 `currentUserActivityTask.returnReason`；时间线上该行依次显示「待修改」「已重新提交」或「已放弃」；派发时发 `task.assigned` 事件（`reason` 为退回原因），gflow 站内通知据此告知发起人
- 智能体节点 `toStarter` 同口径：发起人重新提交后 AI 节点重新裁决，输入不变时复用缓存的输出；一张单最多退回 3 次，之后再次被拒即终止

## 抄送

`ccTask` 节点生成抄送记录（不阻塞流程），经 `CCTaskCreatedListener` 回调；gflow 前端有「抄送我」列表，抄送人可评论。

## 动作权限

每个 `userTask` 可在 `additionalInfo.actionPermissions` 里精细开关审批人可用的动作。**通过（approve）/驳回（reject）由后端强制开放，不可关闭**；其余动作默认关闭，需显式开启：

```json
{
  "transfer": true,
  "return": true,
  "delegate": true,
  "addSign": true,
  "reduceSign": true,
  "urge": true,
  "uploadAttachment": true
}
```

发起人侧另有 `suspend` / `withdraw` / `terminate` / `resubmit` 等实例级开关。设计器里逐节点可视化配置。

设计器开关不是纯前端显隐：转办 / 协办 / 加签 / 减签 / 回退 / 唤醒 / 上传附件，以及流程级的撤回 / 收回 / 代审 / 催办 / 挂起 / 终止都在服务端校验；审批人在办理节点被显式关闭评论（`addComment:false`）时评论接口同样拒绝。

**收回（recall）是流程级开关**，配在 `ruleChain.additionalInfo.actionPermissions`，与上述节点级动作不同层：缺省开启（opt-out），显式置 `false` 才禁用。该开关同时作用于在途收回与终态收回；已完结实例的重开窗口由流程级 `recallWindowDays` 控制（缺省 7 天，1-365 有效）。

**字段权限（`additionalInfo.formPermissions`）**：节点配置了字段权限表时，表中未列出的表单字段按只读处理（缺省只读，与设计器一致）；只读 / 隐藏字段的审批提交覆盖与变量接口写入均被服务端拒绝。未配置权限表时不限制；无内联表单 schema 时按显式 `r` / `h` 键拦截。

## 部署期校验

部署 / 更新流程时，引擎对各节点 `configuration` 做校验：未知取值、必填缺失、互斥组合（如票签阈值配在非票签节点、票签 `count` 超过静态指定成员人数、`toNode` 缺 `target`、驳回目标非上游节点或跨并行分支）会**直接拒绝部署**，并给出节点级错误信息——配置错误拦在写入前而不是运行期。
