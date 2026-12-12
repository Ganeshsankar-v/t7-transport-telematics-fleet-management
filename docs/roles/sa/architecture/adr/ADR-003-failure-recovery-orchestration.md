# ADR-003 — Event-driven failure-recovery orchestration (extend, don't duplicate)

| Field | Value |
|---|---|
| ID | ADR-003 |
| Version | v0.1 (Draft) |
| Status | **Draft — base capability.** Authored in POD-Base under WS35. In a client project this becomes a pre-design feasibility record that only baselines once the BA brings the capability into approved scope and architecture approves it. |
| Author role | SA (authored as BADM in POD-Base) |
| Reviewers | SEC, OPS (pending) |
| Approval ref | — (WS35 / `BASE_CHANGELOG.md`; no client-project approval exists in the base repo) |
| Date | 2026-12-08 |
| Related | ADR-002 (Team-Mode handover); [MCP evaluation](../../../../../mcp/MCP_EVALUATION.md); `apps/api/src/modules/teams/teams-workflow.service.ts`; `workflow_state` entity; `audit_logs`; `approval_requests` |

## Context

A centralized, event-driven, self-healing recovery workflow is requested: when a failure is detected (Docker build, dependency, compile, unit test, API/integration, security scan, CI/CD, deploy, health check), the system should capture evidence, run root-cause analysis, open/update a failure ticket, route to the responsible role (DEV → QA → DevOps), drive fixes **up to the governance approval gate**, notify via Teams, persist workflow state for resume-after-restart, cap automated attempts, and escalate to a human when unresolved.

### What already exists (reuse, ~60%)

- **Durable workflow state + idempotency** — `teams-workflow.service.ts` runs on the `workflow.decision` pg-boss queue with **notify-before-checkpoint** idempotency and a single transactional checkpoint+audit write. `workflow_state` is **document-centric** (one row per project, keyed on the approval stage) — it is *not* a failure-recovery machine.
- **pg-boss queues** — `QueueService.enqueue()` passes `retryLimit`/`retryDelay`/`retryBackoff` straight through; workers are registered in `startTeamsWorker(app)` after `app.listen`.
- **Teams messaging** — `TeamsNotificationService.sendNotification()` (route → card → queued delivery) and the custom Teams MCP (10 tools) already deliver notifications and approval requests. Request §8 says reuse this, not build a second system.
- **Approvals** — `approval_requests` + the `TeamsApprovalService.decide()` state machine already gate merges/approvals with authorization rules and audit rows.
- **Delivery mode** — `ProjectDeliveryModeProvider` (per-project `team`/`solo`, fail-safe `solo`) and `StageRoleProvider` (stage→role matrix) already resolve who owns a stage.
- **CI/CD** — `.github/workflows/` run Trivy/Semgrep/SonarCloud/jest/vitest; `deploy-aws.yml` already flips `workflow_state` to INCIDENT on auto-rollback.
- **Local failure detection** — the hooks already run lint/typecheck/build-before-stop.
- **Audit** — `audit_logs` (`actorType` `system`|`human`|`claude_skill`) is the append-only trail.

### What does not exist (the 5 gaps)

1. **No failure-recovery state machine.** `workflow_state` tracks document approval stages, not a DETECTED→…→COMPLETED recovery lifecycle. → **new `recovery_event` entity.**
2. **No inbound CI/CD failure callback.** Nothing wires an external Actions failure back to the backend. → **`repository_dispatch`/webhook ingress.**
3. **No recovery work skill.** → **a `failure-recovery` skill with DEV/QA/DevOps stages.**
4. **No centralized retry-cap + escalation code.** → **cap 3, then ESCALATED, in the state machine.**
5. **MCP coverage gaps** — addressed in the MCP evaluation (CLI fallbacks, Trivy CLI-only).

## Decision

