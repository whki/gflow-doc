# Own User System Integration

<div class="lead">
Already have your own users and org chart (OA / ERP / CRM / in-house system) and want users to approve from your system, or jump / embed into GFlow approval pages without signing in again? GFlow integrates via an "org &amp; user snapshot + SSO JWT mutual trust": users do not register in GFlow or remember another password, while departments, members (including department heads and direct managers), roles (optional), and account bindings sync automatically. For server-to-server API calls see the <a href="/en/guide/integration/api-integration">External System Integration Guide</a>.
</div>

## The Short Version

Two things are all it takes:

1. **Org &amp; users**: expose one read-only "org &amp; user snapshot" GET endpoint. GFlow pulls it daily (or manually from the admin page) and syncs departments, members, department heads, and direct managers (with optional `role_codes` role sync), and creates account bindings. Department-head / direct-manager approvals need no role configuration.
2. **Login-free access**: your backend signs a 5-minute JWT for the logged-in user with your RSA private key and exchanges it at GFlow's trusted-exchange endpoint for that user's session.

Everything else (account provisioning, identity binding, department reconciliation, optional role sync, login-free entry, todo and approval history) is handled by GFlow.

## What You Need to Build

### 1. Org &amp; user snapshot endpoint

- **Endpoint**: `GET https://your-system.example.com/api/directory-snapshot` (host and path are up to you)
- **Auth**: GFlow sends `Authorization: Bearer <snapshot token>`; generate the token on your side and configure it in GFlow. It must be long-lived (unattended daily sync)
- **Response**: HTTP 200 + full JSON snapshot (30s timeout, 16MB size cap)

```json
{
  "departments": [
    {
      "external_id": "D001",
      "parent_external_id": "",
      "name": "Sales",
      "leader_external_id": "U001",
      "sort_order": 1
    }
  ],
  "users": [
    {
      "external_id": "U001",
      "name": "Alice",
      "mobile": "13800000000",
      "avatar": "https://your-cdn.example.com/avatar/U001.png",
      "department_ids": ["D001"],
      "manager_external_id": "U002",
      "role_codes": ["USER", "FINANCE_APPROVER"]
    }
  ]
}
```

