# Rule 02 — Delivery lifecycle

Work progresses through approved delivery milestones recorded in `docs/governance/APPROVALS_LOG.md`. Only the BA updates the current stage in `docs/governance/PROJECT_STATE.md`.

## Web Sign-off & OPS repo setup sign-off
**Web Sign-off** represents the approved project handover from the BA-to-Design team's Python Streamlit dashboard. POD-Base must receive and validate the Web Sign-off (`APPROVALS_LOG.md`, `PROJECT_STATE.md`) and all applicable approved handover documents (`Final Scope`, `BRD`, `FRD`, `SRS`, `HLD`, `LLD`, `UI/UX design`, `API contracts`, `Database design`, `RTM`, `Acceptance criteria`, `Web Sign-off`) before dependent engineering activities may start.
- POD-Base never regenerates or edits approved BA-to-Design documents in place; any engineering request outside the approved scope triggers a Change Request (`CR-###` / `CR candidate`) routed back to the BA-to-Design team.
- Web Sign-off validation does not wait for OPS repo setup: once Web Sign-off is validated and recorded as `Approved` and project files are initialized (`CLAUDE.md`, `TEAM.md`, `PROJECT_CONFIG.md`, `PROJECT_STATE.md`), OPS completes repo setup, branch protection (read back), and `.env.example` files, then records its **repo setup** sign-off in `APPROVALS_LOG.md` (`Repo setup` as the artefact).
- This OPS repo setup sign-off must be recorded **before engineering build starts**: no build is authorized on an unprotected repo.
- Client approvals on requirements/scope baselines and production release remain mandatory with cited evidence.

## Solo mode
When `delivery_mode` in `docs/governance/PROJECT_CONFIG.md` is `solo`, the multiple team sign-offs collapse to the single operator, who records them all in `APPROVALS_LOG.md`. The one exception: **client approvals** (requirements baseline, scope baseline, and production release) still require the real client with cited evidence and are never self-approved. All verification, review, and release readiness requirements still have to be met — solo mode changes *who signs*, not *what must be true*.

## Increments
- Scope baselines change only through an approved CR (`CR-###`).
- For large projects, engineering delivery may run per **increment** (module or release). Each increment must have its approved design handover, sprint plan, and OPS repo setup before its build starts, and approved test cases / test-case baseline for that module or scope before DEV unit testing and PR creation (and before QA execution). `PROJECT_STATE.md` records the active increment(s).
- A sprint may build only tasks that belong to an increment whose sprint plan is approved and assigned on `docs/sprint/TASK_BOARD.md`.

## Production release readiness
- Staging/UAT is validated, QA execution report and SEC Go (or Go-with-accepted-risk signed by BA and SEC) are recorded, rollback is verified, release notes are written, and authorized BA + Client production approvals are captured in `APPROVALS_LOG.md` before production deployment.

## Change requests and scope synchronization
1. Anyone may raise a `CR candidate` in `QUERIES.md` (and a linked Workspace clarification when blocking an active task). Only the BA opens `CR-###` and routes baseline changes back to the Management Base (`BA-TO-DESIGN` / Streamlit).
2. The BA collects an impact assessment: RA/SA (documents & design), QA (test cases), PM (effort and schedule), SEC/OPS where relevant.
3. While a baseline change is pending, hold affected tasks (`On Hold` / `Blocked`). The client/authorized approver approves or rejects the CR; rejected changes remain out of scope.
4. Once approved, synchronize the revised approved document version into the repo, revalidate affected tasks and test cases, and preserve completed task history without duplicating previously completed work. The PM updates/adds affected tasks and the BA assigns them before work resumes.

## Production incidents (hotfix path)
For a Severity 1 production incident, the BA may approve an **expedited CR** recorded in `APPROVALS_LOG.md` before the fix starts. PR review, CI and SEC checks still apply — nothing skips verification or approval checks. The CR paperwork is completed within one working day.
