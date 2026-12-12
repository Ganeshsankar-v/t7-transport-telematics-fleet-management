---
name: bulk-workpackage-import
description: Shared skill for BA, DEV and QA to bulk-create OpenProject work packages (Epics, Features, Tasks) from a CSV file, preserving parent/child hierarchy, via the openproject-local MCP server. Use when someone has a CSV of work items to load into OpenProject instead of creating them one by one.
---

# Skill: Bulk work-package import

**Owners:** BA (epics/features from an approved scope or CR), DEV (tasks for their own assigned work), QA (test-related tasks) · **Tool:** `mcp__openproject-local__*` · **Template:** `docs/templates/ba/supporting/wp-bulk-import-template.xlsx` (same columns as the CSV form below; fill it in Excel, then export/paste as CSV before import)

## Pre-flight — stop if any fails
- The active role is BA, DEV or QA. Any other role → decline (Type D), route to one of these.
- Every row traces to something approved: BA imports only epics/features that exist in the approved scope baseline or an approved CR; DEV/QA import only tasks that are already on `TASK_BOARD.md` or approved test cases — this skill loads existing approved work into the tracker, it does not invent new scope. A CSV row with no such trace is **not imported**; raise a `Q-###` instead (Type C).
- The target OpenProject project exists and the caller knows its `project_id` (use `search_projects` if unsure).
- **Ask for the Assignee and Accountable names before anything is created.** If the CSV has blank `Assigned To` or `Accountable` cells, ask the person once: either one name for each, applied to every blank row, or the names row by row. `create_work_package` requires both IDs, so a row with neither a CSV value nor an answer is not created.

## CSV format
Header (exact column names):

```
Subject,Description,Type,Status,Priority,Assigned To,Accountable,Start Date,Due Date,Estimated Hours,Sprint,Row ID,Parent Row ID
```

- **Subject** — required. Blank subject → skip the row and report it.
- **Type** — must match a name from `list_types` on the target project (case-sensitive). Blank → **Task**, except for QA, who is asked once for the type of the blank rows. Unknown value → warn and fall back to Task; never guess a close match silently.
- **Status** — ignored on import. Every new work package is created in **Backlog** (the default status; `create_work_package` does not take a status). It moves on later, when someone takes the task (`workspace-task`).
- **Assigned To** → `assigned_to_id`, **Accountable** → `responsible_id`. Resolve each with `search_users` (login, email, or "Firstname Lastname"). No match, or more than one → ask the person which user they mean; never pick one silently. Accountable goes in the Accountable field, **never in the description**.
- **Priority / Estimated Hours** — the OpenProject MCP `create_work_package` tool has no fields for these. Record them in the **Description** body instead (append a line each), don't drop them silently.
- **Start Date / Due Date** — accept `YYYY-MM-DD` only; normalize other formats before import; unparsable → leave blank and warn.
- **Sprint** — resolve with `search_versions` against the project; if no match, leave unversioned and warn.
- **Row ID / Parent Row ID** — temporary integers, unique per file, used only to resolve hierarchy during this import. A duplicate `Row ID`, or a `Parent Row ID` with no matching row, blocks the whole import — fix the CSV and restart, don't partially import.
- Rows starting with `#` are comments and are ignored. Duplicate Subjects are allowed but flagged.

## Procedure
1. **Validate the whole file first.** Parse every row, check Row ID uniqueness, and check every Parent Row ID resolves to another row in the file (or is blank, for a top-level item). Report every problem found before creating anything.
2. **Resolve lookups once.** Call `list_types`, `search_versions`, `search_users` for the target project and build name→ID maps. Ask for the Assignee and Accountable names still missing (pre-flight) and resolve them too. Report any CSV value that doesn't resolve.
3. **Create in hierarchy order** (parents before children — typically Epic → Feature → Task). For each row:
   - Map `Row ID` → the real OpenProject work package ID returned by `create_work_package`.
   - Pass `parent_id` from the map using that row's `Parent Row ID` (omit if blank).
   - Pass `assigned_to_id` and `responsible_id` (both required). Do not pass a status.
   - Append unmapped fields (Priority, Estimated Hours, Sprint-if-unresolved) to the description as plain text lines.
4. **Verify.** After the batch, run `search_work_packages` scoped to the project/version to confirm the count created matches the number of non-skipped, non-comment rows.
5. **Report.** Give the caller a summary: created (with new IDs, Assignee and Accountable), skipped (with reason), and warnings (fallback type, ignored CSV status, unresolved name, unparsable date). Never claim success for a row that was skipped or warned.

## Quality checklist
- [ ] Every imported row traces to approved scope/CR/task/test-case; none has an unresolved Parent Row ID
- [ ] Every created row has an Assignee and an Accountable set in their fields (not in the description) and is in Backlog
- [ ] Every fallback or skip is reported to the caller
- [ ] Row ID → OpenProject ID mapping shown for hierarchy rows, so the caller can audit it
- [ ] Final `search_work_packages` count matches expected

## Handoff
BA logs new epics/features against the scope baseline reference. DEV/QA note the created task/test IDs back on `TASK_BOARD.md` or the test-case baseline so the tracker and the governance records stay in step (Rule 03 — nothing in the tracker without a trace back to an approved artefact).
