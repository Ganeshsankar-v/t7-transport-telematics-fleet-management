# AI SDLC Orchestrator — API

NestJS 11 + TypeScript backend.

- **Phase 0 foundation:** config, core schema + migration, health, auth guards, and a lazy pg-boss queue wrapper.
- **Phase 2 — Teams outbound:** send notifications & document-review Adaptive Cards to Microsoft Teams through a central, mockable gateway, with queued delivery + retry.
- **Phase 3 — Teams inbound:** receive card actions & text commands back from Teams, authorize them, run the approval state machine idempotently, and refresh the card.

## Prerequisites

- Node 22+ (developed/tested on Node 26)
- Postgres 17 — only needed to run migrations or hit the DB. The app boots and
  `GET /health` works **without** a database (reports `db:"down"`).

## Setup

```bash
# from the repo root (npm workspaces):
npm install

# copy env and fill values (never commit a real .env):
cp apps/api/.env.example apps/api/.env
```

## Local database (docker-compose)

```bash
# from the repo root — starts postgres:17 (sdlc / sdlc_dev_password / sdlc on :5432)
docker compose up -d
```

## Run

```bash
npm run start -w apps/api        # or: npm run start:dev -w apps/api
```

- API routes are under `/api/v1/...`.
- Health check is unversioned at `GET /health` → `{ "status": "ok", "db": "up" | "down" }`.

## Migrate

```bash
# needs a reachable DATABASE_URL (start docker-compose first)
npm run migration:run -w apps/api       # apply the core-schema migration
npm run migration:revert -w apps/api    # roll back the last migration
npm run migration:show -w apps/api
```

Migrations run in order; the foundational ones:
- **core-schema** — 7 tables: `users`, `projects`, `project_roles`, `documents`,
  `document_versions` (append-only), `approval_requests` (status CHECK constraint),
  `audit_logs` (append-only).
- **teams-outbound** — 5 tables: `teams_integrations`, `teams_channels`,
  `teams_user_mappings`, `teams_messages`, `teams_notification_logs`.
- **user-passwords** — adds nullable `users.password_hash` for dashboard login
  (see "Dashboard auth" below).

## Test

```bash
npm run test -w apps/api
```

All tests are **DB-free**: unit tests mock their dependencies, and the health
e2e test boots the app pointed at an unused port to prove `db:"down"` behavior.

## Lint / build

```bash
npm run lint  -w apps/api
npm run build -w apps/api
```

## Environment variables

See `.env.example`. Validated at boot (`src/config/env.validation.ts`):
`DATABASE_URL`, `JWT_SECRET`, `SERVICE_TOKEN`, `PORT`, the optional Teams
settings `TEAMS_ENABLED` (default `false`), `TEAMS_APP_ID`, `TEAMS_TENANT_ID`,
`TEAMS_APP_PASSWORD`, the Phase 6 reminder thresholds (`REMINDER_FIRST_MINUTES`,
`REMINDER_SECOND_MINUTES`, `ESCALATION_MINUTES`, `OVERDUE_MINUTES`,
`REMINDER_SWEEP_MINUTES`) and `WORKER_ENABLED` (default `true`).

## Dashboard auth

Real email + password login for the React dashboard (replaces the old
pasted-JWT posture).

| Route | Guard | Purpose |
|---|---|---|
| `POST /api/v1/auth/login` | public, **strict throttle** (default 10 req / 60s; `LOGIN_THROTTLE_TTL_MS` / `LOGIN_THROTTLE_LIMIT`) | email + password → `{ token, user: { id, displayName, email } }`. The JWT (12h, `sub` = user id + `email` claim) is signed with the same `JWT_SECRET` the guards verify. |
| `POST /api/v1/auth/set-password` | JWT | a signed-in user changes their **own** password |

Passwords are bcrypt hashes (bcryptjs, cost 10) in `users.password_hash`. The
column is **nullable**: a user without a hash simply cannot log in. Every login
failure — unknown email, wrong password, inactive account, no hash — returns
the **same** 401 message, so responses never reveal whether an email exists.
The hash is `select: false` on the entity and is never returned by any endpoint.

**Bootstrap the first password** (updates an existing user only; never creates
one):

```bash
npm run set-password -w apps/api -- <email> <password>
```

It uses the same CLI datasource as the migrations (`DATABASE_URL`, local
docker-compose fallback) and prints `ok: password set for <email>` or
`not-found`. The password itself is never printed or logged.

## Teams outbound (Phase 2)

OpenAPI/Swagger UI is served at `GET /api/docs`.

| Route | Guard | Purpose |
|---|---|---|
| `POST /api/v1/teams/notifications` | service token | send a notification card |
| `POST /api/v1/teams/review-requests` | service token | send a document-review card (5 approve/reject/changes/question/hold actions) |
| `GET /api/v1/teams/messages` | JWT | message history (paginated) |
| `POST /api/v1/teams/notifications/:id/retry` | JWT | re-queue a failed message |
| `GET\|PUT /api/v1/teams/config/channels` | JWT | project→channel mapping |
| `GET\|PUT /api/v1/teams/config/reviewers` | JWT | app-user→Teams-user mapping |
| `GET /api/v1/teams/config/integration` | JWT | tenant connection status |

**Gateway behavior:** all sends go through `TeamsGateway`. With `TEAMS_ENABLED=false`
or missing credentials, the default `StubTeamsGateway` logs and returns a
deterministic id (what the tests use). The real `SdkTeamsGateway`
(`@microsoft/teams.api`, lazy-loaded) is selected only when `TEAMS_ENABLED=true`
and all `TEAMS_*` credentials are present — **real delivery requires a registered
Teams/Entra app and a tenant, and is not exercised in CI.** Delivery runs on a
pg-boss queue with exponential-backoff retry and dead-lettering.

