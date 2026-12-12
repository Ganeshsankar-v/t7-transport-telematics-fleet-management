# Claude Code hooks

Hooks are wired in [`.claude/settings.json`](../settings.json). There are two kinds:

- **Global hooks** run in every session, whatever the role.
- **Role hooks** run only in a session that has loaded that role's skill (`/role-developer`, `/role-qa-engineer`, …). Added in WS22.

## Global hooks

| Event | Script | What it does |
|---|---|---|
| SessionStart | `session-query-alert.mjs` | At startup, resume and `/clear`, shows an alert built from `docs/governance/QUERIES.md`: the number of pending (`Open`) and approved (`Answered` + `Closed`) queries, pending counts by addressee (a row sent to several roles counts once for each), and the newest 10 pending (blocking first) and newest 5 approved. The same summary goes to Claude as context. On Windows it also opens an always-on-top window in the bottom-right corner, over VS Code: count tiles (Pending, Blocking, Approved), pending by role, a table of every pending query (ID, To, Type, Blocking, Question; blocking rows highlighted) and a table of every approved query (ID, To, Status, Question), because the VS Code extension does not display a SessionStart message. It is a normal window, not a toast, so Focus mode and "notifications off" do not hide it; it closes on its button or after 60 s, and clicking a row keeps it open. It is started through WMI so it outlives the hook, which adds about 1 s to session start; the data goes in through a temp JSON file that the window deletes after reading. Set `POD_QUERY_POPUP=0` to turn it off. Alert only: it never blocks and prints nothing if the file is missing. (WS28) |
| UserPromptSubmit | `role-tracker.mjs` | Records the role when `/role-…` is loaded. Blocks loading a second, different role in the same session (Rule 00). Blocks a typed `/<skill>` listed in `SKILL_OWNERS` unless the session holds the owning role (WS23). |
| PreToolUse `Edit\|Write\|Skill` | `role-dispatch.mjs` → `validate-web-signoff.mjs` | In client projects (outside POD-Base repo mode), validates **Web Sign-off** (`APPROVALS_LOG.md`, `PROJECT_STATE.md`, and required approved handover documents) before allowing dependent engineering paths (`apps/**`, `docs/sprint/**`, `docs/roles/{pm,qa,sec,ops}/**`, etc.) or dependent engineering skills. |
| PreToolUse Bash | `block-protected-branch.sh` | Blocks history-changing git commands while `main`, `dev`, `develop` or `release/*` is checked out. |
| PreToolUse Edit/Write | `protect-secrets.sh` | Blocks edits to `.env*` and `secrets/**`. |
| PreToolUse Edit/Write | `check-uncommitted.sh` | Once per session, asks before the first edit if the working tree already has uncommitted changes. |
| UserPromptSubmit, PostToolUse Edit/Write | `sync-tasks-to-workspace.mjs` | Pushes `docs/sprint/TASK_BOARD.md` to the TZ Workspace with `scripts/openproject-sync/sync-tasks.mjs`. A row with Tracker `OpenProject (<project>)` is created as a Task in Backlog (Assignee and Accountable from the Assignee cell) and its Tracker becomes `OpenProject #<id> (<project>)`; a changed board Status updates only the workspace status. An Assignee or Accountable who is not a project member stops the create and Claude asks whether to add them (`--add-members TASK-###` adds them as Member, no email). Needs `OPENPROJECT_TOKEN`; skips when there is no `TASK_BOARD.md`; never blocks. (WS31, WS49) |
| — (run by Claude, `workspace-task`) | `task.js`, `scope-check.js` | `task.js start <id>` takes a work package and `task.js done [<id>]` completes it, each only when `scope-check.js` finds it in scope (read from the Workspace, not `TASK_BOARD.md`: Web Sign-off valid, work package in the `TEAM.md` Workspace project, assigned to the token owner, status Ready for Dev or Dev In Progress only); `start` then moves Ready for Dev to Dev In Progress. Without `--status` it lists the allowed statuses so Claude asks the person; `done <id> --status <id or name>` then lets the `log-tokens.js` Stop hook move the task to that status (never Done); otherwise it prints `NOT IN SCOPE` with the reasons and changes nothing. `task.js check <id>` runs only the check. (WS31, WS49, WS57) |
| PostToolUse `Edit\|Write\|MultiEdit\|NotebookEdit\|Bash\|PowerShell`, PreToolUse `Skill`, UserPromptSubmit | `md-skill-alert.js` (+ `md-skill-alert-send.js`) | Information-only Teams card (no buttons) when a `.md` file is edited or created (who, file, lines), a `.md` file is deleted (who, file), a new `SKILL.md` is created, or a skill outside `.claude/skills/` is used (who, skill). Sent in the background to `LEADERSHIP_TEAMS_WEBHOOK_URL`, or else through the TZ Workspace MCP tool `send_pod_alert` (`${OPENPROJECT_URL}/mcp` with `OPENPROJECT_TOKEN`), which posts to the workspace's "POD" Teams webhook. Never blocks; logged to `audit.log`, failures to `hook-errors.log`. Only sees Claude Code sessions with these hooks, not edits made by hand in an editor. (WS31) |
| Permission logging | `log-permission-*.sh` | Writes permission attempts, results and denials to `.claude/logs/`. |

