# ADR-002 — Team-Mode role-transition handover notification (config-driven, no DB migration)

| Field | Value |
|---|---|
| ID | ADR-002 |
| Version | v0.1 (Draft) |
| Status | **Draft — pre-design approval.** Not a baselined decision. Feasibility review only. To be finalized under `hld-generation`/`lld-generation`, and only after the BA brings the capability into an approved scope item. |
| Author role | SA |
| Reviewers | SEC, OPS (pending) |
| Approval ref | — (pending; records in APPROVALS_LOG.md once the gate path opens) |
| Date | 2026-12-07 |
| Related | ADR-001 (Teams approval channel, Draft — `docs/architecture/adr/`); Q-007 (SA→BA scope handoff for the Teams capability); Q-026 (this record's scope handoff); Q-025/Q-023 (ADR path & WS16 migration); `apps/api/src/modules/teams/teams-workflow.service.ts` |

## Context

A request has been raised for an **additional** Microsoft Teams notification: when the project is run in **Team Mode** and a workflow stage transition hands work from one role to a **different** role, send a **handover notification** to the incoming role. This is an *additive* notification on top of the existing document-stage approval flow — it introduces **no new approval gate** and does not alter the existing approval or workflow-execution logic.

The capability is an extension of the same Teams surface addressed by **ADR-001**. As with ADR-001, the project is at **Web Sign-off (not yet passed)** with no approved scope baseline, so this ADR is a **Draft feasibility review**, not a baselined design. It exists to record the technical path and its trade-offs so the BA can decide scope treatment.

### What exists today (analysed)

- **Delivery mode** lives only in `docs/governance/PROJECT_CONFIG.md` (`delivery_mode: team | solo`) — a **repository file**, the single source of truth per that file's own instruction ("Do not duplicate the value elsewhere; point here"). The backend has **no** mode awareness: the `project` entity holds only `id, code, name, status, createdAt`. The only "mode" in the backend is `TeamsMode = sdk | webhook | stub` — a Teams **transport** concept, unrelated to delivery mode.
- **`teams-workflow.service.ts`** drives the document-stage engine. `onDecision(approvalRequestId)` runs after an approval commits; it advances a `NEXT_STAGE` map (`SCOPE→BRD→FRD→SRS→HLD/LLD`) — a **stage→stage** map, with no notion of which role owns a stage. Idempotency is keyed on `(approvalRequestId, status)` in `workflow_state` (one row per project), which already protects against pg-boss retries and workflow replays.
- **`ProjectRole`** (`project_roles`: `projectId, userId, role, isApprover`, unique on `projectId+userId+role`) records who holds each role on a project. **`TeamsUserMapping`** resolves a user to a Teams identity. Together they already answer "who is the person for role R on project P" — no new identity storage is needed.

### What does not exist

1. Any backend signal for a project's **delivery mode**.
2. Any **stage → role** (or skill → role) mapping. The engine is stage-driven, not role-driven.

## Decision

Adopt **Option A — configuration-driven, no database migration.**

1. **Delivery-mode source — read-through, no new column.** Resolve `delivery_mode` from `PROJECT_CONFIG.md` (the single source of truth) via a thin `ProjectDeliveryModeProvider` abstraction, keyed by project. **No `project.delivery_mode` column and no migration.** This avoids a second source of truth and the drift/sync problem a column would create.
2. **Configurable stage→role mapping.** Introduce a **declarative configuration artefact** that maps each lifecycle stage to a **role code** (BA/RA/SA/UX/PM/QA/DEV/REV/SEC/OPS). It is configuration, **not hard-coded** role assignments and **not** member identities. Member resolution reuses **`ProjectRole` + `TeamsUserMapping`**.
3. **Additive notification, Team-Mode + role-change only.** In `onDecision`, after the existing approval commits and the existing notification fires, send the handover notification **only when** `mode === team` **and** `roleOf(currentStage) !== roleOf(nextStage)`. All other cases — Solo Mode, or Team Mode where the role does not change — produce the existing behaviour only, with **no** additional notification.
4. **Reuse existing delivery + idempotency.** The handover notification is sent through the existing `TeamsNotificationService` / pg-boss delivery queue, and deduplicated using the existing `workflow_state` idempotency key (extended conceptually to the transition, e.g. `(approvalRequestId, status, 'handover')`) so retries and partial failures never double-send. The document-stage engine, approval gates and final-approval flow are **untouched**.

### Multi-project / deployed-backend configuration availability

Because a deployed backend may serve **multiple projects**, delivery mode must be resolvable **per project**, not from one ambient file. The `ProjectDeliveryModeProvider` therefore resolves mode by project (e.g. per-project config surfaced to the backend at deploy time, keyed by project `code`). **Fail-safe rule:** if a project's mode cannot be resolved, the provider defaults to **Solo semantics** (i.e. send **no** additional notification). This keeps an unconfigured or misconfigured project from either spamming channels or blocking the existing flow — the additional notification is strictly opt-in via resolved Team Mode. The exact delivery of per-project config to the backend is an **open OPS/SA item** (see Open questions).

## Options considered

| # | Option | DB change | Source of truth | Verdict |
|---|---|---|---|---|
| A | Read-through from `PROJECT_CONFIG.md` via a provider | **None** | `PROJECT_CONFIG.md` (unchanged) | **Chosen** — minimal, no drift, honours the config file's own "do not duplicate" rule |
| B | New `project.delivery_mode` column synced from the file | Migration + sync job | Two (file + column) → drift risk | Rejected — not justified for a single boolean branch; adds a sync/consistency burden |
| C | Hard-code the stage→role map in the service | None | Code | Rejected — violates the "configurable, not hard-coded" constraint; not tunable per project |

## Consequences

**Positive**
- No schema change, no migration, no new entity. Heavy reuse (`ProjectRole`, `TeamsUserMapping`, `TeamsNotificationService`, pg-boss, `workflow_state`).
- Solo Mode is provably unchanged (the new branch is gated on `mode === team`).
- No new approval gate; the approval engine and final-approval flow are not modified.
- Duplicate-safe across retries and partial failures via the existing idempotency mechanism.

**Negative / trade-offs**
- The stage→role map is a **new configuration surface** that must be authored and kept correct; a wrong mapping sends a handover to the wrong role. Mitigated by validation at load and by the fail-safe default.
- Per-project mode resolution in a multi-project backend needs a config-delivery mechanism (OPS). Until defined, the fail-safe default (Solo semantics) applies.
- Reading a repo file from a deployed backend is only coherent if that file (or its derived value) is actually present in the deployment artefact — hence the provider abstraction rather than a raw file read.

## Scope of change (implementation, post-planning — NOT authorized yet)

- **Reuse:** `ProjectRole`, `TeamsUserMapping`, `TeamsNotificationService`, pg-boss delivery queue, `workflow_state` idempotency.
- **Add:** a `ProjectDeliveryModeProvider` (per-project mode resolution, fail-safe to Solo); a declarative **stage→role** configuration + loader/validator; a guarded branch in `onDecision` that sends the handover notification on Team-Mode role-change only; extension of the idempotency key to cover the handover event.
- **Do not touch:** `NEXT_STAGE` stage ladder, the approval commit/transaction, the final-approval flow, the Solo-Mode path.

## Open questions (route before design finalization)

- **To OPS/SA:** how per-project `delivery_mode` (and the stage→role config) is made available to the deployed backend across multiple projects (deploy-time config vs. injected map). Until decided, fail-safe to Solo.
- **To SEC:** confirm an additive handover notification carrying role + stage + project context (no secrets, no client PII) is acceptable on the existing Teams channel routing.
- **To BA:** scope treatment — this capability must sit in an approved scope item (initial scope baseline, or a CR if scope is already baselined) before any design or build. Raised as **Q-026**.

## Status note on ADR-001 (requested verification)

ADR-001 is a **real, committed Draft record** — `docs/architecture/adr/ADR-001-teams-approval-via-webhook-and-dashboard.md`, merged to `develop` via PR #7 (commits `3d2a5aa`, merge `a2802c0`). It was **not** missing or invented; it simply lives at the **pre-WS16 path** `docs/architecture/adr/` rather than the newer `docs/roles/sa/architecture/adr/` used here. Relocating ADR-001 to the new path is **not** done under this ADR — it belongs to the WS16 path-migration already routed to the BA as **Q-023**. No approved record was created or recreated.
