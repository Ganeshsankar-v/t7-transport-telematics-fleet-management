# OpenProject workspace — new member guide

| Field | Value |
|---|---|
| Document | OpenProject MCP workspace guide for new members |
| Version | v0.1 |
| Status | **Draft — written by DEV, needs OPS/BA/PM/QA review before it is relied on** |
| Related | [mcp/README.md](README.md) (server status, access rule), [mcp/MEMBER_SETUP.md](MEMBER_SETUP.md) (setup pattern for other servers), `.claude/rules/01-scope-and-authority.md`, `.claude/rules/02-delivery-lifecycle.md`, `.claude/rules/03-traceability-and-records.md` |

> **Server status today:** the `openproject` MCP server in `.mcp.json` is listed in `mcp/README.md` as `Configured`, **not yet `Active`** — pending SEC review (custom, self-hosted server) and OPS sign-off. Read-only tools were verified working 2026-12-07. Until it is `Active`, treat anything below as "how it will work", not a green light to use it for real client data.

---

## 1. Getting your access token and connecting

1. Sign in to the project's OpenProject workspace with **your own account** (never a shared login).
2. Go to **My Account → Access tokens → API** and generate a token. Copy it immediately — it is shown only once.
3. Set it as a Windows user environment variable, the same pattern used for the GitHub token in [mcp/MEMBER_SETUP.md](MEMBER_SETUP.md):

   **PowerShell:**
   ```powershell
   setx OPENPROJECT_TOKEN "paste-your-token-here"
   ```
   **CMD:**
   ```cmd
   setx OPENPROJECT_TOKEN "paste-your-token-here"
   ```
   Only set the URL too if the workspace is **not** at the default address:
   ```powershell
   setx OPENPROJECT_URL "http://localhost:8080"
   ```
4. **Close VS Code completely and reopen it.** A `setx` value is not visible to a terminal or VS Code window that was already open.
5. In Claude Code, run `/mcp`, find `openproject`, and approve it for this project folder.
6. Check it connected: `claude mcp list` should show `openproject` as `✔ Connected`.

**Never** paste the token into a chat, a file other than your own environment variable, or a commit. If you think a token leaked, revoke it in OpenProject (**My Account → Access tokens**) and tell OPS the same day.

---

## 2. Who can do what — task lifecycle

This section states the governance rule as written in `.claude/rules/`, not a guess. Source lines are quoted so you can check them yourself.

| Step | Who | Rule source |
|---|---|---|
| Create a task (status `Proposed`) | **PM** | Rule 03 table: *"PM adds tasks (`Proposed`)"* |
| Approve and assign a task (`Approved` → `Assigned`) | **BA** | Rule 03 table: *"BA moves them to `Approved` / `Assigned`"*. Rule 02: build is authorized only once the BA has approved the sprint plan. |
| Move own task to `In progress` / `In review` / `Blocked` | **The assignee** (DEV, QA, whoever the task is assigned to) | Rule 03 table: *"The assignee moves their own tasks to `In progress` / `In review` / `Blocked`"* |
| Move a task to `Merged` | **Code Reviewer (REV)**, after PR review with no open Blocker/Major finding and an authorized human's merge approval | Rule 03 table; Rule 05 git-handling table |
| Move a task to `Verified`, or reopen it | **QA** | Rule 03 table: *"QA moves them to `Verified` or reopens them"* |

So, concretely:
- **A developer cannot create their own task.** They can only move a task already `Assigned` to them.
- **"Testing moves status to Done"** — there is no literal `Done` status in this pod's board; the equivalent is QA setting the task to **`Verified`** once it has been tested against its test cases, or reopening it (back to the assignee) if it fails.
- Any task without a `TASK-###`, a `REQ`, and an assignment through this chain is, per Rule 03, "a defect in the process" — not something to just start working on because someone asked verbally.

### How QA raises a bug
A QA-found defect is logged with a **`DEF-###`** id (Rule 03, defect prefix, owner QA), then becomes a `fix/DEF-###-...` task on the board once the PM creates the task entry and the BA assigns it to a developer (same creation/assignment chain as above — QA does not assign it to themselves or skip the BA). The developer picking it up reads the linked `DEF-###` first and fixes only what it describes (see `role-developer` skill, "If the task status is Reopened").

This guide does not yet say which MCP tool call (e.g. `create_work_package`) QA should use to log a `DEF-###` as an OpenProject work package, because that mapping (defect → work package type/fields) hasn't been confirmed by BA/PM/QA. Treat it as open until confirmed.

---

## 3. Verified MCP tool behavior (checked in code this session)

These are what the tools actually do today, read directly from `tz_query_module.rb` and `tz_queries_write_back.rb` in the OpenProject workspace source — not assumed.

### `raise_query`
- Calls `POST /tz_queries`, creating a `TzQuery` row.
- Shows up immediately on the workspace's **Queries** screen.
- Emails the target group's leads (`notify_leads`).
- Pass `source_ref: "Q-###"` (the matching row id you also add to `docs/governance/QUERIES.md`) if you want the eventual decision to write back automatically — see below. Without `source_ref`, the query lives only in the workspace and nothing syncs back.

### When someone approves / rejects / closes a query (workspace UI, or `approve_query` / `reject_query` / `close_query` MCP tools)
- The group lead (`TzTeam.leads?`) is the only one who can decide it — enforced server-side, not just a convention.
- On approve, reject, or close, the code calls `TzQueriesWriteBack.sync!(query)`.
- **If** the query has a `source_ref` **and** the workspace has `TZ_GOVERNANCE_REPO` / `TZ_GOVERNANCE_REPO_TOKEN` configured (as of this session, confirmed **blank** in `openproject-docker/.env` — ask OPS whether this has since been set), that sync rewrites the matching row's Status and Answer/resolution cells in `docs/governance/QUERIES.md` and pushes the change as a commit via the GitHub Contents API.
- If either of those is missing, the decision is recorded in the workspace only — `QUERIES.md` is not updated, and you must update that row by hand.
- Rejecting a query that has a linked `work_package_id` also moves that work package to **On Hold**.

### `create_work_package` / `update_work_package`
- Both are live, working tools — verified this session (existing work packages #3714, #3715). Any role holder can call them, in their own session, **once the underlying task/change is already approved and assigned** per the table in section 2 — the tool itself does not check gate/approval status, the person using it is responsible for only calling it when Rule 01's checks already pass.

---

## 4. Open questions this guide does not answer

- Exact OpenProject work-package type/fields to use when QA logs a `DEF-###` (needs BA/PM/QA decision).
- Whether `TZ_GOVERNANCE_REPO`/`TZ_GOVERNANCE_REPO_TOKEN` have been set since this was written (ask OPS — see [mcp/README.md](README.md) OpenProject row for current status).
- Whether the server has reached `Active` status (SEC review, OPS sign-off) — check [mcp/README.md](README.md) before treating any of this as cleared for real project data.

This file was written from the DEV seat because it was asked for directly; it has not had the OPS/BA/PM/QA review that `mcp/MEMBER_SETUP.md` (the file this would normally extend) gets as a base-owned document. Treat anything here as provisional until that review happens.
