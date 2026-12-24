# External Forms

<div class="lead">
The form is not drawn in gflow — it points to a page that already exists in your own system: at initiation it is embedded in an iframe for filling in, and the data comes back over a postMessage protocol as process variables; at approval it is shown as a read-only data table. The engine only manages the process and never takes over your forms.
</div>

## When to Use It

| Scenario | Why an external form |
| --- | --- |
| Forms in an existing business system (ERP/CRM/OA) need an approval step | The form stays maintained in the original system; gflow only attaches the process — no duplicate development |
| Complex form interactions (relying on the original system's APIs, components, cascading data) | Write the external page however you like; gflow is unaware of its internals |
| The form must reuse the original system's login state, permissions, and data validation | Inside the iframe it is same-origin with the original system, so all existing capabilities work |
| Cross-system data flow-back | After submission the data enters the process variables and can drive conditional branches and automation nodes |

Not a fit for a brand-new, simple approval form — dragging one out in the [Form Designer](/en/guide/features/form-engine) is faster and gives you field permissions, formulas, approval display, and the other built-in capabilities.

## How It Works

```mermaid
flowchart TB
    subgraph drawer["gflow initiation drawer"]
        renderer["FormRenderer"]
        iframe["iframe: external form page (any stack)<br/>receives init → fill in → postMessage back"]
        bridge["useExternalFormBridge (origin check)"]
        renderer --- iframe
        bridge -.validates incoming messages.-> iframe
    end
    iframe -- "Submit: returned data becomes process variables (msg.*)" --> engine["Process instance starts<br/>branches / approvals / automation consume msg.*"]
```

- **Initiator's view**: the iframe loads the external page and gflow sends it `gflow:form-init` to initialize the context; after the user fills it in, the page returns the data and the validation result via `postMessage`.
- **Submit**: the returned data is written to the instance as process variables as a whole (field names are variable names; a conditional branch consumes them with expressions like `msg.amount`).
- **Approver's view**: the external form is **always read-only** — the external page has no display/edit protocol, so gflow renders a read-only data table from the submitted variables so approvers can see them; field permissions are not supported. The row labels of that table are rendered from the [field display names](#field-display-names-three-sources), so approvers see Chinese field names rather than variable names.

## Integration Steps

### Step 1: Create an external form template under "Form Templates"

System → Form Templates → Add form:

- **Form type**: choose "External form"
- **PC URL**: the address of your form page (required; must start with `http(s)://`, or with `/` for a same-site path)
- **Field display names** (optional): a mapping from variable names to labels (e.g. `amount → Reimbursement amount`); the data table in the approval details renders its row labels from it. The external page can also declare fields itself when it returns data (see step 3); the template configuration serves as the fallback
- Note the form code — the process will reference it

> Page not written yet? Deploy the minimal example from step 3 as a placeholder — changing the template URL takes effect immediately on published processes, so you can swap in the real address at any time.

### Step 2: Attach the template in the Process Designer

Process design → switch to "**Form Template**" in step 2 → pick the external form you just created → finish the design → publish.

The process DSL stores only a reference (`formKey`), never an inlined URL:

```json
{
  "ruleChain": {
    "additionalInfo": {
      "formType": "external",
      "formKey": "my_external_form",
      "formUrl": null
    }
  }
}
```

> Templates are maintained centrally on the "Form Templates" page: changing the URL takes effect **immediately** on published processes (resolved in real time at initiation); a template referenced by an active process cannot be deleted.

### Step 3: Implement the external form page (postMessage protocol)

The protocol has exactly 4 messages, all prefixed `gflow:form-`:

| Direction | Message | Payload | Notes |
| --- | --- | --- | --- |
| Page → gflow | `gflow:form-ready` | none | Reported by the page once it has loaded; the host immediately re-sends init on receipt. The page does not know the host origin yet, so `targetOrigin: '*'` is safe here (the message carries no data, and the host still validates the page's origin) |
| gflow → page | `gflow:form-init` | `{ processKey, processName }` | Sent when the iframe finishes loading; tailor the display by processKey if you like; also re-sent when `ready` is received; re-sent again on in-page navigation/reload |
| Page → gflow | `gflow:form-data` | `{ data: {...}, fields?: [{key, label}] }` | Reported after the user fills in the form; **may be reported multiple times (last one wins)** — the last report is what a submit uses. `fields` is an optional declaration of field display names; it is stored with the data in the instance, and the data table in the approval details renders row labels from `label` (reporting it is recommended — the integrator knows best what the fields are called) |
| Page → gflow | `gflow:form-validate` | `{ valid: boolean }` | Once `valid: false` has been reported, the submit action is blocked; if it was never reported, nothing is blocked |

`ready` is an optional handshake: static pages can skip it (the host already sends init when the iframe loads); **single-page apps (Vue/React, etc.) should report it** — asynchronous mounting may miss the one-time init sent at load.

Minimal working implementation (plain HTML/JS; any framework works the same way):

```html
<!DOCTYPE html>
<html>
<body>
  <form onsubmit="return false">
    <label>Amount <input id="amount"></label>
    <label>Reason <input id="reason"></label>
  </form>
  <button onclick="report()">Submit this page's data</button>

  <script>
    var hostOrigin = null
    // 0) Report ready as soon as the page is up (optional handshake; recommended for SPAs):
    //    the host re-sends init immediately on receipt
    window.parent.postMessage({ type: 'gflow:form-ready' }, '*')
    // 1) On gflow's init message: remember the host origin, tailor the display by processKey
    window.addEventListener('message', function (event) {
      if (!event.data || event.data.type !== 'gflow:form-init') return
      hostOrigin = event.origin
      console.log('gflow process: ', event.data.processName)
    })

    // 2) Report the form data: the keys of data are the process variable names
    //    (a conditional branch consumes msg.amount). fields declares display names
    //    for the approval details; targetOrigin must be the host origin — never '*'
    function report() {
      if (!hostOrigin) return
      window.parent.postMessage({
        type: 'gflow:form-data',
        data: {
          amount: Number(document.getElementById('amount').value),
          reason: document.getElementById('reason').value
        },
        fields: [
          { key: 'amount', label: 'Amount' },
          { key: 'reason', label: 'Reason' }
        ]
      }, hostOrigin)
      window.parent.postMessage({ type: 'gflow:form-validate', valid: true }, hostOrigin)
    }
  </script>
</body>
</html>
```

Reporting **as the user types** (call `report` on the `input` event) gives the best experience and avoids the user forgetting to click the in-page button.

### Step 4: Initiate and Approve

- The initiator opens the process on the start page → your external page renders in the drawer → fills it in → clicks "Submit" at the bottom of the drawer.
- Submit validation rules: `valid: false` was reported → blocked with a prompt; no data was ever reported (`form-data` empty) → blocked with a prompt; data reported but no validation result → allowed through.
- "Save draft" likewise requires data to have been reported: external page data is not saved with a draft and drafts have no fill-in-later channel, so an empty-data draft would show no form content at all on the approval side — it is therefore blocked at the save-draft entry, and the server applies the same validation as a fallback when a draft is submitted (submit-draft).
- The approver sees a **read-only data table** in the to-do details, whose row labels prefer the field display names you reported.

#### Field display names: three sources

The row labels of the data table in the approval details are merged key by key in the following order (the first hit applies, a later one overrides an earlier one):

1. **Instance snapshot**: the `fields` reported with `gflow:form-data` at initiation, stored in the reserved process-variable key `__formFields` — the real field set at the moment of initiation, highest priority;
2. **Form template**: the "Field display names" configured on the external form template under "Form Templates" (stored in the template's `schemaJSON`);
3. **Inlined in the DSL**: for processes deployed through the API, the mapping declared in `ruleChain.additionalInfo.formFields`.

The fourth-level fallback is the variable name itself. `__formFields` is a host-reserved key and never appears in the data table, summaries, or notification text.

## Interaction Timeline

What the gflow host (initiation drawer) and your form page each do, aligned on a timeline:

```mermaid
sequenceDiagram
    autonumber
    participant P as Your form page in the iframe
    participant H as gflow host, the initiation drawer
    H->>P: Drawer opens, iframe src = form URL
    P->>P: Page finishes loading, registers the message listener
    P->>H: gflow:form-ready (optional handshake, recommended for SPAs)
    Note over H: Origin check passes → about to re-send init
    H->>P: gflow:form-init { processKey, processName }
    Note over H,P: init is sent with the form URL origin as targetOrigin, the page remembers event.origin (host origin)
    P->>H: gflow:form-data { data } (report once on connect, may repeat, last one wins)
    P->>H: gflow:form-validate { valid }
    Note over H: Origin check - only messages from the same origin as the form URL are accepted
    P->>H: User fills in, input is debounced and reported (form-data / form-validate repeated)
    H->>H: User clicks Submit - valid was ever false → blocked with a prompt, data empty → blocked with a prompt, otherwise the instance starts with the last data as process variables
    Note over H: On success the drawer closes and process variables = the key/values of data
```

Checklist for the integrating side (follow it to integrate):

1. **Register the listener**: call `window.addEventListener('message', handler)` as soon as the page loads; respond only to `type === 'gflow:form-init'` and ignore everything else.
2. **Report ready (optional handshake)**: `window.parent.postMessage({ type: 'gflow:form-ready' }, '*')` once the page is ready; the host immediately re-sends init. It carries no data, so `'*'` is safe; static pages may skip it, **SPAs are strongly advised to send it**.
3. **Capture the host origin**: record the host address from the init event's `event.origin` and use it as `targetOrigin` for everything you send back — **never `'*'`**.
4. **Report while typing**: on the `input` event, debounce for 300ms and report `gflow:form-data`; report initial values once when the connection is established (init received). The host's submit always takes the last report.
5. **Report field display names**: include `fields: [{key, label}]` in the `form-data` payload, declaring a label for each variable — the data table in the approval details renders from it, and undeclared fields fall back to the variable name. Precedence is described [below](#field-display-names-three-sources).
6. **Report validation**: send `gflow:form-validate` each time you report data; `valid: false` blocks the host's submit (the prompt is on the host side; render the specific field errors in your own page).
7. **Re-connect after in-page navigation**: navigating or reloading inside the iframe triggers load again and the host **re-sends init** — the new page must register its listener again (route changes inside a single-page app are not affected).
8. **Fallback when not embedded**: if no init arrives for a while (the page was opened directly), show "Please open this page from the gflow initiation drawer" and disable the related logic.

A complete, runnable reference implementation is in the gflow repository at `docs/demo/external_form_demo.html` (the live demo environment serves that same file at
[/gflow/demo/external-form.html](http://8.134.32.225:8081/gflow/demo/external-form.html);
together with the `demo_external_form` process imported from `docs/demo/external_form_request.json` you can try the whole chain directly).

## Security Rules

- **Origin is validated in both directions**: gflow only accepts postMessages from the **same origin as the form URL**; your page must also set `targetOrigin` to the host origin (i.e. `event.origin`) when sending back — do not take the shortcut of `'*'`.
- When no origin can be resolved from the form URL (a relative path, etc.), gflow falls back to accepting only same-origin messages from the host.
- The external page must validate on its own: do not respond to any message other than `gflow:form-init`; finish your own business validation before sending back (`valid: false` only blocks with a prompt — it does not report specific field errors).
- If the external page does not need same-origin cookies, consider adding `X-Frame-Options`/CSP `frame-ancestors` to the page's response headers so only the gflow domain may embed it.

## FAQ

**Q: Can approvers edit the external form?**
No. External forms have no edit/return protocol; the approval view is always read-only (data-table display). For processes where approvers must change fields, use the Form Designer with field permissions.

**Q: Any rules for field names?**
The keys of `data` in `form-data` are the process variable names and go straight into `msg`: a conditional branch writes `msg.amount > 1000`, an automation node references `msg.reason`. English camelCase is recommended — Chinese keys are awkward to write in expressions.

**Q: What is the "App URL" for?**
A mobile address field reserved on the form template; the current web client only consumes the PC URL. It is used when integrating the mobile app.

**Q: Can I skip the template and hard-code the URL in the DSL?**
Yes. A DSL deployed through the API may write `formUrl` as an absolute address (leave `formKey` empty). Going through a template is still recommended: URLs are managed centrally and one change applies everywhere.

**Q: The external page never receives `gflow:form-init`?**
Check in order: is the PC URL on the form template correct; is the page listening for `message` events on `window`; is the page deployed on the same origin as the URL (after navigating to another domain inside the iframe, init goes to the new page, which must listen again). A single-page app (Vue/React, etc.) that mounts asynchronously may miss the init sent at load — report `gflow:form-ready` once the page is ready and the host will re-send init immediately.

**Q: Blank page / connection refused inside the iframe?**
The most common cause: your page (or a gateway in front of it) sends `X-Frame-Options: DENY / SAMEORIGIN`, or its CSP `frame-ancestors` allow-list does not include the gflow domain, so the browser refuses to render it. To debug: look in the DevTools console for a "Refused to display … in a frame" error. To fix: remove the header, or add the gflow domain to the `frame-ancestors` allow-list.

**Q: My page loses its login state / redirects to the login page inside the iframe?**
Cross-site iframes do not carry third-party cookies by default (the browser's SameSite=Lax semantics). In order of preference: deploy the form page as a same-site path of gflow (URL starting with `/`, same-origin cookies shared); or set the cookies of the form page's domain to `SameSite=None; Secure`; or switch the page to cookie-free authentication such as a token in the URL.

**Q: Can field names show up in Chinese in the approval details?**
Yes — pick any of three ways: declare `fields` with `gflow:form-data` when reporting data (recommended; stays in sync with the data automatically); configure "Field display names" on the form template; or declare them in the DSL's `additionalInfo.formFields` when deploying through the API. Precedence and rules are in [Field display names: three sources](#field-display-names-three-sources). With none configured, the variable name is used — the recommended combination is English variable names plus a `fields` declaration carrying the labels.

**Q: Submit reports "The external form has not submitted any data"?**
gflow never received your `form-data`. The most common causes: a wrong `targetOrigin` when sending back (`'*'`, or the page's own origin), or the page being on a different origin from the form template URL so gflow's origin check rejects it.
