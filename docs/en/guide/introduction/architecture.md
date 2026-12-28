# Architecture Overview

<div class="lead">
GFlow ships one core in two forms: <strong>GFlow Platform</strong> is a ready-to-run approval platform (host application + desktop/mobile frontend + designers), while <strong>GFlow Engine</strong> is an embeddable Go library. The platform connects to the engine through an extension-contract layer; RuleGo executes rule chains and 7 <code>wf_*</code> tables hold state. You can also take just the engine and embed it in your own system.
</div>

<ArchFigures />

## Two Forms, One Core

- **GFlow Platform (commercial)**: a single Go binary host application. It provides the approval app (submit/todo/done/CC/statistics), four in-house designers and AI agents, organization/permissions/multi-tenancy, IM notifications and external integrations, audit, a migration runner and scheduled maintenance. The frontend can be embedded in the binary or served separately; deployments include single binary, Docker Compose and dual-instance active-active.
- **GFlow Engine (Apache-2.0)**: a pure Go library for process definitions and versions, instance/task state machines, approval semantics (any/all/vote/sequential, add/reduce sign, transfer/delegate, return/withdraw/recall), command/query DTOs and runtime/history dual-track archiving. It is independent of any user system, form product or UI language.
- **Extension contracts**: hosts inject `IdentityService`, `FormPolicy`/`AttachmentPolicy`, `Stores`, `Locker`, `DialectProvider`, `RuleChainExecutor`, event listeners, `ActionInterceptor`, `MessageCatalog`/`LocaleProvider`/`Clock`, `MetricsListener` and more via the Builder. When not injected, defaults/Noop preserve existing behavior. See `gflow-engine/docs/extending.md` for the full list.
- **Execution and storage**: process definitions are RuleGo rule-chain DSL, executed by RuleGo node drivers with per-tenant pools, fork/join recovery and node retries. The database is the source of truth, stored in 7 `wf_*` tables on PostgreSQL / MySQL / DM8.

## Data Flow of One Approval

```mermaid
sequenceDiagram
    autonumber
    actor U as Requester / Approver
    participant App as App layer (GFlow frontend / host)
    participant E as GFlow Engine
    participant R as RuleGo pool
    participant DB as Database (7 tables)
    U->>App: Submit form
    App->>E: RuntimeService.StartProcessInstanceByKey
    Note over E: Form data into process variables msg / form policy checks
    E->>DB: Read wf_process.definition_json (rule-chain DSL)
    E->>R: DSL to execution pool (per tenant)
    R->>R: switch gateway matches EL branches (msg.days > 3)
    R-->>E: Flow reaches userTask
    E->>DB: Write wf_task, resolve wf_task_assignee from candidates
    U->>App: Act on todo (approve / reject / add-sign)
    App->>E: TaskService completes the task and advances
    Note over E,R: automation / serviceTask / httpCall run automatically<br/>aiAgent routes on model output (low risk auto, high risk human)
    E->>DB: Process ends: rows move to wf_hi_instance / wf_hi_task with duration and outcome
```

1. **Initiate**: the user submits a form in the GFlow frontend; the application layer calls `RuntimeService.StartProcessInstanceByKey` (or starts by process definition ID), and form data is loaded into process variable `msg`.
2. **Routing**: the engine loads the rule chain DSL from `wf_process.definition_json` and hands it to the RuleGo execution pool (partitioned by tenant).
3. **Gateway**: the `switch` node matches branches by EL expression (e.g. `msg.days > 3`) to decide where the flow goes.
4. **Task**: on a `userTask` node the engine writes a task row into `wf_task` and resolves `wf_task_assignee` from the candidate configuration, expanding roles / departments / managers via `IdentityService`.
5. **Action**: the approver acts on the todo in the frontend — approve / reject / add-sign, and so on; `TaskService` validates state and advances the process; action interceptors and form policies run before and inside the transaction.
6. **Execution**: on `automation` (invokes a rule chain), `serviceTask` (invokes a Go function), or `httpCall` (calls an external API) nodes, follow-up actions **run automatically** — book the entry, grant permissions, send notifications, write back to ERP; the `aiAgent` node routes on model output (low risk passes straight through, high risk goes to a human).
7. **Archive**: when the process ends, instance and task rows move into `wf_hi_instance` / `wf_hi_task`, with duration and outcome filled in.

## Key Design Decisions

### A Process Definition Is a Rule Chain

The process DSL strictly follows the RuleGo `{ruleChain, metadata}` standard: form schemas, approvers, and permissions live in node `configuration` and `additionalInfo`, while gateways and parallel branches reuse RuleGo native components directly. **The benefit**: interoperability with the RuleGo ecosystem — existing rule chains can be used as processes as they are, and the `automation` node can invoke any rule chain.

### Runtime / History Dual-Track

In-flight instances and tasks keep only the minimal set of fields needed for handling; once archived, `duration`, `end_reason`, and more are filled in. Runtime tables stay small and hot; history tables can be indexed freely for reporting, and neither gets in the other's way. See the [data model](/en/guide/data-model/) for details.

### Mechanism in the Engine, Policy in the Host

The engine core contains no product-specific concepts: identity, form field permissions, notification channels, locale/timezone and database migration execution are provided by the host through extension contracts. `GFlow Platform` ships complete implementations; other hosts can replace them as needed. When not injected, extensions fall back to defaults or Noop — upgrading the engine never forces host code changes.

### Identity Decoupled from the Engine

The engine is not bound to any user system. For tasks routed by role / department / department head / direct manager, the assignee is always resolved through the `service.IdentityService` interface — in production, inject the host's own implementation to plug into your real organization structure. GFlow ships a complete built-in implementation (users / roles / departments / positions / multi-tenancy).

### Multi-Tenancy and Deployment Forms

- End-to-end `tenant_id` isolation: process definitions, instances, tasks, history, comments and candidates are tenant-scoped; rule-chain execution pools are partitioned by tenant.
- Databases: PostgreSQL, MySQL and DM8; dual-instance active-active relies on row locks to serialize writes to the same instance.
- Deployment forms: single binary (frontend embedded), nginx split deploy, Docker Compose; Redis is optional (distributed lock, cross-replica cache invalidation broadcast).
- Migrations are executed by the host: GFlow Platform uses versioned SQL with a migration ledger and runs migrations before engine initialization; the engine itself never alters the database.

### The DSL Is the Single Source of Truth

The UI is just a view over the DSL. Every node, branch and field permission configured in the designer ultimately lands in `definition_json`; if any UI state is lost, everything can be rebuilt from the DSL.

## Further Reading

- [Build on GFlow: Secondary Development](/en/guide/introduction/secondary-development): engine extension points, customization levels and deliverables
- [Customization Manual](/en/guide/introduction/customization-manual): code structure, adding endpoints/pages, database migrations and tests
- [Data Model](/en/guide/data-model/): the 7 core tables
- [REST API](/en/guide/api): auth, process definitions/instances/tasks and external integration
