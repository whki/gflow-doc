# Process DSL Specification

<div class="lead">
A process definition is a RuleGo rule chain: <code>{ruleChain, metadata}</code>. The ruleChain carries the process metadata and form, while metadata describes the nodes and connections. BPMN 2.0 XML is not parsed.
</div>

## Top-Level Structure

```json
{
  "ruleChain": {
    "id": "leave_approval",
    "name": "Leave Approval",
    "root": true,
    "debugMode": false,
    "additionalInfo": {
      "description": "Employee leave approval process",
      "category": "hr",
      "icon": "Calendar",
      "processType": "main",
      "formType": "design",
      "form": { "title": "Leave Application Form", "fields": [ /* form schema */ ] }
    }
  },
  "metadata": {
    "firstNodeIndex": 0,
    "nodes": [ /* node array */ ],
    "connections": [ /* connection array */ ]
  }
}
```

- `processType: main` main process / `sub` sub-process
- Three form modes: `formType: "design"` (default, embeds the `form` schema) / `formType: "system"` + `formKey` referencing a shared template in the `forms` table / `formType: "external"` + `formUrl` attaching an external form (filled in an iframe at submission; approvals show a read-only data table of the submitted variables)

## Nodes

```json
{
  "id": "node_manager_approval",
  "type": "userTask",
  "name": "Manager Approval",
  "configuration": { /* node configuration, varies by type */ },
  "additionalInfo": {
    "description": "Node description",
    "actionPermissions": { "transfer": true, "return": true, "addSign": true, "urge": true, "uploadAttachment": true },
    "formPermissions": { "field1": "r", "field2": "w", "field3": "h" },
    "layoutX": 300, "layoutY": 50
  }
}
```

For the `configuration` of each node type, see the [Node Type Overview](/en/guide/features/nodes).

## Connections

```json
{ "fromId": "node_s1", "toId": "node_manager_approval", "type": "manager_approval" }
```

Semantics of `type`:

- **After a switch**: the matched branch name (conditional routing)
- **After approval/service/automation nodes**: `Success` (approved/success) or `Failure` (rejected/failed)
- **fork/join**: the convergence relationship of parallel branches

::: warning
Every process must have a reachable `end` node; otherwise instances never complete. The gflow designer auto-appends the end node on save, and the backend wires dangling tail nodes to end at deploy time as well — when handwriting DSL you must guarantee this yourself.
:::

## Conditional Expressions

The gflow designer's "Conditional Branch" produces a native `switch` node whose `cases` are RuleGo EL expressions evaluated against `msg`; the first case that matches from top to bottom takes its branch, and if none match, the `Default` outgoing edge is taken:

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

You can also use a `jsSwitch` node (inline JS returning an array of branch names); the effect is equivalent:

```json
{
  "id": "node_s1",
  "type": "jsSwitch",
  "configuration": {
    "jsScript": "var days = parseInt(msg.days); if (days <= 3) { return ['manager_approval']; } return ['sequential_approval'];"
  }
}
```

Available variables:

| Variable | Description |
|---|---|
| `msg.<field>` | Process variables (start form fields + variables added at runtime) |
| `msg._starter.deptPathIds` | Read-only snapshot of the initiator's primary department and all ancestor IDs, ordered root to leaf |
| `msg._starter.deptPathNames` | Organization names at the same indexes as the ID array, for exact name membership and path display |
| `msg._starter.managerId` | The initiator's effective direct-manager user ID (resolved along `users.manager_id`, skipping missing/disabled managers upward, same semantics as the direct-manager approver); read-only snapshot at start, an empty string when unset |
| `msg._starter.managerName` | The same direct manager's display name |
| `metadata.instance_id` | Instance ID |
| `metadata.process_key` / `process_id` | Process key / definition version ID |
| `metadata.business_key` | Business key |
| `metadata.owner` | Process initiator |
| `metadata.tenant_id` | Tenant ID |

Examples of routing by the initiator's primary department / direct manager:

```js
// The primary department belongs to a company or any of its descendants (IDs recommended)
'dept_child_a' in msg._starter.deptPathIds

// Exact name membership, not fuzzy substring matching
'Subsidiary A' in msg._starter.deptPathNames

// Only the primary department itself, excluding descendants
last(msg._starter.deptPathIds) == 'dept_child_a'

// The initiator's direct manager is a specific person (e.g. a dedicated approval line); any of several candidates matches
msg._starter.managerId == 'emp_002'
```

`_starter` is an engine-reserved variable and cannot be overwritten through start parameters, approval submissions, or variable APIs. The department path and direct manager are snapshotted at actual start (including draft submission). Later transfers, renames, department moves, and direct-manager changes do not change an in-flight instance; new instances use the current organization. Full name paths are displayed by joining `deptPathNames` with ` / `; no redundant path string is stored. For users without a direct manager, `managerId` / `managerName` are empty strings and the related conditions simply do not match, falling through to the default branch; expressions referencing unknown `_starter` fields are rejected outright by deploy-time validation.

## Expression Placeholders

`${msg.xxx}` / `${metadata.xxx}` in node configuration are resolved at runtime, for example:

```json
{ "url": "https://erp.example.com/api/orders/${msg.businessKey}", "body": "Order ${msg.businessKey} has been approved" }
```

For initiator-selected approvers, `approver.expression` is itself a `${msg.xxx}` expression template (e.g. `${msg.selectedUsers}`); the approver list is resolved from process variables at runtime. Entries of the CC node's `ccUserIds` list support templates as well — an array result is flattened automatically.

## Approval Mode and Vote Threshold

```json
{
  "approveMode": "vote",
  "voteRule": { "type": "percent", "value": 60 }
}
```

For the full mapping of `approveMode` (`single` / `any` OR-sign / `all` countersign / `sequential` / `vote`, defaulting to `single`) and the vote threshold `voteRule` (`type: majority / percent / count` + `value`, majority when unset, consumed only in `vote` mode), see [Chinese-Style Approval Semantics](/en/guide/features/approval-semantics).

## Deploy-Time Validation

At deploy/update time the engine validates every node's `configuration`: unknown values, missing required fields, and mutually exclusive combinations (a vote threshold on a non-vote node, `reject.strategy: toNode` without `target`, etc.) **reject the deployment outright** with a node-level error message — configuration errors are caught before writing, not at runtime.

## Complete Examples

Leave approval (OR-sign + parallel countersign + sequential countersign + service tasks) is in the repository at `examples/leave_approval/dsl.json`; finished gflow DSL examples (with form schema, CC, and multi-level routing) are in `gflow/docs/demo/`: leave, expense reimbursement, procurement, and seal usage requests — all directly importable.
