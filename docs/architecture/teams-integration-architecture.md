# Microsoft Teams Integration — Architecture & Phase-1 Package

| Field | Value |
|---|---|
| Document | Teams integration architecture (master prompt §25, items 1–11) |
| Project | AI Software Delivery Orchestrator (SDLC) |
| Version | v0.1 — Draft for human review |
| Author | Claude Code (direct-execution mode, owner instruction 2026-12-04) |
| Status | **Pending review — per §25, Phase 2+ implementation waits for explicit approval** |
| Date | 2026-12-04 |

---

## 1. Existing integration assessment (evidence-based)

| Area | Finding | Consequence |
|---|---|---|
| Teams integration | **None** — no code, no MCP server, no Graph usage anywhere in the repo | Greenfield |
| MCP servers | `github`, `filesystem`, `playwright` in `.mcp.json`; none Teams-related | New MCP surface needed for skills |
| NestJS backend | **Does not exist** — `apps/api` contains only `.gitkeep` folders; no `package.json` in the repo | §4's "inspect the existing NestJS HTTP server" cannot be satisfied; backend must be scaffolded first (Phase 0 below) |
| PostgreSQL schema | None | Core tables (users/projects/documents/approvals/audit) must be created with the Teams tables |
| React dashboard | `apps/web` is empty scaffolding | Teams settings pages are the first real dashboard pages |
| Auth | None exists | Backend auth is a Phase-0 deliverable; Teams module reuses it |
| AWS | No CDK app yet; hosting decision = AWS | Secrets Manager + ALB/API Gateway assumed for prod endpoint |

**Reusable today:** repo structure (`apps/api`, `apps/web`), the 23 pod skills as the skill layer, `.mcp.json` pattern, governance/document conventions (IDs, versioning, approvals) which map 1:1 onto the approval engine's data model.

---

## 2. Recommended architecture (with justification)

### 2.1 SDK decision — verified against current Microsoft guidance

- **Bot Framework SDK v4 is retired** (end of support 2025-12-31; repo archived 2026-01-05). It must not be the foundation.
- **Chosen: Microsoft Teams SDK for TypeScript (Teams AI Library v2)** — `@microsoft/teams.apps` (server-side app/bot hosting, v2.x) + `@microsoft/teams.cards` (typed Adaptive Card builders) + `@microsoft/teams.api` (Teams-scoped API client).
  - Teams-only scenario → Teams SDK is Microsoft's recommended path; the M365 Agents SDK is for multi-channel (Slack/webchat/Copilot) bots, which we do not need. If multi-channel ever becomes a requirement, the activity-handling layer is isolated behind one adapter service (see §15 structure) so a swap is contained.
  - Native **Adaptive Cards + `Action.Execute`** support (`card.action` invoke activities) — exactly the interactive approval mechanism required.
- **Microsoft Graph** is used only where the bot surface cannot do the job (see §4 matrix). No tenant-wide message reading, no change-notification subscriptions in the core design.

### 2.2 Topology — one backend, one integration

```
Claude Code Skill
  → Teams MCP server (thin: 9 tools, no Microsoft creds)
    → NestJS backend  /api/v1/teams/*  (service-token auth)
      → TeamsModule (SDK adapter, cards, approvals, routing, retry)
        → Microsoft Teams (bot endpoint, proactive messages, card updates)
          ← Human card action (Action.Execute) / text command
        ← POST /api/teams/activities  (Entra-signed activity)
      → Validation: tenant → user → mapping → role → request state → version/hash
      → PostgreSQL (messages, interactions, approvals, audit — source of truth)
      → Workflow engine hook (approval outcome → next stage eligibility)
```

- **Single NestJS app** hosts the integration (no second backend): the Teams SDK's app server mounts on the NestJS HTTP listener via a controller that forwards raw activities to the SDK adapter. If a hard incompatibility emerges during Phase 4 (e.g., the SDK insists on owning the listener), fallback is running the SDK app on a sub-path via Nest's `ExpressAdapter` — still one deployable.
- **Skills never hold Microsoft credentials.** The MCP server talks HTTP to NestJS with a scoped service token; NestJS holds the only Entra client credentials (from AWS Secrets Manager).
- **NestJS is the source of truth**: delivery status, interaction processing, approval records, audit — all persisted in PostgreSQL before any "sent/approved" is reported anywhere.

