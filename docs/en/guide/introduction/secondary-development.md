# Build on GFlow: Secondary Development

<div class="lead">
Rather than spending months building an approval system from scratch, take away a finished product that works out of the box — deploy it and it runs; customize it if and when you want to. This page follows your order of questions: what you get, what you save, whether it is worth it, how customization works, and how to start.
</div>

## The Short Version

- **Works out of the box.** Once deployed you have a complete platform people can log into, submit with and approve in — usable the same day without writing code.
- **When you want to customize, you can.** Most customization is configuration on screen; for code there is detailed integration documentation; and all source code is in your hands.
- **Far cheaper than building from scratch.** A demo is quick; the hard part is the road from demo to production — and GFlow has already walked it.
- **¥7,500, one-time.** No annual fee, no per-seat billing; the code is yours forever once delivered.

## What You Get

A complete approval platform — not a framework, not a half-finished kit.

| Ready to use | What it does |
| --- | --- |
| Submit & approve | Desktop + mobile; todo, done, CC and your own requests in one place |
| Process designer | Drag to build a process: approvers, branches, countersign rules — a business admin can do it |
| Form designer | Drag to build forms, with a template library; field permissions follow the node |
| Organization & permissions | Departments, roles, positions, multi-tenant; button-level permissions |
| Notifications | Pushed to the person in DingTalk / WeCom / Feishu — tap the card, approve login-free |
| Statistics | Pick a process and a dashboard is generated; export in one click |

117 features in total, every one listed in the feature list — usable directly as your acceptance checklist.

## Do the Math

| | Build from scratch (incl. AI-generated) | Build on GFlow |
| --- | --- | --- |
| Day one | A demo that runs | A complete platform people can log into |
| Before go-live | 117 features, four designers, mobile, three IM integrations — built one by one | Configure processes and permissions against your requirements; connect your own systems |
| After go-live | Edge cases keep surfacing; diagnose them one by one | Those are already handled in GFlow |
| Cost | Headcount × months | ¥7,500 one-time (50% off for a limited time, regular ¥15,000) |

## Why Not Build from Scratch

A "submit → approve → pass" flow takes an afternoon, and AI can do it faster. The hard part is after go-live. For example:

| Things you only run into after go-live | How GFlow handles it |
| --- | --- |
| Someone added mid-approval opens the approval page | The form is complete, never blank |
| A countersign node is reduced to zero votes | The flow ends per the rules — no hang, no error |
| Returned to an earlier node for rework | Earlier votes are voided with a record — never counted twice |
| Multi-server deployment, the same request processed twice | Processed exactly once — no double booking |
| Servers in different time zones | Approval times never drift by 8 hours |
| The system has run for months; an old request completes | No overflow error from the duration counter |
| An employee leaves and the account is disabled | Their login is invalidated immediately |
| A field is copy-pasted inside a form | Filling one field does not change the whole column |

None of this appears in any requirements document; you only meet it after go-live. Building from scratch means living through that table yourself.

## Where Customization Starts

Go from shallow to deep, only as far as you need:

| What you want to do | How | Who |
| --- | --- | --- |
| New processes and forms, change approval rules, add field permissions, set up notifications | Drag and configure in the designers — no code | Business admins |
| Write back to your business system after approval; start approvals from your own system; keep your own accounts or forms | REST API, webhooks, JWT trust, or an httpCall node — with a detailed [integration guide](/en/guide/integration/api-integration) | Backend developers |
| Add entirely new business pages; rework the UI deeply; support another database | Change the source: four repositories, full source; five steps to add an endpoint, three to add a page | Your dev team |

## Engine Extension Points

The engine core contains no product-specific assumptions; GFlow Platform plugs in implementations through an extension-contract layer, and custom builds can replace them as needed:

