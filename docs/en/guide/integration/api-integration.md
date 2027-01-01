# External System Integration

<div class="lead">
Embed GFlow approval capabilities into your own system: service-account authentication, idempotent initiation, the approval loop, webhook terminal-state push, and client code generation — every step of server-to-server integration on one page. Endpoint reference: [REST API](/en/guide/api).
</div>

## Three Integration Forms

| Form | How | Fits |
| --- | --- | --- |
| **Server-to-server API** | Your backend calls the GFlow REST API to start processes, drive approvals, and receive terminal-state events | ERP / OA / CRM systems delegating the approval step to GFlow without users noticing |
| **Login-free deep link** | Users click a link in your system and land on the GFlow approval form without signing in again | Human approval happens in the GFlow UI while the entry point stays in your system or IM |
| **Directory sync** | GFlow periodically pulls an org-structure snapshot from your system and auto-binds accounts | The account system lives in a customer-built system, not DingTalk / WeCom / Feishu |

- **Server-to-server API**: the main line of this page — authentication, idempotency, the approval loop, terminal-state awareness, troubleshooting, and code generation in turn.
- **Login-free deep link**: IM card login-free access and SSO JWT mutual trust are covered in [IM Work Notifications](/en/guide/features/im-notify).
- **Directory sync**: the generic directory source (org-snapshot endpoint, role sync, login-free wiring) is covered in [Own User System Integration](/en/guide/integration/own-user-system); contract details are in the last two sections of the [IM Work Notifications](/en/guide/features/im-notify) page.
- Keeping forms in your own system with an iframe at initiation: see [External Forms](/en/guide/features/external-form).

## Authentication: Three Options

Choose the credential by the nature of the caller. All three exchange for the same JWT; subsequent requests carry `Authorization: Bearer <token>` — exactly the same API and permission system the GFlow UI uses.

| Option | Caller | Exchange endpoint | Notes |
| --- | --- | --- | --- |
| Username / password | Quick checks, scripts | `POST /api/v1/auth/login` | Token in `data.token`; not for unattended services to hold long-term |
| JWT mutual trust | Web systems with their own user base | `POST /api/v1/auth/exchange/trusted` (body: `external_jwt`) | Acts as a **real, logged-in user** in GFlow |
| **API-Key** | Unattended service accounts (recommended) | `POST /api/v1/auth/exchange/api-key` | See below — the standard pattern for server-to-server integration |

### Username / password

```bash
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{ "username": "svc_order", "password": "…" }'
# → data.token / data.refreshToken
```

The captcha field is optional (required only when the deployment enables captchas and this endpoint is configured to check it). When the token expires, exchange it via `POST /api/v1/auth/refresh` (send the old token in the Authorization header; within the grace period after expiry it can still be refreshed).

### JWT mutual trust

Your system signs a short-lived JWT with an **RS256 private key**; GFlow verifies it with the public key on record and issues a login session. Signing rules:

- Algorithm RS256 (asymmetric — GFlow holds only the public key; the private key never leaves your system);
- `sub` = user ID (matching the GFlow user binding);
- `aud` = `gflow`;
- Validity **≤ 5 minutes** — a short, one-time ticket with a tiny leakage window;
- Exchange: `POST /api/v1/auth/exchange/trusted`, body `{"external_jwt": "<the JWT you issued>"}`.

Where to enter the public key (the "SSO JWT Trust" card) and binding precedence are in [IM Work Notifications](/en/guide/features/im-notify). JWT mutual trust is for "acting as a specific real user"; for unattended service accounts use an API-Key.

### API-Key (service account)

The recommended way to integrate server to server: one key, one service identity — no shared passwords, and each key can be disabled independently.

