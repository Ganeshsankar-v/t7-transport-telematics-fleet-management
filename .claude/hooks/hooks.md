# Hooks inventory

Single index of every Claude Code hook in this repo: the root `.claude/hooks/` (Development-to-Deployment) and `BA-TO-DESIGN/.claude/hooks/` (Management Base).

> **Maintenance rule.** This file must match the code. In the same change that **adds, removes, renames or changes** a hook (a `settings.json` entry, a script in `hooks/`, or a check in `hooks/roles/`), update this file: **added → add its row; deleted → delete its row; changed → edit its row.** Run the validation snippet at the bottom before you finish.
>
> Detail (long descriptions, rationale): [`README.md`](README.md) in each hooks folder. This file is the checklist; the READMEs are the explanation.

Legend. **Root** = `.claude/`. **BA** = `BA-TO-DESIGN/.claude/`. Behaviour: **Block** denies the call, **Ask** shows a permission prompt, **Feed back** sends a message to Claude, **Alert** only notifies/logs and never blocks.

---

## 1. Hooks wired in `settings.json`

"Both" means the same entry exists in both settings files.

### PreCompact
| Script | Where | Purpose |
|---|---|---|
| inline `echo` systemMessage | Both | Tells the person the conversation is auto-compacting (~150k tokens) and that the same chat continues. |

### SessionStart
| Script | Matcher | Where | Purpose |
|---|---|---|---|
| `sync-queries-from-workspace.mjs` | — | Both | Starts a background watcher that keeps `docs/governance/QUERIES.md` in step with query decisions made in the TZ Workspace. Needs `OPENPROJECT_TOKEN`; never blocks. |
| `check-project-init.mjs` | `startup\|resume\|clear` | Root | Reports when the repo is still an uninitialised clone of POD-Base (runs `init --dry-run`; never changes files). (WS39) |
| `session-query-alert.mjs` | `startup\|resume\|clear` | Both | Alert: counts of pending/approved queries from `QUERIES.md` by addressee, newest rows; Windows popup (`POD_QUERY_POPUP=0` disables). (WS28) |

### UserPromptSubmit
| Script | Where | Purpose |
|---|---|---|
| `role-tracker.mjs` | Both | Records the `/role-*` loaded in this session; blocks a second, different role (team mode); blocks typed `/<skill>` listed in `SKILL_OWNERS` for non-owners. |
| `ux-industry-colour.mjs` | BA | UX sessions only (role recorded, or `/role-ui-ux-master` in the prompt): on a design prompt that names an industry (up to two), shows a one-line palette hint and gives Claude the palette (UI/UX Pro Max `colors.csv` when installed, else a built-in fallback) plus domain colour rules. Suggestion only; never blocks. (WS58) |
| `sync-queries-from-workspace.mjs` | Both | Same as SessionStart (ensures the watcher is running). |
| `sync-tasks-to-workspace.mjs` (60 s) | Both | Pushes `docs/sprint/TASK_BOARD.md` to the TZ Workspace (`scripts/openproject-sync/sync-tasks.mjs`). Needs `OPENPROJECT_TOKEN`; never blocks. (WS31, WS49) |
| `md-skill-alert.js` | Both | Alert: Teams card when a skill outside `.claude/skills/` is typed. |

### PreToolUse
| Matcher | Script | Where | Purpose |
|---|---|---|---|
| `Bash\|Edit\|Write\|MultiEdit\|NotebookEdit\|Skill` (BA: `+ mcp__.*Figma__.*`) | `role-dispatch.mjs PreToolUse` | Both | Runs `GLOBAL_HOOKS` and the active role's PreToolUse checks from `roles/registry.mjs` (section 2). Root also runs Web Sign-off validation (`validate-web-signoff.mjs`) and the engine. Fail closed. |
| `Bash` | `block-protected-branch.sh` | Both | **Block** history-changing git commands while `main`, `dev`, `develop` or `release/*` is checked out. |
| `Edit\|Write` | `protect-secrets.sh` | Both | **Block** edits to `.env*` and `secrets/**`. |
| `Edit\|Write` | `check-uncommitted.sh` | Both | **Ask** once per session before the first edit if the working tree is dirty. |
| `Bash\|Edit\|Write` | `log-permission-attempt.sh` | Both | Log an `ATTEMPT` line for every call (`.claude/logs/`). |
| `Skill` | `check-skill.js` | Both | Alert in `audit.log` when a skill not in `.claude/approved-skills.json` is used. |
| `Skill` | `check-dev-uncommitted.js` | Root | **Ask** (push / push + PR / leave as is) when `/role-developer` loads with uncommitted changes. |
| `Skill` | `md-skill-alert.js` | Both | Alert: Teams card when a skill outside `.claude/skills/` is used. |

