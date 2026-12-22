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
| Action permissions | Approve/reject are always available; every other action (transfer / return / delegate / add-remove sign / expedite / comment / awaken) has its own toggle, off by default; "Upload attachment" lets handlers attach [evidence files](/en/guide/features/approval-actions#comment-attachments) in the approve/reject/return dialogs — attachments land with the comment row and show on the timeline |
| Timeout | Deadline duration + overdue action (remind / auto-approve / auto-reject), measured from the moment each task is created and handled uniformly by gflow's scheduled sweeps |

> **Department head** and **direct manager** are two independent relationships. Department heads come from `departments.leader_id` on the department tree (primary scope walks up from the initiator's primary department; first-level takes the top-level department's head; specified takes each selected department's head, deduplicated). Direct managers come from the person's `users.manager_id` chain (maintained in User Management or filled by directory sync). When either type resolves to nobody, the node's "empty approver" policy applies.

## Field Permissions

The same form renders a different view at each node:

```json
{ "amount": "r", "reason": "w", "salary": "h" }
```

`r` read-only, `w` editable, `h` hidden. The approval detail page renders the form according to the current node's permissions. When a node configures a field-permission table, fields not listed in it are treated as read-only (default read-only); with no table configured there is no restriction.

### Approver-only fields

The field property panel can set "Who fills this in" to **approver only**: the field cannot be filled at initiation or return-resubmission (on the optional-initiation page it shows read-only with an empty value rendered as "To be filled by the approver", or can be hidden entirely), while approval nodes keep it editable by default — and it can still be switched to read-only / hidden per node in the node's "Form permissions". Initiation, resubmission, and the variable APIs are all enforced server-side (filtered or rejected); template-referenced forms get the same treatment.

## Publishing and Versioning

- **Draft**: edit freely, with no impact on the live process
- **Publish**: `version + 1`, written to `wf_process`; instances already in flight keep running the old version, while new initiations use the new one
- **Retire**: once `retired`, the process can no longer be initiated; existing instances run to completion

## Bottom-Line Guarantees

The DSL is the single source of truth: every designer configuration ultimately lands in `definition_json`; if the UI state is corrupted, the process diagram can be fully rebuilt from the DSL. Condition variable references are normalized to the canonical `msg.<field>` form on save, and historical dirty data is corrected automatically.
