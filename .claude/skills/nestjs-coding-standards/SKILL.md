---
name: nestjs-coding-standards
description: Coding standards for the NestJS API, owned by the Developer (API) and enforced by the Code Reviewer. Module/controller/service layering, DTO validation, the standard response and exception shape, guards and authorization, logging, configuration, database access and migrations, and testing. Use when writing, changing or reviewing any file under apps/api.
paths:
  - "apps/api/**"
---

# Standards: NestJS API (`apps/api`)

**Owner:** DEV-API (applies) · REV (enforces) · Changes to this skill: a PR approved by the SA.
**Base stack:** NestJS + TypeScript (strict), class-validator/class-transformer, `@nestjs/config` with schema validation, Swagger decorators **matching** `docs/roles/sa/architecture/openapi.yaml`, Jest + Supertest. Database is the **one** chosen per project: PostgreSQL with **TypeORM** (versioned migrations, `synchronize: false` always) is the default **or** MongoDB (Mongoose, with versioned migration scripts); Prisma is used only where an ADR selects it. An ADR overrides these defaults — update this skill through a PR.

**Minimum code, nothing speculative** (Rule 06): no unused exports, abstractions, config options or "future" hooks. Use only for assigned tasks (Rule 01). The approved OpenAPI contract is the specification; if it is wrong or incomplete, raise a `Q-###` to the SA, do not "fix" it in code.

## Structure and layering
```
apps/<app-name>/src/                  one NestJS app per deployable (e.g. apps/<name>-api/src)
  main.ts, app.module.ts, app.setup.ts, swagger.ts
  config/                             typed config (configuration.ts) + env.validation.ts (fail fast on boot)
  database/
    data-source.ts                    ORM CLI datasource
    database.module.ts
    migrations/                       one file per generate run
    seeds/                            prod-safe seed + local-only demo seed scripts, kept out of migrations
  shared/                             cross-module helpers that don't belong to one domain (date/context utils, etc.)
  types/                              ambient / shared TS types
  modules/<domain>/
    <domain>.module.ts
    <domain>.controller.ts            HTTP only: routing, DTOs, guards. No business logic.
    <domain>.service.ts               business logic, transactions; injects the ORM repository/DataSource directly
    <domain>.logic.ts                 optional: pure, DB-free business rules, unit-tested without mocks
    <domain>.spec.ts (or <domain>.service.spec.ts)   unit tests colocated with the code they test
    dto/                              request/response DTOs (class-validator + Swagger)
    entities/ or schemas/             ORM entities/schemas for this domain only

libs/common/src/                      shared library (e.g. @app/common) — imports nothing from apps/
  auth/            shared auth pieces (AuthUser type, guard helpers)
  context/          request-context / AsyncLocalStorage: tenant + user context, request/trace id — NOT entities
  decorators/       @Public, @RequirePermissions, @CurrentUser, @ResponseMessage, …
  dto/              shared DTOs (e.g. list-query + pagination helpers)
  entities/         shared base entities (BaseEntity, TrackedEntity, tenant/scope-aware base entity)
  exceptions/       the app-wide exception type used by the global filter
  filters/          the global exception filter
  interceptors/     the global response interceptor (+ any cross-cutting interceptors)
  pipes/            shared pipes (e.g. the global validation pipe factory)
  swagger/          shared Swagger decorators for the standard envelope/error shapes
  utils/            shared query/date helpers

test/                                 e2e / integration (Supertest), named after TC-### where they map
```
- Controller → Service → ORM. There is no separate repository class — the service injects the ORM `Repository`/`DataSource` (or Mongoose model) directly. Never inject it into a controller. No circular module dependencies.
- `libs/common/src` is one-directional: it is imported by every app, but never imports from `apps/`.

## Validation
- A global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
- Every input — body, params, query — is a DTO with validators that match the OpenAPI schema exactly (types, required fields, lengths, formats, enums).

## Standard response and error shape
```json
// success (global response interceptor)
{ "status": 200, "message": "Order created", "data": { } }
// error (global exception filter)
{ "status": 404, "error": "ORDER_NOT_FOUND", "message": "Order not found" }
// validation error adds a field-level list
{ "status": 400, "error": "VALIDATION_FAILED", "message": "Validation failed", "errors": [ { "field": "email", "message": "must be an email" } ] }
```
- A global response interceptor wraps every success payload as `{ status, message, data }`. `message` defaults to `"OK"` unless the handler sets one (e.g. via a `@ResponseMessage()`-style decorator).
- A global exception filter is the only error handler. It maps known exceptions to HTTP status and `error` (UPPER_SNAKE, documented in the API spec), and maps ORM constraint errors (duplicate key, FK violation, not-null, invalid input) to the matching 4xx instead of a raw 500. Unknown errors → 500 with a generic message. **Never leak a stack trace or SQL.**
- Pagination fields (e.g. `page`, `pageSize`, `total`) live inside `data` for list endpoints, per the contract — there is no separate `meta` envelope.

## AuthN / AuthZ
- A global auth guard is on by default; public routes are opted out explicitly with `@Public()`.
- Role and permission checks use `@Roles()` plus a guard, exactly as specified per operation in the contract. Ownership checks (IDOR) live in the service.
- Passwords are hashed with argon2 or bcrypt (cost ≥ 12). Tokens follow the LLD (lifetimes, refresh, revocation).

