# IM Work Notifications & Login-Free Approval

<div class="lead">
Stop chasing approvers. To-dos, CCs and reminders are pushed in real time to DingTalk, WeCom and Feishu work notifications — tap the card, land on the approval form without signing in, approve on your phone, and the workflow moves on.
</div>

> **Only configuring one platform?** Jump straight to its section: **[Feishu](#feishu-setup)** · **[DingTalk](#dingtalk-setup)** · **[WeCom](#wecom-setup)**. Each platform section is self-contained (scopes, credential fields, QR callback); afterwards continue with [enter credentials in GFlow](#enter-credentials-in-gflow-all-platforms) (the same for all three). If you don't sign in with your own system, the [generic directory source](#connect-your-own-system-generic-directory-source-optional) and [OAuth2 login](#sign-in-with-your-own-system-oauth2-optional) can be skipped entirely.

## Capability matrix

| | DingTalk | WeCom | Feishu |
| --- | --- | --- | --- |
| Notification form | Work notification (card, whole-card link) | App message (card) | Bot message card |
| Directory sync | ✅ departments + members (incl. mobile) | ✅ departments + members (mobile via reverse lookup) | ✅ departments + members (incl. mobile) |
| In-container login | ✅ silent | ✅ silent (requires an ICP-filed trusted domain) | via ticket link |
| Desktop QR-code login | ✅ (callback must be a domain, not an IP) | ✅ (ICP-filed trusted domain) | ✅ (redirect URLs, IPs fine) |
| Per-tenant credentials | ✅ | ✅ | ✅ |

Only **one IM platform is active at a time** (pick one of three, switch anytime — enabling a new platform automatically disables the current one and keeps its data); the two items under "Your own systems" enable independently. With no channel configured, outbound delivery stays off and in-app notifications are unaffected. DingTalk or Feishu is the quickest start (about 5–8 minutes each, no domain needed); WeCom messaging is just as easy, but its in-card login-free access needs an ICP-filed domain — configure WeCom last if you go that far.

## How it works

```mermaid
flowchart LR
    evt["Approval event<br/>assigned / CC / reminder / rejected"] --> n["In-app notification stored"]
    n -->|targeted per recipient| ch["Fan out to enabled channels<br/>DingTalk / WeCom / Feishu"]
    ch -->|card with one-time ticket link| u["Recipient taps the card"]
    u -->|ticket exchanged for a session| p["Lands on the approval form<br/>mobile app or desktop app by device"]
    p --> act["Approve / reject in place<br/>workflow continues"]
```

- **Targeted to a person**: each notification is delivered individually to the recipient's bound identity (DingTalk userid / WeCom userid / Feishu open_id). Unbound recipients are skipped on that channel; in-app notifications are unaffected.
- **Link safety**: the embedded ticket is bound to the recipient, single-use, valid for 7 days — forwarded links simply don't open.
- **Restrained content**: only the title and the action link go into the IM. Business details (amounts, reasons) stay out by default and can be opted in.
- **Data stays on your servers**: forms, attachments and audit trails never leave your machines. IM is just the doorbell — messages carry only the title and an action link; business details stay inside by default.
- **No IM lock-in**: one configuration model for all three platforms. Switch from DingTalk to Feishu tomorrow and your workflows and documents stay untouched.

## Feishu setup

Only Feishu: finish this section → [enter credentials in GFlow](#enter-credentials-in-gflow-all-platforms) → [directory sync](#directory-sync-and-auto-binding-all-platforms). No domain needed.

1. Sign in at [open.feishu.cn](https://open.feishu.cn), open the developer console → create a custom enterprise app; collect **App ID, App Secret** on the "Credentials & basic info" page.
2. App capabilities → Add capability → add the **bot** (messaging fails with 230006 without it).
3. In "Permission management", search and enable (four of the five contact scopes are required — "Get user basic info" only matters when auto-provisioning is on; Feishu enforces field-level permissions **silently — it returns the response without the field instead of raising an error**, so "sync succeeded" is not the same as "synced correctly"):

| Permission (official name) | Used for | Symptom when missing |
| --- | --- | --- |
| Get basic contact info `contact:contact.base:readonly` | calls the department & member APIs | API fails with 99991672 |
| Get department basic info `contact:department.base:readonly` | department names | names come back empty |
| Get department organization info `contact:department.organize:readonly` | parent department | sync succeeds with 0 departments |
| Get user basic info `contact:user.base:readonly` | member name & avatar (required only with auto-provisioning) | names come back empty; with auto-provisioning on, nobody gets provisioned |
| **Get user phone number `contact:user.phone:readonly`** | returns mobile numbers — without it nobody can auto-bind | everybody "unmatched" |
| Get & send single/group messages `im:message` | bot message cards | messaging fails |

4. On the same page set **Contact permission scope** to **all members** (GFlow walks the tree from the root department and fails on the root when the scope is narrower). App release → Availability → set to **all employees**, then Version management → create a version and apply to publish (self-built apps are approved by your own enterprise admins — usually the creator). **Without publishing, permissions and availability do not apply to employees** (errors 230013 / 40004).
5. **QR-code login callback** (optional): to enable desktop QR login, register the callback address copied from Login Settings under "Security settings → Redirect URLs" (add each one; IPs are fine).

Watch out: 230006 = bot not added; 230013 / 40004 = not published or recipient outside availability; for the rest see [Troubleshooting](#troubleshooting). The delivery package ships a dedicated *Feishu / DingTalk Integration Guide* with the full permission matrix, callback setup and troubleshooting table.

## DingTalk setup

Only DingTalk: finish this section → [enter credentials in GFlow](#enter-credentials-in-gflow-all-platforms) → [directory sync](#directory-sync-and-auto-binding-all-platforms). No domain needed.

1. Sign in to the DingTalk developer console [open-dev.dingtalk.com](https://open-dev.dingtalk.com) → App development → Internal development → Create app.
2. On the "Credentials & basic info" page, collect **AppKey, AppSecret, AgentId**; CorpID sits under "Enterprise info" in the top-right corner (it is not the AppKey).
3. In "Permission management", search and enable:

| Permission (official name) | Used for |
| --- | --- |
| Address book department info read | department sync |
| Address book department member read | member sync |
| Member info read | member details |
| **Employee mobile number** | returns mobile numbers — without it nobody can auto-bind |
| Personal identity info | account binding |

4. Work notifications and in-container login are **enabled by default** for internal enterprise apps — nothing to apply for.
5. **QR-code login callback** (optional): to enable desktop QR login, register the callback **domain** under "Security settings → Login & sharing" — a domain only; IPs cannot be registered.

Watch out: "sent" but nobody received = DingTalk sends asynchronously without validating the recipient; confirm the userid is inside the app's visible range.

## WeCom setup

Only WeCom: finish this section → [enter credentials in GFlow](#enter-credentials-in-gflow-all-platforms) → [directory sync](#directory-sync-and-auto-binding-all-platforms). Messaging needs no domain; in-card login-free access needs an ICP-filed domain — skip it if you have none.

1. Sign in to the WeCom admin console [work.weixin.qq.com](https://work.weixin.qq.com) → App management → Self-built → Create app; collect **AgentId** and the app **Secret** (viewing it sends the value to the WeCom mobile app).
2. My company → Enterprise info → copy the **enterprise ID** (CorpID).
3. Set the app's **visible range to everyone**: directory reads and messaging are both bounded by it — an unopened range is the most common cause of "0 people synced / messages not delivered".
4. Permissions: self-built apps are callable by default, **no per-scope grants needed**; leave gflow's "directory Secret" empty (that Secret mandates a trusted IP and only adds a failure point).
5. Trusted IP: if API calls fail with 60020, add the gflow server's outbound IP to the app's "trusted IP" list (the entry unlocks after a receive-message URL or trusted domain is configured).
6. In-card login-free access (optional): set a trusted domain under "Web authorization & JS-SDK" — the domain must be **ICP-filed** and pass ownership verification (upload the verification file to the domain root); IP addresses and intranet hosts won't work. Skip it if you have no filed domain — messaging is unaffected and links fall back to password login.
7. **QR-code login callback** (optional): to enable desktop QR login, set the callback domain as the app's trusted domain (as above, ICP-filed).

Watch out: 0 people synced / messaging fails with invaliduser = visible range not set to everyone; 60020 = trusted IP missing; 60111 = mobile reverse-lookup found nobody (outside visible range or mobile differs from the WeCom directory); redirect_uri / 50001 on login = the visited domain does not match the trusted domain (no port).

## Enter credentials in GFlow (all platforms)

Sign in to GFlow → **System Management → Integration Configuration** → the "Identity integration" card → the "IM platforms (pick one of three)" group → click **Configure** on an unconfigured platform card (or Edit on a configured one; while another platform is in use both entries read **Switch to this platform** and the card notes "Enabling replaces ××"), fill in per the table below and save.

<img src="/screenshots/im-config.webp" alt="Identity integration page: pick one of three IM platforms" style="max-width:100%;border-radius:6px" />

| gflow field | DingTalk | WeCom | Feishu |
| --- | --- | --- | --- |
| CorpID | enterprise CorpId | enterprise ID | — |
| AppKey | AppKey | — | — |
| AgentID | AgentId | AgentId | — |
| App ID | — | — | App ID |
| AppSecret | AppSecret | app Secret | App Secret |
| Directory Secret | — | **leave empty** | — |
| API base URL | empty (official) | empty (official) | empty (official) |

- Takes effect **immediately**, no restart. Secrets are write-only — leaving them blank keeps the stored value; the remaining switches can stay at their defaults.
- **Pick one of three**: only one IM platform is active at a time. Saving or enabling a new platform while another one is in use asks for a switch confirmation — after confirming, the previous platform is disabled automatically and directory sync and messaging move to the new platform. **A sync starts automatically after the switch** (click "Sync now" on the new platform's card to re-run it): members whose mobile numbers match bind to their existing accounts, and accounts auto-provisioned by the previous platform are taken over by the new one (login names unchanged, department membership follows the new platform) — no need to recreate people. The previous platform's synced departments, accounts and bindings are **kept** untouched; once everyone has synced on the new platform, use "Purge data" on its card — taken-over accounts are never disabled.

**Card states and buttons**:

| Card state | Meaning | Actions on the card |
| --- | --- | --- |
| Not configured (dashed) | no credentials yet | **Configure** (opens the drawer); reads **Switch to this platform** while another platform is active |
| Disabled | configured but not enabled | **Edit** / **Enable** / **Purge data**; **Enable** reads **Switch to this platform** while another platform is active |
| Active (green) | the platform currently in effect | **Sync now** / **Edit** / **Disable** / **Purge data** |

- **Enable / Switch to this platform**: puts the platform to work; a switch asks for confirmation first. If the secret is missing you'll be prompted to fill it first — otherwise sync and notifications won't work.
- **Disable**: stops that platform's directory sync and message delivery; everything already synced (departments, accounts, bindings) is kept.
- **Purge data**: removes user bindings synced from that platform and disables its synced departments and auto-provisioned accounts (historical approvals are untouched; **accounts already taken over by another platform after a switch stay in use and are never disabled** — the result lists how many were kept); a re-sync rebuilds them from the current org chart. Purging is idempotent — once the data is disabled, purging again reports "Nothing to purge: no active synced data for this source (already purged or disabled by sync)"; disabled departments appear greyed out with a "Disabled" tag in the Organization tree.
- **Tenant isolation**: each tenant sees and configures only its own credentials on this page — there is no globally shared default configuration, and tenants cannot see each other's setups.

## Directory sync and auto-binding (all platforms)

On the active platform card (the green "Active" one), click **Sync now**; the summary line on the card shows the time and result of the latest run.

<img src="/screenshots/im-sync.png" alt="Sync entry on the active platform card" style="max-width:100%;border-radius:6px" />

> Re-running a sync resets all counters to zero — sync is idempotent and never duplicates data.

- **Schedule**: a sync starts automatically the first time a configuration is saved and enabled, and after a platform switch; a full sync then runs once a day at 2:00 AM (server time), with automatic retry later in the day if it fails; you can also trigger one anytime with "Sync now". Multi-instance deployments never run it twice.
- Pulls the full org tree and members and **binds automatically by mobile number**; unmatched counts are shown in the sync result.
- Unmatched > 0: fill in the user's mobile number under System Management → Organization → run sync again (idempotent, safe to re-run).
- Leavers are disabled (never deleted — historical documents keep their references); their in-flight approvals are handed over automatically.
- The platform's **direct manager** field is synced into the user's "Direct manager" (`users.manager_id`): Feishu `leader_user_id`, DingTalk `manager_userid`, WeCom `direct_leader` (first entry). Reconciliation only applies to synced auto-provisioned accounts (username prefixed `{platform}_`); local accounts matched by mobile are untouched. An omitted platform field keeps the current value; an empty string, an ID that cannot resolve to a local user, or a self-reference clears it.

### Field permissions decide the sync result

Name and mobile number are **two separate authorizations** on DingTalk/Feishu (DingTalk "Employee mobile number", Feishu `contact:user.phone:readonly`; on Feishu the name comes with `contact:user.base:readonly` — `contact:contact.base:readonly` only yields the ID skeleton). Missing either one means the sync cannot read that field — when an existing configuration is saved, GFlow samples the directory and tells you on the spot what is missing and where to enable it; a first-time setup or a platform switch goes straight to a sync that carries the same hints, instead of leaving you to debug after the nightly sync. On the card summary, "Unmatched N" counts members found in the org but not matched to an account (mobile number not aligned, or the platform returns no name/mobile fields — the post-save preflight tells you which).

After a sync, the card summary may carry a "**N permissions pending**" tag: open it for the missing permissions' names and codes with where to enable them, plus a "**Re-sync**" button — grant them and click it to re-run; when a sync fails, the same spot shows "**View failure reason**". When an existing configuration is edited, the sampling preflight on save uses the same dialog.

### Auto-provision unmatched members

Members present in the org but absent in GFlow get an account automatically during sync when "Auto-provision unmatched members" is on (**enabled by default for new configurations**; existing configurations keep whatever they saved), and the account gets the role chosen in the "**Default role for synced accounts**" dropdown (default: the **"普通用户" (regular user) role, code `USER`** — the account can start and process approvals right away; pick another tenant role or "No role" to turn it off):

| Item | Behavior |
| --- | --- |
| Username | `{platform}_{external ID}` (e.g. `feishu_ou_xxx`); immutable after creation |
| Password | Random and never stored in plaintext: the initial password is downloadable from the card for 30 minutes after provisioning (see below) and signs in on the login page; daily sign-in is still via IM login-free entry (open a card and you're in). After an admin resets the password, the account can also log in with its username **or mobile number** plus the password |
| Profile | Name, avatar, mobile number, department membership (first = primary), and direct manager (when returned by the platform) are maintained by the daily sync |
| Roles | The configured default role is attached at creation (the "普通用户" (`USER`) role by default, changeable or off); previously provisioned accounts that ended up with no role get the default role back on the next sync |
| Leaving | Disabled automatically once absent from the org, with in-flight approvals handed over; restored automatically on return |

Auto-provisioned accounts get a **12-character initial password** (plaintext is never stored): after a sync, the card summary shows "**Initial passwords: N**" (accounts from every sync in the last 30 minutes, so a later re-sync doesn't hide the entry) — click it, read the retention rule and confirm to download a CSV (username, initial password, name, mobile number, department, role, login URL, created at; opens straight in Excel). Initial passwords are kept for 30 minutes from the moment each account is created, then cleared automatically; only this list is cleared — the accounts themselves are unaffected. Hand the file out over a secure channel and ask users to change it at first login. Re-syncing never re-computes or overwrites a password the user has changed. Missed the window: have the user sign in via IM login-free entry or QR scan, or reset the password in Organization.

> Recommended rollout order: align existing accounts' mobile numbers with the IM directory first, then enable auto-provisioning — members whose number matches get "bound" rather than "provisioned", so nobody ends up with two accounts.

Binding management: System Management → Organization → a user's "More → IM bindings" shows the binding status and allows unbinding. An unbound user stops receiving that platform's work notifications; re-running sync or a login-free visit re-binds automatically.

> When editing an auto-provisioned account (username prefixed `{platform}_`) in Organization: the username is read-only, and fields like email are no longer mandatory (synced accounts often have none) — an admin can change departments/roles and save directly. Their initial password is kept for only 30 minutes from account creation and then cleared automatically; day to day they sign in via IM login-free entry, QR scan or mobile number.

<img src="/screenshots/im-bindings.webp" alt="User IM binding management" style="max-width:100%;border-radius:6px" />

The "Generic directory source" card under "Your own systems" connects your own account system — see [below](#connect-your-own-system-generic-directory-source-optional).

Once bound, the next approval event lands in the member's IM:

<img src="/screenshots/im-card-dingtalk-crop.png" alt="Work notification on a phone" />

## Free login: tap and act

| Scenario | Login method |
| --- | --- |
| Tapping a card inside DingTalk | Silent in-container login |
| Tapping a card inside WeCom | Silent OAuth (requires an ICP-filed trusted domain in the WeCom console) |
| Feishu / browsers / everything else | One-time ticket link, works on all three platforms |

<img src="/screenshots/im-landing.webp" alt="Landing on the approval detail without signing in" style="max-width:100%;border-radius:6px" />

After landing, the page follows the device: mobile opens the mobile detail page, desktop opens the desktop app. **Approval actions must happen inside the system** — the card only carries an "Open" button, so every action stays attributable.

## Desktop QR-code login (optional)

Staff who open GFlow in a desktop browser can skip passwords and scan with the IM app on their phone instead:

| Scenario | How it works |
| --- | --- |
| Login page | Click "Sign in with DingTalk / WeCom / Feishu" → the platform shows a QR code → confirm in the mobile app → signed in as yourself |
| Following an approval link | Open the deep link while signed out → scan on the login page → land back on the original form |

The account must already be **bound** (directory sync or mobile-number match) — run [directory sync](#directory-sync-and-auto-binding-all-platforms) first. Auto-provisioned accounts can sign in with their downloaded initial password; scanning is just as easy — no password to remember.

Two steps to enable:

1. **Register the callback address**: the full address for each platform sits on the **System Configuration → Login settings** tab — copy it and register it with the platform: Feishu under "Security settings → Redirect URL", entry by entry (IP addresses work); DingTalk under "Login & sharing" as a callback **domain** (domains only — an IP cannot be registered); WeCom as the app's trusted domain (**ICP-filed**). When the callback address is an IP, the Login settings page shows a banner that DingTalk and WeCom require an ICP-filed domain.
2. **Turn on the switch**: the switch is no longer in the IM integration drawer — it lives on the global **System Configuration → Login settings** tab (platform administrators only), one per platform. A switch never set by hand **follows the default tenant**: whichever platform the default tenant has enabled is on automatically; a manual on / off wins, with "Restore auto" next to it to go back to following. The tag "no tenant has ×× enabled" means no credentials are available yet — the entry won't appear even when on. Switching off hides the entry on the login page. The active platform's card in Integration Settings carries a "QR login" tag too; when off it reads "QR login off" — a platform admin clicks it to jump to Login Settings, everyone else is told to contact the admin.

<img src="/screenshots/im-login-settings.webp" alt="System Configuration → Login settings: one QR switch and callback address per platform" style="max-width:100%;border-radius:6px" />

When several tenants configure the same platform, the login link needs the enterprise identifier (`/gflow/#/login?corpId=<CorpID or App ID>`) to show that tenant's entry. To switch accounts while signed in, sign out first.

## Reliability

- **Delivery visibility**: one delivery record per outbound message — sent / failed / skipped (unbound).
- **Automatic retries**: failed sends retry up to 3 times with a fresh link; in-app notifications and the approval flow are never blocked.
- **Rate limiting**: client-side limits per platform quota, so bulk reminders never trip platform bans.
- **Multi-replica deployments**: background sync and retry jobs run on one leader; config changes propagate across replicas in seconds.

## Troubleshooting

| Symptom | Cause & fix |
| --- | --- |
| Switching platforms (e.g. DingTalk → Feishu) | Click "Switch to this platform" on the target platform's card, enter credentials and save; after confirming, the previous platform is disabled automatically and a sync starts on the new platform at once ("Sync now" re-runs it if needed): accounts auto-provisioned by the previous platform are taken over (login names unchanged) and members with matching mobile numbers bind directly — no need to recreate people. Once everyone has synced, purge the previous platform from its own card; taken-over accounts are never disabled |
| Feishu sync succeeds but 0 departments / empty names | Feishu enforces field-level permissions silently: 0 departments means `contact:department.organize:readonly` is missing, empty names mean `contact:user.base:readonly` is missing — enable them, publish a version and retry |
| Sync succeeds but "unmatched" equals everyone | Mobile-number permission not granted (DingTalk "employee mobile number" / Feishu "user phone number") — the platform returns no numbers |
| The card shows "N permissions pending" after a sync | Field-level permission gaps on the platform (no name / mobile returned, department missing its name or parent): open the tag for the missing permissions' names, codes and where to enable them — grant them (publish a version on Feishu / DingTalk) and click "Re-sync" |
| WeCom syncs 0 people / messages report invaliduser | WeCom app visible range not set to everyone |
| WeCom error 60020 not allow to access from your ip | Trusted IP not configured on the WeCom app (prerequisite: a receive-message URL or trusted domain first) |
| WeCom error 60111 | Mobile-number reverse lookup found nobody: the member is outside the app's visible range, or the number differs from the WeCom directory |
| WeCom login-free access reports redirect_uri / 50001 | The visiting domain doesn't exactly match the "Web authorization & JS-SDK" trusted domain: it must be ICP-filed and identical to the configuration (no port) |
| Feishu error 230006 | Bot capability not added |
| Feishu error 230013 / 40004 | Recipient or department outside the app's availability scope; data scope not opened or app not published |
| DingTalk reports success but nobody received it | DingTalk async sends don't validate recipients — check the userid is inside the app's visible range |
| No "QR-code login" entry on the login page | The platform's switch on System Configuration → Login settings is off (unset switches follow the default tenant: enabled there means on), or no tenant has the platform enabled; when several tenants share a platform, the login link needs the `corpId` parameter |
| Scanning ends with "QR-code login not completed" | The callback address isn't registered on the open platform (Feishu "Redirect URL" / DingTalk callback domain / WeCom trusted domain), or the IM account isn't bound to a user yet — run the directory sync first |
| Clicking "Initial passwords" says the download expired | Plaintext passwords are downloadable for only 30 minutes after provisioning: have the user sign in via IM login-free entry or QR scan, or reset the password in Organization |

## Connect your own system: generic directory source (optional)

Is your org chart not in DingTalk / WeCom / Feishu but in your own system? Use the **generic directory source**: your system exposes one read-only "directory snapshot" endpoint, and gflow pulls it on a schedule (gflow makes outbound calls only; no new inbound endpoints are opened). Departments, members, phone-number auto-binding, nightly sync, offboarding by disable-not-delete — the exact same machinery as the three IM platforms.

**Endpoint contract**: a single GET returning the full JSON snapshot, authenticated with a Bearer token:

```
GET https://your-system.example.com/api/directory-snapshot
Authorization: Bearer <token>

{
  "departments": [
    {
      "external_id": "d1",
      "parent_external_id": "",
      "name": "HQ",
      "sort_order": 1
    },
    {
      "external_id": "d10",
      "parent_external_id": "d1",
      "name": "Engineering",
      "leader_external_id": "u1"
    }
  ],
  "users": [
    {
      "external_id": "u1",
      "name": "Alice",
      "mobile": "13800000001",
      "department_ids": ["d10"],
      "role_codes": ["USER", "FINANCE_APPROVER"]
    },
    {
      "external_id": "u2",
      "name": "Bob",
      "department_ids": ["d10", "d20"],
      "manager_external_id": "u1"
    }
  ]
}
```

| Field | Notes |
| --- | --- |
| `external_id` | Department/user ID in your system; the binding key — must be stable and unique |
| `parent_external_id` | Parent department ID; empty = top level. Any ordering works; a cycle or a missing parent fails the whole run (no partial data) |
| `leader_external_id` | Department head (optional); backfills the gflow department leader via the binding |
| `mobile` | Phone number (optional); present numbers auto-bind matching gflow users, missing ones can be auto-provisioned |
| `department_ids` | Departments the member belongs to (multiple allowed); **the first is the primary position**; empty = directly under the company root |
| `manager_external_id` | Direct manager's user `external_id` (optional). Omitted/`null` leaves the current direct manager untouched; an empty string explicitly clears it; a non-empty value resolves through the binding and fills `users.manager_id` (unresolvable, self-reference, or cross-tenant clears it). Applies only to synced auto-provisioned accounts; local accounts matched by mobile are untouched |
| `role_codes` | Role code list (optional). Omitted/`null` keeps the legacy behavior (zero-role synced accounts get the default role); an empty array clears the synced account's roles; a non-empty list is authoritative and replaces the roles as a whole. Codes match enabled tenant roles by `roles.code` exactly; unknown/disabled/protected (`SUPER_ADMIN`/`ADMIN`) codes are skipped without granting and counted as warnings; if none resolve, the default role is used. Applies only to synced auto-provisioned accounts; local accounts matched by mobile are never touched |

**Role sync rules (optional)**: department-head / direct-manager approvals need no roles and no `role_codes` (once `leader_external_id` / `manager_external_id` are synced, just pick "Department head / Direct manager" in the process node); synced auto-provisioned accounts get the built-in "Regular user" role by default (start / todo / approve basics included). Only when a process uses a "by role" approver node or you need role-based permission isolation, create the matching roles in gflow's Role Management first (`code` identical to the snapshot, case-sensitive, trimmed and deduplicated) and configure their permissions there — the snapshot only syncs membership (user↔role), it never creates roles or changes role permissions. When `role_codes` is explicitly present, it is authoritative and replaces the synced account's (`generic_`-prefixed) roles as a whole; roles assigned manually to such accounts in gflow are overwritten on the next sync. When omitted/`null`, the "Default role for synced accounts" applies as before; unmatched codes are counted as "unmatched roles" and logged. A snapshot token holder can assign any non-protected tenant role to synced accounts (equivalent to a tenant admin) — keep the token safe.

On the "Generic directory source" card under "Your own systems", click Configure and enter the snapshot URL and access token; everything else matches the platform syncs — auto-provisioning and the default role for synced accounts are supported here too (default USER so a provisioned account can start approvals right away; "No role" turns it off; **the default role only applies when the snapshot does not return `role_codes` or none of its codes resolve**; snapshot cap 16MB — oversized or failing responses fail the whole run and skip disabling, so existing users are never hurt by a glitch).

Bindings created by this sync are immediately usable by **JWT mutual trust** login (next section) — no manual binding import needed. The generic directory source and an IM platform can be **enabled at the same time**: people merge into one account by mobile number while the two department trees stay independent — "your own system owns the org, IM owns the messaging" is a common setup, and this source does not take part in the pick-one-of-three. For the full onboarding steps, role sync semantics, and FAQ, see [Own User System Integration](/en/guide/integration/own-user-system).

## Sign in with your own system (OAuth2, optional)

Employees can sign in to GFlow with the accounts of your own system (HR, OA, unified identity, …) provided it can act as an OAuth2 server using the standard **authorization-code flow**: on the login page they click "Sign in with ××", sign in and authorize in your system, and GFlow exchanges the code for a token, reads the user info and signs them in.

Configure it under **System Configuration → Login settings → "Your own system (OAuth2)"**:

| Item | Notes |
| --- | --- |
| Login-page button name | e.g. "OA" — the login page shows "Sign in with OA" |
| Authorization / token / user-info URL | the three OAuth2 endpoints of your system |
| Client ID / Client Secret | client credentials your system issues to GFlow; the Secret is write-only |
| Scope | whatever your system requires; leave empty if unchecked |
| User identifier field | the field in the user info that corresponds to the generic directory source's `external_id`; default `sub`, supports `a.b` for nested values |
| Mobile number field | read only when auto-bind is on: the name of the field carrying the mobile number in the user info |
| Token endpoint auth | client secret in the form body (default) or HTTP Basic header — whatever your system expects |
| Auto-bind by mobile number | when on, an account that is not synced yet but uniquely matches a mobile number in GFlow binds automatically |

Register the **callback address** shown on the page with your system as an allowed redirect. Accounts are matched by the `external_id` synced through the [generic directory source](#connect-your-own-system-generic-directory-source-optional) — sync first and the identifier matches on its own; without a sync, turn on auto-bind by mobile number; if neither matches, the login page reports "your ×× account has not been synced to GFlow yet, contact your administrator" — run a sync and try again.

## Issue logins from your own system (optional)

Beyond IM login-free access, your own systems can use **JWT mutual trust**: sign a short-lived JWT with an RS256 private key (sub = user ID, aud = gflow, TTL ≤ 5 minutes), and gflow verifies it with the public key entered on the "SSO JWT Trust" card. The endpoint is `POST /api/v1/auth/exchange/trusted`, request body `{"external_jwt": "<your signed JWT>"}`.

Binding precedence: an explicit `user_bindings` row (provider = `jwt-trust`) wins; without one, gflow falls back to the binding created by the generic directory source sync — combined with the previous section, a customer system only needs the snapshot endpoint plus the public key, and org chart, account bindings and login all come together automatically.

For unattended service-to-service integration, use an **API-Key** (a `gk_`-prefixed service credential: exchange it for a token, scoped by a dedicated limited role) — see the [Integration Guide](/en/guide/integration/api-integration).

**Webhook outbound push** for terminal approval events and other events (event subscription, HMAC signature verification, idempotent deduplication by EventId) is covered in the same [Integration Guide](/en/guide/integration/api-integration).
