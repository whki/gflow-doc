# Changelog

## v1.6.0 · 2026-12-30

### GFlow Platform (Commercial Edition)

#### New Features

- New process statistics page: initiation volume, completion rate, rejection rate and average completion time at a glance, with daily / weekly / monthly trends and breakdowns by process, approver and stuck node
- Stronger timeout reminders: nodes support warnings before the deadline, daily reminders at a fixed time and repeated reminders at an interval, configured in the designer
- Done and CC lists support time filters and infinite scroll
- Drafts can be edited again; withdrawn requests that nobody has handled yet can be deleted, on desktop and mobile
- Mobile catches up: forms support dictionary and API data sources, with return, reduce-sign, comment, wake, proxy approval, resubmit and more approval actions
- The approval timeline marks add-sign and approval mode (e.g. "Countersign · 3"), and system comments for forced reassignment and proxy approval show the operator's name
- Directory role sync supports snapshots and counts, with results and onboarding guidance shown on the integration page
- New security boundary settings via `workflow.security`: EL safe mode and a node-type allowlist

#### Improvements

- Process instance lists and personal task lists (to-do / done) query faster, and paging no longer slows down on large data sets
- "This week" in approval statistics now starts on Monday; container and process default time zone unified to UTC+8
- "Delegate" is renamed "collaborate", and reduce-sign only removes signatures you added yourself
- Handover and return summary notifications are split by direction and no longer replace each other

#### Fixes

- Notifications and unread to-do cards stay in sync after withdraw, unclaim, transfer and reduce-sign — no more missed notifications or stale cards
- Approval buttons and form editability follow actual permissions in scenarios like initiator-also-approver; designer save / publish validation completed
- Countersign / votesign summary tasks can no longer be reassigned or unassigned; malformed variables on transfer / reassign are rejected, and a corrupted countersign parent variable rolls back instead of being silently wiped
- Roles granted only a single admin action no longer get a 403 after the route lets them through on proxy approval, reassignment and similar endpoints; account, role audit and menu validation hardened
- The user-department endpoint rejects rewriting another tenant's department links; mobile attachment auth, read-only form async option race, permission bits and return checks fixed
- Process statistics "completed" definition unified; countersign headcount in the approval timeline fixed; temp files from AI image recognition are cleaned up automatically on object-storage deployments

#### Upgrade Notes

- This release adds several list and statistics indexes; on PostgreSQL / Dameng with large existing data sets, upgrade in a low-traffic window
- Custom roles granted only single admin actions (proxy approval, reassign, assign, etc.) need `workflow:instance:view` added
- Form and attachment permission checks are now handled by host policies by default; if anything goes wrong, set `workflow.form_policy_mode: compat` to roll back
- Upgrade the platform together with Engine v1.6.0 and the frontend

### GFlow Engine (Open-Source Engine)

#### New Features

- New wait node (waitTask): the flow parks on a node until woken by an external signal
- Node timeouts support warnings before the deadline, daily reminders at a fixed time and repeated reminders
- Process-level statistics APIs (overview / trend / breakdown) and cursor pagination for done lists
- Security boundary: EL capability switch (compat / safe) and node-type allowlist, enforced the same way at deploy time and runtime
- Form and attachment policies can be taken over by the host through SPI, in compat / shadow / spi modes
- New extension points: action interceptors, node listeners, in-transaction event listeners, assignment redirect, storage injection, runtime metrics listener and more
- New i18n extension interfaces for clock and message catalog; AI nodes support language configuration and a prompt catalog
- Errors carry machine-readable codes and end reasons derive a code on the read side; business limits and defaults are externally configurable

#### Fixes

- Approval concurrency boundaries hardened: claim reassign, recall withdraw, signal concurrency, subprocess self-approval
- Process instance list query performance improved; instance archiving no longer cancelled with the request
- Process statistics "completed" definition unified to approved-only; in-flight instances include running and suspended
- Reserved variable keys unified, draft activation strips them too; countersign parent task duration fixed

## v1.5.3 · 2026-12-25

### GFlow Platform (Commercial Edition)

#### New Features