**Create**: System → Integration Configuration → API-Key → Create (Webhook and API-Key are two sections of the "Integration Configuration" page, isolated per tenant; both tenant admins and platform admins manage their own tenant's endpoints and credentials). Fill in a name and bind a service user; on success the full `gk_`-prefixed key is returned — **the plaintext is shown exactly once**, so store it in your secret manager immediately (the list page only shows the prefix, the bound user, and the enabled state from then on).

**Exchange for a token**:

```bash
curl -X POST http://localhost:8080/api/v1/auth/exchange/api-key \
  -H "Content-Type: application/json" \
  -d '{ "apiKey": "gk_xxxxxxxxxxxxxxxxxxxxxxx" }'
# → data.token (issued for the platform token lifetime; exchange again when it expires)
```

**Permission model**: an API-Key's permissions are the bound user's role permissions — there is no separate scope. Give the service account a **dedicated role** with only the permission codes it needs. Three codes are enough for a typical approval service account:

| Permission code | What it allows |
| --- | --- |
| `workflow:instance:start` | Start / start-on-behalf of an instance |
| `approval:operate` | Approve / reject / transfer / add-remove sign and other approval actions |
| `workflow:instance:view` | Query instances and my to-dos (the `/todo` endpoint; `approval:todo` may also be paired with that endpoint) |

**Whose identity it acts as (an important boundary)**: an API-Key is a machine credential. The exchanged token's identity is the bound service user, so it **can only handle to-dos under that user** (approval actions enforce task ownership). When different people each need to approve as themselves, do not create a key per person — use **JWT mutual trust** above: issue a short-lived JWT per person and exchange it for a token, which supports any user naturally with a validity of just 5 minutes. For occasional substitution, an account holding `workflow:task:proxy` can call `proxy-approve` / `proxy-reject` (acts for the task's current handler; the audit records the original handler and the proxy marker).

**Security semantics**: the key plaintext is never stored (only its hash); repeated wrong keys trigger a lockout (brute-force protection); a key can be disabled or deleted at any time, and exchanging fails immediately once the bound user is disabled.

**Management API** (either `system:config:list/edit` or `system:integration:config:list/edit`):

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/v1/integrations/api-keys` | List (prefix and bound user only; never the plaintext) |
| POST | `/api/v1/integrations/api-keys` | Create (body: `name` / `userId` / `expiresAt?`; **the response returns the full key, this one time only**. Setting `expiresAt` is recommended — the key expires automatically) |
| PUT | `/api/v1/integrations/api-keys/{id}` | Enable / disable, rename, adjust expiry (disabling also invalidates any token already exchanged) |
| DELETE | `/api/v1/integrations/api-keys/{id}` | Delete |

## Start & Idempotency

```bash
curl -X POST http://localhost:8080/api/v1/workflow/process-instances/start \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "processKey": "purchase_order",
    "businessKey": "PO-20261010-0001",
    "variables": { "amount": 58000, "supplier": "Acme Supplies" }
  }'
# → { "code": 200, "data": { "instanceId": "7459…", "duplicated": false } }
```

`businessKey` is your business order number (PO number, expense number, …) — the reconciliation anchor the two systems share for one document. Start semantics:

| Scenario | Result |
| --- | --- |
| Same process definition + same `businessKey` sent again | **HTTP 200 idempotent return**: same `instanceId` as the first time, `duplicated: true`, no new instance |
| A different process definition claims the same `businessKey` | **HTTP 409**: within the tenant the key is held by an in-flight instance of another process — a configuration error reported explicitly rather than silently absorbed |
| `businessKey` left empty | Auto-generated and naturally unique; not part of idempotency |
| Instance reached a terminal state (approved / terminated / rejected / withdrawn…) | **Within the terminal grace window** (24 hours by default, configurable) the same `businessKey` still returns the existing terminal instance idempotently (`instanceStatus` carries its terminal state), so a delayed retry from the external system never opens a second approval; after the window the key is released with the archive and the same number can start a new instance |

**Starting on behalf of an employee (`startUserId`)** — the standard pattern when an employee submits a document in your system: your backend starts the instance with the service-account key and passes `startUserId` (that employee's GFlow user ID):

```bash
curl -X POST http://localhost:8080/api/v1/workflow/process-instances/start \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "processKey": "expense",
    "businessKey": "EXP-20261010-0042",
    "startUserId": "10001",
    "variables": { "amount": 480, "reason": "Customer visit travel" }
  }'