## Security (OWASP Top 10 + API Security Top 10)
These rules are the coding baseline. SEC's `security-review` (OWASP ASVS L2, API Security Top 10, ZAP) is still the release gate. Limits, lists and lifetimes come from the LLD, NFRs or config. Do not make them up.
- **Object-level authorization (API1, A01):** every read, update or delete by id is scoped to the actor in the service query, for example `where: { id, tenantId }`. Never load first and check afterwards in the controller. A resource that is missing and one the actor may not see return the same contract error, so ids cannot be probed.
- **Function-level authorization (API5):** deny by default. Admin and privileged operations are never `@Public()`. Every new route has a guard or `@Roles()`/`@RequirePermissions()`, matching the contract.
- **Authentication (API2, A07):** login, OTP, password reset and token refresh are rate-limited (`@nestjs/throttler`, limits from the NFRs/LLD). Errors are generic, so they do not reveal whether an account exists. JWT verification pins the algorithm and checks issuer, audience and expiry. Keys come from config.
- **Property-level exposure and mass assignment (API3):** never return an entity directly. Map it to a response DTO that lists the fields to expose. Request DTOs never carry server-owned fields (role, owner, tenant ID, status, audit fields). The service sets those.
- **Injection (A03):** use parameterized queries only. ORM query builders get parameters, and raw `query()` calls take bound parameters, never concatenated strings. MongoDB filters are built from typed DTO fields, never from raw `req.query`/`req.body` objects (blocks `$` operator injection). No `child_process`, `eval` or dynamic `require` with request data.
- **Resource consumption (API4):** a request body size limit; `pageSize` capped in the list DTO, as the contract sets it; timeouts on every outbound call; size limits on uploads.
- **SSRF (API7, A10):** a URL that comes from input is fetched only if its host is on an allow-list from config. Private, loopback and link-local addresses are refused.
- **Misconfiguration (API8, A05):** `helmet()` on; CORS uses an origin allow-list from config, and never `*` with credentials; `x-powered-by` off; Swagger UI disabled or protected in production, as OPS decides.
- **Inventory (API9):** every route exists in `openapi.yaml`. No undocumented, debug or test endpoints ship.
- **File uploads:** check type by content (magic bytes) as well as extension, and enforce size. Store under a generated name in object storage or outside any served path. Never execute an upload or pass it to a shell.
- **Cryptography (A02):** use `crypto.randomBytes`/`randomUUID` for tokens and OTPs, never `Math.random`. Compare secrets and OTPs with `timingSafeEqual`. No home-made crypto. Encrypt fields at rest where the LLD marks them.
- **Third-party APIs (API10):** validate and type responses from external services before using them, just like user input.
- **Dependencies (A06):** see Rule 05. Logging and monitoring (A09): see *Logging and monitoring* below.

## Logging and monitoring
- The built-in NestJS `Logger`, tagged with the request ID on every error/warn line. A request-context middleware generates or accepts `X-Request-Id`, stores it (and the actor's tenant ID where tenant scoping applies) in `AsyncLocalStorage`, and echoes it back as a response header. Levels: error, warn, info, debug (no debug in production).
- **Never log** passwords, tokens, OTPs, card or ID numbers, or full request bodies of auth endpoints.
- A `/health` endpoint for OPS, checking the database and critical dependencies. Split into `/health` (liveness) and `/health/ready` (dependencies) only where OPS needs separate alerts.

## Config and secrets
- All configuration comes from env through `@nestjs/config`, validated at boot. New variables get added to `.env.example` with a placeholder, in the same PR.

## Database
- Every schema change ships as a versioned, reversible migration: a generated, timestamped file with both an up and a down step. Never use auto-sync (`synchronize: true` or equivalent) in any shared environment. Name migrations `<timestamp>-<verb>-<what>` (for example `1699999999999-add-users-email-index`).
- Wrap multi-write operations in transactions. Add indexes per the database design. No N+1 queries (use joins or batched loading, not a query per row).
- Run the migration locally (up, down, up) before the PR; a migration that can't reverse cleanly isn't done. Never hand-edit a migration that already ran in a shared environment; write a new one.
- Seed data is synthetic only (Rule 05) and lives in `database/seeds/`, separate from migrations.
- Do not introduce a second ORM or migration tool (fixed per the base-stack line / ADR).

## Testing
- Unit: each service method, including its error branches (mock the ORM repository/DataSource). Pure logic in `<domain>.logic.ts` is unit-tested directly, without mocks.
- Integration/e2e: each endpoint — success, validation error, auth 401, authz 403, not found.
- Coverage on changed code: ≥ 80% lines and ≥ 70% branches.

## Before opening the PR
`lint`, `typecheck`, `test`, `test:e2e`, `build` and the migration dry-run all pass locally. Store unit test evidence under `reports/unit-tests/<task-id>/` (alongside any app-native `apps/api/reports/` output) and quote the commands, results, and evidence path in the PR.

## Teams approval integration

Development runs after build authorization and produces code plus a pull request for an assigned task. Report progress with `send_notification` (development started, feature completed, PR created, build result) and raise blockers/scope violations with `send_error_notification` + `request_human_clarification` (never implement on assumption). The approval step itself is the **PR review** (`pr-review` skill → `send_approval_request` to REV + an authorized human approver): **no merge without that approval, and never approve your own PR.** Full contract: [`docs/teams-approval-flow.md`](../../../docs/teams-approval-flow.md).