- Agent tools are now governed by identity: which tools (skills, sub-agents, rule chains, MCP, file access, Bash) an admin or a tenant may use is decided by configuration — disabled tools are hidden from the UI and rejected on save
- Redesigned agent dialog: create and edit share one multi-tab dialog (Basic / Model / Prompt / Tools / Skills); the Tools tab renders only the tools your account can actually use; a new MCP Service card; the list gains a Scope column with All / Global / Tenant filtering; admins can create global agents that every tenant can see and call, while only admins can modify them
- Bash command control: agents can be given the Bash tool with a restricted command set (allow or deny mode), and the platform enforces a global ceiling via `ai.bash.allow` / `ai.bash.deny`; rule-chain exec nodes likewise only run whitelisted commands
- Skill zip export / import: the skill list gains an "Export" action that downloads a zip, and importing a zip restores the skill; if one skill fails to import the rest still succeed, and the result lists the failures with reasons; if replacing a same-name skill fails, the old version stays untouched
- Department heads and direct managers as two approver relationships: department heads are set per department, direct managers on the person; conditional branches can route by the initiator's direct manager or department head with a visual people picker and consecutive multi-level support; Feishu / DingTalk / WeCom directory sync fills direct managers automatically; multi-level heads resolve along the department tree of the initiator's primary department
- Set direct managers in user management: one by one or in batch, clearable, validated for same tenant, active status, not-self and no cycles; the user list gains a direct-manager column and filter
- Field-level "approver-only" fields: not writable at initiation (shown read-only or hidden entirely), editable by default at approval nodes, enforced server-side; fields missing from a node's permission table are read-only by default
- Empty-approver fallback per node (tenant admin / auto approve / park); the approval detail shows the approvers of upcoming nodes in advance
- Five built-in business roles (department admin / department head / HR / finance / regular employee) carry the base approval-center permissions, so assigning one role is enough on a fresh install
- Tenant admins now see the Agent Management and Skill Management menus by default; existing tenants are granted them automatically on upgrade

#### Improvements

- Rule-chain editor: the variables panel and cross-chain search panel are now opt-in; the single-chain editor hides both by default; Apache IoTDB nodes get full Chinese UI and help docs
- Debug logs are shared across replicas via Redis in multi-replica deployments: every replica sees the same debug records and the debug page receives full events no matter which replica it connects to
- Global skills are read-only for tenants: tenants can view the skill list and details, while upload / edit / delete are admin-only
- Login username and captcha are trimmed of leading/trailing spaces, so pasted credentials with stray spaces log in directly (passwords are untouched); opening the page with an expired session silently redirects to login; a successful login clears the previous account's leftover tabs
- Switching tickets in the to-do list returns to the top with an inline "next ticket" for back-to-back processing; approval timeline and department / role tag display polish
- Primary-department condition picking supports parent departments with children; automation manual trigger with no instances warns instead of falsely reporting success; the process dropdown includes disabled items

#### Fixes

- Mobile: the brief empty window after an approval return no longer shows "no pending revisions"; approval-panel refresh notifications no longer occupy the double-click guard lock
- Countersign expedite notifications aggregate into one row per node; buttons inside container fields no longer accidentally submit the form
- CSV export neutralizes formula prefixes against injection; rich-text editing is sanitized against stored XSS; the mobile session cookie gains the Secure attribute
- Agent-chain node failures pass through the real error reason instead of "no output"; new departments without a sort order append to the end of their siblings; rule-chain import overwrite confirmation probes the backend in real time

#### Upgrade Notes

- Database: three auto-migrations — V3 (direct-manager column on users), V4 (scope column on rule chains), V5 (tenant-admin menu grants). Replacing the binary and restarting applies them automatically — no manual patch needed
- Configuration: the old `ai_security.*` group has been removed; tool governance now uses the new keys `ai.tools` / `ai.tools_deny` / `ai.bash.allow` / `ai.bash.deny`. Review your configuration against the new keys after upgrading; multi-replica deployments should confirm `rulego_server.debug_store`
- Dependency upgrades: rulego v1.0.1, rulego-server mainline snapshot

### GFlow Engine (Open-Source Engine)

#### New Features

- Enhanced department-head approver model: pick by level (Nth level / top-level department / specified departments), with consecutive multi-level department heads and direct managers; resolution walks the department tree of the initiator's primary department, falling back to the node policy when the tree is too shallow
- Direct-manager approver: follow the person's direct-manager chain up to level N, skipping missing or disabled managers; conditional expressions can reference the initiator's direct manager directly
- Field-level "approver-only" and sparse field permissions defaulting to read-only: enforced on initiation, return-resubmission and the variable APIs
- Empty-approver fallback (tenant admin / auto approve / park); the approval detail forecasts and shows upcoming node approvers for every approver type

#### Fixes

- Sequential-approval future approvers can no longer be overwritten via submitted variables; return-to-initiator "to be revised" tasks are unique per instance
- startProcess normalizes non-JSON messages into objects; mixed placeholders no longer render as empty strings

