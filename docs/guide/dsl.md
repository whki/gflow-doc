# 流程 DSL 规范

<div class="lead">
流程定义是一条 RuleGo 规则链：<code>{ruleChain, metadata}</code>。ruleChain 承载流程元信息与表单，metadata 描述节点与连线。不解析 BPMN 2.0 XML。
</div>

## 顶层结构

```json
{
  "ruleChain": {
    "id": "leave_approval",
    "name": "请假审批",
    "root": true,
    "debugMode": false,
    "additionalInfo": {
      "description": "员工请假审批流程",
      "category": "hr",
      "icon": "Calendar",
      "processType": "main",
      "formType": "design",
      "form": { "title": "请假申请单", "fields": [ /* 表单 schema */ ] }
    }
  },
  "metadata": {
    "firstNodeIndex": 0,
    "nodes": [ /* 节点数组 */ ],
    "connections": [ /* 连线数组 */ ]
  }
}
```

- `processType: main` 主流程 / `sub` 子流程
- 表单三态：`formType: "design"`（默认，内嵌 `form` schema）/ `formType: "system"` + `formKey` 引用 `forms` 表里的共享模板 / `formType: "external"` + `formUrl` 挂外部表单（发起时 iframe 填写，审批时按已提交变量渲染只读数据表）

## 节点

```json
{
  "id": "node_manager_approval",
  "type": "userTask",
  "name": "经理审批",
  "configuration": { /* 节点配置，因 type 而异 */ },
  "additionalInfo": {
    "description": "节点说明",
    "actionPermissions": { "transfer": true, "return": true, "addSign": true, "urge": true, "uploadAttachment": true },
    "formPermissions": { "field1": "r", "field2": "w", "field3": "h" },
    "layoutX": 300, "layoutY": 50
  }
}
```

各类型节点的 `configuration` 详见[节点类型总览](/guide/features/nodes)。

## 连线

```json
{ "fromId": "node_s1", "toId": "node_manager_approval", "type": "manager_approval" }
```

`type` 语义：

- **switch 之后**：命中的分支名（条件路由）
- **审批/服务/自动化节点之后**：`Success`（通过/成功）或 `Failure`（拒绝/失败）
- **fork/join**：并行分支的汇聚关系

::: warning
每条流程必须有可达的 `end` 节点，否则实例永不完结。gflow 设计器保存时会自动补全 end 节点，后端部署时也会把悬垂尾节点接到 end——手写 DSL 时需要自己保证。
:::

## 条件表达式

gflow 设计器的「条件分支」产出原生 `switch` 节点，`cases` 用 RuleGo EL 表达式对 `msg` 求值，自上而下命中即走对应分支，全不命中走 `Default` 出边：

```json
{
  "id": "node_s1",
  "type": "switch",
  "configuration": {
    "cases": [
      { "case": "msg.days <= 3", "then": "manager_approval" },
      { "case": "msg.days > 3", "then": "sequential_approval" }
    ]
  }
}
```

也可使用 `jsSwitch` 节点（内联 JS 返回分支名数组），效果等价：

```json
{
  "id": "node_s1",
  "type": "jsSwitch",
  "configuration": {
    "jsScript": "var days = parseInt(msg.days); if (days <= 3) { return ['manager_approval']; } return ['sequential_approval'];"
  }
}
```

可用变量：

| 变量 | 说明 |
|---|---|
| `msg.<field>` | 流程变量（发起表单字段 + 运行中新增变量） |
| `msg._starter.deptPathIds` | 发起人主部门及全部祖先 ID，根到叶排列；发起时的只读快照 |
| `msg._starter.deptPathNames` | 与 ID 数组同下标的组织名称，用于名称整项匹配和路径展示 |
| `msg._starter.managerId` | 发起人的有效直属上级用户 ID（沿 `users.manager_id` 解析，缺失/停用自动上溯，与直属上级审批人同口径）；发起时的只读快照，未设置时为空串 |
| `msg._starter.managerName` | 同一直属上级的姓名，用于展示 |
| `metadata.instance_id` | 实例 ID |
| `metadata.process_key` / `process_id` | 流程键 / 定义版本 ID |
| `metadata.business_key` | 业务键 |
| `metadata.owner` | 发起人 |
| `metadata.tenant_id` | 租户 ID |

发起人主部门 / 直属上级路由示例：

```js
// 主部门属于某公司或其任意下级公司/部门（推荐按 ID）
'dept_child_a' in msg._starter.deptPathIds

// 按名称做整项匹配，不做模糊包含
'子公司甲' in msg._starter.deptPathNames

// 仅主部门本身，不含下级
last(msg._starter.deptPathIds) == 'dept_child_a'

// 发起人直属上级是某人（如走专属审批线）；多个候选任一命中
msg._starter.managerId == 'emp_002'
```

`_starter` 是引擎保留变量，不能通过发起参数、审批提交或变量 API 覆盖。路径与直属上级在正式发起（含草稿提交）时生成快照；之后的调岗、改名、部门移动和直属上级变更不影响在途实例，新实例使用最新组织关系。名称路径展示由 `deptPathNames` 按 ` / ` 拼接，不额外保存重复的 path 字符串。未设置直属上级的用户 `managerId` / `managerName` 为空串，相关条件不命中走默认分支；条件表达式引用未知的 `_starter` 字段时部署期校验直接拒绝。

## 表达式占位符

节点配置中 `${msg.xxx}` / `${metadata.xxx}` 在运行时解析，例如：

```json
{ "url": "https://erp.example.com/api/orders/${msg.businessKey}", "body": "单号${msg.businessKey}已通过审批" }
```

发起人自选审批人场景下，`approver.expression` 本身就是 `${msg.xxx}` 表达式模板（如 `${msg.selectedUsers}`），运行时从流程变量解析审批人名单；抄送节点的 `ccUserIds` 列表项同样支持模板写法，求值结果为数组时自动摊平。

## 审批方式与票签阈值

```json
{
  "approveMode": "vote",
  "voteRule": { "type": "percent", "value": 60 }
}
```

`approveMode`（`single` 单人 / `any` 或签 / `all` 会签 / `sequential` 顺序审批 / `vote` 票签，缺省 `single`）与票签阈值 `voteRule`（`type: majority / percent / count` + `value`，缺省按过半，仅 `vote` 模式消费）的完整对照表见[中国式审批语义](/guide/features/approval-semantics)。

## 部署期校验

部署 / 更新流程时，引擎对各节点 `configuration` 做校验：未知取值、必填缺失、互斥组合（如票签阈值配在非票签节点、`reject.strategy: toNode` 缺 `target`）会**直接拒绝部署**，并给出节点级错误信息——配置错误拦在写入前而不是运行期。

## 完整示例

请假审批（或签 + 并行会签 + 顺序会签 + 服务任务）见仓库 `examples/leave_approval/dsl.json`；gflow 侧的成品 DSL 示例（含表单 schema、抄送、多级路由）见 `gflow/docs/demo/`：请假、报销、采购、用章申请，均可直接导入。
