# Chinese-Style Approval Semantics

<div class="lead">
Add-sign, reject, countersign, transfer, withdraw — these native semantics that give foreign BPMN engines a headache are first-class citizens in GFlow Engine. Every action closes the loop on <code>wf_task</code> and is exposed through the REST API and the Go API.
</div>

<script setup>
const matrixGroups = [
  {
    title: 'Approval modes',
    items: ['Single approver single', 'OR-sign any (any one approves)', 'Countersign all (one-vote veto)', 'Sequential approval sequential', 'Vote vote (ratio/count)', 'System task', 'CC'],
  },
  {
    title: 'Vote thresholds',
    items: ['Majority majority (default)', 'Percentage percent', 'Fixed votes count'],
  },
  {
    title: 'In-flight actions',
    items: ['Add-sign', 'Remove-sign', 'Transfer', 'Assist', 'Claim / grab', 'Return to previous node', 'Withdraw', 'Comment', 'Attachments'],
  },
  {
    title: 'Approver types',
    items: ['Specific members', 'Department head', 'Direct manager', 'Role', 'Department', 'Multi-level department head', 'Multi-level direct manager', 'Initiator-selected', 'The initiator themselves'],
  },
  {
    title: 'Instance-level operations',
    items: ['Suspend', 'Resume', 'Terminate', 'Withdraw application', 'Timeout urge', 'Priority', 'Process tracking'],
  },
  {
    title: 'Self-approval policy (approver = initiator)',
    items: ['No filtering none (default)', 'Remove initiator skip', 'Keep initiator autoApprove', 'Route to direct manager', 'Route to department manager'],
  },
]
</script>

<CheckMatrix :groups="matrixGroups" />

## Approval Modes (approveMode)

Values for the node's `configuration.approveMode` (persisted as the same value into `wf_task.approval_type`); the enums are case-sensitive exact values:

| approveMode | Pass rule | Description |
|---|---|---|
| `single` | The assignee's action produces the outcome | Default value; `assignee` is a single handler |
| `any` | **Passes as soon as any one approver approves**; a single rejection rejects it | All candidates receive the task simultaneously; first to act wins |
| `all` | Everyone must approve; one-vote veto | Everyone approves in parallel and every vote counts |
| `sequential` | The next person receives the task only after the previous one has finished | The engine creates single-person tasks one at a time on demand; until the previous person produces an outcome, the task is invisible to the next |
| `vote` | The outcome follows the `voteRule` threshold | Everyone votes in parallel; a good fit for review and voting scenarios, see the table below |

`system` / `cc` are approval types used internally by the engine (system auto tasks and CC tasks); `userTask` nodes do not accept these two values.

How the multi-person modes differ at runtime:

**OR-sign any** — everyone sees the task at once, first to act wins:

```mermaid
flowchart LR
    s[Task dispatched] --> m[A / B / C all see it] --> r["Any one action produces the outcome"]
```

**Countersign all / vote vote** — everyone acts in parallel, then ballots aggregate:

```mermaid
flowchart LR
    s[Task dispatched] --> m[Everyone acts in parallel] --> r["Countersign passes only unanimously (one-vote veto)<br/>vote aggregates per voteRule"]
```

**Sequential sequential** — serial, person by person; until the previous person produces an outcome the next one sees nothing:

```mermaid
flowchart LR
    s[Task dispatched] --> a[A acts] --> b[B acts] --> c[C acts] --> r[The last person produces the outcome]
```

## Vote Thresholds (voteRule)

With `approveMode: vote`, the pass threshold is written to `configuration.voteRule` and persisted into `wf_task.approval_rule` (JSON):

| Field | Type | Description |
|---|---|---|
| `type` | string | Threshold type: `majority` / `percent` / `count` |
| `value` | float | The rule value: `percent` takes 1–100; `count` is a fixed number of votes; `majority` ignores it |

Details of the `type` thresholds (when `voteRule` is unset, `majority` applies):

