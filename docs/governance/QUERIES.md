# Queries & Routed Requests

<!-- tz-workspace-sync:start (written by scripts/openproject-sync/watch-queries.mjs) -->
> 🔴 **Live sync with TZ Workspace (MCP) — workspace not reachable** since 2026-12-11 09:39; retrying every 10s.
<!-- tz-workspace-sync:end -->

> Anyone appends. The addressee answers. The raiser (or the BA, for client items) closes. Questions for the client always go `To: BA`. See Rule 04.

**Type:** Clarification · CR candidate · Blocker · Review request · Handoff · Guardrail
**Status:** Open · Answered · Closed

| Q | Date | From | To | Type | Ref | Question / request | Blocking? | Status | Answer / resolution |
|---|---|---|---|---|---|---|---|---|---|
| Q-001 | 2026-12-12 | From PM | To OPS | Handoff | Repo setup | Repo created by the onboarding app. Apply branch protection on `main`, `develop` and `release/*`, read it back, then record the OPS repo setup sign-off in APPROVALS_LOG.md (needed before G4). | Yes, for G4 | Open | |
| Q-002 | 2026-12-12 | From DEV | To OPS | Blocker | Rule 05 / `.claude/hooks/roles/common/commit-msg.mjs` | The commit-message hook accepts only `TASK-###`, `DEF-###`, `CR-###` or `<CODE>-INIT` as the ID. The approved sprint plan and `TASK_BOARD.md` identify work as `US-###` (e.g. US-006), so no commit for a board task can pass the hook. Please either extend the hook to accept `US-###`, or confirm which ID DEV commits and branches should carry (and the `feature/<ID>-slug` form). Also note: a non-task roster change (TEAM.md, PR #2) had to use `[T7-INIT]` as the closest accepted ID. | Yes, for the first DEV commit | Open | |
