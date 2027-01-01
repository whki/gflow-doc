# REST API

<div class="lead">
引擎的审批核心能力经 REST 暴露，基础路径 <code>/api/v1</code>。gflow 界面的审批流转全部跑在这套 API 上，没有私有接口，二开时你的系统与 gflow 地位平等。本页覆盖审批核心（流程定义 / 流程实例 / 任务）；规则链、智能体、表单、技能等模块的 API 见下方「其他模块 API」。
</div>

## 认证

JWT Bearer Token（`Authorization: Bearer <token>`），登录接口换取。所有请求携带租户上下文。例外：站内通知 WebSocket `GET /api/v1/ws/notifications`（浏览器 WS 无法携带 Authorization 头，改用 query 参数传 token 自鉴权）。

审批动作类接口（签收 / 通过 / 驳回 / 转办 / 协办 / 加减签等）要求 `approval:operate` 权限；发起实例要求 `workflow:instance:start` 或 `approval:create`（任一即可）；管理类接口各有独立权限码。

### 令牌端点 `/api/v1/auth`

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/login` | 账密登录（`{username, password}`，验证码字段可选）→ `data.token` / `data.refreshToken` |
| POST | `/refresh` | 刷新 token（旧 token 放 Authorization 头，过期后宽限期内仍可换新）→ `data.token` |
| POST | `/exchange/api-key` | **API-Key 换发**：body `{"apiKey": "gk_…"}` → `data.token`，服务账号专用（见[外部系统对接指南](/guide/integration/api-integration)） |
| POST | `/exchange` · `/exchange/:provider` · `/exchange/trusted` | 一次性票据 / IM 容器 / SSO JWT 互信免登换发（`exchange/trusted` 请求体 `{"external_jwt": "<客户系统签发的JWT>"}`；见[登录与单点登录](/guide/features/login)，IM 卡片免登见 [IM 工作通知与卡片免登](/guide/features/im-notify)） |

外部系统对接的完整链路（认证选型、发起幂等、webhook 终态推送、OpenAPI 客户端生成）见[外部系统对接指南](/guide/integration/api-integration)。

## 流程定义 `/api/v1/workflow/process-definitions`

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/` | 分页查询定义列表 |
| GET | `/categories` | 可发起的审批流程按分类分组（发起页数据源） |
| GET | `/key/{processKey}` | 按 key 查当前生效版本 |
| GET | `/key/{processKey}/versions` | 按 key 查全部版本 |
| GET | `/{id}` | 按 ID 查定义 |
| GET | `/{id}/versions` | 按 ID 查全部版本 |
| POST | `/deploy` | 部署 DSL（新版本 version+1，旧 active 版本自动退役） |
| POST | `/import` | 导入 DSL JSON 文件（同名 key 自动升版本） |
| POST | `/validate-conditions` | 校验 DSL 里的条件表达式（保存/发布前预检） |
| POST | `/` | 创建草稿 |
| PUT | `/{id}` | 更新草稿 |
| DELETE | `/{id}` | 删除 |
| POST | `/{id}/activate` | 启用 |
| POST | `/{id}/retire` | 停用 |