```

The instance's initiator is that employee: approval chains route correctly by rules such as "the initiator's department head / direct manager", and the timeline / CC / my-applications all land under their name; the service account is only the intermediary. Preconditions: the service account's role holds `workflow:instance:start` (one of the three recommended codes) and the named user exists, is in the same tenant, and is enabled. Leave `startUserId` empty to start as the service account itself (for document-type flows unrelated to any person).

Idempotent returns make "timeout retries" and "message-queue replays" safe: when unsure whether the first start succeeded, **just send it again** and continue with the `instanceId` in the response — no query-before-send needed.

## Approval Loop

The typical loop for a service account driving approvals: **query to-dos → act → sense the terminal state**.

```mermaid
sequenceDiagram
    autonumber
    participant Y as Your system (service account)
    participant G as GFlow
    participant W as Webhook receiver
    Y->>G: POST /start (idempotent businessKey)
    G-->>Y: instanceId
    Y->>G: GET /todo (page)
    G-->>Y: items[] with currentUserTaskId
    Y->>G: POST /{taskId}/approve
    G-->>Y: 200, flow advances
    G->>W: terminal-state Webhook (HMAC-signed)
    Note over W: dedupe by eventId, then process
    Y->>G: query by businessKey (reconciliation fallback)
```

**Query my to-dos** (the recommended route, same as the Java demo):

| Method | Path | Permission | Response notes |
| --- | --- | --- | --- |
| GET | `/api/v1/workflow/process-instances/todo` | `workflow:instance:view` or `approval:todo` | `data.items[]`, each item an in-flight instance with `currentUserTaskId` (the to-do task ID under the current user — use it directly for approval actions); candidate items awaiting claim additionally carry `needsClaim: true` and must be `claim`ed before approval |

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:8080/api/v1/workflow/process-instances/todo?page=1&pageSize=50"
# → data.items[]: [ { "id": "instanceId", "businessKey": "…", "currentUserTaskId": "taskId", … } ]
```

All list endpoints share the pagination shape `data: { items, total, page, pageSize, pages }` (`items` is an array; `page` is 1-based; request params are named `page` / `pageSize`).

You can also filter by task: `GET /api/v1/workflow/tasks` (permission `workflow:task:view`), with filters such as `assignee` (handler), `instanceStatus` (instance status bucket, e.g. active / completed), `queryHistory` (query archived history tasks), and `dueDateBefore` (due before a time):

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:8080/api/v1/workflow/tasks?assignee=svc_order"
```

Look up an instance status by business number (businessKey reconciliation, and a polling fallback for terminal states):

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:8080/api/v1/workflow/process-instances?businessKey=PO-20261010-0001"
```

Common approval actions (all under `/api/v1/workflow/tasks`, permission `approval:operate`; the full list is in [REST API](/en/guide/api)):

| Action | Endpoint | Body notes |
| --- | --- | --- |
| Approve | `POST /{id}/approve` | `{ "comment": "Approved" }` |
| Reject | `POST /{id}/reject` | `{ "comment": "…" }` |
| Return to a completed upstream node | `POST /{id}/return` | `{ "targetActivityId": "node_xxx", "reason": "…" }` |
| Transfer | `POST /{id}/transfer` | `{ "assigneeUserId": "u_lina", "reason": "…" }` |
| Delegate | `POST /{id}/delegate` | `{ "assigneeUserId": "…", "reason": "…" }` |
| Return / reclaim an assist task | `POST /{id}/resolve` | No request body (the helper gives it back, or the original approver reclaims it) |
| Add-sign / remove-sign | `POST /{id}/add-sign` · `/{id}/reduce-sign` | `{ "assigneeUserIds": ["u_wangwu"], "reason": "…" }` |
| Claim / unclaim | `POST /{id}/claim` · `/{id}/unclaim` | No request body (grab from the candidate pool) |
| Urge | `POST /urge/{id}` | Notifies the current handler to act soon |
| Withdraw an in-flight application | `POST /{id}/withdraw` | The applicant locates the instance via the task and terminates it |
| Recall your own vote | `POST /api/v1/workflow/process-instances/{id}/recall` | `{ "reason": "…" }` (recall semantics in the [Approval Actions Guide](/en/guide/features/approval-actions)) |
| Admin proxy audit | `POST /{id}/proxy-approve` · `/{id}/proxy-reject` | `{ "comment": "…" }` (comment required; permission `workflow:task:proxy`) |