Most `.sh` hooks read their input with `jq` (`block-protected-branch.sh` falls back to python). Where `jq` is missing from the shell, those hooks let calls through unchecked. The role hooks use Node only.

## How role hooks work

1. **`role-tracker.mjs`** (UserPromptSubmit) spots `/role-<name>` in the prompt. It writes the role code to `.claude/logs/.session-state/role-<session_id>`. This folder is gitignored.
2. **`role-dispatch.mjs <Event>`** is wired for PreToolUse, PostToolUse and Stop. It reads the role for the session and runs only that role's checks, as listed in [`roles/registry.mjs`](roles/registry.mjs).
   - **PreToolUse:** the first `{ block }` denies the call (exit 2, message starts `NOT ACCEPTED (<role> role hook)`). An `{ ask }` shows a permission prompt to the person. If the input can't be read, or a check throws an error, the call is denied (fail closed).
   - **PostToolUse and Stop:** every `{ block }` message is sent back to Claude so it can fix the problem. A Stop hook does not fire again while Claude is already continuing because of a Stop hook.
   - **No role loaded:** Edit and Write ask the person first (Rule 00: load a role before producing files). Nothing else runs.

**Why a dispatcher and not hooks in each role skill.** Claude Code supports a `hooks:` block in a skill's frontmatter, so the hooks could have lived in each role skill. A spike in WS22 found that these hooks did not fire for skills the user invokes with `/role-…`. The dispatcher gives the same per-role result from one place.

## Role hook catalogue

Every pod delivery role (all roles except BADM) also gets the common checks:

| Check | Event | Rule |
|---|---|---|
| `common/commit-msg` | Pre Bash | Rule 05 — `git commit -m` subject must be `<type>(<area>): <summary> [TASK-###]` (or `DEF-###` / `CR-###`) |
| `common/project-state-ba-only` | Pre Edit | Rule 03 — only the BA writes `PROJECT_STATE.md` |
| `common/approvals-append-only` | Pre Edit | Rule 03 — `APPROVALS_LOG.md` may only be appended to (no in-place edits, no `replace_all`) |
| `common/approvals-format` | Post Edit | Rule 03 — rows added since `HEAD` must have 6 cells, a `YYYY-MM-DD` date, a decision (`Approved` / `Approved with conditions` / `Rejected`) and evidence |
| `common/immutable-handover-docs` | Pre Edit | Section 8 / Rule 14 — blocks modifying or regenerating handed-over BA-to-Design documents inside POD-Base; changes route back via a `CR-###` |

<a id="dev"></a>
### DEV — `/role-developer`
| Check | Event | What it does |
|---|---|---|
| `dev/work-branch` | Pre Edit | Edits under `apps/` only on `feature\|refactor\|test\|chore\|docs/TASK-###-…`, `fix/DEF-###-…` or `hotfix/CR-###-…` |
| `dev/no-contract-or-governance` | Pre Edit | Blocks `openapi.yaml`, `docs/roles/sa/**` and `docs/governance/**` (except `QUERIES.md`). Contract gaps go to the SA as a `Q-###`. |
| `dev/new-dependency` | Pre Bash | `npm/pnpm install\|i\|add <pkg>` and `yarn add <pkg>` ask first. Justify a new dependency in the PR. |
| `dev/lint-typecheck` | Post Edit | Runs the app's `lint` and `typecheck` scripts (`apps/web`, `apps/api`). Failures go back to Claude. |
| `dev/build-before-stop` | Stop | For each app with uncommitted changes, runs `build` and `test` (`gradlew build` for `apps/mobile`). Claude can't finish while they fail. |

<a id="rev"></a>
### REV — `/role-code-reviewer`
| Check | Event | What it does |
|---|---|---|
| `common/no-code-edits` | Pre Edit | Blocks edits under `apps/`. Suggest the fix in the review. |
| `rev/no-commit-push` | Pre Bash | Blocks `git commit` and `git push` |

<a id="qa"></a>
### QA — `/role-qa-engineer`
| Check | Event | What it does |
|---|---|---|
| `qa/test-paths-only` | Pre Edit | Under `apps/`, only test paths: `e2e/`, `test/`, `tests/`, `__tests__/`, `androidTest`, `commonTest`, `jvmTest`, `iosTest`, `*.spec.*`, `*.test.*` (allows `reports/qa/` evidence) |

*(Note: `qa/tc-traceability` for test-case authoring lives in `BA-TO-DESIGN/.claude/hooks/roles/qa/`.)*

