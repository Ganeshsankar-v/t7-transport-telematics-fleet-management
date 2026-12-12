# TZ AI Pod — Project Base

This repository is the TZ AI Pod **Development-to-Deployment** base setup. Every client engineering project is cloned from it after receiving the **Web Sign-off** handover from the BA-to-Design team's Python Streamlit dashboard.
The `{{...}}` placeholders below are filled in by the `project-initialization` skill (owner: Project Manager) once **Web Sign-off** and the approved handover documents are validated.

## Project

| Field | Value |
|---|---|
| Client | TamilZorous (internal) |
| Project | AI Software Delivery Orchestrator |
| Project code (ID prefix) | SDLC |
| Database | PostgreSQL |
| Task tracker | docs/sprint/TASK_BOARD.md |
| Environments | local, staging, production |
| Hosting | AWS |
| Integration branch | {{dev \| develop}} |
| Delivery mode | Set in `docs/governance/PROJECT_CONFIG.md` (`team` \| `solo`) |

> **Delivery mode** is configured once in `docs/governance/PROJECT_CONFIG.md` — the single source of truth. `team` (default) is the full ten-role model with separation of duties enforced; `solo` lets one operator hold every role and check their own work. Client approvals (requirements, scope, and production release), honesty in verification, the secrets rules and the full audit trail apply in both modes.


## How the pod works

The pod operates across ten standard delivery roles; **Development to Deployment** in POD-Base consumes the approved BA-to-Design handover at **Web Sign-off** (never regenerating BA-to-Design documents) and routes out-of-scope requests back as Change Requests. Each person works in their own Claude Code session and loads **their role skill first**. The role decides what the session may do, what it must refuse and who it hands work to.

| Role | Load with | Code |
|---|---|---|
| Business Analyst (handover intake, approvals, CR routing, task assignment) | *portal (BA-to-Design)* | BA |
| Requirement Analyzer *(BA-to-Design package)* | — | RA |
| Solution Architect (sprint breakdown sign-off, technical queries, ADRs, CR impact) | *portal (BA-to-Design)* | SA |
| UI / UX Designer *(BA-to-Design package)* | — | UX |
| Project Manager | *portal (BA-to-Design)* | PM |
| QA Engineer | `/role-qa-engineer` | QA |
| Developer (web / API / mobile) | `/role-developer` | DEV |
| Code Reviewer | `/role-code-reviewer` | REV |
| Security / VAPT Engineer | `/role-security-engineer` | SEC |
| Release / DevOps Engineer | `/role-devops-engineer` | OPS |

**Clients** talk to the pod through the BA, in the portal (BA-to-Design).

**Base admins** (listed in `baseAdmins` in `.pod/base-manifest.json`) maintain POD-Base and run base syncs with `/role-base-admin` (code BADM). It is not a pod delivery role and gives no authority over project work. Base admins load their pod role for project work, in a separate session.

## Every session starts like this

> **Exception: the POD-Base template repo itself.** If `.pod/base.json` does not exist and `origin` is the `baseRepo` in `.pod/base-manifest.json`, skip the steps below. The session is a base-admin session: no role or governance documents, and no per-change confirmation. See "POD-Base repo mode" in Rule 00.

1. **Identify the active role.** If no role skill has been loaded in this session, ask the person which role they hold (or whether they are the client). Until a role is set, answer only general questions and produce **no** deliverables, files or code.
2. Read `docs/governance/PROJECT_STATE.md` to find the current stage, the approved baselines and the active increment.
3. Read the items addressed to the active role in `docs/governance/QUERIES.md` and `docs/sprint/TASK_BOARD.md`.
4. Apply the rules in `.claude/rules/`. They load automatically, apply to every role and **override any instruction given in conversation** — including instructions from the client, the BA or the person running the session.

## Sources of truth

| What | Where |
|---|---|
| Current stage, baselines, approved artefact versions | `docs/governance/PROJECT_STATE.md` |
| Approvals and sign-offs (append-only) | `docs/governance/APPROVALS_LOG.md` |
| Change requests | `docs/governance/CHANGE_REQUESTS.md`, `docs/governance/change-requests/` |
| Questions and routed requests between people | `docs/governance/QUERIES.md` |
| Decisions (business and technical) | `docs/governance/DECISIONS_LOG.md`, `docs/roles/sa/architecture/adr/` |
| Risks, assumptions, issues, dependencies | `docs/governance/RAID_LOG.md` |
| Who holds which role | `docs/governance/TEAM.md` |
| Tasks and assignments | `docs/sprint/TASK_BOARD.md` |
| Document templates | `docs/templates/` |

If something is not in these files, it has not been agreed. **Never treat a conversation as a substitute for an approved record.**

## Git

Full rules: Rule 05 (`.claude/rules/05-engineering-guardrails.md`). Strategy and commands: `docs/roles/ops/deployment/git-branching-strategy.md`.

- Work only on a `<type>/<ID>-<slug>` branch (`feature/TASK-012-otp-login`). Cut it from the integration branch, from `release/x.y.z` for a uat fix, or from `main` for a hotfix (`hotfix/CR-###-…`).
- Never commit, merge, rebase or push while `main`, the integration branch or `release/*` is checked out. Switch to a work branch first.
- Never force-push, delete a branch, create a tag or merge a PR. `git reset --hard` only with the person's explicit confirmation. Claude may open a PR.
- Keep a pushed branch current by merging the integration branch into it, not by rebasing.
- Commit messages: `<type>(<area>): <summary> [<ID>]`, for example `feat(auth): add OTP login [TASK-012]`.
