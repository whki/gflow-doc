# Process Statistics

<div class="lead">
Pick a time range and see the whole operation at a glance: how much was approved, how much rejected, where things stall, who is holding what. New in v1.6.0. This page is for admins: how to read each number and what the metrics actually count.
</div>

## Entry and Permissions

Admins open it under **Approval Center → Process Statistics** (permission `approval:processStats`, hidden from ordinary employees). Choose a time range at the top (last 30 days / last 90 days / a custom date range — ranges are whole-day closed intervals), then optionally focus on a single process with the "All processes" dropdown; the metric cards, trend, and groups refresh immediately.

<img src="/images/screens/d-stats.webp" alt="Process statistics page: metric cards, trend chart and group table" style="max-width:100%;border-radius:6px" />

## Metric Cards

| Metric | Definition |
|---|---|
| Total instances | Instances started within the window |
| Completed | Instances finished by approval |
| Rejection rate | Rejected instances as a share of all decided instances |
| Avg completion time | Average time from start to completion for completed instances |
| In-flight instances | Instances not yet finished (both running and suspended count) |
| Overdue tasks | In-flight tasks in the window whose `due_date` has passed |
| Avg approval time | Average handling time of tasks completed in the window |

> "Completed" means **approved only** — withdrawn, terminated and rejected instances do not count; their volume shows up in the rejection rate and the status distribution.

## Trend

Two series on one timeline: **started** and **completed**, so the in/out rhythm is obvious. Bucket granularity is chosen automatically by window (≤31 days by day, ≤180 days by week, longer by month) and can also be switched manually to day / week / month; sparse buckets are automatically bolded so they don't clump.

- Hover a bucket for its values; the legend can temporarily hide either series
- "Export CSV" exports every bucket row in the window; "Download image" re-renders a chart honoring the current legend toggles
- Weeks start on Monday (UTC+8)

## Group Statistics

Switch dimensions in the top-right to see where the problem is:

| Dimension | Question it answers | Columns per row |
|---|---|---|
| By process | Which process has volume, which gets rejected | instances, completed, rejection rate, avg completion time |
| By approver | Who handles a lot, who is holding work | handled tasks, currently active |
| Stuck nodes | Where the flow stalls and for how long | in-flight tasks, avg dwell time |
| By status | Distribution of instance statuses | instances (running / completed / suspended, etc.) |

- **Rows in "By process" are clickable** and jump to the instance list pre-filtered to that process — drill from aggregate to individual
- Dimensions like approver can have many values; the table shows the top rows by default

## How It Differs from Form Data Statistics

| | Process statistics | Form data statistics |
|---|---|---|
| What it shows | the operation of whole processes: volume, efficiency, stalls, people | aggregates over **form field values** inside a process: sums, option shares, pivots |
| Who uses it | admins watching the operation | admins doing business analysis (e.g. expense amount distribution) |
| Entry | Approval Center → Process Statistics | Approval Center → Form Data |

The two have independent scopes; see [Form Data Statistics](/en/guide/features/form-data-stats).

## API

The page consumes `GET /api/v1/workflow/stats/overview` / `trend` / `group` (permission `approval:processStats`) and can be reused by external systems; field details are in [REST API](/en/guide/api).