## v1.5.0 · 2026-12-20

### GFlow Engine (Open-Source Engine)

#### New Features

- Dameng DM8 database support: PostgreSQL / MySQL / DM8 all work out of the box
- Process definition drafts: modifications to published processes can be saved as drafts and take effect on publish
- Return to initiator: an approval reject or an AI-node rejection can send the document back to the initiator — it stops on the initiator's "needs revision" task with the return reason
- After a return, the initiator resubmits after editing the form (approval starts over) or abandons

#### Improvements

- More reliable reject/return rework
- Upcoming approval nodes are now visible on the timeline and re-ordered after a return

#### Bug Fixes

- Parallel branch joins are more reliable — the join proceeds once in-branch items finish and no longer stalls
- Suspend/resume is more reliable — due delays and approvals continue automatically after waking up
- Documents waiting on a sub-process or delay are no longer visible to unrelated users
- Approval times no longer show an ±8-hour skew; external time fields use the standard timezone-aware format

### GFlow Platform (Commercial Edition)

#### New Features

- Dameng DM8 support: one-command initialization via DB_DRIVER=dm
- Process definition drafts end to end: save draft / discard changes / "unpublished changes" badge in the list / designer banner takeover
- Return to initiator: the document stops on the initiator's "needs revision" task with the return reason
- The initiator resubmits after editing the form (approval starts over) or abandons, on desktop and mobile alike
- Approver deduplication: when an approver has already approved earlier in the flow, their next occurrence is approved automatically (process-level switch, off by default)
- External form data sources: dropdown fields accept API and dictionary sources, and single-line text inputs get autocomplete suggestions

#### Improvements

- Dark-mode polish
- Initiate-page and mobile display improvements
- Friendlier error messages

#### Bug Fixes

- Mobile document status labels are more accurate
- Dictionary fields over the column limit get a friendly message instead of a system error
- Old sessions are invalidated immediately after a password reset or change
- Upload and access-control hardening
## v1.4.5 · 2026-11-28

### GFlow Engine (Open-Source Engine)

#### New Features

- Starter primary-department org routing: start conditions can route by the starter's primary department, with a department snapshot injected at submit for validation
- Sub-process result variables merge back into the main process by default; failed sub-processes return only the end reason
- Automatic retry for transient httpCall / serviceTask faults: exponential backoff, business 4xx never retried

#### Bug Fixes

- Approval duration column INT widened to BIGINT — instances completing after 24.8 days of uptime no longer overflow
- Menu grants auto-include ancestors when only child menus are authorized; no more empty sidebars or 404 pages
- Sub-process alias resolution self-heals via database fallback on cross-instance deploy misses
- Definition invalidation reconciliation switched to in-place hot reload, no longer cancels in-flight drives
- rulego kernel upgraded to v1.0.1

### GFlow Platform (Commercial Edition)

#### New Features

- Online user manual entry: new header link; manual service prefers disk, falls back to embedded

#### Bug Fixes

- Task statistics end-date boundary truncated to milliseconds; cross-day records no longer miscounted
- Length validation on user-field inputs; oversized synced nicknames auto-truncated

## v1.4.4 · 2026-11-12

### GFlow Engine (Open-Source Engine)

#### New Features

- Comment attachments: Approve / Reject / Return comments can carry evidence files; attachments commit with the comment row in one transaction and surface on the timeline, reads go through authenticated endpoints

#### Bug Fixes

- Added signers received no arrival notification at all: add-sign subtasks now dispatch assigned events, restoring the in-app "Waiting for your approval" and IM card fan-out
- Reducing a countersign / vote node to zero signers by a participant no longer trips the instance-owner guard (403 rolling back the whole reduction)

### GFlow Platform (Commercial Edition)

#### New Features

- Default role for synced accounts: identity source configuration gains a "default role" dropdown (default USER, changeable or off); auto-provisioned accounts get the role at creation and existing role-less accounts are backfilled on the next sync — auto-created accounts no longer fail with 403 when starting approvals
- Startup versioned SQL auto-migration: replace the binary and restart to complete schema upgrades, replacing manual patch scripts; failed migrations refuse startup, multi-replica deployments run each version exactly once (`migration.mode`: auto / manual / off)
- Comment attachments end-to-end (desktop + mobile): the designer's "Upload attachment" action permission is now official; attachments render on the timeline with the comment row and preview / download through authenticated access; transfer / delegate / add-remove sign reject attachments server-side

#### Bug Fixes

