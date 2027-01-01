# REST API

<div class="lead">
The engine's core approval capabilities are exposed via REST under the base path <code>/api/v1</code>. Every approval flow in the gflow UI runs on top of this API — there are no private endpoints, so when you extend the system, your application stands on equal footing with gflow. This page covers the approval core (process definitions / process instances / tasks); APIs for rule chains, agents, forms, skills, and other modules are listed under "Other Module APIs" below.
</div>

## Authentication

JWT Bearer Token (`Authorization: Bearer <token>`), obtained from the login endpoint. All requests carry tenant context. Exception: the in-app notification WebSocket `GET /api/v1/ws/notifications` (browser WS cannot send an Authorization header, so the token is passed via a query parameter for self-authentication).

Approval action endpoints (claim / approve / reject / transfer / delegate / add-reduce sign, etc.) require the `approval:operate` permission; starting an instance requires `workflow:instance:start` or `approval:create` (either one suffices); management endpoints each have their own permission codes.

### Token Endpoints `/api/v1/auth`

| Method | Path | Description |
|---|---|---|
| POST | `/login` | Username/password login (`{username, password}`; the captcha field is optional) → `data.token` / `data.refreshToken` |
| POST | `/refresh` | Refresh the token (send the old token in the Authorization header; within the grace period after expiry it can still be exchanged) → `data.token` |
| POST | `/exchange/api-key` | **API-Key exchange**: body `{"apiKey": "gk_…"}` → `data.token`, for service accounts (see the [Integration Guide](/en/guide/integration/api-integration)) |
| POST | `/exchange` · `/exchange/:provider` · `/exchange/trusted` | One-time ticket / IM container / SSO JWT mutual-trust login-free exchange (`exchange/trusted` body `{"external_jwt": "<JWT issued by your system>"}`; see [Login & Single Sign-On](/en/guide/features/login), IM card login-free access in [IM Work Notifications & Card Login-Free Approval](/en/guide/features/im-notify)) |

The complete path for external-system integration (choosing an authentication method, idempotent start, terminal-state webhooks, OpenAPI client generation) is in the [Integration Guide](/en/guide/integration/api-integration).

## Process Definitions `/api/v1/workflow/process-definitions`

| Method | Path | Description |
|---|---|---|
| GET | `/` | Paginated query of the definition list |
| GET | `/categories` | Startable approval processes grouped by category (data source for the initiation page) |
| GET | `/key/{processKey}` | Get the currently active version by key |
| GET | `/key/{processKey}/versions` | Get all versions by key |
| GET | `/{id}` | Get a definition by ID |
| GET | `/{id}/versions` | Get all versions by ID |
| POST | `/deploy` | Deploy a DSL (new version = version+1, the previous active version is automatically retired) |
| POST | `/import` | Import a DSL JSON file (same key automatically bumps the version) |
| POST | `/validate-conditions` | Validate the conditional expressions in the DSL (pre-check before save/publish) |
| POST | `/` | Create a draft |
| PUT | `/{id}` | Update a draft |
| DELETE | `/{id}` | Delete |
| POST | `/{id}/activate` | Activate |
| POST | `/{id}/retire` | Retire |

## Process Instances `/api/v1/workflow/process-instances`

| Method | Path | Description |
|---|---|---|
| GET | `/` | Paginated query (runtime and archive tables are automatically merged in the response) |
| GET | `/{id}` | Instance details (variables, current node, and basic fields) |
| POST | `/start` | **Start an instance** (processKey + businessKey + variables; returns `data.instanceId` and `data.duplicated`) — starting the same process with the same businessKey again returns the existing instance (`duplicated: true`); the same businessKey claimed by a different process returns 409 |
| POST | `/{id}/submit-draft` | **Submit a draft** (only draft instances can be submitted; the creator/initiator scope is strictly enforced by the engine; permission `workflow:instance:start` or `approval:create`) |
| POST | `/{id}/suspend` · `/{id}/activate` | Suspend / resume |
| POST | `/{id}/force-resume` | Force resume (admin fallback: rescue for parallel branches stuck) |
| GET | `/stuck` | Reconciliation of stuck instances (active but with no pending tasks) |
| POST | `/{id}/re-drive` | Re-drive a stuck instance (the engine re-advances from the current node) |
| POST | `/{id}/terminate` | Terminate |
| POST | `/{id}/complete` | Complete |
| POST | `/{id}/withdraw` | Withdraw by the initiator (the instance is terminated, end_reason recorded as "Withdrawn by applicant") |
| POST | `/{id}/recall` | Recall an approval: `{ "reason": "…" }` — an approver revokes their own latest vote; when nobody else is left to act, the whole request returns to them as a fresh to-do (semantics in the [Approval Actions Guide](/en/guide/features/approval-actions)) |
| DELETE | `/{id}` · `/batch` | Delete / batch delete |
| GET | `/{id}/variables` | List process variables |
| GET | `/{id}/variables/{variableName}` | Get a single process variable |
| POST | `/{id}/variables` | Batch set process variables |
| PUT | `/{id}/variables/{variableName}` | Update a single process variable |
| DELETE | `/{id}/variables/{variableName}` | Delete a single process variable |
| GET | `/todo` `/done` `/cc` `/applications` | My to-dos / completed / CC / my applications |
| GET | `/{id}/detail` | Approval details (trail + form + permissions; live instances include the `upcoming` forecast) |

> The `/detail` response of a live instance carries `upcoming` (upcoming approval node forecast), resolving future approvers with every configured approver type — including department heads (all `scope` values), direct managers, and multi-level chains. Entries that cannot resolve carry `unresolved` (`noAssignee` / `initiatorSelect`, etc.). The forecast is not a promise: transfers/add-signs and runtime conditions can change the actual path.

