# Approval Actions Guide

<div class="lead">
What every button on the approval detail page does: who can use it, when it is available, and what happens to the flow afterwards. This page is for end users; the developer view of fields and data structures lives in <a href="/en/guide/features/approval-semantics">Chinese-Style Approval Semantics</a>, and the API contracts in <a href="/en/guide/api">REST API</a>.
</div>

## Actions at a Glance

When a handler opens a document under "My Approvals", the high-frequency **Approve / Reject** buttons sit front and center while the rest live under the "More" dropdown. Which actions a node offers is configured per node in the process designer — by default only Approve / Reject are enabled:

| Action | Who | Requirement | Effect |
|---|---|---|---|
| Approve / Reject | Handler | Always enabled | Flows on per the node's reject strategy |
| Claim / Unclaim | Candidate | Role/department candidate task | Once claimed, others cannot act |
| Transfer | Handler | transfer enabled in designer | Task moves entirely; the original handler is out |
| Assist | Handler | delegate enabled in designer | The helper reviews, then the task returns for your final call |
| Return | Handler | return enabled in designer | Returns to any completed upstream approval node for rework |
| Add-sign | Handler | addSign enabled in designer | Extra approvers review first; you decide after all of them |
| Remove-sign | Handler | reduceSign enabled in designer | Removes signers you added and who have not yet acted (configured countersign / vote approvers cannot be removed this way) |
| Recall | Handler (own latest vote, approve or reject) | No one has acted after you; recall not disabled on the flow (default on) | Downstream tasks void; the flow returns to you for re-approval |
| Withdraw | Initiator | Instance in flight | Instance terminates; the form can be revised and resubmitted |
| Resubmit / Abandon | Initiator (returned request) | Document parked as "Needs revision" | Resubmit restarts approval from the top; Abandon ends it as withdrawn |
| Urge | Initiator / admin | urge enabled in designer | The handler gets a reminder; status unchanged |
| Awaken | Handler | awaken enabled in designer; task is suspended | A suspended task becomes actionable again |

