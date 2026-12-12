# Operations Guide — AI SDLC Orchestrator (Teams integration)

| Field | Value |
|---|---|
| Document | Operations / run-and-deploy guide |
| Project | AI Software Delivery Orchestrator (SDLC) |
| Scope | `apps/api` (NestJS backend + worker), `apps/mcp-teams` (MCP server), `apps/web` (React dashboard) |
| Status | Phase 8 — Documentation & handover |
| Source of truth | The code. Every value below is taken from the files cited; nothing is invented. |

This guide is enough to install, configure and run the system on a fresh machine for **local / stub** operation (no Microsoft tenant). Real Teams send/receive is tenant-gated — see `teams-entra-setup.md` and the handover index (`README.md`).

---

## 1. Prerequisites

| Requirement | Version | Notes |
|---|---|---|
| Node.js | 22+ (developed/tested on Node 26) | `apps/api/README.md`, `apps/api/TEST_REPORT.md` |
| PostgreSQL | 17 | `docker-compose.yml` runs `postgres:17`. Only needed to run migrations or hit the DB — the API boots and `GET /health` works **without** a database (reports `db:"down"`). |
| npm | workspaces-capable (npm 7+) | The repo is an npm-workspaces monorepo; install once at the repo root. |
| Docker (optional) | any recent | Only to run the local Postgres via `docker compose`. |

---

## 2. Install

```bash
# from the repo root — installs all workspaces (@pod/api, @pod/web, @pod/mcp-teams)
npm install
```

## 3. Environment setup

Each app has its own `.env.example`. Copy it and fill values; **never commit a real `.env`** (they are git-ignored).

```bash
cp apps/api/.env.example       apps/api/.env
cp apps/web/.env.example       apps/web/.env
# apps/mcp-teams has no .env file — its two vars are set in the shell or in .mcp.json
```

### 3.1 `apps/api` environment variables

Validated at boot by `src/config/env.validation.ts` (fails fast on bad values). Dev-safe defaults are provided so `npm run start` works out of the box; real environments must set every value explicitly.

| Variable | Purpose | Default | Required? |
|---|---|---|---|
| `DATABASE_URL` | Postgres connection string. Must match `^postgres(ql)?://`. | `postgresql://sdlc:sdlc_dev_password@localhost:5432/sdlc` | No (dev default); set per environment |
| `JWT_SECRET` | Secret for signing/verifying admin JWTs. Min 16 chars. | `dev-only-jwt-secret-change-me` | No (dev default); **must change** in staging/prod |
| `SERVICE_TOKEN` | Shared service-to-service token (sent as the `x-service-token` header by the MCP server). Min 16 chars. | `dev-only-service-token-change-me` | No (dev default); **must change** in staging/prod |
| `PORT` | HTTP port the API listens on. Int 1–65535. | `3000` | No |
| `TEAMS_ENABLED` | Master switch for real Microsoft Teams. `false` (default) uses the stub gateway/verifier and never calls Microsoft. `true` selects the real SDK paths (needs all three `TEAMS_*` credentials). Accepts `true`/`1`. | `false` | No |
| `TEAMS_APP_ID` | Entra/Bot app (client) id. | _(unset)_ | Only when `TEAMS_ENABLED=true` |
| `TEAMS_TENANT_ID` | Microsoft tenant id. | _(unset)_ | Only when `TEAMS_ENABLED=true` |
| `TEAMS_APP_PASSWORD` | Entra app client secret. **Secret** — set via a secret store, never commit. | _(unset)_ | Only when `TEAMS_ENABLED=true` |
| `CORS_ORIGINS` | Comma-separated browser-origin allow-list for the dashboard. Unset = reflect the request origin (dev convenience). | _(unset)_ | No; **set explicitly** in staging/prod |
| `REMINDER_FIRST_MINUTES` | Age (minutes) at which the first reminder is due. Min 1. | `240` (4h) | No |
| `REMINDER_SECOND_MINUTES` | Age (minutes) at which the second reminder is due. Min 1. | `1440` (24h) | No |
| `ESCALATION_MINUTES` | Age (minutes) at which the request is escalated. Min 1. | `2880` (48h) | No |
| `OVERDUE_MINUTES` | Age (minutes) at which the request is marked overdue. Min 1. | `2880` (48h) | No |
| `REMINDER_SWEEP_MINUTES` | How often the reminder sweep runs (cron interval). 1–1440. | `15` | No |
| `WORKER_ENABLED` | Starts the queue worker (delivery drain + reminder sweep) in `main.ts` after `app.listen`. Set `false`/`0` to run an API that does not process the queue. | `true` | No |