### 2.3 Why not the alternatives (prompt §4 constraints honored)

| Option | Verdict | Reason |
|---|---|---|
| Incoming Webhooks only | ❌ | Outbound-only; no Action.Execute, no identity, retired Office connectors |
| Polling Graph messages | ❌ | Latency, rate limits, needs broad read permissions; prompt forbids as primary |
| Outbound-only Teams MCP (e.g. account-level M365 connector) | ❌ as the mechanism | No inbound activities; prompt explicitly warns against this assumption |
| Graph change-notification subscriptions | Not in core | Needs broad perms + renewal infra; bot invoke activities already deliver card actions authenticated |
| M365 Agents SDK | Not now | Multi-channel successor to Bot Framework; overkill for Teams-only; revisit only if channels beyond Teams are required |

---

## 3. Teams SDK vs Microsoft Graph — responsibility split

| Capability | Owner | Notes |
|---|---|---|
| Receive card actions (`Action.Execute`) | **Teams SDK** | `card.action` invoke → bot endpoint, Entra-signed |
| Receive text commands (@mention, bot DM) | **Teams SDK** | `message` activities in installed scopes only |
| Send/update channel + chat messages, cards | **Teams SDK** | Proactive via stored `conversationId` refs |
| Update original card after decision | **Teams SDK** | Message update API |
| Resolve Teams user ↔ app user | **Teams SDK first** (activity `from.aadObjectId`) | Graph `User.Read.All` only if directory lookup/pre-mapping is needed |
| Install/ensure bot in a team | **Graph (optional)** | `TeamsAppInstallation.ReadWriteForTeam.All` — or manual install via admin, which removes this permission entirely |
| List teams/channels for the config UI | **Graph (optional)** | `Team.ReadBasic.All`, `Channel.ReadBasic.All`; alternative: admin pastes IDs → zero Graph |
| Document links | **Neither** | Backend-issued short-lived signed URLs to S3 (§10) |

**Core approval loop requires zero Graph permissions.** Graph is an opt-in convenience layer.

---

## 4. Entra ID permission matrix

| Permission | Type | Needed for | Admin consent | Lower-privilege alternative |
|---|---|---|---|---|
| Bot registration (Entra app + Teams channel) | App credential | The bot endpoint itself (send/receive activities) | Yes (app registration) | — (foundation) |
| *(none)* | — | Core card approval loop | — | Bot activities carry authenticated tenant + AAD user id |
| `User.Read.All` | Application | Optional: directory lookup to pre-map reviewers | Yes | Manual user mapping in dashboard (chosen default: **manual**) |
| `Team.ReadBasic.All` + `Channel.ReadBasic.All` | Application | Optional: channel picker in config UI | Yes | Admin pastes team/channel IDs (chosen default: **paste IDs**) |
| `TeamsAppInstallation.ReadWriteForTeam.All` | Application | Optional: programmatic bot install | Yes | Manual install from Teams admin center (chosen default: **manual**) |

Default posture: **ship with no Graph permissions**; enable optional rows per-tenant only when the convenience is wanted, each with its own consent. No tenant-wide `ChannelMessage.Read.All` ever — text commands work only where the bot is natively addressed (DM or @mention), which §8 of the prompt already scopes.

---

## 5. Communication flows

### 5.1 Outbound (skill → human)