- Add-sign on countersign / vote nodes failed with "invalid request" and remove-sign always showed no candidates: the UI now submits against the node aggregate row and lists removable signers directly
- Re-syncing after purging synced data failed the whole round: disabled auto-provisioned accounts are reclaimed by username instead of hitting the unique key
- Editing a synced account got stuck on username length / mandatory email: the username stays locked, name length and email are no longer enforced, and the dialog explains the sign-in path (IM login-free or mobile number)
- "Purge data" with nothing left now reports an idempotent "nothing to purge" hint; disabled departments appear greyed out with a "Disabled" tag in the department tree

## v1.4.3 · 2026-11-10

### GFlow Platform (Commercial Edition)

#### New Features

- Sign in with mobile number: the mobile number works as a login alias alongside the username, with the login page advertising both channels — a password sign-in path for IM-synced accounts that have no memorable username
- Post-save preflight for integration configs: saving samples the IM permission gaps (mobile / name field permissions) and reports on the spot what is missing and where to enable it, with sanitized error echoes
- Department membership of synced accounts reconciles on every sync: accounts provisioned before the org tree became visible get their memberships backfilled; purged bindings are restored by mobile number on re-sync

### GFlow Engine (Open-Source Engine)

- No engine changes in this version (engine pointer identical to v1.4.2)

## v1.4.2 · 2026-11-07

### GFlow Platform (Commercial Edition)

#### New Features

- Form data statistics: per-definition field statistics (count / sum / average / distinct count) with field filters, detail pagination and a three-section CSV report, windows up to one year; large datasets use keyset pagination (50k instances drop from 16 minutes to 18 seconds)
- Webhook private-network callback URLs allowed by default for private deployments (public deployments should explicitly disable `allow_private_callback`)

#### Bug Fixes

- S3 / OSS object storage downloads and previews returned empty bodies: lazy readers now bind the request context
- Init scripts set utf8mb4 session charset to prevent mojibake on import; the role-grant script no longer collides on primary keys when re-run
- A batch of performance and stability hardening: capped list variable payloads, definition caching for sweeps, tightened statistics projections

### GFlow Engine (Open-Source Engine)

#### Bug Fixes

- Add-sign subtasks inherit the parent's form snapshot: added signers no longer see a blank form, countersign aggregation is no longer overwritten by empty values, and the form is no longer flagged as "wholesale modified"
- Form submission filtering aligns with the permission table by data key: parasitic field-permission keys no longer leak visibility
- Fixed history-task variable column projection, statistics aggregate projection with duplicate detail resolution, fail-closed multi-level supervisor resolution, and delegate-return trace rows no longer carrying the comment (no more doubled timeline rows)

## v1.4.1 · 2026-10-27

### GFlow Engine (Open-Source Engine)

#### New Features

- Form snapshot history with row-level change markers on the timeline: instance details show the form as submitted, and field changes are marked with before/after values

#### Bug Fixes

- Upgraded x/net, x/crypto, x/image, pgx and other dependencies to eliminate reachable vulnerabilities

### GFlow Platform (Commercial Edition)

#### New Features

- First public release: linux-amd64 single binary with embedded frontend; Release artifacts and attachments publicly downloadable
- Template-referencing forms: published processes render printouts and mobile views from the referenced form template

#### Bug Fixes

- Release packages carry only example configs — no more dev-machine configs (with secrets) in release artifacts; without a config file the server starts in release mode, rejecting weak JWT secrets and placeholder strings at startup
- Mobile submission and approval views render on repaired data keys, aligned with the desktop
- Approval printout and attachment drill-down tab containers fixed: fields and attachments no longer vanish inside tabs
- History task init scripts gained the previous-assignee column and the transition trace index

## v1.4.0 · 2026-10-26

### GFlow Engine (Open-Source Engine)

#### New Features

- Transition trace rows for transfer, delegate return, reassignment and recall: the timeline and completed lists retain every handler, previous assignees keep visibility of the document, and trace rows anchor to real operation times
- Completed-task lists and instance union queries match transferees
- Terminal recall restored (whole-instance reopen): the last node's approver can reclaim the finished instance within the window for re-approval
- Return targets widened to any completed upstream node, with topology validation and parallel-gateway guards; voided tickets from returns carry a uniform void marker with the reason
- Idempotent grace window for business keys on start: retrying the same key on a terminal instance within the window returns the existing one

#### Bug Fixes