### PostToolUse
| Matcher | Script | Where | Purpose |
|---|---|---|---|
| `Edit\|Write\|MultiEdit\|NotebookEdit` | `log-config-change.js` | Both | Audit line when `.claude/`, `.mcp.json` or `CLAUDE.md` is edited. |
| same | `notify-new-query.js` | Both | Alert: Teams notice to the addressee when `QUERIES.md` gets an `Open` row. |
| same | `sync-tasks-to-workspace.mjs` (60 s) | Both | As in UserPromptSubmit. |
| same | `role-dispatch.mjs PostToolUse` (600 s) | Both | Runs the active role's PostToolUse checks (section 2). **Feed back** on failure. |
| `AskUserQuestion\|mcp__.*Figma__.*` | `role-dispatch.mjs PostToolUse` | BA | UX Figma/foundation checks (`ux/figma-post`, `ux/foundation-answer`). |
| `Bash\|Edit\|Write` | `log-permission-result.sh` | Both | Log a `RAN` line for calls that executed (pairs with the attempt log). |
| `Bash` (15 s) | `report-local-failure.mjs` | Root | Emits a local failure event to the failure-recovery orchestrator. Never blocks. (WS35) |
| `Edit\|Write\|MultiEdit\|NotebookEdit\|Bash\|PowerShell` | `md-skill-alert.js` | Both | Alert: Teams card when a `.md` file is edited, created or deleted, or a new `SKILL.md` appears. |

### ConfigChange
| Script | Where | Purpose |
|---|---|---|
| `log-config-change.js` | Both | Audit line for Claude Code config changes. |

### PermissionDenied
| Matcher | Script | Where | Purpose |
|---|---|---|---|
| `Bash\|Edit\|Write` | `log-permission-denied.sh` | Both | Log a `DENIED` line when auto mode denies a call outright. |

### Stop
| Script | Where | Purpose |
|---|---|---|
| `confirm-before-push.sh` | Both | Blocks the stop once per session if the work branch has unpushed commits, so the person chooses push / push + PR / leave as is. Never pushes itself. |
| `log-tokens.js` | Both | Sums session tokens; when a workspace task was marked done (`task.js done`), moves it to the chosen status and comments details + token table. |
| `role-dispatch.mjs Stop` (1200 s) | Both | Runs the active role's Stop checks (DEV: `dev/build-before-stop`, root only). |

---

## 2. Role checks (`roles/registry.mjs`)

Run by `role-dispatch.mjs` for the role recorded by `role-tracker.mjs`. `soft` = relaxed in solo mode.

### Global (every session, any role)
| Check | Event | Where | Purpose |
|---|---|---|---|
| `common/skill-owner` (soft) | Pre Skill/Bash | BA | Work skills only for their owner (`impeccable` → UX); blocks the unapproved `impeccable` CLI for everyone. |

(Root `GLOBAL_HOOKS`, `ENGINE_VALIDATORS`, `SKILL_OWNERS` are empty.)

### Delivery common (every role except BADM)
| Check | Event | Where | Purpose |
|---|---|---|---|
| `common/commit-msg` | Pre Bash | Both | Commit subject must be `<type>(<area>): <summary> [TASK-###\|DEF-###\|CR-###]`. |
| `common/project-state-ba-only` (soft) | Pre Edit | Both | Only the BA edits `PROJECT_STATE.md`. |
| `common/approvals-append-only` | Pre Edit | Both | `APPROVALS_LOG.md` is append-only. |
| `common/approvals-format` | Post Edit | Both | New approval rows have 6 cells, a date, a valid decision and evidence. |
| `common/immutable-handover-docs` | Pre Edit | Root | Blocks editing handed-over BA-to-Design documents; changes go via a CR. |

