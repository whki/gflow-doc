# What is GFlow

<div class="lead">
GFlow Workflow Platform — AI pre-screens, humans approve, and execution follows automatically. It orchestrates <strong>approval</strong> and <strong>automation</strong> in the same process, delivered in two forms: <strong>GFlow Engine</strong>, an embeddable Go approval engine (Apache-2.0 open source), and <strong>GFlow Platform</strong>, an out-of-the-box approval platform (<a href="/en/pricing">commercial license, source code delivered</a>).
</div>

> **Once approved, it runs itself.** This is the fundamental difference from other approval engines: `automation` (invokes rule chains) and `aiAgent` (invokes AI agents) are **engine-native nodes**, orchestrated in the same DSL as approval nodes — AI pre-screens, humans approve, execution follows automatically. Countersign, add-sign, return, and other Chinese-style approval semantics form a complete foundation; see [Chinese-style approval semantics](/en/guide/features/approval-semantics).

## Two Forms, One Core

GFlow Engine and GFlow Platform share the same DSL and data model; the only difference is the delivery form: embed the engine into your existing system, or deploy a complete, ready-to-use platform as is.

| | GFlow Engine | GFlow Platform (GFlow Workflow Platform) |
|---|---|---|
| Form | Go library (embeddable) | Complete application (server + frontend) |
| Audience | Developers | Enterprises / business administrators |
| License | Apache-2.0 open source | [Commercial license from ¥7,500 · source code delivered](/en/pricing) |
| Repository | [Gitee](https://gitee.com/rulego/gflow-engine) · [GitHub](https://github.com/rulego/gflow-engine) | Delivered with the license |

**GFlow Engine** is a lightweight approval workflow engine built on the [RuleGo](https://rulego.cc) rule engine. Process definitions reuse the RuleGo rule chain DSL (JSON), and state such as approval tasks, process instances, and history archives is persisted by the engine to a relational database — no separate process middleware to deploy.

> The DSL is a JSON-format, BPMN-like approval flow; it does not parse BPMN 2.0 XML.

**GFlow Platform** adds everything an enterprise needs on top of the engine to put it to real use. At its core are **four self-developed components**: the Process Designer (tree-based), the Form Designer (gform-designer), the Rule Chain Designer (visually orchestrating automation), and the AI Agent (AI approval / skills / agent management). Plus a frontend application for initiate / todo / done / CC / statistics, an admin backend for organization structure and multi-tenancy, automation orchestration, monitoring, notifications, and multi-instance cluster deployment. **The frontend, the four designers, the AI agent, and automation are all built in-house — no third-party black boxes.**

## Core Features

- **Chinese-style approvals, built in**: Countersign, OR-sign, vote, sequential approval, add/remove-sign, transfer, assist, claim/grab, return to any completed upstream node, return to the initiator, withdraw, recall, suspend/resume, and overdue reminders are all native nodes — elsewhere they are usually a second development project. Approvers resolve by member, role, department, department head, direct manager and multi-level chains; an empty approver pool falls back per node configuration; `tenant_id` isolation across the whole chain; process definitions keep multiple versions and running instances continue on the version they started with. See [Chinese-Style Approval Semantics](/en/guide/features/approval-semantics).
- **AI pre-screens, humans see what matters**: An LLM works as a node in the flow, reading the request first — it flags amount/reason risk, lets low risk pass straight through and escalates high risk to people; call failures and undecidable output fall back to a human task automatically, and every verdict is fully traceable — no silent approvals. See [AI Agent (AI Approval)](/en/guide/features/ai-approval).
- **Approved, then it just runs**: Approval, automation and AI are peer nodes in the same flow. The moment a request is approved, booking, access grants, notifications and ERP write-back have already started — the `automation` node invokes rule chains, the process DSL is RuleGo rule chain JSON, and gateways and parallel branches reuse native components. See [Automation](/en/guide/features/automation).
- **Lightweight — one file and it runs**: A single Go binary with the frontend embedded; no JVM, no mandatory process middleware or message queue — runs on one machine and scales to a multi-replica cluster. PostgreSQL / MySQL are built in, the Dameng DM8 dialect ships with the platform, and other databases (KingbaseES, GaussDB, etc.) can be adapted through the `DialectProvider` extension point; the engine keeps only 7 core tables — the [data model](/en/guide/data-model/) is clear at a glance.
- **Plugs into your existing systems**: To-dos and CCs are pushed to DingTalk / WeCom / Feishu in real time; tap the card, land login-free, approve on the phone; directory sync binds accounts automatically by phone number. Business systems integrate through REST API / Webhook / JWT trust, with integration docs and a runnable Java example. See [External System Integration](/en/guide/integration/api-integration).
- **Business changed? Change it yourself**: Process, form, rule-chain and agent designers are all homegrown with no third-party black boxes; a business admin configures the first process in 30 minutes, most customization is done with the designers and APIs, deeper changes go into the source. See [Visual Process Designer](/en/guide/features/designer).

## Who It Is For

- **Teams adding approval capabilities to an existing system**: import one Go library, create 7 tables, and keep your business code as is.
- **Enterprises that want a complete approval platform**: deploy the GFlow Workflow Platform directly — a business administrator can configure a first process in 30 minutes.
- **Development teams and integrators building custom solutions on a finished product**: full source is delivered; most customization is done with the designers and APIs, deeper changes go into the source — what you save is the stretch between demo and production. See [Build on GFlow: Secondary Development](/en/guide/introduction/secondary-development).
- **Xinchuang (IT application innovation) / domestic-technology scenarios**: a single Go binary with no JVM dependency, with Dameng DM8 built in — independent and fully under your control.

## Live Demo

The demo environment is a complete, finished GFlow Platform deployment (with test data):

**URL**: <http://8.134.32.225:8081> · **Account**: `admin / admin123`

Demo users: `wangqiang / demo123456`, `zhangwei / demo123456` (they go through the multi-level approval paths).
