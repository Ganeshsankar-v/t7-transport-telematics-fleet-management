# Failure-recovery orchestration — architecture & workflow

| Field | Value |
|---|---|
| Name | Failure-recovery orchestration (architecture & workflow) |
| Version | v0.1 (Draft) |
| Status | **Draft — base capability.** Authored in POD-Base under WS35. In a client project this baselines only once the BA brings the capability into approved scope and architecture approves it. |
| Author role | SA (authored as BADM in POD-Base) |
| Related | [ADR-003](adr/ADR-003-failure-recovery-orchestration.md) (decision record) · [MCP evaluation](../../../../mcp/MCP_EVALUATION.md) · [validation report](failure-recovery-validation.md) · skill `.claude/skills/failure-recovery/SKILL.md` |

This document is the **how it fits together** companion to ADR-003 (the *why*). It maps the components, the event flow, the state machine and the safety controls of the centralized, event-driven recovery workflow. It describes only what is built under WS35; nothing here authorises production use in a client project.

## 1. Principle — extend, don't duplicate
~60% of the capability already existed (Teams delivery, pg-boss queues, `approval_requests`, delivery-mode/stage-role providers, CI/CD, `audit_logs`). WS35 adds the **one missing piece** — a durable, failure-centric state machine — and wires the existing detection and notification surfaces into it. There is **one** state of record per failure (`recovery_event`) and **one** notification path (the existing Teams pipeline).

## 2. Components

| Component | Path | Role |
|---|---|---|
| State machine + types | `apps/api/src/modules/recovery/recovery.types.ts` | The contract: 15 statuses, the allowed-transition map, the retry-source set, the 11→12 status→Teams-event map. Pure, unit-tested. |
| Service | `apps/api/src/modules/recovery/recovery.service.ts` | Ingest (idempotent), advance (transition-guarded + retry-capped), read/list. Every write commits with an audit row in one transaction. |
| Entity + migration | `entities/recovery-event.entity.ts`, `database/migrations/1796369162900-recovery-events.ts` | `recovery_events` table; unique index on `event_id` (idempotency). |
| HTTP ingress/control | `recovery.controller.ts` (`/api/v1/recovery/*`) | `POST /failures` (ingress), `GET /:id`, `POST /:id/advance`. Guarded by `x-service-token`. |
| Notification adapter | `recovery-notification.service.ts` | Maps a status change onto the **existing** `TeamsNotificationService` (`generalNotification` / `escalation`). No second notifier. |
| Local detector (hook) | `.claude/hooks/report-local-failure.mjs` | PostToolUse(Bash). Reports **local session** build/test/scan failures only. Opt-in, never blocks, redacts secrets. |
| External detector (CI/CD) | `.github/actions/report-recovery-failure/action.yml` + `report-failure` jobs in `ci-*.yml`, inline step in `deploy-aws.yml` | Reports **external** CI and non-prod deploy failures. Opt-in, best-effort, idempotent. |
| Driver skill | `.claude/skills/failure-recovery/SKILL.md` | DEV/QA/OPS playbook that advances the event with evidence and **stops at the approval gate**. |

## 3. Detection channels (request §3 — "hooks cannot monitor external systems")
Detection is deliberately split so no component claims a reach it does not have:

| Channel | Observes | Mechanism | `source` / `failureType` |
|---|---|---|---|
| **Local hook** | Failures of commands the operator just ran in **this** Claude Code session (docker build, compile, dependency, unit/integration test, local scan) | `report-local-failure.mjs` POSTs to the ingress | `local` / classified from the command |
| **GitHub Actions** | **External** CI job failures and **non-production** deploy failures | Composite action / inline step POSTs to the ingress on `failure()` | `ci` / `ci_cd`, `deploy` / `deployment` |
| **Direct ingress** | Anything an authorised service can report (e.g. a health probe) | `POST /api/v1/recovery/failures` with a service token | caller-supplied |

All three carry a **deterministic `eventId`**, so a re-run or replay dedupes on the unique index — one recovery per distinct failure.

## 4. The state machine

```
                 ┌──────────── retry (counts, ≤ cap) ───────────┐
                 ▼                                               │
DETECTED → ANALYZING → DEV_IN_PROGRESS → DEV_COMPLETED → QA_IN_PROGRESS → QA_PASSED
                 │            │   ▲                        │                 │
                 │            │   └──── QA_FAILED ─────────┘                 ▼
                 │            └──── BUILD_FAILED                      DEVOPS_IN_PROGRESS
                 │                     │  ▲                                  │
                 │                     │  └──── (DevOps validation fail) ────┤
                 ▼                     ▼                                     ▼
              BLOCKED  ───────────► (re-entry)                       DEPLOYMENT_READY
                 │                                                          │
                 ▼                                                          ▼
             ESCALATED  ◄──── cap exceeded / unrecoverable ────►    APPROVAL_PENDING
             (terminal)                                                    │
                                                          ══ AUTOMATION STOPS HERE ══
                                                                           │ (human)
                                                                     APPROVED → COMPLETED
```