## Time Field Contract

- **Responses**: every time field (timeline `endedAt` / `claimedAt`, node approver `approvalTime` / `createdAt`, webhook payload `occurredAt`, etc.) is uniformly **RFC3339 with an explicit UTC offset**, e.g. `2026-11-13T10:49:50+08:00` (UTC deployments emit `2026-11-13T02:49:50Z`). Parse with any standard ISO parser to get the exact instant; convert to your display timezone as needed. The server's deployment timezone never changes the meaning.
- **Filter parameters**: instant-accepting parameters (`createdAfter` / `createdBefore`, `dueDateBefore`, …) take RFC3339. To filter "a specific day", compute the civil-day boundary yourself (e.g. Beijing midnight = `2026-11-12T16:00:00Z`) so the semantics don't depend on the server timezone.
- **Civil-day aggregates**: "today / this week" KPIs and `startDate` / `endDate` style date strings in task / form statistics are sliced by the server (or the configured business timezone). On cross-timezone deployments prefer RFC3339 instants over bare date strings.

## Terminal-State Awareness: Three Options

How does your system learn that "this one is approved"? Pick as needed; they can be combined:

| Option | How | Latency | Fits |
| --- | --- | --- | --- |
| Polling | Periodically query the instance status | Depends on interval | Callers that cannot expose a callback endpoint (a purely internal client), or that do not care about latency |
| **Webhook subscription** | GFlow **POSTs proactively** at events such as an instance reaching a terminal state | Seconds | Recommended for server-to-server integration |
| DSL `httpCall` | Place an HTTP call node at a chosen point in the process; when the flow reaches it, your endpoint is called synchronously | In sync with the flow | Callbacks embedded in the orchestration whose response feeds back into the flow (see [Automation](/en/guide/features/automation)) |

The boundaries: a webhook reports an "instance-level terminal fact" (event-oriented), `httpCall` is an execution step inside the process (orchestration-oriented), and polling is the fallback.

### Webhook Subscription

**Configure**: System → Integration Configuration → Webhook → Add (a section of the "Integration Configuration" page, isolated per tenant; both tenant admins and platform admins can manage it). Each endpoint is configured independently: name, callback URL, signing secret, subscribed event set (checkboxes), and on/off switch.

**Event set**:

| Event | Fires when | Payload `status` |
| --- | --- | --- |
| `instance.completed` | The instance completes with approval | `completed` |
| `instance.terminated` | The instance reaches a non-completed terminal state | `terminated` / `cancelled` / `failed` (termination, withdrawal, reject cascade, etc.) |
| `task.assigned` | A new approval task arrives (volume grows linearly with approvals — subscribe only when you really need intermediate to-dos) | The status of the task's instance |

**Push protocol**: `POST` to your configured URL with a JSON payload:

```json
{
  "event": "instance.completed",
  "eventId": "7f3a1c2e-5b64-4d8a-9f21-c0a8b7d6e5f4",
  "tenantId": "t_1001",
  "instanceId": "7459…",
  "businessKey": "PO-20261010-0001",
  "processKey": "purchase_order",
  "processName": "Purchase Order Approval",
  "status": "completed",
  "operator": "u_finance_lao",
  "reason": "Approved, pay per contract",
  "occurredAt": "2026-10-10T14:32:05+08:00"
}
```

