# Change Request Register

> Owner: **BA**. Only the BA opens a CR, starting from a `CR candidate` in QUERIES.md. Each CR has a detail file in `change-requests/CR-###.md` (template: `docs/templates/supporting/change-request.md`). Nobody works on a CR until its status is `Approved` **and** its tasks are assigned.

| CR | Date raised | Title | Raised by (source Q-###) | Affected REQ / artefacts | Impact (effort / schedule) | Status | Client decision ref | Scope version after |
|---|---|---|---|---|---|---|---|---|
| CR-001 | 2026-12-07 | Workspace Queries: Approve/Reject/Close lifecycle + QUERIES.md write-back | DEV (Q-026, Q-027) | `tz_query_model.rb`, `tz_query_module.rb`, `openproject-custom.js`, `mcp_tools.rb`, `tz_queries_write_back.rb` | Single-session build, internal tooling | In review | Pending — Q-034 | n/a (internal tooling) |
| CR-002 | 2026-12-07 | QUERIES.md → workspace push + Teams-only routing split | DEV (Q-027 update (a), Q-029); split from CR-001 per PM condition 3 | `notify-new-query.js`, `notify-leadership.js`, `openproject-local` MCP, `QUERIES.md` | Not assessed (Q-039) | Draft | Pending | n/a (internal tooling) |

Status values: `Draft` → `Impact assessment` → `Awaiting client` → `Approved` / `Rejected` / `Deferred` → `Implemented`.
