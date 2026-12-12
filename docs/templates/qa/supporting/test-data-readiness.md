# Test Data Readiness — <build> — <environment> — <date>

> Owner: QA · Skill: `test-data-management` (Module: Readiness) · Stage context: Build / Verification input to `test-case-execution`; adds no readiness criterion · **Template status: Proposed — not governance-approved.** This template existing does not authorize writing readiness files or approve an evidence location. Until a path and write route are approved, return the record in the session.
>
> Runtime verification only: one record per register record, environment, build and run, never inherited. Append-only: a re-check is a new file citing the previous one. Non-production environments only. Never record a secret; credentials by reference. Do not use `### TC-` headings.

## 1. Header
| Field | Value |
|---|---|
| Readiness ID (file) | READY-<build>-<env>-<YYYY-MM-DD>[-nn] |
| Environment (agreed, non-production) | |
| Build (version / commit / digest) | |
| Run label (execution report ID, or RUN-<build>-<env>-<nn>) | |
| Register version and status | |
| Previous readiness record | <!-- or "None" --> |
| Author (role) | QA |
| Execution handoff reference | <!-- run plan / execution report (TCE-01, TCE-02) --> |

## 2. Records
| Record ID | Class | Reuse | Attempt (n; consuming attempts incl. same-run retries) | Required initial state (entities, values, relationships, preconditions) | Provisioning (route, by whom) | Verification (method: UI / authorized API / authorized read-only query) | Verifier | Timestamp | Evidence reference | Outcome (Ready / Not Ready / Blocked) | Reason / Q-### / owner | Affected TC(s) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|

<!-- Stateless: no provisioning; record "N/A — stateless" and the register version status. Stateful: Generated → Provisioned → Verified; never Ready before Verified. Blocked needs a Q-### and an owner. Never Ready without evidence. A consumed single-use record is Not Ready until reset and re-verified; verify before every consuming attempt. -->