> Not boot-validated, but read at runtime (optional tuning knobs, from `app.module.ts` / `teams-webhook.controller.ts`): `THROTTLE_TTL_MS` (default `60000`), `THROTTLE_LIMIT` (default `100`), `WEBHOOK_THROTTLE_TTL_MS` (default `60000`), `WEBHOOK_THROTTLE_LIMIT` (default `20`), and `OPENAPI_EMIT` (`main.ts`: when `true`, writes `openapi.json` to disk at boot). These are intended for tests/tuning and have safe defaults.

### 3.2 `apps/mcp-teams` environment variables

From `apps/mcp-teams/src/config.ts`. Read at use-time, so the server starts even when unset — the token is only required when a tool actually calls the backend.

| Variable | Purpose | Default | Required? |
|---|---|---|---|
| `TEAMS_API_URL` | Base URL of the NestJS Teams backend. Trailing slashes are stripped. | `http://localhost:3000` | No |
| `TEAMS_SERVICE_TOKEN` | Shared service token, sent as the `x-service-token` header. Must equal the API's `SERVICE_TOKEN`. Keep only in the shell environment; never commit. | `''` (empty) | For real backend calls |

### 3.3 `apps/web` environment variables

From `apps/web/src/config/env.ts` and `apps/web/.env.example`. Vite exposes only `VITE_*` vars to the client.

| Variable | Purpose | Default | Required? |
|---|---|---|---|
| `VITE_API_URL` | Base URL of the API the dashboard calls. | `http://localhost:3000` | No |

> The admin bearer token (JWT) is **not** an env var. The backend has no login endpoint yet (dev posture): an admin pastes a JWT into the header field / Settings page, which the app stores in `localStorage` under `pod.apiToken` (`apps/web/src/shared/auth/tokenStore.ts`). Standing up a real login/auth path is a go-live item — see the handover checklist.

---

## 4. Local database (optional, for migrations / DB-backed features)

```bash
# from the repo root — starts postgres:17 (user sdlc / password sdlc_dev_password / db sdlc on :5432)
docker compose up -d
```

## 5. Build

```bash
npm run build -w apps/api          # nest build
npm run build -w apps/mcp-teams    # tsc -> apps/mcp-teams/dist (produces dist/index.js)
npm run build -w apps/web          # tsc -b && vite build -> apps/web/dist
```

## 6. Migrate

Needs a reachable `DATABASE_URL` (start docker-compose first). Migrations run via TypeORM (`src/database/data-source.ts`).

```bash
npm run migration:run    -w apps/api   # apply all pending migrations, in order
npm run migration:revert -w apps/api   # roll back the last migration
npm run migration:show   -w apps/api   # list migrations and their applied state
```

The **four** migrations run in timestamp order (`src/database/migrations/`):

1. `1796369162300-core-schema` — 7 core tables: `users`, `projects`, `project_roles`, `documents`, `document_versions` (append-only), `approval_requests` (status CHECK constraint), `audit_logs` (append-only).
2. `1796369162400-teams-outbound` — 5 Teams tables: `teams_integrations`, `teams_channels`, `teams_user_mappings`, `teams_messages`, `teams_notification_logs`.
3. `1796369162500-teams-inbound` — `teams_interactions` (UNIQUE `idempotency_key` for at-most-once decisions).
4. `1796369162600-approval-reminders` — `approval_reminders` (append-only reminder ledger, `UNIQUE(approval_request_id, stage)`).

> Note: `apps/api/README.md` mentions "Two migrations" — that text predates Phases 3/6. The code has **four** migrations (listed above, confirmed from `src/database/migrations/`). The code is authoritative.

---

## 7. Run

### 7.1 API + worker

```bash
npm run start      -w apps/api   # nest start
# or, with reload:
npm run start:dev  -w apps/api   # nest start --watch
```

On boot (`main.ts`): the API listens on `PORT` (default 3000) under the global prefix `/api/v1`, with `/health` unversioned; Swagger UI mounts at `/api/docs`. **After `app.listen`**, if `WORKER_ENABLED` is true (default), `startTeamsWorker(app)` runs in the same process (see §8). Set `WORKER_ENABLED=false` to run an API instance that serves HTTP but does not process the queue (e.g. alongside a dedicated worker instance).