| Object | Field | Required | Notes |
| --- | --- | --- | --- |
| departments[] | external_id | Yes | Unique department ID (your system's primary key, stable) |
| departments[] | parent_external_id | No | Parent department ID; empty for roots |
| departments[] | name / sort_order | Yes / No | Department name / sort order |
| departments[] | leader_external_id | No | Department head's user external_id |
| users[] | external_id | Yes | Unique user ID; **also the `sub` of the login-free JWT** |
| users[] | name | Yes | Display name |
| users[] | mobile / avatar | No | Phone number (used to claim existing GFlow accounts) / avatar URL |
| users[] | department_ids | No | Departments the member belongs to; the first is primary; empty means directly under the company root |
| users[] | manager_external_id | No | Direct manager's user external_id (optional) |
| users[] | role_codes | No | Role code list (string array, optional). Omitted/`null` keeps the legacy "default role for synced accounts"; an empty array clears the synced account's roles; non-empty is authoritative and replaces roles as a whole (create the matching roles in GFlow first, see "How permissions map" below). Unknown/disabled/protected codes are skipped and counted; applies only to synced auto-provisioned accounts, local accounts are never touched |

**Sync behavior**:

- Full reconciliation: new members are auto-provisioned (configurable), synced account profiles refresh, department changes and transfers take effect;
- Role reconciliation: synced accounts get their roles replaced as a whole from snapshot `role_codes` (falls back to "Default role for synced accounts" when omitted); sync runs show "roles synced / unmatched roles" counters;
- When a phone number matches an existing GFlow local account, only a binding is created — **its profile and roles are never touched**;
- Synced accounts missing from the snapshot are **disabled (not deleted)**; approval history is preserved and the account is restored when it reappears;
- An identity binding is created for every user (`provider=generic`, `external_id` = your user ID), so login-free exchange resolves `sub` automatically.
- Runs alongside IM: the generic directory source and an IM platform (pick one of three) are not mutually exclusive — people merge into one account by mobile number while the two department trees stay independent; "own system owns the org, IM delivers messages" is a common combination;

**Notes**:

- Department `external_id` values must be unique; a `department_ids` reference to a missing department, a missing parent, or duplicate IDs fails the entire run without writing anything (to avoid attaching to the wrong org);
- `leader_external_id` must reference a user present in `users[]` and synced/bound, otherwise the department head is not updated; `manager_external_id` is reconciled only for synced auto-provisioned accounts (`generic_` prefix) — profiles and direct managers of local accounts matched by phone are never touched;
- Role codes in `role_codes` must already exist in GFlow Role Management (case-sensitive, surrounding whitespace trimmed); unknown codes are skipped without granting and counted in the sync record;
- Use a random token of at least 32 characters and keep it secret; use HTTPS between GFlow and your snapshot endpoint. A snapshot token holder can assign any non-protected tenant role to synced accounts (equivalent to a tenant admin), so protect it carefully.

### 2. Login-free access (SSO JWT mutual trust)

1. Generate an RSA 2048 key pair on your side, **keep the private key**, and enter the public key PEM in GFlow (System → Integrations → SSO JWT Trust).
2. After a user signs in to your system, your backend signs a short-lived JWT for that user:
   - Algorithm: `RS256`
   - `sub`: the user's `external_id`
   - `aud`: `gflow`
   - TTL: **≤ 5 minutes**
3. Call the trusted exchange endpoint:

```http
POST /api/v1/auth/exchange/trusted
Content-Type: application/json

{ "external_jwt": "<JWT signed by your system>" }
```

The response matches the login response; `data.token` is that user's GFlow session. Use it to call GFlow todo, detail, approval, and other APIs; permissions match the user's GFlow roles. Bindings created by the snapshot sync (`generic`) take effect automatically — no manual `jwt-trust` binding needed.

4. To open GFlow approval pages (redirect or iframe embedding), call `POST /api/v1/auth/tickets` with that token to issue a one-time entry link (valid 10 minutes):

```json
{ "ticket": "...", "entryUrl": "http://<host>:8081/m/entry?ticket=...&target=<optional instance ID>", "expiresAt": "..." }
```

`entryUrl` is a plain login-free entry link and **iframe embedding is not required**: a 302 redirect in the current page, `window.location` / `window.open` in a new tab or window, and `<iframe src>` all use the same login-free flow — pick whichever fits. Mobile devices land on the mobile app and desktop lands on the desktop page automatically; pass `target` (instance ID) to open an approval detail directly, or leave it empty for the todo list. The entry link is single-use and valid for 10 minutes — issue it right before the user clicks / loads it.

```mermaid
sequenceDiagram
    participant U as User browser
    participant CRM as Your backend (RS256 private key)
    participant GF as GFlow
    U->>CRM: Already signed in to your system, clicks "Approvals / My todos"
    CRM->>CRM: Sign a JWT for the user (sub=external_id, aud=gflow, exp≤5min)
    CRM->>GF: POST /api/v1/auth/exchange/trusted external_jwt
    GF->>GF: Verify signature -> resolve user via binding
    GF-->>CRM: User token (data.token)
    CRM->>GF: POST /api/v1/auth/tickets (Bearer user token, optional target)
    GF-->>CRM: ticket + entryUrl + expiresAt
    CRM-->>U: 302 / open in new window, or iframe src=entryUrl
    U->>GF: Open /m/entry?ticket=...
    GF->>GF: Consume one-time ticket -> establish session
    GF-->>U: Approval detail (target) or todo list, auto-routed by device
    U->>GF: Approve or reject on the page
```

> Reference implementation (Java directory snapshot server sample + JWT signing + trusted exchange + start + approval loop + webhook verification): see `examples/java-demo` in the product repo.

## How Permissions Map

- GFlow uses **role-based access control**: roles decide menu/feature permissions (start, approve, query, etc.). Processes additionally define starter scope and approver rules (by role, department head, or specified members).
- **No roles are needed for department-head / direct-manager approvals**: approver rules resolve from the synced org relations (`departments.leader_external_id` → department head, `users[].manager_external_id` → direct manager) without roles. Synced auto-provisioned accounts get the built-in "Regular user" (`USER`) role by default, which already covers the approval-center basics (start / todo / approve) — ready for both org-based approval types out of the box.
- **Create roles only when needed**: your process uses a "by role" approver node (switch to department head / direct manager instead); you need role-based least-privilege menu/API isolation; or you want to sync your own role model via `role_codes`. In those cases, create the matching GFlow roles in System → Role Management (`code` is yours to pick, e.g. `FINANCE_APPROVER`) and grant the menu/API permissions you need.
- **User-to-role membership can sync automatically with the org snapshot** via `role_codes` in snapshot `users[]` (array of GFlow role codes):
  - Omitted / `null`: keep "Default role for synced accounts" (newly provisioned or zero-role synced accounts get the default role; existing roles are left alone);
  - Non-empty array: authoritative role set for synced auto-provisioned accounts (`generic_` prefix), replaced as a whole (additions and removals both apply);
  - Empty array: clears the synced account's roles; does not fall back to the default role;
  - Unknown/disabled/protected (`SUPER_ADMIN`/`ADMIN`) codes are skipped without granting (fail-closed) and counted as "unmatched roles"; if none resolve, the default role is used;
  - Local accounts matched by phone keep admin-managed roles and are never touched; roles manually assigned to synced accounts in GFlow are overwritten by the next sync.
  - Alternatively maintain roles manually in GFlow or sync them via GFlow admin APIs.
- **Approval actions must be performed by the real approver** (person, not system); use an [API-Key](/en/guide/integration/api-integration#api-key-service-account) service account for unattended system calls (scheduled starts, queries, reconciliation).
- GFlow admin console permissions remain managed by GFlow platform / tenant admins.

## Onboarding Checklist

1. Confirm the GFlow tenant and service URL and get a tenant admin account.
2. Implement the org &amp; user snapshot endpoint (fields above; at minimum departments, users, department heads `leader_external_id` and direct managers `manager_external_id`; `role_codes` is not needed for org-based approvals; see the snapshot server sample in `examples/java-demo`).
3. GFlow admin console → System → Integrations → Generic directory source: enter the snapshot URL and token, keep "Auto-provision unmatched members" enabled and "Default role for synced accounts" = Regular user (**only applies when the snapshot omits `role_codes`**), click "Sync now", and review the run record (bindings / unmatched / failure reason; roles synced / unmatched roles are shown when `role_codes` is provided).
4. (Optional) When a process uses role-based approvers or role-based permission isolation: create the matching GFlow roles in Role Management (`code` identical to snapshot `role_codes`) and configure their permissions.
5. Generate the RSA key pair: keep the private key in your secret store, enter the public key PEM under "SSO JWT Trust".
6. Integrate your backend with `POST /api/v1/auth/exchange/trusted`, plus the optional ticket / iframe entry.
7. Joint verification: exchange token → query todos → start an approval → open the approval page login-free → write back terminal events (Webhook, optional).
8. Go-live checks: HTTPS (if the embedding page is HTTPS, GFlow must be HTTPS too or sit behind your gateway); keep keys and tokens in a secret manager, never in frontend code.

## FAQ

| Question | Answer |
| --- | --- |
| Do users need existing GFlow accounts? | No. Snapshot sync provisions accounts or binds by phone; users never need to know a GFlow password. If neither matched nor auto-provisioning is enabled, the member is counted under "unmatched". |
| What about existing GFlow local accounts? | Matched by phone and bound automatically; local profile, roles, and managers are never modified by sync. |
| What happens when someone leaves? | Absent from the snapshot → disabled (not deleted) on the next sync; approval history is preserved and the account is restored if they reappear. |
| Permissions do not take effect? | Check that the user has a role in GFlow and that the role has the corresponding permissions. |
| Do department-head / direct-manager approvals require roles? | No. Approvers resolve from the synced `leader_external_id` / `manager_external_id`; synced accounts get the default "Regular user" role, which is enough to start and approve. Roles are only needed for "by role" approver nodes or role-based permission isolation. |
| The org system is inside the customer's intranet and GFlow cannot reach the snapshot URL? | With same-intranet private deployment it is reachable directly; for cross-network / SaaS deployments, contact your implementation consultant. |
| Cross-origin issues when embedding pages? | Proxy browser API calls through your backend (BFF); iframe embedding requires both pages to use HTTPS. |
| We want roles to be driven by our system — is that possible? | Yes: provide role codes in snapshot `users[].role_codes` and sync replaces the synced accounts' roles as a whole (create the matching GFlow roles with permissions first; the permission mapping still needs to be designed once). Manual maintenance or GFlow admin APIs remain available. |

## References

- Server-to-server API integration (auth, idempotent start, approval loop, webhooks, Java samples): [External System Integration Guide](/en/guide/integration/api-integration)
- IM work notifications and card login-free approval: [IM Work Notifications & Card Login-Free Approval](/en/guide/features/im-notify); desktop QR / own-system OAuth2 / SSO JWT sign-in: [Login & Single Sign-On](/en/guide/features/login)
- Full field-level guide (`第三方系统集成指南.md`) and runnable samples (`examples/java-demo`): see the product repository