Adopt a **Hybrid** orchestration: the **NestJS backend owns durable state, ingress and Teams**; **hooks and GitHub Actions are the event emitters and skill invokers**. Automation runs **up to the approval gate, then stops** for human review (REV + authorized approver; client for production). This keeps every existing governance control in force — automation changes *who/what triggers* the pipeline, never *what must be true to pass a gate*.

### The recovery state machine

A new `recovery_event` row is the single source of truth for one failure's lifecycle. Statuses (request §5):

```
DETECTED → ANALYZING → DEV_IN_PROGRESS → DEV_COMPLETED
         → QA_IN_PROGRESS → QA_PASSED
         → DEVOPS_IN_PROGRESS → DEPLOYMENT_READY
         → APPROVED → COMPLETED
```

Terminal/branch statuses: `QA_FAILED` (→ back to `DEV_IN_PROGRESS`, increments attempt), `BUILD_FAILED`, `BLOCKED`, `APPROVAL_PENDING` (the gate — automation stops here), `ESCALATED` (attempts exhausted or unrecoverable).

**Allowed transitions are enforced** in the service (an explicit adjacency map). An illegal transition throws and is never written — no stage is marked complete without a recorded, evidence-carrying transition (request §5: "do not mark a stage as completed without verifiable execution evidence"). Every transition writes an `audit_logs` row (`actorType: 'system'`) in the same transaction as the state write.

### The approval boundary (governance-safe)

Automation performs: detect → RCA → ticket → notify → draft fix on a `fix/DEF-###-…` branch → lint + unit tests → open PR → QA checks → staging-validate (where authorized). It then sets `APPROVAL_PENDING` and **stops**. REV review + the authorized human approval + CI-green remain mandatory (Rule 05). Production deploy stays behind the existing GitHub environment reviewers and the production client sign-off — **never** auto-triggered (request §7).

### Retry cap and escalation

Each `recovery_event` carries an `attempt` counter. The default cap is **3** (`RECOVERY_MAX_ATTEMPTS`, configurable down, never silently up). On `QA_FAILED` the event returns to `DEV_IN_PROGRESS` and increments `attempt`; when `attempt` would exceed the cap, the event goes to `ESCALATED`, a human-intervention Teams notification fires, and no further automated attempt is made. This is the infinite-loop guard (request §7).

### Idempotency and duplicate prevention

Every event carries a caller-supplied **unique `event_id`** (e.g. `ci:{repo}:{run_id}:{job}` or `local:{session}:{hash}`). Ingress is idempotent on `event_id` (unique constraint): a replayed CI callback or hook re-fire finds the existing row and does not start a second recovery. This mirrors the existing notify-before-checkpoint idempotency and satisfies request §7 ("prevent duplicate workflow execution using unique event identifiers").

### Solo vs Team mode

Reuses `ProjectDeliveryModeProvider` + `StageRoleProvider` (ADR-002). **Solo:** the single operator advances DEV→QA→DevOps stages themselves; quality checks and approvals are preserved; no handover notification. **Team:** each stage is routed to the responsible role with a Teams handover/assignment notification, and the next stage is blocked until the prior role's gate passes — the same separation-of-duties the document workflow already enforces.

### Teams notifications (reuse)

The 11 request §8 events map onto the existing `TeamsNotificationService` (`sendNotification` / error-notification / approval-request). No new delivery path, queue, or card infrastructure — just new `notificationType`s/payloads routed through the existing pipeline.

## Consequences

- **Positive:** one durable, auditable recovery machine; no duplicated notification/queue/approval infrastructure; every governance gate preserved; resume-after-restart for free (state is a DB row); bounded automation (cap 3 + escalation).
- **Negative / trade-offs:** a new entity + migration + module to maintain; the orchestrator can only automate what a skill + CLI can verify locally/in CI (live Docker→AWS→Teams E2E is validated by hermetic simulation in the base repo, labelled as such — see WS35 test report).
- **Rejected — fully autonomous auto-merge/auto-deploy:** conflicts with Rule 01/05 and production release approvals. The approval step is a hard stop by design.
