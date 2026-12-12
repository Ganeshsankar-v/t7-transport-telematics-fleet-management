---
name: deployment-validation
description: Release validation skill, owned by Release/DevOps. Runs the pre-release checklist — approvals captured, migrations reviewed, environment secrets present, health checks, rollback tested, store/Firebase distribution steps, release notes — validates staging, and signs off deployment readiness before production. Use when preparing or validating a release.
---

# Skill: Deployment validation

**Owner:** OPS · **Stage:** Release readiness · **Template:** `docs/templates/ops/12-deployment-and-release.md` · **Output:** `docs/roles/ops/deployment/release-<version>.md` (and evidence under `reports/deployment/`), Workspace deployment update (version, environment, outcome, actual time, available token usage), and release readiness sign-off

## Pre-flight — stop if any fails
- The active role is **OPS**. Any other role → decline (Type D).
- QA & SEC verification is accepted by the BA for the increment (QA report and SEC verdict recorded).
- Release version `REL-x.y.z` and its `release/x.y.z` branch or tag are identified.

## Checklist (evidence required for each item — never tick an item you did not check)
1. **Approvals.** QA & SEC verification acceptance recorded. Production additionally requires client UAT sign-off and BA release approval in `APPROVALS_LOG.md`.
2. **Contents.** The list of `TASK`/`DEF`/`CR` items in the release matches the board (`Verified`). Nothing unverified is included.
3. **Build.** CI is green on the release commit; artefacts are versioned (web bundle, API image, APK/AAB/IPA).
4. **Migrations.** Reviewed; forward and backward paths tested on a staging data copy; a backup is taken before production.
5. **Configuration and secrets.** Every variable in `.env.example` exists in the target environment's secret store. Do this by name only — never print the values.
6. **Staging deploy.** Deployed through the pipeline; health checks green; smoke tests (P1 cases) pass; logs and monitoring (Sentry, if used) show no new errors.
7. **Rollback.** Procedure written **and exercised** on staging (previous version redeployed, migration down where applicable). Record the time it took.
8. **Mobile.** Version code and name bumped; signing done in CI; Firebase App Distribution build sent to testers; store listing, review notes and staged-rollout percentage defined.
9. **Release notes.** The production deploy generates them (`scripts/release-notes/`, job summary and artifact `release-notes.md`). Commit them to `docs/roles/ops/deployment/releases/REL-x.y.z.md` through a PR under the release task. Complete only the OPS sections (user-facing changes from the approved scope and CRs, known issues, accepted risks with SEC references); never edit the generated facts (fix the source and regenerate). Record the file, the run URL and the `vX.Y.Z` tag from the `tag-release` job (or by hand, with the reason) in template 12 §5.
10. **Production.** Deploy only with the approvals from item 1 recorded → monitor health for the agreed window → record the outcome. On a failed health check → roll back, then inform the BA.

## Handoff
Release document `Approved` (with evidence stored under `docs/roles/ops/deployment/` / `reports/deployment/`, Workspace updated with version, environment, outcome, actual time and available token usage, and Teams notified) → record the sign-off → the BA informs the client and updates `PROJECT_STATE.md`. Never treat a QA recommendation as formal QA sign-off (`D3`), and never report a successful deployment without actual verification.

## Teams approval integration

This skill's release readiness approval is enforced through the shared Teams approval flow. When the release / deployment is ready, set it **Pending Review** and raise the approval request with `send_approval_request` (reviewers: UAT sign-off plus an authorized production release approval). Wait on `get_approval_status`, then follow the standard handling: **Approved** → hand off to the next stage; **Changes Requested** → revise to a new version (same id), preserve the previous one, and resubmit as **Pending Re-approval**; **Rejected** → stop; **Hold** → pause; unknown business behaviour → `request_human_clarification`. Report progress with `send_status_update` / `send_notification` and blockers with `send_error_notification`. **No approval, no next stage.** Full contract: [`docs/teams-approval-flow.md`](../../../docs/teams-approval-flow.md).
