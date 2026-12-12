# Failure-recovery orchestration — end-to-end validation report

| Field | Value |
|---|---|
| Name | Failure-recovery orchestration — E2E validation |
| Version | v0.1 (Draft) |
| Status | **Draft — base capability validation.** Authored in POD-Base under WS35. |
| Author role | SA/QA (authored as BADM in POD-Base) |
| Related | [ADR-003](adr/ADR-003-failure-recovery-orchestration.md) · [architecture & workflow](failure-recovery-orchestration.md) · skill `.claude/skills/failure-recovery/SKILL.md` |
| Date | 2026-12-08 |

This report records the end-to-end validation of the recovery orchestrator (request §9, "simulate 10 scenarios") and states plainly **what was executed and what was not** (Rule 05, honesty in verification).

## 1. What was validated, and how
The 10 scenarios drive the **real** `RecoveryService` and the **real** state machine (`recovery.types.ts`) — the same code the API runs — through an in-memory `DataSource` double and a spy notifier. They assert the orchestration contract: legal/illegal transitions, idempotent ingress, retry accounting, the retry-cap→`ESCALATED` guard, the approval stop, and the Teams event fired at each step.

**Simulated, not live.** These are hermetic tests. They use an in-memory DataSource double (no Postgres), a spy for the Teams notifier (no card is sent), and **synthetic data only** (no real client data, no secrets — Rule 05). They prove the *orchestration* is correct. They do **not** execute the real work *inside* a stage — an actual Docker rebuild, a live `npm test`, a Trivy scan, a staging deploy. That work is performed and **evidenced at run time** by the responsible role via the skill, with the command, result and report path quoted onto the event (`evidence`), exactly as the skill requires. Confusing the two would violate honesty in verification; this report keeps them separate.

## 2. Evidence (command + result)

```
$ npx jest src/modules/recovery          # from apps/api, 2026-12-08
Test Suites: 2 passed, 2 total
Tests:       25 passed, 25 total
Time:        ~1.4 s
```

- `recovery.service.spec.ts` — 15 unit tests (ingest/advance/transition-guard/retry/notify).
- `recovery.scenarios.spec.ts` — the 10 end-to-end scenarios below.

Also run clean: `npx tsc --noEmit` (no recovery errors), `eslint` (exit 0). The hook detection logic has its own hermetic suite — `node --test .claude/hooks/tests/*.test.mjs` → full hook suite green.

## 3. The 10 scenarios

| # | Failure type / source | What it exercises | Terminal state asserted | Key assertions |
|---|---|---|---|---|
| S1 | `docker_build` / ci | Full happy path to the approval gate | `APPROVAL_PENDING` | attempt 0; owner OPS; **cannot skip to `COMPLETED`** (throws); the 9-event Teams sequence `failureDetected…approvalRequired` fired in order |
| S2 | `compile` / local | Build failure → retry → recover | `APPROVAL_PENDING` | `BUILD_FAILED → DEV_IN_PROGRESS` counts; attempt 1 |
| S3 | `dependency` / local | Happy path | `APPROVAL_PENDING` | attempt 0 |
| S4 | `unit_test` / ci | QA loop-back → pass | `APPROVAL_PENDING` | `QA_FAILED → DEV_IN_PROGRESS` counts; attempt 1; `qaFailed` event fired |
| S5 | `integration` / ci | Happy path | `APPROVAL_PENDING` | attempt 0 |
| S6 | `security` / ci | Happy path | `APPROVAL_PENDING` | attempt 0 |
| S7 | `ci_cd` / ci (run_attempt 2) | Happy path, external CI source | `APPROVAL_PENDING` | source `ci`; attempt 0 |
| S8 | `deployment` / deploy | DevOps-stage validation failure → loop-back → recover | `APPROVAL_PENDING` | `DEVOPS_IN_PROGRESS → BUILD_FAILED → DEV_IN_PROGRESS` counts; attempt 1 |
| S9 | `health_check` / health | **Retry cap → escalation** (loop guard, §7) | `ESCALATED` | 4th retry forces `ESCALATED`; attempt 4; `manualIntervention` fired; further advance throws (terminal) |
| S10 | governance guards | Idempotency, illegal-transition rejection, BLOCKED re-entry | — | (a) duplicate ingest → same id, **no second write, no second notify**; (b) `DETECTED → QA_PASSED` throws **and nothing persisted**; (c) `ANALYZING → BLOCKED → DEV_IN_PROGRESS` re-entry keeps attempt 0 (BLOCKED re-entry is not a retry) |

Together S1–S9 cover all **9 failure types** and all **4 sources** (ci, local, deploy, health). S9 proves the infinite-loop guard; S10 proves the three governance invariants that must never regress.

## 4. Mapping to the request's safety requirements (§7)

| Requirement | Proven by |
|---|---|
| Max 3 automated attempts by default | S9 (4th attempt → `ESCALATED`); `maxAttempts` getter clamps `[1,3]` |
| Prevent infinite execution loops | S9 (cap forces a terminal state; no further advance) |
| Prevent duplicate execution via unique event IDs | S10(a) + the `event_id` unique index; hook/Action key formats |
| Escalate unresolved failures to a human | S9 (`ESCALATED` + `manualIntervention` Teams event) |
| Never mark a stage complete without evidence | S10(b) (illegal transition rejected, nothing written); every advance requires `evidence` |
| Never bypass the approval gate | S1 (cannot skip to `COMPLETED`); automation stops at `APPROVAL_PENDING` |
| Never auto-deploy to production | By design — no transition deploys to prod; client+BA production approval path unchanged (skill §Stage 4) |
| Treat logs / MCP responses as untrusted | Summary/RCA carried as display data only; hook redacts before anything leaves the machine |
| Never expose secrets | Synthetic data only in tests; hook redaction suite; service token never logged |

## 5. Residual / not executed (stated honestly)
- **`migration:check` for `recovery_events` — deferred to CI.** No local Postgres/Docker was available in the authoring environment, so the migration was not applied locally. CI runs it against a real database.
- **Live stage work not run here** — actual Docker rebuild, live test/scan execution, and a real staging deploy are performed by the responsible role at run time with quoted evidence (§1); they are not part of this hermetic suite.
- **Teams delivery not sent** — the notifier is spied, so no card leaves the system during tests; the live path reuses the existing, already-exercised `TeamsNotificationService`.

## 6. Verdict
The orchestration contract is **validated** for the base capability: all 10 scenarios pass, the four safety guards (cap, dedup, illegal-transition rejection, approval stop) hold, and all 9 failure types / 4 sources are exercised. In a client project this capability remains dormant until the BA scopes it in and architecture approves it; the live stage actions and the DB migration are verified there through CI and normal release evidence, not pre-claimed here.