## 流程实例 `/api/v1/workflow/process-instances`

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/` | 分页查询（运行表与归档表自动合并返回） |
| GET | `/{id}` | 实例详情（变量、当前节点等基础信息） |
| POST | `/start` | **发起实例**（processKey + businessKey + variables；返回 `data.instanceId` 与 `data.duplicated`）——同流程同 businessKey 重复发起幂等返回既有实例（`duplicated: true`），跨流程撞 businessKey 返回 409 |
| POST | `/{id}/submit-draft` | **提交草稿**（仅 draft 实例可提交；创建者/发起人范围由引擎强校验，权限 `workflow:instance:start` 或 `approval:create`） |
| POST | `/{id}/suspend` · `/{id}/activate` | 挂起 / 恢复 |
| POST | `/{id}/force-resume` | 强制恢复（管理员兜底：并行分支卡死救援） |
| GET | `/stuck` | 卡死实例对账（active 但无未决任务） |
| POST | `/{id}/re-drive` | 重驱动卡死实例（从当前节点补跑引擎推进） |
| POST | `/{id}/terminate` | 终止 |
| POST | `/{id}/complete` | 完成 |
| POST | `/{id}/withdraw` | 发起人撤回（实例终止，end_reason 记「申请人撤回」） |
| POST | `/{id}/recall` | 收回审批：`{ "reason": "…" }`，审批人撤销自己最近投出的一票、后续无人办理时整单回到自己重新待审（语义见[审批动作指南](/guide/features/approval-actions)） |
| DELETE | `/{id}` · `/batch` | 删除 / 批量删除 |
| GET | `/{id}/variables` | 流程变量列表 |
| GET | `/{id}/variables/{variableName}` | 查单个流程变量 |
| POST | `/{id}/variables` | 批量设置流程变量 |
| PUT | `/{id}/variables/{variableName}` | 更新单个流程变量 |
| DELETE | `/{id}/variables/{variableName}` | 删除单个流程变量 |
| GET | `/todo` `/done` `/cc` `/applications` | 我的待办 / 已办 / 抄送 / 我发起的 |
| GET | `/{id}/detail` | 审批详情（轨迹 + 表单 + 权限；活态实例含后续审批节点预测 `upcoming`） |

> 活态实例的审批详情响应带 `upcoming`（后续审批节点预测），按节点配置的审批人类型解析后续审批人，支持部门负责人（含各 `scope`）、直属上级、连续多级等全部类型；解析不到时条目以 `unresolved` 标识（`noAssignee` / `initiatorSelect` 等）。预测非承诺，转办/加签与运行期条件可能改变实际走向。

> 实例与任务响应中的 `endReason` 为兼容文本；同时返回只读派生机器码 `endReasonCode`（如 `rejected` / `withdrawn` / `recalled` / `returned_void` / `force_completed` 等，存量文本由服务端归一映射）。状态判定请优先使用 `endReasonCode`，不要解析中文前缀；数据模型不新增列。

## 任务 `/api/v1/workflow/tasks`

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/` | 任务查询（assignee / instanceStatus / queryHistory / dueDateBefore 等条件） |
| GET | `/{id}` | 任务详情 |
| GET | `/statistics` | 审批统计（待办徽章等） |
| GET | `/overdue` · `/backlog` | 超时任务 / 按流程积压看板（管理员监控） |
| GET | `/history` · `/history/{id}` | 历史任务（归档表） |
| POST | `/urge/{id}` | 催办（通知任务办理人尽快处理） |
| POST | `/{id}/claim` · `/{id}/unclaim` | 签收 / 取消签收（抢单），无请求体 |
| POST | `/{id}/approve` | **通过**（带意见） |
| POST | `/{id}/reject` | 拒绝 |
| POST | `/{id}/return` | 退回：`{ "targetActivityId": "node_xxx", "reason": "…" }`，目标可选任意已办的上游审批节点，可选范围见审批详情里的 `returnableNodes` |
| POST | `/{id}/transfer` | 转办：`{ "assigneeUserId": "u_lina", "reason": "…" }` |
| POST | `/{id}/delegate` | 协办：`{ "assigneeUserId": "u_lina", "reason": "…" }`，协办人通过 / 拒绝后任务自动归还原审批人 |
| POST | `/{id}/resolve` | 归还协办（无请求体）：任务回到原审批人名下。协办人提交通过 / 拒绝后自动归还，无需调用；显式调用用于协办人直接退回，或原审批人收回协办（详情 `actionPermissions.resolve` 为 true 时带 `delegatedTaskId`） |
| POST | `/{id}/add-sign` | 加签：`{ "assigneeUserIds": ["u_wangwu"], "reason": "…" }` |
| POST | `/{id}/reduce-sign` | 减签：`{ "assigneeUserIds": ["u_wangwu"], "reason": "…" }`，仅移除操作人自己加签且未办理的子任务；流程配置的会签/票签人不可减签 |
| POST | `/{id}/withdraw` | 撤回（申请人撤回已提交的申请，按任务定位实例并终止） |
| POST | `/{id}/suspend` · `/{id}/activate` | 任务挂起 / 恢复 |
| POST | `/{id}/complete` | 完成（非审批类任务） |
| POST | `/{id}/reassign` | 任务重分配（管理员） |
| POST | `/{id}/assignee` | 直接指派：`{ "userId": "u_lina", "reason": "…" }`，面向待签收任务（指派后转办理中）；办理中任务走重分配（权限 `workflow:task:reassign`） |
| POST | `/{id}/proxy-approve` · `/{id}/proxy-reject` | 管理员代审通过 / 驳回：`{ "comment": "…" }`（comment 必填，票记原办理人名下，权限 `workflow:task:proxy`） |
| DELETE | `/{id}` | 删除任务 |
| GET/POST | `/{id}/candidates` | 候选人列表 / 添加候选人（管理员） |
| POST | `/{id}/candidates/remove` | 移除候选人 |
| GET | `/{id}/variables` | 任务变量列表 |
| POST | `/{id}/variables` | 批量设置任务变量 |
| PUT/DELETE | `/{id}/variables/{variableName}` | 更新 / 删除单个任务变量 |

> 审批意见是独立资源，不挂在任务路径下：`GET /api/v1/comments?entityType=task&entityId={taskId}`（列表）、`POST /api/v1/comments`（新增）、`DELETE /api/v1/comments/{id}`（删除），对应权限 `workflow:comment:list` / `workflow:comment:operate` / `workflow:comment:delete`。

## 示例：发起一个请假

```bash
curl -X POST http://localhost:8080/api/v1/workflow/process-instances/start \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "processKey": "leave_approval",
    "businessKey": "leave-2026-0819-001",
    "variables": { "days": 5, "reason": "家中事务", "managerId": "u_zhangwei" }
  }'
```

## 示例：审批人处理待办

```bash
# 查我的待办（data.items[] 每项含实例与 currentUserTaskId，taskId 即下方审批动作所用）
curl -H "Authorization: Bearer $TOKEN2" \
  "http://localhost:8080/api/v1/workflow/process-instances/todo?page=1&pageSize=50"

# 通过
curl -X POST http://localhost:8080/api/v1/workflow/tasks/{taskId}/approve \
  -H "Authorization: Bearer $TOKEN2" \
  -d '{ "comment": "同意，注意工作交接" }'
```

## 其他模块 API

本页只列审批核心三组端点，其余模块：

- **规则链 / 智能体**：内嵌 rulego-server 桥接，挂在 `/rulego/api/v1/*`（规则、日志、技能、组件等），RBAC 经 gflow 权限点映射；另有 gflow 原生的 `GET /api/v1/components?scope=bpm|rulechain`。完整契约以运行中的 `/rulego/api/v1/*` 端点与仓库 `docs/swagger/`（Swagger spec）为准
- **表单 / 技能 / LLM / 通知**：同样在 `/api/v1` 下，与上述审批端点共用 JWT 认证与 `{code, data, message}` 信封，路径见 `gflow/internal/router/router.go`

## Go API

嵌入场景直接用引擎服务，不走 HTTP：`ProcessService`（定义/部署）、`RuntimeService`（实例/恢复）、`TaskService`（任务/审批动作）。用法见[引擎三分钟入门](/guide/getting-started/quickstart)。