> Instance and task responses include `endReason` as a compatibility text and a read-only derived machine code `endReasonCode` (e.g. `rejected` / `withdrawn` / `recalled` / `returned_void` / `force_completed`; legacy text is normalized by the server). Prefer `endReasonCode` for status decisions instead of parsing Chinese prefixes; no new database column is added.

## Tasks `/api/v1/workflow/tasks`

| Method | Path | Description |
|---|---|---|
| GET | `/` | Query tasks (conditions such as assignee / instanceStatus / queryHistory / dueDateBefore) |
| GET | `/{id}` | Task details |
| GET | `/statistics` | Approval statistics (todo badge, etc.) |
| GET | `/overdue` · `/backlog` | Overdue tasks / backlog-by-process dashboard (admin monitoring) |
| GET | `/history` · `/history/{id}` | Historical tasks (archive tables) |
| POST | `/urge/{id}` | Urge (notify the task handler to process it as soon as possible) |
| POST | `/{id}/claim` · `/{id}/unclaim` | Claim / unclaim (grab mode), no request body |
| POST | `/{id}/approve` | **Approve** (with a comment) |
| POST | `/{id}/reject` | Reject |
| POST | `/{id}/return` | Return: `{ "targetActivityId": "node_xxx", "reason": "…" }` — the target can be any completed upstream approval node; the allowed set is in `returnableNodes` of the approval details |
| POST | `/{id}/transfer` | Transfer: `{ "assigneeUserId": "u_lina", "reason": "…" }` |
| POST | `/{id}/delegate` | Assist: `{ "assigneeUserId": "u_lina", "reason": "…" }`; the task returns to the original approver automatically once the helper approves or rejects |
| POST | `/{id}/resolve` | Return / reclaim an assist task (no request body): the task goes back to the original approver. Returning happens automatically after the helper approves or rejects; call it explicitly when the helper gives the task back without an opinion, or when the original approver reclaims it (the detail response carries `delegatedTaskId` while `actionPermissions.resolve` is true) |
| POST | `/{id}/add-sign` | Add-sign: `{ "assigneeUserIds": ["u_wangwu"], "reason": "…" }` |
| POST | `/{id}/reduce-sign` | Reduce-sign: `{ "assigneeUserIds": ["u_wangwu"], "reason": "…" }`; only removes members who have not yet acted, and subtasks created by add-sign can only be reduced by the add-signer themselves |
| POST | `/{id}/withdraw` | Withdraw (the applicant withdraws a submitted application; the instance is located via the task and terminated) |
| POST | `/{id}/suspend` · `/{id}/activate` | Suspend / resume the task |
| POST | `/{id}/complete` | Complete (non-approval tasks) |
| POST | `/{id}/reassign` | Reassign a task (admin) |
| POST | `/{id}/assignee` | Assign directly: `{ "userId": "u_lina", "reason": "…" }`, for tasks awaiting claim (the task becomes in-progress once assigned); for in-progress tasks use reassign (permission `workflow:task:reassign`) |
| POST | `/{id}/proxy-approve` · `/{id}/proxy-reject` | Admin approve / reject on behalf: `{ "comment": "…" }` (comment required; the vote is recorded under the original handler; permission `workflow:task:proxy`) |
| DELETE | `/{id}` | Delete a task |
| GET/POST | `/{id}/candidates` | Candidate list / add candidates (admin) |
| POST | `/{id}/candidates/remove` | Remove candidates |
| GET | `/{id}/variables` | List task variables |
| POST | `/{id}/variables` | Batch set task variables |
| PUT/DELETE | `/{id}/variables/{variableName}` | Update / delete a single task variable |

> Approval comments are a standalone resource, not nested under the task path: `GET /api/v1/comments?entityType=task&entityId={taskId}` (list), `POST /api/v1/comments` (add), `DELETE /api/v1/comments/{id}` (delete), with permissions `workflow:comment:list` / `workflow:comment:operate` / `workflow:comment:delete`.

## Example: Start a Leave Request

```bash
curl -X POST http://localhost:8080/api/v1/workflow/process-instances/start \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "processKey": "leave_approval",
    "businessKey": "leave-2026-0819-001",
    "variables": { "days": 5, "reason": "Family matters", "managerId": "u_zhangwei" }
  }'
```

## Example: An Approver Handles a To-do

```bash
# Query my to-dos (data.items[] carries each instance plus currentUserTaskId, the task ID used below)
curl -H "Authorization: Bearer $TOKEN2" \
  "http://localhost:8080/api/v1/workflow/process-instances/todo?page=1&pageSize=50"

# Approve
curl -X POST http://localhost:8080/api/v1/workflow/tasks/{taskId}/approve \
  -H "Authorization: Bearer $TOKEN2" \
  -d '{ "comment": "Approved. Please arrange the work handover." }'
```

## Other Module APIs

This page lists only the three core approval endpoint groups. Other modules:

- **Rule chains / agents**: bridged through the embedded rulego-server under `/rulego/api/v1/*` (rules, logs, skills, components, etc.), with RBAC mapped through gflow permission points; plus the gflow-native `GET /api/v1/components?scope=bpm|rulechain`. For the full contract, refer to the live `/rulego/api/v1/*` endpoints and `docs/swagger/` (the Swagger spec) in the repository
- **Forms / skills / LLM / notifications**: also under `/api/v1`, sharing JWT authentication and the `{code, data, message}` envelope with the approval endpoints above; paths are listed in `gflow/internal/router/router.go`

## Go API

In embedded scenarios, use the engine services directly without going through HTTP: `ProcessService` (definitions/deployment), `RuntimeService` (instances/recovery), `TaskService` (tasks/approval actions). See [Engine Quick Start in Three Minutes](/en/guide/getting-started/quickstart) for usage.