| type | Pass condition | Reject condition |
|---|---|---|
| `majority` | Majority approves (`total/2+1`) | Majority rejects |
| `percent` | Approval share of votes ≥ `value` (in percent, rounded up: 60% of 3 people requires 2 votes) | Rejected once reaching the threshold is mathematically impossible |
| `count` | Number of approval votes ≥ `value` (values above the number of voters are clamped to all-approve; a static `user` approver list exceeding its size is rejected at deploy time) | Rejected once reaching the threshold is mathematically impossible |

Typical combinations:

```json
// vote · majority pass (the default; voteRule can be omitted)
{ "type": "majority" }

// vote · 60% approval (review voting)
{ "type": "percent", "value": 60 }

// vote · at least 3 approval votes
{ "type": "count", "value": 3 }
```

> `vote` is a parallel ballot where the first to claim acts first (see Claim / grab below); for one-by-one handling use `approveMode: sequential`.

## When the Approvers Include the Initiator (Self-Approval Policy)

When the initiator appears in the approval chain, the node's configured `selfApproval` decides what happens:

| selfApproval | Behavior |
|---|---|
| `none` | Default, no filtering; the initiator stays in the approver list as usual |
| `skip` | Remove the initiator and go straight to the next node (an `initiatorSelf` approver paired with `skip` leaves nobody to review and is rejected by deploy-time validation); in a role/dept claim pool the initiator is likewise removed from the candidates |
| `autoApprove` | The initiator's task is auto-approved by the system on creation and archived as approved with a system comment; in or-sign mode the initiator's ticket counts toward the decision; in a role/dept claim pool with single/any mode where the initiator is a member, the initiator's ticket also auto-approves and no claim task is left behind |
| `delegateToManager` | The initiator's task is handed to their direct manager (from `users.manager_id`; falls back to the department-head chain when unset); in a role/dept claim pool the initiator is replaced by the direct manager among the candidates; when no delegate target resolves the initiator is removed and the node falls back per `emptyApproverPolicy` instead of silently self-approving |
| `delegateToDeptManager` | The initiator's task is handed to the department head; in a role/dept claim pool the initiator is replaced by the department head among the candidates; when no department head resolves the initiator is likewise removed and `emptyApproverPolicy` applies |

## Approver Resolution

Tasks are created from the node's `configuration.approver` `type`. The candidate pool (`wf_task_assignee`) stores only the original references, which are expanded through `IdentityService` at query time:

| approver.type | Resolution |
|---|---|
| `user` | `userIds` provides user IDs directly |
| `role` / `dept` | Looks up users by role/department, producing to-be-claimed tasks |
| `manager` (department head) | Resolves by `scope`: default/`primary` walks up from the initiator's primary department to the first active department head who is not the initiator, with `levels=N` taking the Nth level (default 1, effective for `primary` only); `firstLevel` takes the head of the top-level department containing the initiator's primary department; `specified` takes the head of each department in `deptIds`, deduplicated |
| `directManager` (direct manager) | Follows the person's direct-manager chain (`users.manager_id`), with `levels=N` taking the Nth level (default 1); a missing, disabled, or self manager is skipped upward; when none resolves, the node's `emptyApproverPolicy` applies |
| `multiLevelManager` (multi-level department head) | Walks the department tree containing the initiator's primary department and takes each level's department head: `levels > 0` includes levels 1..N all as approvers, `levels < 0` walks up to the top |
| `multiLevelDirectManager` (multi-level direct manager) | Walks the person's direct-manager chain, with the same `levels` semantics as `multiLevelManager` |
| `initiatorSelect` | Chosen by the initiator at submission: the `expression` template (e.g. `${msg.selectedUsers}`) resolves the approvers from process variables |
| `initiatorSelf` | The initiator themselves (self-approval scenario) |

