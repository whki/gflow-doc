# Visual Process Designer

<div class="lead">
A homegrown tree-based process designer — interactions business administrators already know, with zero learning curve. No code required: form, process, and publishing in one continuous flow.
</div>

## Design Wizard (Four Steps)

1. **Basic settings**: process name, icon, category, description
2. **Form design**: the homegrown [gform-designer](/en/guide/features/form-engine) — drag and drop fields, configure required rules and default values, or apply a template from the library
3. **Process design**: arrange nodes on a tree canvas (the focus of this page)
4. **Publish**: the version auto-increments; drafts never affect the live process

### Approver de-duplication in basic settings

When the same approver appears at several nodes of a process (for example a department head in both "Department approval" and "Final review"), turn on **approver de-duplication**: once that approver has approved at an earlier node, the later occurrence is approved automatically and no second to-do is created.

- Off by default; existing behavior is unchanged
- Only a recorded **approval** counts. Votes voided by a return or rejection do not, so the approver reviews again when the flow re-runs
- The automatic approval stays on the timeline, noted as auto-approved because the approver is a repeat

## Tree Canvas

A familiar top-down tree structure:

- Each node is a card; click it to open the **configuration drawer on the right**
- The **＋** button inserts a node anywhere: Approval / CC / Conditional branch / Parallel branch / Inclusive branch / Automation / Sub-process / Delay wait / Service task / HTTP call / AI Agent
- Branch containers can nest further branches. **Conditional/inclusive branches automatically get a trailing "default branch" at creation time** — an empty default branch passes straight through to the end, eliminating the "process deadlocks when no condition matches" failure mode

## Condition Configuration: Visual Field and Organization Selection

The condition drawer provides controls based on the field type, so built-in variable names do not need to be typed:

- **Form fields**: `msg.days`, `msg.amount` (fields from the form schema bound to the current process)
- **Initiator's primary department**: choose “this department only / belongs including descendants / does not belong”, then select a company or department from the organization tree. Search, multi-select, and full `Group / Subsidiary / Department` path labels are supported. Selecting a parent covers all of its descendants without selecting each child individually
- **Initiator's direct manager**: choose “is / is not”, then pick people with the member picker (multi-select); “is” matches when the direct manager is any listed person, “is not” requires the direct manager to be none of them (an unset direct manager also counts as “is not”). The snapshot is taken at start; later direct-manager changes do not affect in-flight instances
- **Engine metadata**: `metadata.instance_id` / `process_key` / `process_id` / `business_key` / `owner` / `tenant_id`
- Combine conditions with AND/OR. Multiple selected organizations/people mean any match for positive operators and no match for negative operators

```js
// Ordinary form condition
msg.days > 3 && msg.leaveType !== 'annual'

// The initiator's primary department belongs to Subsidiary A or any of its descendants
'dept_child_a' in msg._starter.deptPathIds

// The initiator's direct manager is a specific person (e.g. a dedicated approval line)
msg._starter.managerId == 'emp_002'
```

## Node Configuration Drawer

Taking the approval node as an example:

