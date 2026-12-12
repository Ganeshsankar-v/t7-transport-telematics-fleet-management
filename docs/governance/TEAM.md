# Team & Role Holders

> Filled in at **Web Sign-off** (`project-initialization`); maintained by the BA. The BA assigns tasks only to people listed here. A person may hold more than one role, but **never** reviews or approves their own work — except when `delivery_mode` is `solo` (see `docs/governance/PROJECT_CONFIG.md`), where the single operator holds all roles and checks their own work.

| Field | Value |
|---|---|
| Workspace project | POD base |

> **Workspace project** is the TZ Workspace (OpenProject) project that holds this project's tasks, by name or identifier (case and spaces ignored). Developers take and check their tasks there (`node .claude/hooks/task.js check <id>`), not on `TASK_BOARD.md`.

| Role | Code | Name | GitHub handle | Authorized PR approver? | Backup |
|---|---|---|---|---|---|
| Client contact | CLIENT | ganesan.rt@tamilzorous.com | _(pending)_ | — (business/scope approver) | |
| Business Analyst | BA | agilan-tz | agilan-tz | No | |
| Requirement Analyzer | RA | agilan-tz | agilan-tz | No | |
| Solution Architect | SA | ashrafakram.n@tamilzorous.com | _(pending)_ | Yes | agilan-tz (produces design) |
| UI / UX Designer | UX | agilan-tz | agilan-tz | No | |
| Project Manager | PM | agilan-tz | agilan-tz | No | |
| QA Engineer | QA | agilan-tz | agilan-tz | No | |
| Developer — web | DEV-WEB | agilan-tz | agilan-tz | No | |
| Developer — API | DEV-API | agilan-tz | agilan-tz | No | |
| Developer — mobile | DEV-MOB | agilan-tz | agilan-tz | No | |
| Code Reviewer | REV | ganeshsankar.v@tamilzorous.com | _(pending)_ | Yes | |
| Security / VAPT | SEC | agilan-tz | agilan-tz | No | |
| Release / DevOps | OPS | ganeshsankar.v@tamilzorous.com | _(pending)_ | Yes (infra/CI only) | |

> **PROVISIONAL — testing only; to be revised (per PM, 2026-12-04).**
> - **Handles `(pending)`:** GitHub handles for `ganesan.rt`, `ashrafakram.n` and `ganeshsankar.v` are not yet supplied. **CODEOWNERS and GitHub PR-approval enforcement are blocked** until real `@handles` are given *and* these users are added as repo collaborators (OPS/admin step).
> - **Assumptions to confirm:** (1) `agilan-tz` produces the SA / BA / UX deliverables; the named people are the independent **approvers** — business (ganesan.rt), design (ashrafakram.n), development (ganeshsankar.v). This deviates from the template's "SA produces and approves" model. (2) **OPS is tentatively double-hatted to `ganeshsankar.v`** — confirm the real OPS owner.
> - Self-approval is avoided: `agilan-tz` (the author) holds **no** authorized-approver slot.
