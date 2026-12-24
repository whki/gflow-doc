# AI Agent (AI Approval)

<div class="lead">
One of the four homegrown components of the Commercial Edition. The aiAgent node brings LLMs into the approval flow: auto-approve low risk, route high risk to humans, and annotate disputed submissions with reasons. Models, agents, and skills are configured visually end to end.
</div>

## Typical Usage

### 1. Risk Pre-screening

Expense/procurement claims pass through the AI node first, where the model assesses risk from form fields and historical data:

```
Input: msg.amount, msg.reason, msg.vendor …
Output: { "risk": "low|mid|high", "reason": "…" }
```

When the AI explicitly rejects (REJECT), the process terminates or is sent back per the reject strategy; multi-level routing such as `low/mid/high` is implemented by a downstream conditional branch reading a mapped field (e.g. `msg.aiRisk`).

### 2. Smart Form-Filling Assistance (Planned)

At initiation, the AI suggests form values from a one-sentence description and checks consistency between the amount and the purpose (e.g. "entertainment expense of 50,000" triggers a large-amount alert).

### 3. Approval Comment Summary (Planned)

After countersign or multi-level approvals, the AI aggregates the comments from each node into a summary so the final approver can quickly grasp the points of contention.

## Node Configuration

The `aiAgent` node invokes an AI agent rule chain (built on [rulego-components-ai](https://github.com/rulego/rulego-components-ai)). The node itself holds no LLM or prompt configuration — the model, systemPrompt, and tools are maintained in the **AI agent definition**; the node only selects the agent, assembles the context, and routes on the verdict output:

```json
{
  "id": "node_ai_review",
  "type": "aiAgent",
  "name": "AI pre-screen",
  "configuration": {
    "agentId": "ai_expense_reviewer",
    "async": false,
    "timeoutSec": 120,
    "inputAssembly": {
      "customPrompt": "Focus on checking whether the amount ${msg.amount} exceeds the entertainment expense limit",
      "contextSources": { "formData": true, "prevComments": true, "initiator": true }
    },
    "decision": { "rejectStrategy": "terminate", "unresolved": "human" },
    "failureHandler": ["u_finance_admin"],
    "outputMappings": [{ "from": "risk", "to": "aiRisk" }, { "from": "reason", "to": "aiReason" }],
    "flattenOutput": false
  }
}
```

In `contextSources`, `formData` / `processInfo` / `prevComments` / `initiator` are enabled by default (optional booleans; set `false` to drop a source); `attachments` is off by default (boolean), and `attachmentsImages` / `attachmentsDocs` still follow the attachments master switch.

### Verdict Routing (decision)

```mermaid
flowchart LR
    A["Call the agent<br/>(assemble form / comments / attachments)"] -- timeout / API error --> H["failureHandler fallback todo<br/>the human verdict routes directly, the AI is not called again"]
    A --> B{"Extract<br/>AI_DECISION"}
    B -- PASS --> P[The process continues to the next node]
    B -- REJECT --> R["Reject strategy: terminate<br/>toStarter returns to the initiator"]
    B -- "marker missing / unrecognized" --> U{"unresolved strategy"}
    U -- "human (default)" --> H
    U -- pass --> P
    U -- reject --> R
```

Configuring `decision` enables it: the node automatically appends a **verdict protocol** to the end of the user message sent to the agent, requiring the agent to output `AI_DECISION: PASS` or `AI_DECISION: REJECT` alone on the last line of its output; the engine extracts the marker with a regex and routes on it — **it does not depend on the agent's output being valid JSON**, so code fences or explanatory text cause no problems:

- `REJECT` → reject strategy: `terminate` (default, terminates the instance) or `toStarter` (return to initiator: the process stops on the initiator's "needs revision" task and restarts after the initiator resubmits; a document can be returned at most 3 times — see [approval semantics](/en/guide/features/approval-semantics#return-to-initiator-tostarter))
- `PASS` → approved; the process continues to the next node
- Marker missing/unrecognizable → **unresolved strategy** (`unresolved`):
  - `human` (default): creates an approval todo for the `failureHandler` list; approve → continue to the next node, reject → apply the reject strategy. If no fallback person is configured, the process passes through and the record is tagged "AI unresolved"
  - `pass`: pass through and tag
  - `reject`: handled per the reject strategy

Whatever the outcome, `aiDecision` (PASS/REJECT/UNRESOLVED/HUMAN_PASS/HUMAN_REJECT) is written into metadata and visible in the approval details — **nothing ever passes through silently**.

### Human Fallback Closed Loop

Call failures (timeout/API errors) and unresolved cases routed to humans share the same `failureHandler` list. Once the fallback person completes the todo, the engine reads the human verdict directly when re-entering the node (approve → next node, reject → reject strategy) and **does not call the AI again**.

### Output Merging

Three fixed rules, no ambiguity:

1. The complete output is **always** written to `msg._ai` (object or raw text) — the original record for auditing is always there
2. `flattenOutput` defaults to `false`: isolated, with the complete output staying only in `msg._ai`; when set to `true`, top-level fields of the output JSON are flattened into `msg.Data` (**overwriting same-named form fields**; use a mapping rename to avoid collisions). This matches the `httpCall` node in both semantics and default value
3. `outputMappings` always runs last (explicit configuration has the highest priority), e.g. `risk → aiRisk` so a later conditional branch can read `msg.aiRisk`

### Attachment Recognition (Images / Documents)

Once `contextSources.attachments` is on, attachments are more than a line of file names — the server parses each attachment into a form the model can read and sends it along with the message:

- **Images** (png/jpg/jpeg/webp/gif/bmp): sent directly in the user message as an OpenAI `image_url` content part. If the model supports vision (e.g. `glm-5.3-flash`, `kimi-k3`) it simply "sees" the picture; if not, the image degrades automatically to an `[image: path]` text line and the flow does not fail. The server reads the image from storage (local or OSS) — the model never has to fetch a relative URL
- **Documents** (PDF/TXT/MD): text is extracted (PDF extraction has zero dependencies; a single document is truncated at 20,000 characters) and appended to the prompt under an `## Document: <filename>` heading; when a PDF has no text layer (scanned copies), the file-name list is kept as is
- The attachment list carries status labels (`invoice.png (image attached)`, `contract.pdf (text summary attached)`), so the model can match pictures to file names

Fine-grained switches (`attachmentsImages` / `attachmentsDocs`, both default to the attachments master switch):

```json
"contextSources": {
  "attachments": true,
  "attachmentsImages": false,
  "attachmentsDocs": true
}
```

The example above sends the attachment list and document summaries but skips image recognition — for a process that always uses a text model and wants to save tokens. In the designer's AI node drawer these are the two sub-switches under the "Attachments" master switch.

Guardrails: an image over 20MB, or more than 8 images, is skipped and the file name stays in the list; a single attachment that fails to parse is skipped on its own and does not affect the flow.

## The Experience in gflow

The Commercial Edition ships a complete AI Agent management console (one of the four homegrown components):

- **Agent and skill management**: each agent independently configures its model (provider/model/endpoint/API key/temperature, etc.), prompt templates, knowledge-base skills, and tool calls. Model providers are maintained on the "Model Providers" page (the `llm_providers` table; the catalog of available models is fetched via `GET /api/v1/llm/catalog`), and the global default LLM connection lives in `configs/config.yaml` at `llm.url / llm.api_key / llm.model` (or the environment variables `GFLOW_LLM_URL` / `GFLOW_LLM_API_KEY` / `GFLOW_LLM_MODEL`)
- **Designer integration**: drag an "AI Agent" node into the process and pick one of the configured agents; node settings span four pages — Agent / Prompt / AI Decision / Error Handling
- **Traceable results**: AI verdicts and reasons are written into process variables (`msg._ai` or mapped fields), viewable and reviewable in the variables panel of the approval details

## Graded Tool Governance

Which tools an agent may use is decided centrally by the platform configuration, never hard-coded in the frontend:

- **Tool catalog API**: `GET /api/v1/ai/tools` returns the tools available to the current user (shared by the agent dialog and the AI node on the canvas); the server filters by registry and policy, so unregistered or unopened tools never appear
- **Policy configuration**: `ai.tenant` (whether tenants may orchestrate agents; when false, non-system admins do not see the agent/skill menus and every save is rejected), `ai.tools` (tools available to the system administrator), `ai.tenant_tools` (the ceiling for tenants), `ai.tools_deny` (forced deny, highest priority). Tool values: skill / subagent / rulechain / mcp / read / write / edit / bash / glob / grep. By default the administrator gets skill / subagent / rulechain / mcp and tenants get skill / subagent / rulechain (no mcp); the file and command-line tools (read / write / edit / bash / glob / grep) only open once they are listed explicitly in `ai.tools`
- **Built-in file and command tools**: when read / write / edit / bash / glob / grep are not opened they are deactivated at startup — hidden from the catalog, rejected on save, and flagged when existing chains load; configuration changes take effect after a restart
- **Global Bash command policy**: `ai.bash.allow` / `ai.bash.deny` — when the global allow-list is non-empty, an agent's allow-list may only be a subset of it (blacklist mode is no longer allowed), and deny always merges; the rule-chain `exec` node has its own allow-list `exec.allow` (empty by default = everything denied)
- **Hard rules for tenants**: no command-line MCP (http(s) addresses only), model and failover addresses must reference platform-global configuration (`${...}`), and templates may not use `include(...)` or out-of-scope `${global.*}` references; violations are rejected at save time by the validation guard (bridge-layer DSL guard)
- **Global agents**: `additionalInfo.scope=global` can only be set by the system administrator; a global agent is visible and callable by every tenant but read-only (edit / delete / deploy / instances / configuration all return 403)

## Tools and Sub-agent Delegation

The "Tools" tab of the agent editor has two kinds — "built-in tools" and "sub-agents" (both visibility and saving are subject to the tool governance above):

- **Built-in tools**: rendered as cards from the tool catalog (including MCP service cards, shown or hidden by policy); the bash card supports allow-list / blacklist modes, per-line commands, and timeout settings (when the platform configures a global allow-list, only a subset of it can be used)
- **Sub-agent tools**: register another agent as a tool the agent can delegate to. At runtime the main agent hands subtasks to the sub-agent on demand — the sub-agent completes them with its own model, prompt, and tools and returns the result, and the main agent keeps reasoning. Saved as `tools: [{ name, description, type: "agent", targetId: <target agent ID> }]`

What matters for delegation:

- **An agent cannot select itself** (no self-reference); circular delegation between agents is caught by the engine's built-in infinite-loop detection (it warns on repeated calls with the same name and arguments) rather than hard-circuit-broken
- The target agent must already exist in the same tenant; its name and description are handed to the main model as the tool description, so a clear "when to delegate" description noticeably improves delegation quality
- The main agent does not need to be a strong model: delegate the heavy work (reading images, retrieval) and let the main model do only orchestration and conclusions

### Typical Scenario: Recognizing Attached Images

With attachment context enabled on the aiAgent node, images travel with the message automatically — give the agent a vision model (e.g. `glm-5.3-flash`, which carries the "vision" badge in the catalog) and it recognizes attached images with no extra setup. Two ways to use it:

- **Direct (recommended, zero configuration)**: pick a vision-capable model for the agent; images go straight into that model's context
- **Delegated (saves tokens)**: the main agent uses a text model and delegates the looking to a vision sub-agent through a sub-agent tool — suited to "the main agent orchestrates, only a few images need reading"; steps are in "Tools and Sub-agent Delegation" above

```json
{"messages":[{"role":"user","content":[
  {"type":"text","text":"Recognize this invoice"},
  {"type":"image_url","image_url":{"url":"<image URL>"}}
]}]}
```

Notes:

- A non-vision model that receives an image degrades automatically to an `[image: path]` text line and does not fail; `attachmentsImages:false` explicitly skips sending images
- Large images inlined as base64 and relayed through the main agent's narration may be corrupted; passing a short URL/path along the delegation chain is more reliable
- Office binaries (docx/xlsx) and scanned PDFs are not auto-extracted for now (text PDFs, TXT, and MD are supported)

## Model Providers and the Model Catalog

"System → Model Providers" maintains the LLM connections (the `llm_providers` table); saving a provider hot-updates the engine and reloads rule chains:

- **Type templates**: when creating a provider you can pick a preset (Zhipu, Bailian, DeepSeek, Kimi, etc.) that pre-fills the address and model list; model metadata (context/capabilities/thinking levels) is authoritative in the model catalog (`catalog.json`), and providers already configured in the database are completed from the catalog
- **Context window** accepts human-readable values: `1m`, `128k`, and `8192` all work (a unit-less value below 1000 is read as k; empty means unlimited), and the list and model dropdown show the compact form (`1M` / `200K`)
- **Capability badges**: vision, tool calling, and other capabilities drive engine gating — images are sent only to models with the "vision" capability, all others degrade to text automatically
- The Zhipu catalog keeps "the latest two generations" (currently `glm-5.3` as the text flagship and `glm-5.3-flash` as the native multimodal model, both with 1M context)

## Boundaries and Recommendations

- AI verdicts are **routing suggestions only**; critical actions (actual payments, etc.) should still land on human nodes or automation nodes
- If an agent's systemPrompt hard-codes "output JSON only, no other text", add a line such as "when the caller requires a verdict marker, comply" to avoid conflicting with the injected verdict protocol
- Keep only necessary fields in prompts; redact sensitive information before sending it to the model
- Auto-approval is only recommended for scenarios with explicit amount/risk thresholds; otherwise, use the output as a reference for humans
