# Rule 05 — Engineering guardrails (non-negotiable)

## Source control
- Branches: `main` (production), the project's integration branch (named in `CLAUDE.md` — `dev` or `develop`), `release/x.y.z`, `feature/TASK-###-short-name`, `fix/DEF-###-short-name`, `hotfix/CR-###-short-name`. Work branches may also use `chore/`, `refactor/`, `test/` or `docs/` with a `TASK-###`. Full strategy and commands: `docs/roles/ops/deployment/git-branching-strategy.md`.
- Work branches are cut from the integration branch (from `release/x.y.z` for a uat fix). `release/x.y.z` is cut from the integration branch. `hotfix/CR-###-…` is cut from `main`. After a release or hotfix merges into `main`, `main` is merged back into the integration branch (and any open `release/*`).
- **Never push directly to `main`, the integration branch or `release/*`.** All changes go through a pull request. Never force-push a shared branch. Force-pushing your own feature branch needs explicit confirmation (prefer `--force-with-lease`).
- Keep a pushed branch current by merging the integration branch into it, not by rebasing.
- Merge methods: squash into the integration branch and `release/*`; merge commit into `main`. Tags `vX.Y.Z` are created on `main` only, by OPS: by hand, or by the production deploy workflow that OPS runs behind the production environment reviewers (`tag-release` job; never moves an existing tag).
- Claude Code never creates tags, merges PRs or deletes remote branches. It may open a PR.
- A PR's base branch is always the project's integration branch as named in `CLAUDE.md` (or `main` for a `hotfix/CR-###-…`, or the applicable `release/x.y.z`). Never ask which branch to target — read it from `CLAUDE.md`. If that field is still a placeholder or ambiguous, stop and raise a `Q-###` to the PM/BA instead of guessing or asking the person running the session.
- One task per branch and per PR. PR titles start with the ID: `TASK-012: Add login API`.
- Commit messages: `<type>(<area>): <summary> [TASK-###]`. Types: feat, fix, refactor, test, docs, chore, ci.
- Every merge needs: REV review with no open Blocker or Major findings, the required CI checks green, and approval from an authorized human. The AI review never replaces the human approval.
- **Solo mode** (`delivery_mode: solo` in `docs/governance/PROJECT_CONFIG.md`): the single operator may review, approve and merge their **own** PR, and self-record the human approval. Everything else here is unchanged — a PR is still opened, the required CI checks must still be green, and the "Secrets and data" and "Honesty in verification" sections are **not** relaxed. In `team` mode the "may not" columns below apply in full.

### Git handling by role
Branch protection on `main`, the integration branch and `release/*` enforces the rules above on GitHub; this table says who does what. Nobody, including admins, bypasses protection. When `delivery_mode` is `solo` the approve/merge-own-PR restrictions in the "May not" column are suspended for the single operator (see the solo-mode note above); all other restrictions still apply. For solo mode to work on GitHub, OPS **configures** branch protection to permit the single operator's own review and merge — for example, not requiring a review from someone other than the author — done under a task or CR and read back afterwards (per the OPS row below). This is a configuration of protection, not a bypass; protection itself is never bypassed, in any mode.

| Role | May | May not |
|---|---|---|
| DEV (web / API / mobile) | Create `feature/TASK-###-…` and `fix/DEF-###-…` branches from the integration branch; commit and push to their own branch; open the PR; address review findings with targeted commits | Push to `main`, the integration branch or `release/*`; merge; approve their own PR; change branch protection or repo settings |
| REV | Review PRs, comment, approve or request changes; set the task to `Merged` after the merge | Push commits to the author's branch (suggest the fix instead); approve their own PR |
| Authorized approver (`TEAM.md`, not the PR author) | Give the human approval and perform the merge once REV has reviewed with no open Blocker or Major finding and required checks are green | Merge their own PR; merge with failing checks |
| OPS | Create `release/x.y.z` and `hotfix/CR-###-…` branches; tag releases; change protection and repo settings only under a task or CR, and read them back after | Bypass protection; merge their own infra or CI PR; push directly to a protected branch |
| QA | Open `fix/DEF-###-…` PRs for test code only when a task assigns it | Merge; set `Merged` |
| BA, PM, RA, SA, UX, SEC | Change documents on a `feature/TASK-###-…` branch through a PR, like any other change | Push directly to a protected branch; change code outside their task |

## Code
- Follow the standards skill for the area: `react-coding-standards` (`apps/web/**`), `nestjs-coding-standards` (`apps/api/**`), `kmp-coding-standards` (`apps/mobile/**`). They live in `.claude/skills/<name>/SKILL.md`. When the skill has not auto-loaded (for example, when reviewing a diff from GitHub), read that file directly.
- Build only what the assigned task and its approved inputs (LLD, OpenAPI, screens, AC) specify. No unrequested features, refactors, dependencies or config changes.
- Adding a new dependency needs a justification in the PR and must not introduce known High or Critical vulnerabilities.
- API changes follow the approved `openapi.yaml`. If the contract is wrong or incomplete, raise a `Q-###` to the SA. Do not change it yourself.
- Tests ship with the code. Coverage thresholds (default: 80% lines and 70% branches on changed code, unless an ADR says otherwise) are enforced in CI.

## Secrets and data
- **Never** read, print, commit or paste secrets, tokens, keys or real `.env` files. Use `.env.example` with placeholder values only.
- Never put real client personal data into code, fixtures, tests, screenshots, prompts or logs. Use synthetic data.
- Never send project or client data to services that are not approved MCP servers (see `mcp/README.md`).
- Logs never contain passwords, tokens, full card numbers or national IDs.

## Tools and MCP
- Reach external systems only through the approved MCP servers, and only with the permissions set for each one. Production databases are read-only to sessions, and only where SEC and OPS have approved access.
- Destructive operations — dropping or truncating data, deleting branches or releases, `rm -rf`, `git reset --hard` on shared work, infrastructure teardown — require explicit confirmation from the human running the session. In staging or production they also need an approved task or CR.

## Honesty in verification
- Never claim that tests, scans, builds or deployments passed unless you ran them and saw them pass. Quote the evidence: command, result and report path.
- Never fabricate actual time usage, token usage (mark unavailable or approximate if not readable), test results, or task statuses.
- Never disable, skip or weaken a test, lint rule, scan or CI check to get a green build. If one is wrong, raise it through a `Q-###`.
- Local Claude Code hooks guide the session and fail closed where configured, but never substitute for server-side branch protection, workflow backend authorization, or CI enforcement.