| Category | Extension points | Purpose |
| --- | --- | --- |
| Identity & org | `IdentityService` and optional extensions (tenant membership, tenant admin, active user checks, direct manager, first-level department manager, department-manager hierarchy) | Resolve approvers by role / department / manager / direct manager / multi-level chain |
| Forms & attachments | `FormPolicy`, `AttachmentPolicy`, `FormSchemaResolver`, `AttachmentResolver` | Field permissions, fillable rules, numeric normalization, action switches, attachment policy and parsing |
| Process & assignee | `ApproverResolver`, `AssigneeRedirectResolver`, `RuleChainExecutor` | Custom approver types, assign-time redirection, rule-chain / AI-agent bridging |
| Infrastructure | `DialectProvider`, `Locker`, `IDGenerator`, `Stores` | Database dialects, distributed locks, IDs and DAO decoration |
| Events & aspects | Task / CC event listeners, transactional event listeners, `ActionInterceptor`, timeout actions, suspend node types, node listeners | Notifications, audit, outbox, risk interception and custom node behavior |
| i18n & observability | `MessageCatalog`, `LocaleProvider`, `Clock`, `MetricsListener` | Messages/locale/timezone, plus metrics for instance transactions, gates, pools and drives |

Full signatures, call sites and in-transaction constraints live in `docs/extending.md` in the GFlow Engine repository. Uninjected extensions fall back to defaults or Noop without changing existing behavior.

## What the Delivery Contains

- **All source code**: backend, engine, admin + mobile frontend, rule chain editor — four repositories
- **Seven documents**: user manual, software specification, feature list, deployment & operations manual, training, source delivery notes, customization manual
- **Integration documentation**: authentication, idempotent start, the approval loop, webhook push, client code generation — with a runnable Java demo
- **API docs (Swagger)**: built into the software; open and debug online

For the code structure, adding endpoints and pages, database upgrades, and letting AI write code on top of the product: see the [Customization Manual](/en/guide/introduction/customization-manual).

## Two Cases Worth Checking First

- **You only want to add an approval step to an existing system, with no UI.** The open-source GFlow Engine is enough: one Go library plus 7 tables, free — see the [Quick Start](/en/guide/getting-started/quickstart).
- **You must use the BPMN 2.0 standard and interoperate with existing BPM assets.** GFlow describes processes in JSON and does not parse BPMN XML — see [Comparison with Other Solutions](/en/guide/introduction/comparison).

License scope (whether source can be distributed or handed to customers) is defined by the license terms on the [pricing page](/en/pricing).

## How to Start

<div class="start-box">
  <ol class="start-steps">
    <li><strong>Walk through the demo.</strong><a href="http://8.134.32.225:8081" target="_blank" rel="noopener">8.134.32.225:8081</a>, account <code>admin / admin123</code> — it is exactly what you would receive. Configure a process, then approve one.</li>
    <li><strong>Check it against your requirements.</strong>Try your own requirements in the demo and see which ones already work.</li>
    <li><strong>Talk to sales.</strong>Quotation, contract, invoice and corporate bank transfer are all available: WeChat <code>rulegoteam</code> · email <a href="mailto:rulego@outlook.com">rulego@outlook.com</a>.</li>
  </ol>
  <div class="start-actions">
    <a class="gf-btn gf-btn-primary" href="http://8.134.32.225:8081" target="_blank" rel="noopener">Open the live demo →</a>
    <a class="gf-btn gf-btn-ghost ghost-light" href="/en/pricing">Pricing &amp; license</a>
  </div>
</div>

<style scoped>
.start-box {
  border: 1.5px solid rgba(0, 168, 107, 0.5);
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(0, 168, 107, 0.07), rgba(0, 168, 107, 0.015));
  padding: 22px 26px;
  margin: 8px 0 8px;
}

.start-steps {
  margin: 0;
  padding-left: 22px;
}

.start-steps li {
  margin: 8px 0;
  line-height: 1.85;
}

.start-steps strong {
  margin-right: 4px;
}

.start-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 18px;
}
</style>