Approve / Reject / Return comments can also carry [comment attachments](#comment-attachments) (requires the node's "Upload attachment" action permission in the designer).

## Transfer vs. Assist

Both hand the document to someone else — the difference is **who makes the final call**:

|  | Transfer | Assist |
|---|---|---|
| In one line | "This is not mine to approve — reassign it" | "Review it for me first; I make the final call" |
| Task ownership | Moves entirely; the original handler is out | Returns automatically after the helper acts |
| Final outcome | Produced by the new handler directly | Produced by the original handler after a second review |
| Audit trail | transfer_from / transfer_reason / transfer_time | owner / delegate_from, plus a return notification |

The full assist loop (Zhang Wei → Li Na):

1. Zhang Wei clicks "More → Assist" on the todo detail and picks Li Na
2. The document lands in Li Na's todo list; when she opens it, a notice explains that her opinion goes back to the original approver for the final call
3. When Li Na clicks "Approve", the flow does **not** advance: the task returns to Zhang Wei, who receives a "assist task returned" notification, and Li Na's comment stays on the approval timeline for reference
4. Zhang Wei reviews and clicks "Approve" — only then does the flow move on

> You cannot assist yourself. While a task is out for assist, the helper can only approve/reject (submit an opinion and return), comment, and attach files — transfer, assist again, add-sign, remove-sign, return, urge and unclaim are unavailable. When the helper clicks "Reject" the task still returns; whether to actually reject is decided by the original handler. Once the task is back, the original approver can request assist again.

**Taking an assist task back**: while the task is out for assist, the original approver can click "Reclaim assist" on the document detail at any time. The task returns to them immediately, the helper's todo disappears, and the helper gets a reclaim notification. Use it when the helper is slow to respond, the wrong person was picked, or you would rather decide yourself.

If the helper goes on leave or leaves the company, the task follows their out-of-office delegation rule and the delegate submits an opinion as the helper — the task still returns to the original approver. The node's timeout clock is not paused by assist: if the helper has not acted by the deadline, the system applies the node's timeout action and notes "helper did not act in time" in the comment, and the original approver no longer makes the final call. With the "remind" action the original approver is reminded too and can reclaim the task.

## Return

When an upstream step was approved in error, use "Return" to send the document back:

- The target can be **any completed upstream approval node**; the dialog lists only the nodes you may return to
- The returned task is marked as returned, the target node gets a fresh todo, and form data and variables travel back with it

## Return to the initiator

When the initiator has to revise the application, set the approval node's reject strategy to "Return to initiator" (`reject.strategy: toStarter`) in the designer; the approver then clicks "Reject" to send it back. The AI node's reject strategy offers the same option. After the return:

- The process **stops with the initiator**: the document shows up in the initiator's todo list tagged "Needs revision" (the same tag appears under "My applications"), the detail page shows the return reason (the approver's reject comment or the AI's rejection reason), and an in-app notification is sent
- The initiator edits the form right on the detail page (the whole form is editable) and clicks **Resubmit** — approval starts over from the first node. Clicking **Abandon** ends the document as withdrawn; it can still be restarted from that document later
- While the document awaits revision the detail page offers no withdraw, urge or suspend — use "Abandon" to stop instead — and approvers can no longer act on it
- When an AI node returns straight to the initiator, resubmitting unchanged input gets rejected again; a document can be returned at most 3 times, and the next rejection terminates it

## Comment attachments

When an approval comment needs evidence (a signed scan, a test report, a chat screenshot), enable **Upload attachment** in the node's "Action permissions" in the process designer (off by default); handlers can then attach files in the **Approve / Reject / Return** dialogs:

- Attachments are committed in the same transaction as the comment and appear on the approval timeline with the comment row — click to preview / download through authenticated access; nobody outside the flow gets a working link
- Transfer / Assist / Add-sign / Remove-sign do not carry attachments (rejected by the server): attachments belong to the "cast a comment" actions only, so routing actions never smuggle files
- Attachment **fields** in the form (controlled by field permissions) are a separate feature: those are application materials, these are approval evidence

## Add-sign and Remove-sign

**Add-sign**: when more review is needed mid-flow, insert new approvers ahead of your own step (before add-sign). You get to decide only after every added signer has reviewed; while waiting, your Approve / Reject buttons are disabled with a hint showing who is still pending. Added signers immediately receive a "Waiting for your approval" notification (in-app + IM card on enabled channels), the same pipeline as regular todos.

**Remove-sign**: someone you added by mistake and who has **not yet acted** can be removed:

- Only the person who added the signer can remove that signer; signers added by others are excluded from your candidates (the engine tags add-sign subtasks with `sign_added_by`, which cannot be forged through APIs)
- Process-configured countersign / vote approvers cannot be removed by remove-sign, so a single participant cannot change the voting denominator; adjust configured approvers via admin reassignment or have the initiator withdraw and resubmit
- Members who already produced an outcome cannot be removed, and remove-sign cannot reduce a node to zero approvers or terminate the instance

## Withdraw

Second thoughts after submitting: the initiator can withdraw an in-flight application from "My Applications". The instance terminates (marked "withdrawn by applicant"), **every in-flight to-do (including parallel branches) disappears from each approver's to-do list immediately**, the timeline marks them uniformly as "Voided (withdrawn)", and records already handled stay in each approver's done list. Completed flows cannot be withdrawn. To submit again, start a new application.

## Recall

The approver's version of second thoughts: recall your own latest vote (approval or rejection) as long as nobody has acted after you. All tasks created after your ticket are voided (their handlers get notified), the flow returns to your to-do list for re-approval, and the timeline shows the ticket as "Recalled".

**You can recall when**:

- Your latest vote (approval or rejection) is in and the downstream node has not been handled yet (a task still pending for claim counts as "not handled")
- In sequential approval you were the last signer of the round and nobody has acted after you; in countersign / vote modes, ballots cast by peers in the same round do not block you from recalling your own vote — the real blocker is a handling record on a **different node** after you

**You cannot recall when**:

- Someone has already handled a later node after your ticket (a later handling record exists)
- The ticket was produced by an admin proxy audit and cannot be recalled — raise the issue with the administrator
- An automation action has run after your approval (HTTP calls, automation nodes — effects that cannot be safely rolled back)
- The instance is suspended, or the application has completed (completed applications cannot be recalled; to start over, the initiator submits a new application)
- Only your own tickets can be recalled; flows that explicitly disable "Recall" in the designer (enabled by default)

## Admin Proxy Audit

When a document is stuck with an approver and cannot wait (the handler is on leave and unreachable, an urgent release is blocked, etc.): an administrator can cast the ticket in place of the current handler of an in-flight task. Entry points are **"More → Proxy Audit" on the task management page** and the "Proxy Approve / Proxy Reject" buttons on the instance detail panel; the `workflow:task:proxy` permission is required, and the comment is mandatory — the reason stays on the approval record.

- The ticket is recorded under the **original handler**, and the approval timeline marks the administrator who actually acted, keeping accountability clear
- The original handler receives a notification about who cast the ticket and what the outcome was
- A proxy-audited ticket cannot be recalled (see "You cannot recall when" above); raise objections with the administrator through management actions such as terminating the instance
- The capability can be turned off per flow: the "Admin Proxy Audit" switch in the designer's advanced settings is on by default and only an explicit change disables it for that flow

## Out-of-office Delegation

On leave, on a business trip, or away for an extended period: set a delegation rule under **Personal Center → Out-of-office Delegation**. While the rule is active, newly created approval tasks are automatically routed to your delegate. The task detail marks it as a delegated task so the delegate knows why it arrived; the delegate approves or rejects normally and the decision counts in the record. Auto-forwarding only covers tasks **assigned directly to you**; role / department candidate tasks (awaiting claim) are not auto-forwarded.

- The delegate must be an enabled user in the same tenant, not yourself; only one active rule per time window, and chained delegation is not allowed (your delegate cannot set up their own delegation in the same window), and you cannot set up your own delegation rule while you are serving as someone else's delegate in the same window
- Optionally transfer existing to-dos when creating the rule; "Transfer existing" can also be run later as a retry
- When the rule ends or expires, new tasks return to you; already-transferred tasks stay put
- When an employee leaves, the admin performs "Disable and hand over": the system creates a long-term delegation rule, transfers in-flight tasks, and new tasks fall back to the department head or tenant admin — nothing is left dangling
- Unlike [Transfer](#transfer-vs-assist), out-of-office delegation routes **new tasks automatically by person + time window**; transfer only moves the one task at hand

## Suspend and Awaken

When a request needs to be frozen temporarily, the initiator hits "Pause" on the detail page (`suspend` switch): all unhandled tasks of the instance are suspended together and handlers cannot act on them; resume with "Awaken".

- **Awaken** (the `awaken` switch, which must be enabled for the node in the designer) makes suspended tasks actionable again and the flow continues from where it stopped; completed votes and terminated instances are not in scope
- Engine-level suspend / resume semantics are in [Approval Semantics · Instance-Level Operations](/en/guide/features/approval-semantics#instance-level-operations)