> The department-head chain and the person's direct-manager relationship are independent: the former reads `departments.leader_id` on the department tree, the latter reads `users.manager_id` on the user profile. Department heads (including multi-level) always anchor on the department tree containing the initiator's primary department — for multi-department users only the primary department counts, and the chain is never recomputed from each head's own primary department. When either resolves to no usable approver, the node falls back per `emptyApproverPolicy`.

## Empty-approver Fallback (emptyApproverPolicy)

When resolution yields an **empty set** (a role with no members, no approver selected by the initiator, everyone filtered out by self-approval, no department head or direct manager resolved, etc.), the node falls back per `configuration.emptyApproverPolicy` — the instance is handled by the fallback policy and does not fail for lack of an approver:

| Policy | Behavior |
|---|---|
| `tenant_admin` (default) | Routed to the tenant admin(s): a single admin gets a direct task, multiple admins get a claim task; degrades to `park` if no admin resolves. If the initiator is the only admin, auto-approves instead (no self-approval bypass) |
| `auto_approve` | The task is created and then auto-completed as approved by the system in the initiator's name, with the fallback noted in the record; degrades to `park` without an initiator. Countersign/vote scenarios synthesize a single-ballot structure (`any`, one vote passes) so the original threshold cannot turn the auto-approve into an auto-reject |
| `park` | The task is created and parked awaiting assignment: an empty candidate pool gets the `__parked__` placeholder (sealing the hole where any tenant user could claim it) until an admin assigns it directly or adds candidates in task monitoring |

When a fallback fires, the task variables carry `fallback_policy` / `fallback_from` / `fallback_reason` / `fallback_time` (mirroring the `reassign_*` convention) so the detail page and notifications can explain why the original approver configuration was bypassed. The auto-approve hook only touches tasks carrying `fallback_reason` — regular flows where the approver merely happens to be the initiator are unaffected.

## Actions During Processing

### Add-sign / Remove-sign

Dynamically insert approvers mid-approval (add-sign) or remove add-sign / countersign members who have not yet acted (remove-sign). Add-sign uses **before add-sign** semantics: the newly added signers review first, and the original approver produces an outcome only after all add-sign subtasks are complete. The engine maintains the parent-child task chain via `wf_task.parent_id + sequence_order`; add-sign creates child tasks, and the main task waits until every task on the chain has finished.

Remove-sign only allows removing **add-sign subtasks you added yourself that have not yet been acted on**: at add-sign time the engine writes `sign_added_by` into the subtask variables as a trace (an engine-reserved key that approval submissions and the variable APIs always strip, so it cannot be forged), and remove-sign requires the marker to match the operator. Process-configured countersign / vote subtasks carry no such marker and cannot be removed by remove-sign — one participant cannot rewrite the voting denominator to turn a countersign into a pass or reduce it to zero and terminate the instance; adjust configured approvers via admin reassignment or initiator withdraw-and-resubmit. Approvers who already produced an outcome cannot be removed. After removal the ballots are recounted against those remaining — if the threshold is already met the node resolves at once; remove-sign cannot reduce the node to zero approvers (rejected with a validation error and rolled back). Removals are recorded via the `ReduceSign` event for audit / notification.

### Return (Send Back)

A task can be returned to a **completed upstream approval node** for re-processing:

- The return target is any completed upstream `userTask` (the rework region must not cross a parallel gateway); returning straight to the initiator is not supported
- The returned task is archived as `returned`, the target node's task is rebuilt, and the form data and variables are carried back along with it
- To "return to the initiator", configure the node's reject as `reject.strategy: toStarter` (see the Reject section below)

### Transfer / Assist

Both hand the task to someone else — the difference is **who produces the final outcome** (the end-user walkthrough lives in the [Approval Actions Guide](/en/guide/features/approval-actions)):