```mermaid
sequenceDiagram
  participant S as Claude Code Skill
  participant M as Teams MCP server
  participant N as NestJS TeamsModule
  participant Q as pg-boss queue (Postgres)
  participant T as Microsoft Teams
  S->>M: send_document_review_request({docId, version, reviewer,...})
  M->>N: POST /api/v1/teams/review-requests (service token)
  N->>N: validate payload · resolve channel/reviewer mapping · create approval_request (Pending Review) · content hash
  N->>Q: enqueue delivery job (correlationId)
  Q->>T: proactive message with Document Review Card (Action.Execute)
  T-->>Q: messageId / failure
  Q->>N: delivery status → teams_messages + teams_notification_logs (retry w/ backoff on failure, dead-letter after N)
  N-->>M: {approvalRequestId, status: Pending Review, delivery: Sent|Queued}
  M-->>S: same (skill may poll get_approval_status)
```

### 5.2 Inbound (human → workflow)

```mermaid
sequenceDiagram
  participant H as Reviewer (Teams client)
  participant T as Teams service
  participant N as NestJS /api/teams/activities
  participant DB as PostgreSQL
  H->>T: taps Approve (Action.Execute, data={approvalRequestId, docId, version, hash, action})
  T->>N: card.action invoke (Entra-signed JWT)
  N->>N: 1 verify activity signature + tenant allow-list
  N->>N: 2 resolve aadObjectId → teams_user_mappings → app user
  N->>N: 3 authorize: role may approve THIS request (not author)
  N->>N: 4 request still Pending · doc version + content hash match
  N->>DB: 5 UPSERT teams_interactions (idempotency_key = activityId) — duplicate ⇒ return prior result
  N->>DB: 6 transaction: approval decision + immutable audit row + status transition
  N->>T: 7 card refresh (result card replaces action card)
  N->>T: 8 channel confirmation message
  N->>N: 9 workflow hook: unlock next stage (Approve) / notify owning skill (Reject/Changes/Question/Hold)
```

Failure legs: unauthorized user → polite refusal card + audit row; stale version/hash → "superseded, see vX.Y" card; expired request → "expired" card; any Teams send failure → queued retry, never silent drop.

---

## 6. Adaptive Card templates (15) + example

Templates live as typed builders (`@microsoft/teams.cards`) in `apps/api/src/modules/teams/cards/`: `general-notification`, `document-review`, `approval-result`, `rejection-result`, `change-request`, `clarification`, `development-update`, `pr-review`, `qa-report`, `security-report`, `deployment-status`, `error-notification`, `reminder`, `escalation`, `daily-summary`.

Document Review Card (the core one) — shape:

```json
{
  "type": "AdaptiveCard", "version": "1.5",
  "body": [
    {"type":"TextBlock","size":"Large","weight":"Bolder","text":"📄 BRD — REVIEW REQUIRED"},
    {"type":"FactSet","facts":[
      {"title":"Project","value":"AI SDLC Orchestrator (SDLC)"},
      {"title":"Document","value":"BRD-001 · BRD_v1.0.md · v1.0"},
      {"title":"Generated by","value":"Business Analyst Skill"},
      {"title":"Stage","value":"BRD Approval"},
      {"title":"Assigned to","value":"Business Owner"},
      {"title":"Status","value":"⏳ Pending Review"}]},
    {"type":"TextBlock","wrap":true,"text":"Business requirements, user roles, workflows and success criteria ready for review."},
    {"type":"ActionSet","actions":[{"type":"Action.OpenUrl","title":"Open document","url":"<signed-url>"}]},
    {"type":"Input.Text","id":"comment","isMultiline":true,"placeholder":"Reason / feedback (required for Reject, Changes, Question, Hold)"}
  ],
  "actions":[
    {"type":"Action.Execute","title":"✅ Approve","verb":"approve","data":{"approvalRequestId":"AR-001","documentId":"BRD-001","version":"1.0","contentHash":"sha256:…"}},
    {"type":"Action.Execute","title":"❌ Reject","verb":"reject","data":{"…":"…"}},
    {"type":"Action.Execute","title":"✏️ Request changes","verb":"changes","data":{"…":"…"}},
    {"type":"Action.Execute","title":"❓ Ask question","verb":"question","data":{"…":"…"}},
    {"type":"Action.Execute","title":"⏸️ Hold","verb":"hold","data":{"…":"…"}}
  ]
}
```

