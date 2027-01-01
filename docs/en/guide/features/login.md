# Login & Single Sign-On

<div class="lead">
How staff sign in to GFlow: password, mobile number, desktop QR code, or their own system account. This page collects every sign-in method and the switches under **System Configuration → Login settings**; for IM notifications and card login-free approval see [IM Work Notifications & Card Login-Free Approval](/en/guide/features/im-notify).
</div>

## Sign-in methods at a glance

| Method | When it fits | Where to configure |
| --- | --- | --- |
| Password / mobile number + password | Everyday sign-in for local accounts; auto-provisioned accounts use their downloaded initial password or a password reset by an admin | System Management → Organization |
| IM card login-free | Tap an IM work-notification card and land straight on the approval form without signing in | System Management → Integration Settings → IM platform (see [IM Work Notifications & Card Login-Free Approval](/en/guide/features/im-notify)) |
| Desktop QR-code login | Open GFlow in a desktop browser and scan with DingTalk / WeCom / Feishu | System Configuration → Login settings (this page) |
| Own-system OAuth2 login | Sign in with an OA / HR / unified identity account | System Configuration → Login settings → Your own system (OAuth2) (this page) |
| SSO JWT mutual trust | Exchange a short-lived JWT from your own system for a GFlow session, or embed approval pages | System Management → Integration Settings → SSO JWT Trust (this page) |

> QR login, OAuth2 login and SSO JWT trust all require a bound account: finish [enter credentials in GFlow](/en/guide/features/im-notify#enter-credentials-in-gflow-all-platforms) and [directory sync and auto-binding](/en/guide/features/im-notify#directory-sync-and-auto-binding-all-platforms) for an IM platform first, or connect a [generic directory source](/en/guide/integration/own-user-system).

## Desktop QR-code login (optional)

Staff who open GFlow in a desktop browser can skip passwords and scan with the IM app on their phone instead:

| Scenario | How it works |
| --- | --- |
| Login page | Click "Sign in with DingTalk / WeCom / Feishu" → the platform shows a QR code → confirm in the mobile app → signed in as yourself |
| Following an approval link | Open the deep link while signed out → scan on the login page → land back on the original form |

The account must already be **bound** (directory sync or mobile-number match) — run [directory sync](/en/guide/features/im-notify#directory-sync-and-auto-binding-all-platforms) first. Auto-provisioned accounts can sign in with their downloaded initial password; scanning is just as easy — no password to remember.

### Step 1: register the callback address

The full address for each platform sits on the **System Configuration → Login settings** page — copy it and register it with the platform:

| Platform | Where to register | Requirement |
| --- | --- | --- |
| Feishu | Security settings → Redirect URL | add each one; IPs work |
| DingTalk | Security settings → Login & sharing | domains only, IPs cannot be registered |
| WeCom | Web authorization & JS-SDK → trusted domain | must be ICP-filed |

When the callback address is an IP, the Login settings page shows a banner that DingTalk and WeCom require an ICP-filed domain. The platform chapters above also point to the same registration step.

### Step 2: turn on the switch

- **Where**: the global **System Configuration → Login settings** page (platform administrators only), one switch per platform; switching it off hides the entry on the login page.
- **Default rule**: a switch never set by hand **follows the default tenant** — whichever platform the default tenant has enabled is on automatically; a manual on / off wins, with "Restore auto" next to it to go back to following.
- **Gray tag**: "no tenant has ×× enabled" means no credentials are available yet — the entry won't appear even when on.
- **On the card**: the active platform's card in Integration Settings carries a "QR login" tag; when off it reads "QR login off" — a platform admin clicks it to jump to Login Settings, everyone else is told to contact the admin.

<img src="/screenshots/im-login-settings.webp" alt="System Configuration → Login settings: one QR switch and callback address per platform" style="max-width:100%;border-radius:6px" />

When several tenants configure the same platform, the login link needs the enterprise identifier (`/gflow/#/login?corpId=<CorpID or App ID>`) to show that tenant's entry. To switch accounts while signed in, sign out first.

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

Register the **callback address** shown on the page with your system as an allowed redirect. Accounts are matched by the `external_id` synced through the [generic directory source](/en/guide/integration/own-user-system) — sync first and the identifier matches on its own; without a sync, turn on auto-bind by mobile number; if neither matches, the login page reports "your ×× account has not been synced to GFlow yet, contact your administrator" — run a sync and try again.

## Issue logins from your own system (optional)

Beyond IM login-free access, your own systems can use **JWT mutual trust**: sign a short-lived JWT with an RS256 private key (sub = user ID, aud = gflow, TTL ≤ 5 minutes), and gflow verifies it with the public key entered on the "SSO JWT Trust" card. The endpoint is `POST /api/v1/auth/exchange/trusted`, request body `{"external_jwt": "<your signed JWT>"}`.

Binding precedence: an explicit `user_bindings` row (provider = `jwt-trust`) wins; without one, gflow falls back to the binding created by the generic directory source sync — combined with the previous section, a customer system only needs the snapshot endpoint plus the public key, and org chart, account bindings and login all come together automatically. For the full token exchange flow and login-free tickets, see [Own User System Integration](/en/guide/integration/own-user-system).

For unattended service-to-service integration, use an **API-Key** (a `gk_`-prefixed service credential: exchange it for a token, scoped by a dedicated limited role) — see the [Integration Guide](/en/guide/integration/api-integration).

**Webhook outbound push** for terminal approval events and other events (event subscription, HMAC signature verification, idempotent deduplication by EventId) is covered in the same [Integration Guide](/en/guide/integration/api-integration).

## Troubleshooting

| Symptom | Cause & fix |
| --- | --- |
| No "QR-code login" entry on the login page | The platform's switch on System Configuration → Login settings is off (unset switches follow the default tenant: enabled there means on), or no tenant has the platform enabled; when several tenants share a platform, the login link needs the `corpId` parameter |
| Scanning ends with "QR-code login not completed" | The callback address isn't registered on the open platform (Feishu "Redirect URL" / DingTalk callback domain / WeCom trusted domain), or the IM account isn't bound to a user yet — run the directory sync first |
| Own-system OAuth2 login reports "your ×× account has not been synced to GFlow yet, contact your administrator" | The account has not been synced through the generic directory source yet: run a sync; if you are not syncing, turn on "Auto-bind by mobile number" |
