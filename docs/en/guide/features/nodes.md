# Node Reference

<div class="lead">
A process is built from nodes: drag a node onto the canvas, then click it to configure it in the drawer on the right. This page walks through each node type in terms of "when to use it, how to configure it, runtime behavior, and what to watch out for".
</div>

## BPM Approval Nodes

### Start Node (Entry Point)

The marker for where a process begins, generated automatically by the Process Designer. In the drawer you can rename the node and configure the **initiation scope**: everyone can initiate (default) / specific members / specific roles. The scope is strictly enforced by the backend — users outside the scope are rejected (403) when initiating, and the corresponding process is greyed out on the initiation page; the specified scope cannot be empty, otherwise no one will be able to initiate the process once it is published.

### Approval Node (userTask)

The core node: when the process reaches it, a todo is created for the approvers, and only approval lets the process continue.

**Who approves (`approver`, nine types)**:

| Type | Description |
|---|---|
| `user` — specific members | A fixed list in `userIds`; the people must be chosen before publishing |
| `role` — specific role | Members are expanded from `roleIds` at runtime, producing "to be claimed" tasks |
| `dept` — specific department | Members are expanded from `deptIds` at runtime, producing "to be claimed" tasks |
| `manager` — department head | Resolves by `scope`: default/`primary` walks up from the initiator's primary department to the first active head who is not the initiator, with `levels=N` taking the Nth level (default 1, effective for `primary` only); `firstLevel` takes the top-level department's head; `specified` takes the head of each department in `deptIds`, deduplicated. Falls back to `emptyApproverPolicy` when none resolves |
| `directManager` — direct manager | Follows the person's direct-manager chain (`users.manager_id`) to the Nth level (default 1); a missing, disabled, or self manager is skipped upward; falls back to `emptyApproverPolicy` when none resolves |
| `multiLevelManager` — multi-level department head | Walks the department-head chain: `levels > 0` includes levels 1..N all as approvers; `levels < 0` walks up to the top |
| `multiLevelDirectManager` — multi-level direct manager | Walks the person's direct-manager chain, with the same `levels` semantics as `multiLevelManager` |
| `initiatorSelect` — initiator-selected | `expression` is an expression template (e.g. `${msg.selectedUsers}`); approvers are resolved from process variables at submission, and at least 1 person must resolve; multiple selection is supported |
| `initiatorSelf` — the initiator themselves | The approver is the initiator |

> **Department heads** (from `departments.leader_id` on the department tree) and **direct managers** (from `users.manager_id` on the user profile, maintained in User Management or filled by directory sync) are two independent relationships. Department heads resolve from the primary department when a person belongs to several departments.

**How multiple approvers count as passed (`approveMode`)**: `single` (default) / `any` OR-sign (any one approves) / `all` countersign (everyone approves, one-vote veto) / `sequential` (reviewed one by one in order) / `vote` (passes at the `voteRule` threshold: `majority` / `percent` / `count`; majority when unset). See [Approval Semantics](/en/guide/features/approval-semantics) for details.

**Other configuration**:

