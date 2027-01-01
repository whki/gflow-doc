# IM Work Notifications & Card Login-Free Approval

<div class="lead">
Stop chasing approvers. To-dos, CCs and reminders are pushed in real time to DingTalk, WeCom and Feishu work notifications — tap the card, land on the approval form without signing in, approve on your phone, and the workflow moves on.
</div>

> **Only configuring one platform?** Jump straight to its section: **[Feishu](#feishu-setup)** · **[DingTalk](#dingtalk-setup)** · **[WeCom](#wecom-setup)**. Each platform section covers scopes and credential fields; afterwards continue with [enter credentials in GFlow](#enter-credentials-in-gflow-all-platforms) (the same for all three). For desktop sign-in methods (QR login, own-system OAuth2, SSO JWT), see [Login & Single Sign-On](/en/guide/features/login); if you don't sign in with your own system you can skip them entirely.

## Capability matrix

| | DingTalk | WeCom | Feishu |
| --- | --- | --- | --- |
| Notification form | Work notification (card, whole-card link) | App message (card) | Bot message card |
| Directory sync | ✅ departments + members (incl. mobile) | ✅ departments + members (mobile via reverse lookup) | ✅ departments + members (incl. mobile) |
| In-container login | ✅ silent | ✅ silent (requires an ICP-filed trusted domain) | via ticket link |
| Per-tenant credentials | ✅ | ✅ | ✅ |

Only **one IM platform is active at a time** (pick one of three, switch anytime — enabling a new platform automatically disables the current one and keeps its data); the two items under "Your own systems" enable independently. With no channel configured, outbound delivery stays off and in-app notifications are unaffected. DingTalk or Feishu is the quickest start (about 5–8 minutes each, no domain needed); WeCom messaging is just as easy, but its in-card login-free access needs an ICP-filed domain — configure WeCom last if you go that far. The same platform credentials also power desktop QR-code login — see [Login & Single Sign-On](/en/guide/features/login).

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
3. In "Permission management", search and enable (four of the five contact scopes are required — "Get user basic info" only matters when auto-provisioning is on):

| Permission (official name) | Used for | Symptom when missing |
| --- | --- | --- |
| Get basic contact info `contact:contact.base:readonly` | calls the department & member APIs | API fails with 99991672 |
| Get department basic info `contact:department.base:readonly` | department names | names come back empty |
| Get department organization info `contact:department.organize:readonly` | parent department | sync succeeds with 0 departments |
| Get user basic info `contact:user.base:readonly` | member name & avatar (required only with auto-provisioning) | names come back empty; with auto-provisioning on, nobody gets provisioned |
| **Get user phone number `contact:user.phone:readonly`** | returns mobile numbers — without it nobody can auto-bind | everybody "unmatched" |
| Get & send single/group messages `im:message` | bot message cards | messaging fails |

4. On the same page set **Contact permission scope** to **all members** (GFlow walks the tree from the root department and fails on the root when the scope is narrower). App release → Availability → set to **all employees**, then Version management → create a version and apply to publish (self-built apps are approved by your own enterprise admins — usually the creator). **Without publishing, permissions and availability do not apply to employees** (errors 230013 / 40004).

> For desktop QR-code login, register the callback address copied from Login Settings under Feishu's "Security settings → Redirect URLs" (add each one; IPs are fine) — see [Login & Single Sign-On](/en/guide/features/login#desktop-qr-code-login-optional).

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

> For desktop QR-code login, register the callback **domain** under DingTalk's "Security settings → Login & sharing" — a domain only; IPs cannot be registered — see [Login & Single Sign-On](/en/guide/features/login#desktop-qr-code-login-optional).

Watch out: "sent" but nobody received = DingTalk sends asynchronously without validating the recipient; confirm the userid is inside the app's visible range.

## WeCom setup

Only WeCom: finish this section → [enter credentials in GFlow](#enter-credentials-in-gflow-all-platforms) → [directory sync](#directory-sync-and-auto-binding-all-platforms). Messaging needs no domain; in-card login-free access needs an ICP-filed domain — skip it if you have none.

1. Sign in to the WeCom admin console [work.weixin.qq.com](https://work.weixin.qq.com) → App management → Self-built → Create app; collect **AgentId** and the app **Secret** (viewing it sends the value to the WeCom mobile app).
2. My company → Enterprise info → copy the **enterprise ID** (CorpID).
3. Set the app's **visible range to everyone**: directory reads and messaging are both bounded by it — an unopened range is the most common cause of "0 people synced / messages not delivered".
4. Permissions: self-built apps are callable by default, **no per-scope grants needed**; leave gflow's "directory Secret" empty (that Secret mandates a trusted IP and only adds a failure point).
5. Trusted IP: if API calls fail with 60020, add the gflow server's outbound IP to the app's "trusted IP" list (the entry unlocks after a receive-message URL or trusted domain is configured).
6. In-card login-free access (optional): set a trusted domain under "Web authorization & JS-SDK" — the domain must be **ICP-filed** and pass ownership verification (upload the verification file to the domain root); IP addresses and intranet hosts won't work. Skip it if you have no filed domain — messaging is unaffected and links fall back to password login.

> For desktop QR-code login, set the callback domain as the app's trusted domain (as above, ICP-filed) — see [Login & Single Sign-On](/en/guide/features/login#desktop-qr-code-login-optional).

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
- **Pick one of three**: only one IM platform is active at a time. Saving or enabling a new platform while another one is in use asks for a switch confirmation — after confirming, the previous platform is disabled automatically and sync and messaging move to the new platform.
- **After a switch**: a sync starts automatically (click "Sync now" on the new platform's card to re-run it) — members whose mobile numbers match bind to their existing accounts; accounts auto-provisioned by the previous platform are taken over by the new one (login names unchanged, department membership follows the new platform).
- **Previous platform's data**: its synced departments, accounts and bindings are kept untouched; once everyone has synced on the new platform, use "Purge data" on its card — taken-over accounts are never disabled.
- **Sign-in methods**: QR login, own-system OAuth2 and similar are configured under **System Configuration → Login settings** — see [Login & Single Sign-On](/en/guide/features/login).

**Card states and buttons**:

| Card state | Meaning | Actions on the card |
| --- | --- | --- |
| Not configured (dashed) | no credentials yet | **Configure** (opens the drawer); reads **Switch to this platform** while another platform is active |
| Disabled | configured but not enabled | **Edit** / **Enable** / **Purge data**; **Enable** reads **Switch to this platform** while another platform is active |
| Active (green) | the platform currently in effect | **Sync now** / **Edit** / **Disable** / **Purge data** |

- **Enable / Switch to this platform**: puts the platform to work; a switch asks for confirmation first. If the secret is missing you'll be prompted to fill it first — otherwise sync and notifications won't work.
- **Disable**: stops that platform's directory sync and message delivery; everything already synced (departments, accounts, bindings) is kept.
- **Purge data**: removes user bindings synced from that platform and disables its synced departments and auto-provisioned accounts; a re-sync rebuilds them from the current org chart; historical approvals are untouched.
- **Taken-over accounts stay**: accounts already taken over by another platform after a switch stay in use — purging never disables them (the result lists how many were kept).
- **Idempotent**: once the data is disabled, purging again reports "Nothing to purge: no active synced data for this source"; disabled departments appear greyed out with a "Disabled" tag in the Organization tree.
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

Name and mobile number are **two separate authorizations** on DingTalk/Feishu:

- DingTalk: mobile needs "Employee mobile number". Feishu: mobile needs `contact:user.phone:readonly`, name needs `contact:user.base:readonly` (`contact:contact.base:readonly` only yields the ID skeleton).
- Missing either one means the sync cannot read that field: saving an existing configuration samples the directory and tells you on the spot what is missing and where to enable it; a first-time setup or a platform switch goes straight to a sync that carries the same hints.
- On the card summary, "Unmatched N" counts members found in the org but not matched to an account (mobile number not aligned, or the platform returns no name/mobile fields).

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

Auto-provisioned accounts get a **12-character initial password** (only the hash is stored):

- **Entry**: after a sync, the card summary shows "**Initial passwords: N**" — accounts from every sync in the last 30 minutes, so a later re-sync doesn't hide the entry; click it, read the notice and confirm to download a CSV (username, initial password, name, mobile number, department, role, login URL, created at; opens straight in Excel).
- **Kept for 30 minutes**: counted from the moment each account is created, then cleared automatically; only this list is cleared — the accounts themselves are unaffected.
- **Security**: the file is plaintext — hand it out over a secure channel and ask users to change the password at first login; re-syncing never overwrites a password the user has changed.
- **Missed the window**: have the user sign in via IM login-free entry or QR scan, or reset the password in Organization.

> Recommended rollout order: align existing accounts' mobile numbers with the IM directory first, then enable auto-provisioning — members whose number matches get "bound" rather than "provisioned", so nobody ends up with two accounts.

Binding management: System Management → Organization → a user's "More → IM bindings" shows the binding status and allows unbinding. An unbound user stops receiving that platform's work notifications; re-running sync or a login-free visit re-binds automatically.

> When editing an auto-provisioned account (username prefixed `{platform}_`) in Organization: the username is read-only, and fields like email are no longer mandatory (synced accounts often have none) — an admin can change departments/roles and save directly. Their initial password is kept for only 30 minutes from account creation and then cleared automatically; day to day they sign in via IM login-free entry, QR scan or mobile number.

<img src="/screenshots/im-bindings.webp" alt="User IM binding management" style="max-width:100%;border-radius:6px" />

The "Generic directory source" card under "Your own systems" connects your own account system — for the org snapshot contract, role sync and onboarding steps, see [Own User System Integration](/en/guide/integration/own-user-system).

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

## Reliability

- **Delivery visibility**: one delivery record per outbound message — sent / failed / skipped (unbound).
- **Automatic retries**: failed sends retry up to 3 times with a fresh link; in-app notifications and the approval flow are never blocked.
- **Rate limiting**: client-side limits per platform quota, so bulk reminders never trip platform bans.
- **Multi-replica deployments**: background sync and retry jobs run on one leader; config changes propagate across replicas in seconds.

## Troubleshooting

| Symptom | Cause & fix |
| --- | --- |
| Switching platforms (e.g. DingTalk → Feishu) | Click "Switch to this platform" on the target platform's card, enter credentials and save; after confirming, the previous platform is disabled automatically and a sync starts on the new platform at once ("Sync now" re-runs it if needed): accounts auto-provisioned by the previous platform are taken over (login names unchanged) and members with matching mobile numbers bind directly — no need to recreate people. Once everyone has synced, purge the previous platform from its own card; taken-over accounts are never disabled |
| Feishu sync succeeds but 0 departments / empty names | 0 departments means `contact:department.organize:readonly` is missing, empty names mean `contact:user.base:readonly` is missing — enable them, publish a version and retry |
| Sync succeeds but "unmatched" equals everyone | Mobile-number permission not granted (DingTalk "employee mobile number" / Feishu "user phone number") — the platform returns no numbers |
| The card shows "N permissions pending" after a sync | Field-level permission gaps on the platform (no name / mobile returned, department missing its name or parent): open the tag for the missing permissions' names, codes and where to enable them — grant them (publish a version on Feishu / DingTalk) and click "Re-sync" |
| WeCom syncs 0 people / messages report invaliduser | WeCom app visible range not set to everyone |
| WeCom error 60020 not allow to access from your ip | Trusted IP not configured on the WeCom app (prerequisite: a receive-message URL or trusted domain first) |
| WeCom error 60111 | Mobile-number reverse lookup found nobody: the member is outside the app's visible range, or the number differs from the WeCom directory |
| WeCom login-free access reports redirect_uri / 50001 | The visiting domain doesn't exactly match the "Web authorization & JS-SDK" trusted domain: it must be ICP-filed and identical to the configuration (no port) |
| Feishu error 230006 | Bot capability not added |
| Feishu error 230013 / 40004 | Recipient or department outside the app's availability scope; data scope not opened or app not published |
| DingTalk reports success but nobody received it | DingTalk async sends don't validate recipients — check the userid is inside the app's visible range |
| Clicking "Initial passwords" says the download expired | Plaintext passwords are downloadable for only 30 minutes after provisioning: have the user sign in via IM login-free entry or QR scan, or reset the password in Organization |

## Related

- Sign-in methods (desktop QR code, own-system OAuth2, SSO JWT mutual trust): [Login & Single Sign-On](/en/guide/features/login)
- Connecting your own org directory (snapshot, role sync, account binding): [Own User System Integration](/en/guide/integration/own-user-system)
- Server-to-server API integration (API-Key, Webhook): [External System Integration](/en/guide/integration/api-integration)