### 7.2 Web dashboard

```bash
npm run dev     -w apps/web   # vite dev server
npm run build   -w apps/web   # production build to apps/web/dist
npm run preview -w apps/web   # serve the production build locally
```

### 7.3 MCP server

```bash
npm run build -w apps/mcp-teams     # produces apps/mcp-teams/dist/index.js
node apps/mcp-teams/dist/index.js   # run over stdio
# or, for dev without a build step:
npm run dev -w apps/mcp-teams       # tsx src/index.ts
```

Normally you do not run the MCP server by hand — Claude Code launches it from the `.mcp.json` `teams` entry. See `mcp-setup.md`.

---

## 8. Operational flags explained

### `TEAMS_ENABLED` — stub vs real Microsoft

- **`false` (default):** the app uses the deterministic `StubTeamsGateway` (outbound) and the permissive `StubActivityVerifier` (inbound). Nothing calls Microsoft; the stub gateway logs and returns a deterministic id; the stub verifier accepts activities and performs no crypto (nothing real can reach the endpoint anyway).
- **`true`:** the real `SdkTeamsGateway` is selected **only** when all three `TEAMS_*` credentials are present, and the real `SdkActivityVerifier` is selected when app id + tenant are present. Real delivery requires a registered Teams/Entra app and a tenant and is not exercised in CI. **Inbound caveat:** the SDK verifier currently fails closed until its JWT-validation surface is wired for the installed SDK version — see `teams-entra-setup.md` and `TEST_REPORT.md`.

### `WORKER_ENABLED` — queue drain + sweep

Guards the `startTeamsWorker(app)` call in `main.ts` (default `true`; `false`/`0` disables). The worker:

- registers `boss.work('teams.delivery', …)` → `TeamsDeliveryHandler.handle(job.data, job.retryCount)` with the Phase-2 retry options (exponential backoff + dead-lettering);
- schedules the sweep: `boss.schedule('teams.reminders.sweep', '*/REMINDER_SWEEP_MINUTES * * * *')` and `boss.work('teams.reminders.sweep', …)` → `ReminderSweepService.sweep(new Date())`.

The worker is started **only** from `main.ts` after `app.listen` — never from a module lifecycle hook — so DB-free unit/e2e boots never start pg-boss.

### `CORS_ORIGINS`

Comma-separated allow-list of browser origins for the dashboard (`app.setup.ts`). Unset → reflect the request origin (safe in dev because auth is a bearer header, not cookies). Set explicitly in staging/production, e.g. `https://dashboard.example.com`.

### Reminder thresholds

All thresholds are **elapsed wall-clock minutes** since the approval request's `created_at` — nights and weekends are **not** skipped. A business-hours / working-calendar model is a deliberate simplification left as a future extension, as are per-project policy overrides (a single global policy today). Defaults: first `240` (4h), second `1440` (24h), escalation `2880` (48h), overdue `2880` (48h), sweep every `15` min.

---

## 9. Health check & API docs

- **Health:** `GET /health` (unversioned) → `{ "status": "ok", "db": "up" | "down" }`. The DB connection is lazy, so the app and `/health` work even with Postgres unreachable (`db:"down"`). Use this for liveness/readiness probes.
- **Swagger UI:** `GET /api/docs` — the OpenAPI document for the service-token and JWT-guarded routes. (`main.ts` can also emit `openapi.json` to disk when `OPENAPI_EMIT=true`.)

---

## 10. Secrets posture

- Real secrets (`JWT_SECRET`, `SERVICE_TOKEN`, `TEAMS_APP_PASSWORD`, and the real `DATABASE_URL`) are provisioned per environment via **AWS Secrets Manager** and are **never committed**.
- Local dev uses `.env` files, which are **git-ignored**. Only `.env.example` files — with placeholder values — are committed.
- The MCP server's `TEAMS_SERVICE_TOKEN` lives only in the shell environment (`.mcp.json` reads `${TEAMS_SERVICE_TOKEN}`); it is never written to a file and is never printed in tool output or errors.
- Logs never contain secrets or PII — a redaction layer is in place (`redaction.spec.ts` in the API).