- Timeout (`timeout`): `dueInMinutes` deadline duration + `action` overdue action (`remind` / `autoApprove` / `autoReject`), plus three reminder-scheduling keys — `remindLeadMinutes` pre-deadline warning, `remindDailyAt` daily fixed-time reminder, `remindRepeat` repeat at an interval after the deadline (see [Approval Semantics](/en/guide/features/approval-semantics#timeout-timeout)) — measured from the moment each task is created and handled uniformly by the platform's overdue sweep
- Reject (`reject`): `strategy` is `terminate` (default) / `toStarter` back to the initiator / `toPrev` previous node / `toNode` a specified node (with `target`; the target must be upstream of the current node and already executed in this instance); if the jump target is unreachable or unexecuted it falls back to the node's Reject/Failure outgoing edges, and terminates when there is none
- Self-approval (`selfApproval`), for when the approver happens to be the initiator: `none` no filtering (default) / `skip` remove the initiator / `autoApprove` auto-complete as approved by the system / `delegateToManager` hand over to the direct manager (falls back to the department head when unset; if no delegate target resolves the initiator is removed and `emptyApproverPolicy` applies) / `delegateToDeptManager` hand over to the department head (same empty-approver fallback when unresolved)
- Empty-approver fallback (`emptyApproverPolicy`), for when no approver resolves: `tenant_admin` route to the tenant admin (default) / `auto_approve` complete as approved by the system / `park` park the task awaiting assignment (an admin assigns it directly in task monitoring)
- Field permissions: control whether each form field is editable / read-only / hidden for this approver (read-only and hidden fields are never overwritten on submission)
- Action permissions: show or hide buttons such as transfer, assist, add-sign, return, and urge; at the flow level there are additionally the recall switch (`recall`, enabled by default, covering both in-flight recall and recall of completed instances) and the admin proxy-audit switch (`proxyAudit`, enabled by default; only an explicit change disables proxy auditing for that flow)

### CC Node (ccTask)

Notifies relevant people about the process, **without blocking it**. The CC list `ccUserIds` supports two kinds of entries: static user IDs, or `${msg.xxx}` form-variable expression templates — evaluated against process variables at submission; a string result is taken as a single recipient and an array result is flattened item by item (e.g. `"${msg.ccList}"`, letting the initiator decide whom to CC on the initiation page; an empty list simply skips CC).

The two kinds can live in the same list and **stack**: in the designer's CC node, "specific members" and "initiator's own choice" can both be enabled; recipients are merged at runtime and a person is only CC'd once.

**Form permissions**: control which form fields CC recipients can see when viewing the details (read-only / hidden; all fields read-only by default). CC is informational in nature — there is no "edit" semantics.

### AI Agent Node (aiAgent)

Invokes an AI Agent to pre-screen the request: routing is automatic based on the `AI_DECISION` marker at the end of the output, and when the decision cannot be determined or the invocation fails, it **falls back to a human by default** (a todo is created for the fallback owner; once the human approves, the process continues, and the AI is not invoked again). The context (form/attachments/process information/prior comments/initiator) is assembled from the checked options, and the complete AI output is always kept in the process variable `_ai` for human review. See [AI Agent (AI Approval)](/en/guide/features/ai-approval) for details.

## System Action Nodes

### HTTP Call (httpCall)

Synchronously calls an external API within the process (tracking a shipment, fetching an exchange rate, etc.).

- The URL, headers, and body all support `${msg.field}` variables; form fields can be inserted with a click above the input box
- **A failed request (timeout / non-2xx) terminates the entire process instance, with no automatic retry** — be cautious when calling unreliable third-party APIs
- Response merging involves two settings:
  - **Output mode (`flattenOutput`)**: isolated (default; the complete response goes only into the process variable `_http` and never touches the form) / flattened (set to `true`; top-level response fields merge into process variables, and **fields with the same name as form fields overwrite what the applicant filled in** — the common choice for data enrichment)
  - **Field mapping (`outputMappings`)**: extracts response fields into designated process variables; effective in both modes and takes the highest precedence

### Service Task (serviceTask)

Calls a Go function registered on the platform (e.g. a credit lookup or score computation). Once a function is selected, the parameter form is rendered automatically from its declaration; text parameters support `${msg.field}` templates with click-to-insert variables. A failed function execution terminates the entire process instance. Functions are registered by platform developers; integrators can find the registration method in the [engine docs · service task function registration](https://github.com/rulego/gflow-engine).

### Automation (automation)

Triggers an automation rule chain (send a notification, write a log, etc.); after triggering, it **does not wait for the result and does not feed output back**. Note: a failed trigger on the target chain terminates the entire process instance, so make sure the chosen automation is stable and available; if the selected target is taken offline, the drawer will warn you.

### Sub-process (subProcess)

Starts another published process as a sub-process: **the main process suspends here** and resumes once the sub-process instance has finished. The candidate list shows the current tenant's active processes (the current process itself is excluded automatically to prevent self-reference); by default all process variables are passed into the child instance.

### Delay (delay)

The process suspends here for the specified duration and then automatically continues.

## Branching and Merging

- **Conditional branch**: matches conditions top-down and takes the branch that hits. Fields are selected visually from form fields, the initiator's primary-department organization tree, the initiator's direct manager, and built-in process variables; primary-department routing can match only the department itself or include all descendants, and direct-manager routing matches "is / is not". The "default branch" can only be set on the last branch
- **Routing**: configures multiple OR/AND conditional routes on a single node, with the same condition-field autocompletion as above
- **Parallel branch (fork) / inclusive branch (inclusive)**: multiple paths execute simultaneously or by condition
- **Join (join)**: waits for parallel branches to complete and then merges; parallel/join has boundary limitations (e.g. the behavior when some branches fail), see parallel-limitations in the engine repository docs

## Edges and Branching (DSL Perspective)

```json
{ "fromId": "node_s1", "toId": "node_manager_approval", "type": "manager_approval" }
```

- After a `switch`: `type` = the name of the branch that hit
- After approval/service nodes: `Success` / `Failure` (on rejection, the node's `reject` configuration takes priority; only a failed jump falls through to the `Failure` outgoing edge)
- Use a `join` node where branches converge; every DSL must have a reachable `end` node (both the designer and deployment auto-complete it)

## Appendix: userTask Engine Field Quick Reference

For developers who write DSL directly; when the designer saves, it also writes frontend fields such as `setType`/`examineMode`. The engine reads only the fields below, and the two sets coexist without interfering with each other.

```json
{
  "id": "node_manager_approval",
  "type": "userTask",
  "name": "Manager approval",
  "configuration": {
    "taskName": "Manager approval",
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

- `approver`: the approver configuration. `type` is `user` / `role` / `dept` / `manager` / `directManager` / `multiLevelManager` / `multiLevelDirectManager` / `initiatorSelect` / `initiatorSelf`, consuming `userIds` / `roleIds` / `deptIds` / `levels` (`manager`/`directManager` take level N; `multiLevelManager`/`multiLevelDirectManager` take levels 1..N when positive and walk to the top when negative) / `scope` (`manager` only: `primary` default / `firstLevel` / `specified`) / `expression` (`initiatorSelect` takes a `${msg.xxx}` expression template; gflow writes `${msg.selectedUsers}`) depending on the type
- `approveMode`: `single` (default) / `any` / `all` / `sequential` / `vote`; `vote` pairs with `voteRule`: `{ "type": "majority|percent|count", "value": N }` (percent takes 1–100, count is a fixed number of votes that clamps to all-approve above the voter count and is rejected at deploy time for a static `user` list, majority ignores value and applies when unset)
- `selfApproval`: `none` (default) / `skip` / `autoApprove` / `delegateToManager` / `delegateToDeptManager`
- `emptyApproverPolicy`: the fallback when approver resolution yields an empty set — `tenant_admin` (default, routed to the tenant admins; auto-approves when the initiator is the only admin) / `auto_approve` (completed as approved by the system, with an audit trail) / `park` (parked awaiting assignment); the task variables carry a `fallback_*` trail
- `reject`: `{ "strategy": "terminate|toStarter|toPrev|toNode", "target": "nodeId" }`, `terminate` by default; `toNode` requires `target` (a node ID that exists on the chain), and an unreachable target falls back to the Reject/Failure outgoing edges
- `timeout`: `{ "dueInMinutes": 60, "action": "remind|autoApprove|autoReject" }`, measured from the moment each task is created and executed by the host's overdue sweep
- At deploy/update time an invalid configuration (unknown values, missing required fields, mutually exclusive combinations) is rejected outright with a node-level error message

See the [Process DSL Specification](/en/guide/dsl) for more.