These are the 11 base fields of instance events. Four conditional fields appear by event type:

| Field | Appears on | Meaning |
| --- | --- | --- |
| `source` | `instance.terminated` only (may be empty) | Source of termination: `api` (terminated via API) / `withdraw` (withdrawn by the initiator) / `reject` (reject cascade) |
| `taskId` | `task.assigned` only | ID of the newly arrived task — approval actions on it use this ID |
| `taskName` | `task.assigned` only | Task name (usually the node name) |
| `assignees` | `task.assigned` only | Array of handler user IDs |

`eventId` is a bare UUID — do not identify event types by prefix (read the `event` field); only the test event sent from the management page's `/{name}/test` uses the `evt-test-` prefix.

Request headers:

| Header | Meaning |
| --- | --- |
| `X-GFlow-Event` | Event type (same as payload `event`) |
| `X-GFlow-EventId` | Unique event ID — **consumers deduplicate by it** |
| `X-GFlow-Timestamp` | Push timestamp (Unix seconds, **part of the signature**) |
| `X-GFlow-Signature` | `sha256=` + `hex(HMAC-SHA256(secret, timestamp + "." + raw request body))` |

**Signature verification (consumers must do it)**: recompute the HMAC over **the timestamp header + "." + the raw request body bytes** (do not parse and re-serialize first) and compare with a constant-time comparison. The timestamp is inside the signed surface, so tampering breaks verification; also check that it is within 5 minutes of now (guards against replay):

```text
ts = headers["X-GFlow-Timestamp"]
if abs(now() - ts) > 300: return 401          # timestamp outside the ±5-minute tolerance: reject (anti-replay)
base = ts + "." + raw_body                     # raw request body bytes; do not parse and re-serialize
expected = "sha256=" + lowercase(hex(HMAC_SHA256(secret, base)))
if not constant_time_eq(expected, headers["X-GFlow-Signature"]):
    return 401   # signature mismatch: refuse to process
```

**Delivery semantics**:

- **at-least-once**: failed deliveries retry automatically, up to 3 times, driven by a background task that never blocks the approval chain; permanent 4xx errors (404/403 etc., except 408/429) go straight to a terminal state with no retry;
- Consumers must therefore **deduplicate by `X-GFlow-EventId` (or payload `eventId`)** — receiving a duplicate is normal; process it once;
- The response code and failure reason of every attempt are kept in the delivery log; failed rows that exhausted their retries can be redelivered by hand from "Delivery Records" on the management page, with the original payload;
- Callback URLs must be `http` / `https` addresses. Loopback and private-network addresses are allowed by default (config `webhook.allow_private_callback`, default `true`, handy for on-prem integration testing); set it to `false` to restrict callbacks to public IPs only (loopback, private-network addresses, and domains resolving to private networks are rejected), and the actual connected IP is checked again at dial time.