## Teams inbound (Phase 3)

Closes the approval loop: Teams sends the reviewer's action back to us.

| Route | Guard | Purpose |
|---|---|---|
| `POST /api/v1/teams/activities` | none — see below | receive inbound Teams activities (card actions + messages) |

**No app guard. The `ActivityVerifier` IS the auth.** Every inbound activity is
passed to `ActivityVerifier.verify` before anything is processed; a failed
verification returns `401`. Mirroring the outbound gateway, a permissive
`StubActivityVerifier` is used when `TEAMS_ENABLED=false` (it accepts activities
and performs no crypto — nothing real can reach the endpoint anyway), and the
real `SdkActivityVerifier` (Entra/Bot JWT validation, `@microsoft/teams.api`
lazy-loaded) is selected only when `TEAMS_ENABLED=true` with app id + tenant
present. **Real inbound receipt requires a registered tenant / Entra app; the
verifier is stubbed otherwise**, and the SDK path fails closed until the JWT
surface is wired for the installed SDK version.

**Decisions.** Five verbs drive the approval state machine: `approve → Approved`,
`reject → Rejected`, `changes → Changes Requested`, `question → Clarification
Required`, `hold → On Hold`. `reject/changes/question/hold` require a comment;
`approve` does not. A decision is applied in one transaction (status update +
`human` audit-log row) and only by an authorized user — the request's assignee
or a project approver, and never the document's author.

**Card actions** arrive as `invoke` activities (`name: adaptiveCard/action`) and
the response carries a refreshed Adaptive Card (result/rejection/change/
clarification/hold). **Text commands** arrive as `message` activities and are
parsed case-insensitively:

```
APPROVE <id>
REJECT   <id> - <reason>
CHANGES  <id> - <reason>
QUESTION <id> - <reason>
HOLD     <id> - <reason>
STATUS   <id>
HELP
```

A verb with no id is ambiguous; a reason-requiring verb with no reason is an
error; bare `OK` / `YES` / `DONE` / `THANKS` / any non-command text is **ignored**
(normal conversation is never treated as an approval).

**Idempotency.** Every inbound activity is recorded in `teams_interactions`
keyed on the Teams activity id (`idempotency_key`, UNIQUE). A redelivery (Teams
retries) is caught on the pre-check or the unique-violation on insert and the
prior outcome is replayed **without re-deciding**, so an approval is never
applied twice. Each outcome (Processed / Duplicate / Unauthorized / Rejected /
Error) is persisted.

## Reminders & escalations (Phase 6)

A periodic sweep nudges reviewers who have not yet decided an approval request,
and escalates when one sits too long. `ReminderSweepService.sweep(now)` loads
every `Pending Review` approval request, computes its age, picks the highest due
stage and sends that stage's card at most once.

**Thresholds** (env-driven, `ReminderPolicy` / `src/config/env.validation.ts`):

| Env var | Default | Stage |
|---|---|---|
| `REMINDER_FIRST_MINUTES` | `240` (4h) | `reminder_1` |
| `REMINDER_SECOND_MINUTES` | `1440` (24h) | `reminder_2` |
| `ESCALATION_MINUTES` | `2880` (48h) | `escalation` |
| `OVERDUE_MINUTES` | `2880` (48h) | `overdue` marker (recorded with the escalation) |
| `REMINDER_SWEEP_MINUTES` | `15` | sweep interval (cron) |

**Wall-clock simplification.** Every threshold is **elapsed wall-clock minutes**
since `created_at` — nights and weekends are *not* skipped. A business-hours /
working-calendar model is a deliberate simplification, left as a future
extension. Per-project policy overrides are also out of scope for now (a single
global policy); that too is a future extension.

**Dedupe.** `approval_reminders` is an append-only ledger with
`UNIQUE(approval_request_id, stage)`. The sweep skips a stage already recorded,
and a concurrent insert that trips the unique-violation (`23505`) is swallowed as
a no-op — so each stage is sent at most once per request.

**Routing.** Reminders go to the project's `reminder` channel, falling back to
`documentReview`; escalations go to `escalation`, falling back to `management`
then `general`. When no channel is mapped the sweep logs and skips (it never
throws, and does not burn the dedupe slot). Cards are sent through
`TeamsNotificationService.sendNotification`, so they go through the same pg-boss
delivery queue and audit log as every other notification.

**Decided requests** are naturally excluded: the sweep selects only
`Pending Review`, so once a request is Approved / Rejected / etc. it stops
receiving reminders.

## Queue worker (Phase 6)

The delivery pipeline (Phase 2/3) *enqueues* jobs but nothing drained the queue
until now. `startTeamsWorker(app)` (`src/worker/teams-worker.ts`) is the single
worker bootstrap. It:

- registers `boss.work('teams.delivery', …)` → `TeamsDeliveryHandler.handle(job.data, job.retryCount)` with the Phase-2 retry options (so retries / dead-lettering work end to end);
- schedules the sweep: `boss.schedule('teams.reminders.sweep', '*/REMINDER_SWEEP_MINUTES * * * *')` and `boss.work('teams.reminders.sweep', …)` → `ReminderSweepService.sweep(new Date())`.

**Where it starts (and why).** It is called **only from `main.ts`, after
`app.listen`** — never from a module lifecycle hook. Keeping it out of the DI
init path means `Test.createTestingModule` + `app.init()` (which runs with the DB
on a dead port) never starts pg-boss, so the boot/e2e tests stay DB-free. In
tests the worker is simply never invoked; its logic is unit-tested against a
mocked boss.

**`WORKER_ENABLED`** (default `true`) guards the call in `main.ts`. Set it to
`false` to run an API instance that serves HTTP but does not process the queue
(e.g. alongside a dedicated worker instance).