Conventions: status emoji+label fixed per §17 statuses; after a decision the original card is **replaced** by a result card (no button re-use); mobile-safe (FactSet + wrapped text, ≤5 actions).

---

## 7. Database changes

Two layers (both new — no schema exists yet):

**Core (prerequisite, Phase 0):** `users`, `projects`, `project_roles`, `documents`, `document_versions` (immutable rows; `content_hash`; same `document_id` across versions), `approval_requests` (state machine per §17), `audit_logs` (append-only).

**Teams (this integration):** exactly the 7 tables from the spec — `teams_integrations`, `teams_channels`, `teams_user_mappings`, `teams_messages`, `teams_interactions` (UNIQUE `idempotency_key`), `teams_notification_logs`, `teams_subscriptions` (empty unless Graph subscriptions are ever enabled).

Key constraints: FKs to core tables; `teams_interactions.idempotency_key = activity.id` unique → duplicate webhook/card submits collapse; `approval_requests` transitions enforced in one serializable transaction; **no tokens/secrets in any column** (Entra creds only in AWS Secrets Manager; dev: `.env` which is git-blocked).
Queue/scheduler: **pg-boss** (Postgres-backed) for delivery retries, reminders and escalations — durable, no new infra (no Redis), matches the stack.

---

## 8. API design (OpenAPI 3.1 — `docs/architecture/openapi.yaml` at build)

| Method & path | Purpose | Auth |
|---|---|---|
| `POST /api/teams/activities` | Bot endpoint — all Teams activities (card actions, messages) | Entra JWT (Teams service) |
| `POST /api/v1/teams/notifications` | Send general/dev/QA/sec/deploy notification | Service token (MCP) / user JWT |
| `POST /api/v1/teams/review-requests` | Create doc review + card | Service token |
| `GET /api/v1/teams/approvals/:id` | Approval status (+history) | Service token / user JWT |
| `GET /api/v1/teams/clarifications/:id` | Clarification + answer | Service token |
| `POST /api/v1/teams/clarifications` | Raise clarification to a human | Service token |
| `GET /api/v1/teams/pending` | Pending human responses (per project/skill) | Service token |
| `GET/PUT /api/v1/teams/config/integration` | Tenant/app connection status | Admin JWT |
| `GET/PUT /api/v1/teams/config/channels` | Team/channel/project mapping | Admin JWT |
| `GET/PUT /api/v1/teams/config/reviewers` | User mapping, roles, backups | Admin JWT |
| `GET /api/v1/teams/messages` · `/interactions` | History + audit views | User JWT |
| `POST /api/v1/teams/notifications/:id/retry` | Manual retry | Admin JWT |
| `GET /api/v1/teams/health` | Integration health | — |

MCP tools (thin wrappers over the service-token endpoints): `send_notification`, `send_document_review_request`, `send_approval_request`, `send_status_update`, `send_error_notification`, `get_approval_status`, `get_clarification_response`, `get_pending_human_response`, `request_human_clarification`.

---

## 9. Security risks & mitigations

| Risk | Mitigation |
|---|---|
| Forged inbound activities | Verify Entra JWT on every activity (SDK-provided validation) + tenant allow-list from `teams_integrations` |
| Unauthorized approver | `aadObjectId → teams_user_mappings → project role` check server-side on every action; author-cannot-approve enforced in `approval_requests` |
| Replay / duplicate taps / duplicate webhooks | `idempotency_key` UNIQUE on interactions; state-machine guard (only `Pending` transitions) |
| Approving a superseded doc | Card `data` carries version + `content_hash`; mismatch ⇒ reject with "superseded" card |
| Ambiguous consent ("OK", "YES") | Parser accepts only `VERB ID [- reason]` grammar; everything else is conversation |
| Secret leakage | Creds only in Secrets Manager; log redaction middleware; no secrets in DB/cards/logs |
| Public S3 docs | Short-lived signed URLs minted per card; access logged |
| Teams outage losing approvals | Durable pg-boss queue + dead-letter + health alarm; approval requests persist in DB regardless of delivery |
| Over-permissioned Graph | Core = zero Graph; optional scopes individually consented (§4) |
| Escalation spam | Reminder jobs cancelled transactionally with decision write |