### Per role
| Role (skill) | Where | Extra checks beyond common |
|---|---|---|
| BA `/role-business-analyst` | Both | `common/no-code-edits` (soft, Pre Edit): no edits under `apps/`. |
| SA `/role-solution-architect` | Both | `common/no-code-edits` (soft); `sa/openapi-check` (Post Edit): lint `openapi.yaml`. |
| PM `/role-project-manager` | Both | `common/no-code-edits` (soft); `pm/id-integrity` (Post Edit): no duplicate/removed IDs on `TASK_BOARD.md`/`RAID_LOG.md`, tasks cite a `REQ`. |
| QA `/role-qa-engineer` | Root | `qa/test-paths-only` (soft, Pre Edit): only test paths under `apps/`. |
| QA `/role-qa-engineer` | BA | `common/no-code-edits` (soft); `qa/tc-traceability` (Post Edit): every `TC-###` cites a `REQ`/`AC`. |
| RA `/role-requirement-analyzer` | BA only | `ra/paths-only` (soft, Pre Edit): writes only `docs/roles/ra/`, `QUERIES.md`, `APPROVALS_LOG.md`; `ra/register-sources` (Post Edit): every `REQ-*` cites a source. |
| UX `/role-ui-ux-master` | BA only | `common/no-code-edits` (soft); `ux/figma-gate` (Pre Figma): reference-first gate, foundation question, foundation gate (bypass `references/.skip-reference-gate`); `ux/figma-post` (Post Figma): record foundation, one-time verify reminder; `ux/foundation-answer` (Post AskUserQuestion): record yes/no. `ux/state.mjs` is the marker helper, not a check. (WS50) |
| DEV `/role-developer` | Root | `dev/work-branch` (Pre Edit); `dev/no-contract-or-governance` (soft, Pre Edit); `dev/new-dependency` (Pre Bash, **Ask**); `dev/lint-typecheck` (Post Edit); `dev/build-before-stop` (Stop). |
| REV `/role-code-reviewer` | Root | `common/no-code-edits` (soft); `rev/no-commit-push` (soft, Pre Bash): no `git commit`/`git push`. |
| SEC `/role-security-engineer` | Root | `common/no-code-edits` (soft). |
| OPS `/role-devops-engineer` | Root | `ops/prod-deploy-ask` (Pre Bash, **Ask**); `ops/workflow-lint` (Post Edit). |
| BADM `/role-base-admin` | Root | No delivery common. `common/commit-msg` (allows `[WS##]`); `badm/json-valid` (Post Edit); `badm/skill-frontmatter` (Post Edit). |

---

## 3. Helper scripts (on disk, not wired directly)

| File | Where | Purpose |
|---|---|---|
| `role-dispatch.mjs` | Both | The dispatcher behind every role/global check. |
| `md-skill-alert-send.js` | Both | Background sender for `md-skill-alert.js` (Teams webhook or workspace `send_pod_alert`). |
| `notify-leadership.js` | Both | Shared helper: resolve the user from `TEAM.md`, post to a Teams webhook. |
| `task.js` | Both | `start`/`done`/`check` for a workspace work package (run by Claude via `workspace-task`). Root: `start` and `done` both run the scope check first (WS57). |
| `scope-check.js` | Both | Scope check used by `task.js start`/`done`/`check`. Root: eligible statuses are Ready for Dev and Dev In Progress only (WS57). |
| `validate-web-signoff.mjs` | Root | Validates Web Sign-off and approved handover documents. |
| `bin/validate-repo.mjs` | Root | CI runner for the validation engine; not wired to any workflow. (WS42) |
| `lib/hook-io.mjs`, `lib/run.mjs` | Both | Shared stdin/role/path helpers; script runner for DEV checks. |
| `lib/changeset-ci.mjs`, `lib/changeset-hook.mjs`, `lib/context.mjs`, `lib/engine.mjs`, `lib/log.mjs`, `lib/policy.mjs` | Root | Validation engine (WS42). Ships with no validators. |

Data/log files (not hooks): `md-skill-alert-deleted.json` (Root), `notified-queries.json` (Both), `audit.log` and `hook-errors.log` (gitignored).

---

## 4. Tests (`hooks/tests/*.test.mjs`)

| Where | Files |
|---|---|
| Root | `changeset`, `check-project-init`, `dispatch-engine`, `engine`, `policy`, `report-local-failure`, `role-hooks`, `web-signoff` |
| BA | `ba-to-design-hooks`, `split-dev-setup`, `ux-figma`, `ux-industry-colour` |

Run: `node --test ".claude/hooks/tests/*.test.mjs"` from the repo root (Root) or from `BA-TO-DESIGN/` (BA).

---

## 5. Validation snippet

Run from the repo root. It must print `OK` for both folders; any `MISSING` line means this file is out of date.

```bash
python3 - <<'EOF'
import json,re,os,glob
doc=open('.claude/hooks/hooks.md').read()
bad=0
for base in ['.claude','BA-TO-DESIGN/.claude']:
    names=set()
    for ev,arr in json.load(open(base+'/settings.json'))['hooks'].items():
        for e in arr:
            for h in e['hooks']:
                m=re.search(r'hooks/([\w.-]+\.(?:mjs|js|sh))',h.get('command',''))
                if m: names.add(m.group(1))
    names|={os.path.relpath(p,base+'/hooks/roles')[:-4] for p in glob.glob(base+'/hooks/roles/*/*.mjs') if not p.endswith('state.mjs')}
    for n in sorted(names):
        if n not in doc: print('MISSING',base,n); bad+=1
print('OK' if not bad else 'FAIL')
EOF
```