- **Forward path:** `DETECTED → ANALYZING → DEV_IN_PROGRESS → DEV_COMPLETED → QA_IN_PROGRESS → QA_PASSED → DEVOPS_IN_PROGRESS → DEPLOYMENT_READY → APPROVAL_PENDING`.
- **Loop-backs (count against the cap):** `QA_FAILED` and `BUILD_FAILED` return to `DEV_IN_PROGRESS`.
- **Human-only tail:** `APPROVAL_PENDING → APPROVED → COMPLETED`. The service permits these transitions, but only a human records `APPROVED`/`COMPLETED` (the skill forbids the AI from doing so); the machine additionally **forbids skipping** straight to `COMPLETED`.
- **Terminal:** `COMPLETED`, `ESCALATED`. No transition leaves a terminal state.
- The map lives once in `recovery.types.ts`; an illegal transition is rejected and **never written**, so no stage is marked complete without a recorded, evidence-carrying transition.

## 5. Stage ownership & the four stages

| Stage | Status range | Owner | Produces |
|---|---|---|---|
| 1 Detection & RCA | `DETECTED`, `ANALYZING` | automated (hooks/Actions) → DEV | failure ticket, RCA summary, responsible-role assignment |
| 2 Developer fix | `DEV_IN_PROGRESS`, `DEV_COMPLETED` (`BUILD_FAILED`) | DEV | scoped minimum fix, real lint + unit tests, a PR |
| 3 QA verification | `QA_IN_PROGRESS`, `QA_PASSED` (`QA_FAILED`) | QA | QA report (PASS/FAIL) on synthetic data |
| 4 DevOps validation | `DEVOPS_IN_PROGRESS`, `DEPLOYMENT_READY`, `APPROVAL_PENDING` | OPS | rebuilt image, health checks, scans, staging deploy where authorised, readiness report |
| Gate | `APPROVED`, `COMPLETED` | **human** (REV + approver; client for prod) | recorded approval in `APPROVALS_LOG.md` |

## 6. Idempotency, retry cap & escalation (request §7)
- **Idempotency:** unique `event_id`. Deterministic key formats — local `local:<session>:<failureType>:<hash(cmd+cwd)>`, CI `ci:<repo>:<run_id>:<run_attempt>:<workflow>`, deploy `deploy:<repo>:<run_id>:<run_attempt>:<app>:<env>`. A duplicate returns the existing event with no second write and no second notification.
- **Retry cap:** `DEFAULT_MAX_ATTEMPTS = 3`, overridable **only downward** via `RECOVERY_MAX_ATTEMPTS` (clamped `[1,3]`). A `QA_FAILED`/`BUILD_FAILED → DEV_IN_PROGRESS` transition increments the attempt; when the next attempt would exceed the cap the service forces `ESCALATED` instead of looping — the infinite-loop guard.
- **Escalation:** `ESCALATED` is terminal and fires the `manualIntervention` Teams event. `BLOCKED` is the non-terminal "needs a human/input" state (out-of-scope fix, missing dependency) and re-enters the lifecycle without counting as a retry.

## 7. Notifications (request §8 — reuse)
`recovery-notification.service.ts` maps each status to a named event via `STATUS_NOTIFICATION` and sends it through the **existing** `TeamsNotificationService` — `escalation` card for `ESCALATED`, `generalNotification` for the rest. Twelve statuses are mapped (the 11 required lifecycle events plus `workflowCompleted`). Notification is best-effort: a Teams failure is logged and never reverses a state write. Summary/RCA text is passed as **display data only** — never interpreted as instructions (untrusted-data rule).

## 8. Solo vs team mode (request §6)
The service and state machine are **mode-agnostic by design** — they encode *what must be true* (transitions, evidence, cap, the approval stop), never *who may act*. Mode governs *who*:
- **Team:** each stage is driven by its authorised role in a separate session; REV/approver ≠ author; a role-transition Teams handover fires (ADR-002).
- **Solo:** the single operator drives all stages and may approve/merge their **own** PR — but the client approvals (requirements, scope, and production release) still require the real client, and every quality check (real tests, scans, CI, the approval stop) is unchanged.

This separation is why the hermetic validation (§[validation report](failure-recovery-validation.md)) exercises the machine without a mode flag: the machine is identical in both modes.

## 9. Configuration & operations
| Setting | Where | Default / fail-safe |
|---|---|---|
| `RECOVERY_MAX_ATTEMPTS` | API env (`env.validation.ts`) | 3, clamped `[1,3]` |
| `RECOVERY_INGEST_ENABLED` | hook + Actions env/vars | unset → **off** (no-op) |
| `RECOVERY_API_URL`, `RECOVERY_SERVICE_TOKEN`, `RECOVERY_PROJECT_ID` | hook env / Actions `vars`+`secrets` | unset → ingress disabled |
| Service-token auth | `x-service-token` header on all `/recovery/*` | required |

The whole detection surface is **opt-in**: with the env/vars unset, the hook and the Actions jobs are inert, so the base template and ordinary sessions are never affected.

## 10. Known limits / residual work
- `migration:check` for the `recovery_events` migration is **deferred to CI** — no local Postgres/Docker was available in the authoring environment (honesty-in-verification: not run locally).
- The DEV/QA/OPS *work inside* each stage (real Docker rebuild, live scans, staging deploy) is performed and evidenced at run time via the skill; the WS35 validation proves the **orchestration contract**, not those live actions (clearly labelled in the validation report).
- In a client project this capability is dormant until the BA scopes it in and architecture approves it.
