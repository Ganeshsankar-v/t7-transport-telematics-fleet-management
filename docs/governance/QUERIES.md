# Queries & Routed Requests

<!-- tz-workspace-sync:start (written by scripts/openproject-sync/watch-queries.mjs) -->
> 🔴 **Live sync with TZ Workspace (MCP) — workspace not reachable** since 2026-12-11 09:39; retrying every 10s.
<!-- tz-workspace-sync:end -->

> Anyone appends. The addressee answers. The raiser (or the BA, for client items) closes. Questions for the client always go `To: BA`. See Rule 04.

**Type:** Clarification · CR candidate · Blocker · Review request · Handoff · Guardrail
**Status:** Open · Answered · Closed

| Q | Date | From | To | Type | Ref | Question / request | Blocking? | Status | Answer / resolution |
|---|---|---|---|---|---|---|---|---|---|
| Q-001 | 2026-12-12 | From PM | To OPS | Handoff | Repo setup | Repo created by the onboarding app. Apply branch protection on `main`, `develop` and `release/*`, read it back, then record the OPS repo setup sign-off in APPROVALS_LOG.md (needed before G4). | Yes, for G4 | Closed | Protection applied and read back; sign-off in APPROVALS_LOG 2026-12-12 |
| Q-002 | 2026-12-12 | From DEV | To OPS | Blocker | Rule 05 / `.claude/hooks/roles/common/commit-msg.mjs` | The commit-message hook accepts only `TASK-###`, `DEF-###`, `CR-###` or `<CODE>-INIT` as the ID. The approved sprint plan and `TASK_BOARD.md` identify work as `US-###` (e.g. US-006), so no commit for a board task can pass the hook. Please either extend the hook to accept `US-###`, or confirm which ID DEV commits and branches should carry (and the `feature/<ID>-slug` form). Also note: a non-task roster change (TEAM.md, PR #2) had to use `[T7-INIT]` as the closest accepted ID. | Yes, for the first DEV commit | Open | |
| Q-003 | 2026-12-12 | From DEV | To OPS | Blocker | Q-001 / Rule 02 repo setup | Read-back of branch protection on `Ganeshsankar-v/t7-transport-telematics-fleet-management` (read-only `gh api`, 2026-12-12): `main` and `develop` report protected=false, and the branch-protection and rulesets endpoints return HTTP 403 "Upgrade to GitHub Pro or make this repository public". The repo is private on a plan without branch protection, so protection cannot be applied or read back, and the OPS repo setup sign-off cannot be truthfully recorded. `release/*` does not exist yet. CODEOWNERS enforcement and the `base-files-guard` required check are also not enforceable. Please choose: upgrade the plan / move to an org with protection, make the repo public (client permitting), or record a named authorized exception in DECISIONS_LOG.md and APPROVALS_LOG.md (BA decision). | Yes, build blocked until resolved | Answered | Repo made public; ruleset "protected-branches" (id 29360669) applied and read back 2026-12-12 — main, develop: deletion, non_fast_forward, pull_request. See APPROVALS_LOG 2026-12-12. Not covered: CODEOWNERS review and the `base-files-guard` required check are not in the ruleset yet. DEV to close. |