<a id="sa"></a>
### SA — `/role-solution-architect`
| Check | Event | What it does |
|---|---|---|
| `common/no-code-edits` | Pre Edit | Blocks `apps/` |
| `sa/openapi-check` | Post Edit | Lints `openapi.yaml` with Redocly CLI if it is installed. Otherwise: no tabs, an `openapi: 3.x` line, an `operationId` on each operation, no duplicate `operationId`s. |

<a id="ba"></a>
### BA — `/role-business-analyst`
| Check | Event | What it does |
|---|---|---|
| `common/no-code-edits` | Pre Edit | Blocks `apps/` |

<a id="pm"></a>
### PM — `/role-project-manager`
| Check | Event | What it does |
|---|---|---|
| `common/no-code-edits` | Pre Edit | Blocks `apps/` |
| `pm/id-integrity` | Post Edit | `TASK_BOARD.md` and `RAID_LOG.md`: no duplicate IDs, no ID removed since `HEAD` (mark it `Withdrawn`), and every task cites a `REQ` |

<a id="sec"></a>
### SEC — `/role-security-engineer`
| Check | Event | What it does |
|---|---|---|
| `common/no-code-edits` | Pre Edit | Blocks `apps/`. SEC routes findings, it doesn't fix them. |

<a id="ops"></a>
### OPS — `/role-devops-engineer`
| Check | Event | What it does |
|---|---|---|
| `ops/prod-deploy-ask` | Pre Bash | `gh workflow run … prod\|production` and AWS ECS/CloudFormation commands that mention prod ask first |
| `ops/workflow-lint` | Post Edit | Checks `.github/workflows/*.yml` with `actionlint` if it is installed. Otherwise: no tabs, has `on:` and `jobs:`. |

<a id="badm"></a>
### BADM — `/role-base-admin`
BADM does not get the delivery common checks.

**POD-Base repo mode (WS27).** In the POD-Base repo itself (`isPodBaseRepo` in [`lib/hook-io.mjs`](lib/hook-io.mjs): no `.pod/base.json` and `origin` is the manifest's `baseRepo`), a session with no role loaded runs as BADM: no "load your role" prompt, and Edit/Write get `permissionDecision: allow`, so no permission prompt either. Not allowed by the hook: `.env*` (except `.env.example`), `secrets/**`, `*.pem|key|p12|pfx` and `.claude/settings.local.json`. Those fall through to the normal deny rules and prompts. Bash prompts (`git push`, `gh pr create` and so on) are unchanged. In a client project the mode never applies.

| Check | Event | What it does |
|---|---|---|
| `common/commit-msg` | Pre Bash | Same format, and it may cite a work stream: `[WS##]` |
| `badm/json-valid` | Post Edit | `.claude/settings*.json`, `.pod/*.json` and `.mcp.json` must parse |
| `badm/skill-frontmatter` | Post Edit | `.claude/skills/*/SKILL.md` has frontmatter, a `name` that matches the folder, and a `description` |

## Limits
- `commit-msg` checks only messages given with `-m` / `--message`, including a heredoc inside `-m`. A message typed in an editor, or given with `-F`, is not checked. CI and the PR title check still apply.
- `build-before-stop` can take as long as the Stop hook timeout in `settings.json` (1200 s). `lint-typecheck` has a 600 s timeout.
- Redocly CLI and `actionlint` are optional. Without them, the fallback checks are lighter.
- Role detection relies on the `/role-…` prompt. If it fails, edits ask the person first rather than going through unchecked.
- `skill-owner` blocks a restricted skill when it is invoked (typed `/<skill>` or the Skill tool). It does not stop the Read tool from opening the skill's files.
- These hooks guide the session. They are not a security boundary. Branch protection, CODEOWNERS and CI are the real enforcement.

## Adding a check
1. Write `roles/<code>/<name>.mjs` exporting `default function check(ctx)`. It returns `null`, `{ block: msg }` or `{ ask: msg }` (`ask` is PreToolUse only). `ctx` is built in [`lib/hook-io.mjs`](lib/hook-io.mjs) and holds `role`, `tool`, `command`, `rel` (the project-relative path), `branch`, `root` and `readFile(rel)`.
2. Register it for the role in [`roles/registry.mjs`](roles/registry.mjs) with `pre`, `post` or `stop`. Do not add role checks to `settings.json`.
3. Add allow and deny cases to [`tests/role-hooks.test.mjs`](tests/role-hooks.test.mjs).
4. Update this catalogue and add a `BASE_CHANGELOG.md` entry.

**Restricting a skill to one role:** add `<skill>: ['<ROLE>']` to `SKILL_OWNERS` in [`roles/registry.mjs`](roles/registry.mjs), say so in the skill's `description`, and add allow and deny cases to the tests. No `settings.json` change is needed.

## Testing
```
node --test ".claude/hooks/tests/*.test.mjs"
```
The tests make their own temporary git repo, and set `CLAUDE_PROJECT_DIR` and `POD_HOOK_STATE_DIR`, so they don't touch the working copy. Node 24 needs the glob; it does not accept a folder.