| Option | Description |
|---|---|
| Approver | Specific members / department head (primary department · first-level department · specified departments) / direct manager / role / department / multi-level department head / multi-level direct manager / initiator's choice / initiator |
| Approval method | Single / OR-sign / countersign (unanimous) / sequential / vote (majority · percentage · count); the vote threshold defaults to majority and can be fine-tuned by hand-writing `voteRule` JSON |
| Form permissions | Per-field hidden / read-only / editable (written into the DSL `formPermissions`) |
| Action permissions | Approve/reject are always available; every other action (transfer / return / assist / add-remove sign / urge / comment / awaken) has its own toggle, off by default; "Upload attachment" lets handlers attach [evidence files](/en/guide/features/approval-actions#comment-attachments) in the approve/reject/return dialogs — attachments land with the comment row and show on the timeline |
| Timeout | Deadline duration + overdue action (remind / auto-approve / auto-reject), plus a pre-deadline warning, daily fixed-time reminder, and repeat-after-deadline interval (the warning and daily reminder are mutually exclusive; repeats only apply to "remind") — measured from the moment each task is created and handled uniformly by gflow's scheduled sweeps |

> **Department head** and **direct manager** are two independent relationships. Department heads come from `departments.leader_id` on the department tree (primary scope walks up from the initiator's primary department; first-level takes the top-level department's head; specified takes each selected department's head, deduplicated). Direct managers come from the person's `users.manager_id` chain (maintained in User Management or filled by directory sync). When either type resolves to nobody, the node's "empty approver" policy applies.

## Field Permissions

The same form renders a different view at each node:

```json
{ "amount": "r", "reason": "w", "salary": "h" }
```

`r` read-only, `w` editable, `h` hidden. The approval detail page renders the form according to the current node's permissions. When an approval node configures a field-permission table, fields not listed in it are treated as read-only (default read-only); with no table configured there is no restriction — a field the approver should fill must be set to "editable" explicitly at that node.

### Initiator Node Form Permissions

The initiator node (the start of the process) has a "Form permissions" tab in its configuration drawer, controlling per field what the initiator can fill and see on the initiation page, in drafts, on return-resubmission and in the detail view. Every field defaults to "editable", so only the restricted ones need changing; the table is grouped by the field's container (card / tab / grid column / detail sub-form) with one-click "whole group" actions, plus a top-level "make all editable" button.

| Initiator node | Initiation page | Return-resubmit page | Initiator detail / print | Submitted value |
|---|---|---|---|---|
| Editable (default) | can fill | can edit | visible | kept |
| Read-only | not shown | shown read-only once the approver has filled it; not shown while empty | visible | stripped |
| Hidden | not shown | not shown | not visible | stripped |

- **Read-only** = the initiator cannot fill it, but sees what the approver filled; **hidden** = the initiator never sees it (confidential fields). Once configured, the node card shows an "N fields the initiator cannot fill" summary.
- **Whole containers hide**: when every field inside a card, grid column or tab is invisible to the current viewer, the whole container is not rendered — no title, no empty column. Desktop, mobile and print behave the same.
- **Approval nodes**: they default to read-only and need "editable" set explicitly. Fields set read-only / hidden at the initiator node carry an "initiator cannot fill" hint in the approval node's table.
- **Enforced server-side**: initiation, drafts, return-resubmission and external API starts all strip read-only / hidden field values, and the variable APIs reject writes. Automation writes and subprocess writeback are not restricted, and subprocess start / writeback values are not stripped.
- **Publish hint**: if a field the initiator cannot fill is not set to "editable" on any approval node, publishing shows a dialog listing those fields — they can only be written by automation, subprocesses or APIs. You can still continue publishing.

Nine combinations of initiator × approval settings:

| Initiator node | Approval node | Who fills | Approver to-do | Initiator detail | Typical use |
|---|---|---|---|---|---|
| Editable | Editable | initiator fills, approver may revise | editable | visible (approver's revised value) | approvers may correct what the initiator entered |
| Editable | Read-only | initiator | read-only | visible | the ordinary case: approvers look, don't touch |
| Editable | Hidden | initiator | not visible | visible | initiator fills, this approval level doesn't need to see it |
| Read-only | Editable | approver | editable | visible | most common: approval comments, scores, approved amounts |
| Read-only | Read-only | system | read-only | visible | filled by automation / a parent process writing back |
| Read-only | Hidden | system | not visible | visible | same as above |
| Hidden | Editable | approver | editable | not visible | confidential fields: salary changes, background checks |
| Hidden | Read-only | system | read-only | not visible | approvers can see it, the initiator cannot |
| Hidden | Hidden | system | not visible | not visible | only later nodes or statistics can see it |

Example: expense reimbursement — "Payment voucher" and "Remarks" in the "Teller payment voucher" card are read-only at the initiator node and editable at the teller node: the whole card is hidden on the initiation page, visible and editable in the teller's to-do, and the initiator sees the voucher in the detail once payment is made. Set to "hidden", the initiator never sees it.

> Field permissions are configured on process nodes only: the initiator node defaults to editable for every field (set read-only / hidden as needed), approval nodes default to read-only (set editable / hidden), and CC nodes default to read-only (set hidden). The form designer's field properties no longer offer a permission switch; when a form template is reused by several processes, each process configures its own nodes.

## Publishing and Versioning

- **Draft**: edit freely, with no impact on the live process
- **Publish**: `version + 1`, written to `wf_process`; instances already in flight keep running the old version, while new initiations use the new one
- **Retire**: once `retired`, the process can no longer be initiated; existing instances run to completion

## Bottom-Line Guarantees

The DSL is the single source of truth: every designer configuration ultimately lands in `definition_json`; if the UI state is corrupted, the process diagram can be fully rebuilt from the DSL. Condition variable references are normalized to the canonical `msg.<field>` form on save, and historical dirty data is corrected automatically.