**Management API** (either `system:config:list/edit` or `system:integration:config:list/edit`):

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/v1/integrations/webhooks` | Endpoint list (secret is write-only) |
| PUT | `/api/v1/integrations/webhooks/{name}` | Create / update (URL, secret, event set, on/off) |
| DELETE | `/api/v1/integrations/webhooks/{name}` | Delete |
| POST | `/api/v1/integrations/webhooks/{name}/test` | Send a `test` event to verify connectivity and the signature chain |
| GET | `/api/v1/integrations/webhook-deliveries` | Delivery log (filter by endpoint/status; includes the remote response code and failure reason) |
| GET | `/api/v1/integrations/webhook-deliveries/{id}` | Single delivery detail (including the original pushed payload) |
| POST | `/api/v1/integrations/webhook-deliveries/{id}/redeliver` | Manual redelivery (the compensation channel for failed/dead-letter rows) |

Create and update share one path (distinguished by whether `{name}` already exists). The details:

- Request body `{ url, events, enabled, secret }`;
- `secret` is write-only: **leaving it empty on update keeps the current value**; it is required on create and must be at least 16 characters;
- The endpoint name is the `{name}` in the path: non-empty, up to 32 characters;
- `url` accepts only `http` / `https` addresses; with `webhook.allow_private_callback: false`, loopback and private-network addresses are rejected.

## Errors and Troubleshooting

All endpoints share the `{code, data, message}` envelope, and the envelope `code` equals the HTTP status code (200 / 400 / 401 / 403 / 404 / 409 / 429 / 500) — never treat 0 as success:

| Symptom | Cause and fix |
| --- | --- |
| `401` token invalid / expired | Username-password and JWT-trust tokens: exchange via `POST /api/v1/auth/refresh` (an old token can be refreshed within the grace period); API-Key tokens: simply call `exchange/api-key` again — no refresh needed |
| `401` API-Key exchange failed | The key was disabled / deleted, or the bound user was disabled; repeated wrong keys trigger a lockout — retry later or contact the administrator |
| `429` login / exchange rate-limited | 5 consecutive wrong passwords or keys trigger a 15-minute lockout — retry later or contact the administrator |
| `403` forbidden | The service account's dedicated role is missing a permission code: starting needs `workflow:instance:start`, approval actions need `approval:operate`, querying instances / to-dos needs `workflow:instance:view` (the `/todo` endpoint also accepts `approval:todo`) |
| `409` on start | The same `businessKey` is held by an in-flight instance of another process definition: use a new number, or confirm which process this document should take |
| Webhook pushes never arrive | Confirm the endpoint is enabled and the right events are checked; the URL must be reachable over `http` / `https` (public IP required when `allow_private_callback: false`); call `/{name}/test` first to verify connectivity; failed deliveries do retry, and rows that exhausted retries can be found and redelivered under "Delivery Records" on the management page |
| Webhook signature verification fails | The HMAC must be computed over the **raw request body bytes** (parsing and re-serializing changes the byte sequence and breaks verification); the secret must match the endpoint configuration |

## OpenAPI Client Generation

With `server.swagger_enabled: true` (or the environment variable `GFLOW_SERVER_SWAGGER_ENABLED=true`) set:

- Open `/swagger/index.html` in a browser to debug every endpoint online;
- `GET /swagger/doc.json` returns the complete OpenAPI specification — feed it straight to a code generator.

```bash
# Install once
npm install @openapitools/openapi-generator-cli -g

# Generate a Java client
openapi-generator-cli generate \
  -i http://gflow-host:8080/swagger/doc.json \
  -g java \
  -o gflow-java-client \
  --additional-properties=groupId=com.myco,artifactId=gflow-client,dateLibrary=java17

# Other stacks work the same way: -g go / -g typescript-axios / -g python …
```

The generated client ships with authentication, envelope parsing, and every endpoint signature — no hand-written HTTP boilerplate. Swagger is off by default in production (the spec exposes the full API surface); enable it as needed, or pull the spec from a CI/intranet environment and turn it off again.

## Java Example

The gflow repository's `examples/java-demo/` (Maven, JDK 17, depending only on `com.auth0:java-jwt` and the JDK's built-in HttpClient) is a runnable reference implementation:

- **PasswordLogin**: username-password login exchanged for a token;
- **ApiKeyLogin**: API-Key exchanged for a token;
- **JwtTrustLogin**: RS256 signing + `exchange/trusted`;
- **StartInstanceDemo**: starts with a `businessKey` twice in a row and asserts the second returns `duplicated: true`;
- **ApproveLoopDemo**: polls `/todo` → approves, until the to-do list is empty or the instance reaches a terminal state;
- **WebhookReceiver**: a built-in HTTP server that receives pushes, verifies the `X-GFlow-Signature` signature, then processes the payload.

Copy the chain from authentication to terminal-state awareness and it runs end to end.