- **Transfer**: the task is handed to someone else for good; the assignee changes, the original approver is out, and the new assignee's approval moves the flow on. An audit trail is written to the task variables `transfer_from` / `transfer_reason` / `transfer_time`
- **Assist** (`delegate` in the API/DSL): the helper reviews first, while `owner` keeps the original owner and `delegate_from` is persisted as an audit trail. When the helper approves or rejects, the task does **not** advance — it returns to the original approver automatically with a notification (`TaskEventResolved`), and the helper's comment stays on the timeline; the original approver then reviews once more to produce the final outcome. Assisting yourself is rejected; while assisting, the helper only has approve/reject/comment/attachments (transfer, re-assist, add-sign, remove-sign, return, urge and unclaim are rejected by the engine), and the original approver can request assist again after the task returns
- **Reclaiming an assist task** (`POST /workflow/tasks/{id}/resolve`, the same endpoint the helper uses to give the task back): the original approver can reclaim an assist task at any time. The task returns to them and `TaskEventResolved` is dispatched with `OwnerRecalled=true` and `ToUsers` set to the relieved helper. The detail response gives the original approver `actionPermissions.resolve` together with `delegatedTaskId`, and marks the helper's current task with `currentUserActivityTask.delegated=true`
- **Out-of-office and timeouts**: when the helper is out of office, system reassignment through delegation rules or handover keeps the assist relationship (an admin reassignment ends it — the new assignee becomes the final handler; so does a system reassignment back to the original approver). The node's timeout clock starts at task creation and is not paused by assist: when the helper lets the deadline pass, the system applies the node's timeout action and says so in the comment, and overdue reminders also reach the original approver

### Comment Attachments