- Countersign variable merging strips engine reserved keys, the reduce-sign re-evaluation exit strips them too, and sub-ticket transfer trace rows attach to the parent task
- Task persistence and claim/awaken run their final check inside the instance row lock; tasks arriving late on a suspended instance are persisted frozen and activate with the resume cascade
- Reduce-sign restricted to the adder's own added subtasks with operator attribution; task variables reject writes to engine reserved keys, sealing reassignment and proxy-audit markers against handler tampering
- Terminations cascade to sub-instances with one terminated event each; deployment rejects topology cycles; transient task-persistence failures are marked with a sentinel for node-level retry

### GFlow Platform (Commercial Edition)

#### New Features

- Approval notifications straight to personal IM: DingTalk work notifications, WeCom app messages and Feishu cards deliver todos / CCs / rejections / reminders to the person, one tap opens the approval page login-free, links are one-time tickets immune to forwarding
- Directory sync and account integration: enter the enterprise app credentials to enable, sync departments and members in one click, auto-bind accounts by mobile number; nightly full sync with leavers auto-disabled
- Login-free entry: DingTalk / WeCom in-app opens as yourself, desktop supports DingTalk QR login (optional), and standard JWT trust with your own system jumps straight in (optional)
- IM channel configuration per tenant — each enterprise uses its own app credentials
- External system integration with API-Key and Webhook: external systems call approval APIs with a system identity and receive event callbacks; duplicate starts are idempotent within the grace window; keys support expiry and revocation, failed deliveries can be re-sent from the admin UI
- Transfer, delegate return and reassignment fully traced: timeline and printouts show every handler, previous assignees keep tracking the document
- Terminal recall restored: the last node's approver reclaims the finished instance within a window configured per flow in the designer
- Return targets widened to any completed upstream node, with the reason recorded on the document
- Login logging on its own table with configurable retention; audit action taxonomy unified

#### Bug Fixes

- Disabling or deleting a user invalidates their sessions immediately; password changes log out existing sessions
- System errors map to unified Chinese messages; notification delivery and runtime stability improved
- Fixed the form designer producing duplicate data keys via copy-paste or container drops that made filling one field update the whole column — fill, view and print all render on repaired unique keys
- Upgraded x/net, x/crypto, x/image, pgx and other dependencies to eliminate reachable vulnerabilities

## v1.2.0 · 2026-09-14

### GFlow Engine (Open-Source Engine)

#### New Features

- Approval node configuration reworked: approvers, approval mode (sequential / countersign / any-of), empty-approver handling, and rejection & return rules are now configured in one place — what the designer configures is exactly what the engine runs
- See who will approve each upcoming step, right when you start or approve a request
- When the approver is the initiator, the step is skipped automatically — no more approving your own request
- Requests can only be returned to earlier steps, never across parallel branches; invalid configurations are blocked at publish time, and existing processes have a safe fallback
- Request lists support filtering and statistics by status
- AI approval can read attachments — images and documents are both recognized
- Stricter multi-tenant isolation: cross-tenant access is always denied
- Multi-replica deployment support: distributed locks for cross-replica execution, cache invalidation broadcast across replicas, and per-slot deduplication for scheduled tasks

#### Bug Fixes

- Fixed a batch of permission issues; unauthorized operations are now always blocked
- Fixed the same request being processed twice in multi-server deployments
- Fixed approval states getting inconsistent after add-sign, reduce-sign, or termination
- Fixed visibility of claimable tasks and leftover claim states
- Fixed voided requests still showing in to-do, and delegated tasks missing approval comments after being returned
- Fixed AI being called twice when a process is re-driven

### GFlow Platform (Commercial Edition)

#### New Features

- New mobile app: start requests, handle approvals, and track progress on your phone
- Inbox-style approval center: to-do / done / initiated by me / cc'd on me in one place, with status filters and keyboard shortcuts
- Shared tasks can be claimed first-come-first-served — claim it, then approve it
- Fresh new UI: unified list-page layouts, a cleaner request-start page, a redesigned approval detail page, and a brand-new login look
- Cleaner forms and printouts: read-only content shown as plain text; printouts with tidy detail tables, thousand-separated amounts, and totals
- Workspace "recent activity" now shows updates related to you, clickable straight to the approval detail
- The process designer supports more approval settings: countersign / any-of, what to do when no approver is found, and return rules — all set directly in the designer
- Preview upcoming approvers when starting or approving, with an option to auto-skip when the approver is the initiator
- Connect your existing business forms: plug them into approvals and get results back automatically; embedding is more stable, and approval pages show form content by its business names

#### Bug Fixes

- Error messages for actions like rejection and return are now clear, plain Chinese
- Fixed requests already rejected by AI being rejectable again, and stale data after switching tabs
- Fixed auto-skip not working under countersign and sequential approval