---

## 10. Implementation roadmap (code phases — each ends runnable + tested)

| Phase | Scope | Exit criteria |
|---|---|---|
| **0. Foundation** *(prerequisite the prompt assumes exists)* | Scaffold NestJS app in `apps/api` (config, logging, health, TypeORM/pg, migrations, service-token + JWT auth, pg-boss); core tables (§7); React app shell in `apps/web` | `pnpm dev` runs API+web; migrations apply; health green; CI (lint+test) |
| **1. Teams setup** | Entra app registration guide, Teams app manifest, dev tunnel config, Secrets Manager wiring | Bot reachable in a dev tenant ("echo" activity) |
| **2. Outbound** | TeamsModule core: SDK adapter mount, channel/user mapping, card builders (15), notification + review-request endpoints, delivery queue + retry + logs | Review card lands in dev channel from a `curl`; retries observable |
| **3. Inbound** | Activity endpoint: Action.Execute pipeline (§5.2 validations), text-command parser, card refresh, approval/rejection/changes/question/hold handling, immutable audit | All 5 actions round-trip in dev tenant; duplicate tap returns prior result |
| **4. MCP + skills** | Teams MCP server (9 tools) + `.mcp.json` entry; skill usage doc; pilot with 4 skills (scope-analysis/BA/QA/OPS flows) | A Claude Code session sends a review request and reads the decision via MCP only |
| **5. Dashboard** | React: overview, channel config, reviewer config, notification center, approval center, interaction history | Admin configures mapping end-to-end without touching DB |
| **6. Reminders & reliability** | pg-boss schedules (4h/1d/2d defaults, per-project config), escalation chain, overdue tracking, dead-letter UI, health checks | Reminder/escalation fire in accelerated test; none after decision |
| **7. Testing & hardening** | Unit + integration (mocked Teams) + e2e (dev tenant) across §21 matrix; security checks (§9) | Test report; all §21 scenarios green |
| **8. Docs & handover** | Setup, Entra registration, manifest install, env config, runbook | Fresh-machine install from docs alone |

Phases 0–3 are the critical path to a working approval loop. Estimate honestly: 0–3 is the bulk of the work.

---

## 11. What needs YOUR input before Phase 1 (setup) can run

1. **Microsoft tenant**: tenant ID + an account able to register an Entra app and upload a custom Teams app (admin consent).
2. **Dev team/channel**: where test cards land (or let the manifest install to a personal scope first).
3. **AWS account** for Secrets Manager (dev can start with `.env`, git-blocked).
4. Approve **this document** → per §25 I start Phase 0 (scaffold) + Phase 2 architecture artifacts are then frozen as v1.0.

---

*Sources: Bot Framework retirement & SDK guidance — [Deprecated Tools and SDKs for Teams development (Microsoft Learn)](https://learn.microsoft.com/en-us/microsoftteams/platform/deprecated-tools-sdks), [Microsoft Teams development SDK Guidance — Fall 2025 (Voitanos)](https://www.voitanos.io/blog/microsoft-teams-sdk-evolution-2025/), [botframework-sdk (archived) — GitHub](https://github.com/microsoft/botframework-sdk); Teams SDK v2 cards & Action.Execute — [Building Adaptive Cards (Teams SDK)](https://microsoft.github.io/teams-sdk/typescript/in-depth-guides/adaptive-cards/building-adaptive-cards/), [Adaptive Card actions in Teams SDK (Microsoft Learn)](https://learn.microsoft.com/en-us/microsoftteams/platform/task-modules-and-cards/cards/cards-actions), [Executing Actions (Microsoft Learn)](https://learn.microsoft.com/en-us/microsoftteams/platform/task-modules-and-cards/cards/executing-actions).*