When approving, rejecting, or returning, a comment can carry supporting files (controlled by the node's `actionPermissions.uploadAttachment` switch, off by default). Attachment references are written, in the same transaction as the comment row, into `wf_task_comment.attachments` as a JSON array (`[{filename,path,size}]`, NULL = no attachments); the files themselves land in platform file storage and are read through an authenticated endpoint that never exposes a direct link; routing actions such as transfer / delegate / add-sign / remove-sign do not accept attachments (rejected by the server) — attachments belong to the "cast a comment" actions only.

### Claim / Grab

Role/department candidate tasks are first come, first served: anyone in the candidate pool can claim the task (`claimed_at` records the time), and once claimed no one else can process it. Tasks in assist mode cannot be unclaimed (submitting an opinion returns the task; `/resolve` gives it back directly).

### Recall

An approver voids their own latest vote (approval or rejection) and puts it back in their to-do list (user-facing guide in [Approval Actions](/en/guide/features/approval-actions)). The engine guards: own latest vote (approval or rejection), the ticket not produced by an admin proxy audit, no later handling record (ballots from the same countersign round excluded), the instance still parked on an `active`/`pending` userTask, and no automation node on the recall path (BFS along Success edges, fail-closed on unknown node types). On execution: tasks created after the ticket are archived (`end_reason` prefixed "recalled by approver"), the ticket is marked `recalled` (shown as "Recalled" on the timeline), and the recalling user's task is rebuilt (inheriting the parent task / approval rule / sequence position, with stale `approved`/`comment` variables stripped to prevent silent auto-approval). **Terminal recall** for completed instances: within the window (flow-level `recallWindowDays`, 7 days by default) the last node's approver may reopen the whole instance — it is revived under its original primary key, the last node re-runs in full, and the new task lands back on that approver; initiators and admins have no terminal-recall eligibility.

### Withdraw

The initiator can **withdraw** an in-flight application: the instance terminates (status `terminated`, `end_reason` records "withdrawn by applicant"), in-flight tasks are voided, and afterwards the form can be modified and the request initiated again.

## Instance-Level Operations

| Operation | Instance state | Description |
|---|---|---|
| Suspend / Resume | `suspended` → `active` | Pauses all unprocessed tasks; on resume, each node resumes on its own without losing the parent context |
| Terminate | `terminated` | Force-killed by an administrator; `end_reason` is recorded |
| Complete | `completed` | Finishes normally through the end node and is archived into the history tables |

**Upcoming node forecast (`upcoming`)**: the detail response of a live instance carries an `upcoming` field — walking forward from the active nodes along Success edges, it resolves and forecasts the upcoming approval nodes (`nodeId` / `nodeName` / `approverType` / `assignees` / `unresolved`) using every configured approver type, including department heads (all `scope` values), direct managers, and multi-level chains. The forecast is not a promise: transfers and add-signs can change the actual path; it truncates when a conditional branch cannot be evaluated deterministically with the current variables, initiator-selected nodes report `unresolved: initiatorSelect` until the variables settle, and nodes with no resolvable approver report `unresolved: noAssignee`.

## Timeout (timeout)

The node's `configuration.timeout` (`dueInMinutes` deadline duration + `action`) determines how overdue tasks are handled. The duration is measured **from the moment each task is created** and executed by the host's overdue sweep (the gflow platform scans in-flight tasks whose `wf_task.due_date` has expired every 30 minutes):

- `remind` (default): sends an in-app reminder through the built-in notification center without changing the task state
- `autoApprove`: auto-approves the overdue task as the system and the process continues
- `autoReject`: auto-rejects as the system and routes according to the node's reject configuration

Three reminder-scheduling keys (since v1.6.0, configured directly in the designer's timeout area; invalid combinations are rejected at deploy time):

| Key | Behavior | Constraints |
|---|---|---|
| `remindLeadMinutes` | Warn once N minutes before the deadline (`due_soon` reminder) | Must be smaller than `dueInMinutes` and within the engine's scan window; mutually exclusive with `remindDailyAt` |
| `remindDailyAt` | Daily fixed-time reminder (`HH:mm`) until the deadline | Mutually exclusive with `remindLeadMinutes` |
| `remindRepeat` | Repeat reminders after the deadline at an interval (positive integer + `s/m/h/d`, e.g. `4h`) | Only meaningful for `action: remind` |

`due_date` can also be set manually via the `TaskService.SetDueDate` Go API. For multi-instance nodes (sequential approval), each subsequent subtask re-evaluates `dueInMinutes` based on **its own creation time**, so the whole chain never shares a single static deadline. When embedding the engine directly (without the gflow platform), the host must implement the scan logic itself (refer to gflow's overdue scanner).

## Reject (reject)

The node's `configuration.reject` decides where the flow goes when an approval is rejected:

```json
{ "strategy": "toNode", "target": "node_supplement" }
```

| strategy | Behavior |
|---|---|
| `terminate` | Terminates the instance (default) |
| `toStarter` | Return to initiator: the process stops on the initiator's "needs revision" task; the initiator resubmits after editing the form, or abandons (see below). Not supported when any parallel gateway (fork/join/inclusive) is downstream of the chain start; rejected at deploy time |
| `toPrev` | Jumps to the previous `userTask` node for rework. Not supported when the rollback path crosses a parallel gateway (fork/join/inclusive); rejected at deploy time |
| `toNode` | Jumps to the node named by `target` (required; must be a node ID that exists on the chain, be an upstream node of the current one, **and have been executed in this instance**; a start `startTask` target is handled as return-to-initiator. Rollback paths crossing a parallel gateway fork/join/inclusive are rejected at deploy time; an unexecuted target falls back to the Reject/Failure outgoing edges or terminates at runtime) |

Cross-branch rollback is rejected outright because re-entering a fork/inclusive re-dispatches tasks on every branch, and re-entering a join waits forever for sibling-branch messages that never arrive. The restriction is enforced at deploy time; legacy definitions that bypassed validation degrade at runtime to the Reject/Failure edge fallback (or termination) instead of double-dispatching.

If the jump target is unreachable (conditions unmet, edge missing, etc.), it falls back to the node's Reject / Failure outgoing edges; with no outgoing edges either, the instance terminates. In multi-person modes, any single rejection triggers the reject (OR-sign first-to-act wins; countersign is a one-vote veto).

### Return to initiator (toStarter)

Instead of jumping back to the start node, `toStarter` creates a **"needs revision" task** for the initiator and stops the process there:

- The task hangs on the start node (`taskDefKey` is the start node ID) with the initiator as assignee; if the initiator is away, the offboarding delegation rules reroute it to a delegate, who edits and resubmits. Its variables carry the reserved key `_starterResubmit` holding the return reason (the approver's reject comment or the AI's rejection reason); the key cannot be written through the task / instance variable APIs
- On the return, the previous round's tasks in the rework region are archived and voided, and sub-instances of sub-processes in that region are voided as well
- **Resubmit** (`POST /workflow/tasks/{id}/resubmit-returned`): the submitted form values are merged into the task snapshot (the whole form is editable, with no field-permission filtering), the task is archived with `end_reason=resubmitted`, and after the transaction commits the process is re-driven from the start node so approval nodes create tasks again
- **Abandon** (`POST /workflow/tasks/{id}/abandon-returned`): the task is archived with `end_reason=abandoned` and the instance terminates as "withdrawn by applicant: revision abandoned"; it can be restarted from that document later
- While the task is pending it cannot be completed through the approval APIs, nor proxy-audited, transferred, assisted or returned, and it never counts for recall eligibility; the detail response gives the assignee neither approval actions nor the initiator's withdraw / urge / suspend buttons; the instance cannot be re-driven. Neither action is available while the instance is suspended
- The detail response carries `actionPermissions.starterResubmit` / `starterAbandon` and `currentUserActivityTask.returnReason`; on the timeline the row reads "Needs revision", then "Resubmitted" or "Abandoned". Dispatching fires a `task.assigned` event whose `reason` is the return reason, which the gflow in-app notification uses to inform the initiator
- The AI node's `toStarter` follows the same contract: after the initiator resubmits the AI node decides again (unchanged input reuses the cached output); a document can be returned at most 3 times, and the next rejection terminates it

## CC

The `ccTask` node produces CC records (without blocking the process) and fires the `CCTaskCreatedListener` callback; the gflow frontend has a "CC'd to me" list where CC recipients can comment.

## Action Permissions

Each `userTask` can finely toggle the actions available to its approver via `additionalInfo.actionPermissions`. **Approve and reject are forcibly enabled by the backend and cannot be turned off**; all other actions are off by default and must be enabled explicitly:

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

On the initiator side there are additional instance-level switches such as `suspend` / `withdraw` / `terminate` / `resubmit`. All of these are configured visually, node by node, in the Process Designer.

Designer switches are not UI-only: transfer / delegate / add-sign / remove-sign / return / awaken / upload attachment, plus flow-level withdraw / recall / proxy audit / urge / suspend / terminate are all enforced server-side; a comment posted by an approver whose active node explicitly disables `addComment:false` is rejected by the comment API as well.

**Recall is a flow-level switch**, configured in `ruleChain.additionalInfo.actionPermissions` — a different layer from the per-node actions above: enabled by default (opt-out), only an explicit `false` disables it. The switch governs both in-flight and terminal recall; the reopen window for completed instances is controlled by the flow-level `recallWindowDays` key (7 days by default, valid range 1-365).

**Form permissions (`additionalInfo.formPermissions`)**: when a node configures a field permission table, form fields not listed in it default to read-only (matching the designer); approval submissions and variable API writes to read-only / hidden fields are rejected server-side. An unconfigured table imposes no restriction; without an inline form schema only explicit `r` / `h` keys are enforced.

## Deploy-Time Validation

At deploy/update time the engine validates every node's `configuration`: unknown values, missing required fields, and mutually exclusive combinations (a vote threshold on a non-vote node, a vote `count` above the static `user` approver count, `toNode` without `target`, a rollback target that is not an upstream node or sits across parallel branches, etc.) **reject the deployment outright** with a node-level error message — configuration errors are caught before writing, not at runtime.
