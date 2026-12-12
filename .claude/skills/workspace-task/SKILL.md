---
name: workspace-task
description: Shared skill for BA, DEV and QA to create a single OpenProject work package (always in Backlog, with Assignee and Accountable), take it, and complete it (after asking which status) so the Stop hook moves it to that status and comments the task details and token usage. Use when someone creates one task in the workspace, starts a task, or says a task is finished.
---

# Skill: Workspace task (create, take, complete)

**Owners:** BA, DEV, QA (same as `bulk-workpackage-import`; for many rows from a CSV use that skill) · **Tools:** `mcp__openproject-local__*`, `node .claude/hooks/task.js`, the `log-tokens.js` Stop hook

## Create one task
**The board comes first.** A task gets its `TASK-###` row in `docs/sprint/TASK_BOARD.md` before it exists in the workspace: write the row with Assignee `<name> (Accountable: <name>)` and Tracker `OpenProject (<project name>)`. The `sync-tasks-to-workspace.mjs` hook then creates the work package (steps 3–5 below, done by `scripts/openproject-sync/sync-tasks.mjs`) and writes `OpenProject #<id> (<project>)` back into Tracker. Changing the row's Status later updates only the workspace status. If the Assignee or Accountable is not a member of the project, the hook does not create the task: ask the person whether to add them, and only on a yes run `node scripts/openproject-sync/sync-tasks.mjs --add-members TASK-###` (adds them with the Member role, no email, then creates). Use the steps below by hand only when the hook reports a failure.

1. Trace it to something approved (scope, CR, `TASK_BOARD.md`, test case), as in `bulk-workpackage-import`. No trace → raise a `Q-###`, don't create.
2. **Ask for the Assignee and Accountable names** unless the person already gave both in this request. Ask both in one question. Never default either to the caller.
3. Resolve each name with `search_users`. No match, or more than one → show the candidates and ask; never pick silently.
4. Resolve the project (`search_projects`). **Type:** QA is asked for it (Task, Bug, …) and it is resolved with `list_types`; every other role (BA, DEV, BADM) uses **Task** without asking.
   Take the subject and description from the traced source (scope item and its acceptance criteria), and check `search_work_packages` first so the item does not already have a task.
5. Call `create_work_package` with `assigned_to_id` and `responsible_id`. Do **not** pass a status: every new task starts in **Backlog**. Do **not** write the Accountable (or the Assignee) into the description.
6. Report the new ID, subject, status (Backlog), Assignee and Accountable.

## Take a task
When the person says they are taking or starting work package `<id>`:
```
node .claude/hooks/task.js start <id>
```
It first runs the same **scope check** as `done` (below): the work package must be in the `TEAM.md` **Workspace project**, assigned to you, and in status `Ready for Dev` or `Dev In Progress`. Any other status (Backlog, To Do, Reopened, On Hold, …) is refused: it prints `NOT IN SCOPE — #<id> <subject> cannot be started.` with the reasons and changes nothing. Tell the person, and do not start the work another way. In scope, it records the session's active task (`.claude/current-task`) and moves `Ready for Dev` to **Dev In Progress** (a `Dev In Progress` task stays as it is). One active task per session; starting another replaces it.

## Complete a task
When the person asks to complete a task (the active one, or work package `<id>`):
```
node .claude/hooks/task.js done [<id>]
```
It first checks the task is **in scope** (`scope-check.js`), reading the work package from the Workspace, not `TASK_BOARD.md`: Web Sign-off is valid, the work package is in the `TEAM.md` **Workspace project** (name or identifier; case, spaces and punctuation ignored), it is assigned to you (the `OPENPROJECT_TOKEN` owner), and its status is `Ready for Dev` or `Dev In Progress` (no other status). `node .claude/hooks/task.js check <id>` runs only the check.
- **Not in scope:** it prints `NOT IN SCOPE — #<id> <subject> cannot be completed.` with the reasons and changes nothing. Tell the person the task is not in scope and cannot be completed, with those reasons. Do not complete it another way. If they ask, raise it as a `Blocker` query `To BA` with Ref `OpenProject #<id>`, and mirror it with `raise_query` (`source_ref` = the Q-###).
- **Continue after the BA decides:** once the BA has fixed the cause (project, assignee or status in the Workspace), run `task.js done [<id>]` again.
- **In scope — ask the status first:** without `--status`, `task.js done` lists the statuses the workspace allows from the current one (Done is never offered: only QA moves a task to Done) and changes nothing. Ask the person which status with `AskUserQuestion` (Dev completed first, marked recommended for finished dev work; the rest under Other). Only after they answer, run `node .claude/hooks/task.js done <id> --status <id or name>`. Never pick a status for them.
- **After the status is given,** at the end of that turn the `log-tokens.js` Stop hook:
- moves the task to the chosen status (it is skipped if the task is already there),
- posts one comment with the task details (work package, project, type, Assignee, Accountable, status change, time) and the token table **Token usage (this session, from the transcript)**: Input, Output, Cache read, Cache creation, **Total**,
- clears the active task.

`OPENPROJECT_TOKEN` must be set in the environment (and `OPENPROJECT_URL` if the workspace is not `http://localhost:8080`). Never read or print it. If it is missing, `task.js` says so and the hook keeps the done marker for the next Stop; failures go to `.claude/hooks/hook-errors.log`. Never fabricate time usage, token usage (mark unavailable or approximate if unreadable), or task statuses. If a developer hits a missing requirement or dependency, create a linked clarification subtask assigned to the BA or dependency owner, set the parent task `On Hold` with a comment, notify via Teams, and wait for BA resolution in the Management Base.

## Quality checklist
- [ ] Assignee and Accountable asked for, resolved with `search_users`, and set in their fields
- [ ] Type asked only when QA creates the task; Task otherwise
- [ ] No existing work package already covers the traced item
- [ ] Created in Backlog; nothing about Accountable in the description
- [ ] `task.js start` run when the task was taken (and refused tasks left alone), `task.js done` only when the person said it is finished
- [ ] The person was asked which status before `task.js done --status` was run
- [ ] A task reported NOT IN SCOPE was left as it was, and the reasons were shown to the person
- [ ] After completion, the status and comment checked in the workspace before reporting them
