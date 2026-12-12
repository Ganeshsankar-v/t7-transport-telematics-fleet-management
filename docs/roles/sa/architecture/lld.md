# Low Level Design (LLD)

| Field | Value |
|---|---|
| Project | Transport Telematics & Fleet Management (T7) |
| Version | v0.2 |
| Status | Approved — v2, 2026-12-12 (onboarding app) |
| Author (role) | SA |
| Reviewers (roles) | PM (schedule/scope alignment), CLIENT (confirmation); SEC and OPS consulted on §2 and §10 |
| Approval ref | — (recorded by the portal) |
| Change reason | v0.2: BA answers to Q-29 (downtime, billable, no drafts, proposed defaults), Q-30 (planned end, stop fields) and Q-31 (recurring service interval) applied |
| Inputs (approved in the portal) | Requirement Register v0.4 (`docs/roles/ra/requirements/requirement-register.md`); Understanding Document v0.2 (`docs/roles/ba/understanding/understanding-document.md`); HLD v0.2 (`docs/roles/sa/architecture/hld.md`); Scope Document v0.2 (`docs/roles/ba/scope/scope-document.md`); Proposal v0.1 (`docs/roles/ba/proposal/proposal.md`) |

> Owner: SA · Skill: `lld-generation` · Gate: G3 (Stage 6) · Save as `docs/roles/sa/architecture/lld.md`

**What this document covers.** It is the detailed design of the MVP (P0, modules M01–M10, single release) exactly as baselined in Scope v0.2. It follows the approved HLD v0.2 (DigitalOcean BLR1, NestJS modular monolith plus telemetry deployables, PostgreSQL + PostGIS, Managed Kafka, Valkey, Spaces, React web app with driver routes). Nothing here adds scope. REQ-FR-039 (route history, Q-6.4) and REQ-FR-074 (profitability, Q-6.2) are **not designed**, because they are not in the baseline.

**Packaging (SA decision, this session).** This one file holds the module design, the data model (`ENT-###`), the API operation catalogue (`operationId`), the roles matrix, the error catalogue and the configuration. `database-design.md`, `openapi.yaml` (OpenAPI 3.1) and `api-specification.md` are generated from §4 and §6 of this document in a later SA session, and the OpenAPI file is linted there. If they ever disagree with this LLD, this LLD is fixed first, and after that the YAML is the contract (Rule 05).

**Application flow.** `application-flow.md` (FLOW-###) does not exist yet. By SA decision in this session, the operations trace to the approved journeys **J1–J8** (Understanding v0.2 §3.1) and to **AC-001…AC-104** (Scope v0.2 §6). When the application flow is written, every FLOW is checked against §6 and any gap is fixed in a new version of this LLD (open item OI-01).

**Marking.** *(Open — Q-n)* marks a behaviour that waits for an answer. Only the agreed part is designed. Every rule cites its REQ / AC / BR / Q.

---

## 1. Design decisions taken in this session

Recorded as ADRs (§13) and listed here for the reader.

| Ref | Decision | Why | ADR |
|---|---|---|---|
| D-01 | Identity = one global **user account** per email + one **tenant membership** per tenant (role, depot scope, status). A user with more than one membership picks the context after sign-in. | BR-002 makes email unique per tenant only, and sign-in (REQ-FR-083) has no tenant field | ADR-012 |
| D-02 | Access JWT 15 min (ES256); refresh token rotating, 12 h idle / 7 days absolute; sign-in, MFA and reset limited to 5/min per IP+account; API limited to 300/min per user; signed file URLs valid 5 min | ADR-007 left the values to the LLD; REQ-FR-016, REQ-NFR-006, -007 | ADR-013 |
| D-03 | Platform support access = **read-only** grant for one tenant, maximum 8 h, every request audited | REQ-FR-004; least privilege | ADR-014 |
| D-04 | The driver master record is linked to a driver login **at invitation** (`driver.membership_id`) | REQ-FR-003, -019, -083 | ADR-012 |
| D-05 | The offline threshold (BR-010) is one **platform-wide setting** (`OFFLINE_THRESHOLD_SECONDS`, initially 120), changed by OPS. There is no UI. | BR-010 "configurable"; Q-5.1 | — |
| D-06 | Fuel entries and expenses are one entity, `expense`, with category `fuel` (litres and odometer required) and the same approval flow | REQ-FR-056 to -061; BR-008, BR-011 | ADR-015 |
| D-07 | A vendor-API vehicle is registered as a **device** whose protocol is the vendor adapter key and whose `device_uid` is the vendor's device id, so bindings, attribution and quarantine work the same for both sources | REQ-FR-024, -030, -031; HLD §3 | ADR-016 |
| D-08 | Odometer readings from every source go into one ledger (`odometer_reading`), with a validity rule. "Latest valid odometer" is read from it. | REQ-FR-052, -063, -065; BR-012, BR-013 | ADR-017 |
| D-09 | A trip's start odometer is the vehicle's latest valid odometer, captured automatically at dispatch | REQ-FR-052 needs a start value; no source gives a start-odometer input | — |
| D-10 | Geofence alerts are evaluated only for **in-order** events. A late event is stored in history but does not raise or clear an alert. | REQ-FR-034 (late events must not regress state) applied to rule state | — |
| D-11 | A vehicle's downtime = the union of its **blocked periods** and its **in-service periods** (service due point → logged completion), with overlaps merged so no time is counted twice, clipped to the report range | Q-29.1 (BA answer: blocked + in service) | — |
| D-12 | The trip overlap range covers only **open** trips (planned, dispatched, in progress). Completed and cancelled trips leave the constraint, so an overrunning trip can always be completed. Dispatch also checks that the vehicle and driver have no other dispatched or in-progress trip. | Q-30.1 (BA answer: add planned end); REQ-FR-048 | — |

---

## 2. Cross-cutting design (core — REQ-FR-001 to -010, -083; REQ-NFR-001 to -011)

### 2.1 API conventions

| Item | Design | Source |
|---|---|---|
| Base paths | API: `/api/v1`. Ingest HTTP: `/ingest/v1`. WebSocket: `/ws` on the API host | HLD §1.2 |
| Success envelope | `{ "status": 200, "message": "OK", "data": { … } }` | `nestjs-coding-standards` |
| List payload | `data = { "items": [...], "page": 1, "pageSize": 25, "total": 312 }` | REQ-FR-006; standards |
| Error envelope | `{ "status": 409, "error": "VERSION_CONFLICT", "message": "…", "errors": [ { "field", "message" } ], "requestId": "…" }`. `errors` appears on 400 only. `requestId` is also returned in the `X-Request-Id` header. | BR-018; REQ-FR-007; REQ-NFR-008 |
| Status mapping | 400 invalid input · 401 unauthenticated · 403 forbidden · 404 missing **or out of scope** (same response) · 409 conflict · 429 rate limited · 503 dependency down · 500 generic | BR-018 |
| List query | `q` (free-text search on the fields named per list), `sort=<field>:<asc|desc>` (allow-listed fields per list), `page` ≥ 1, `pageSize` 1–100 (default 25), plus list-specific filters. Date filters `from`/`to` are ISO 8601; `to` before `from` → 400 `INVALID_DATE_RANGE`. | REQ-FR-006, -071 |
| Concurrency | Every mutable entity has `version` (integer). Update and state-change requests send `version`. A mismatch → 409 `VERSION_CONFLICT` and nothing changes. | REQ-FR-008; AC-008 |
| Duplicates | The unique keys in §4.9 → 409 with a specific code (for example `DUPLICATE_REGISTRATION`). The global filter maps PostgreSQL `23505` to 409 and never returns SQL. | REQ-FR-008; AC-008, AC-019 |
| Stamping | `created_at/created_by`, `updated_at/updated_by` on every tenant-owned table, set by the service from the request context, never from the body | REQ-FR-005; AC-005 |
| Time and units | `timestamptz` stored in UTC, ISO 8601 with `Z` in the API, shown in IST by the web app. Money is `numeric(12,2)` INR; distance km; speed km/h; volume litres. | REQ-NFR-020, -021 |
| Tenant | Taken from the token (`tid`) or the device binding. A `tenantId` in a tenant-API body or query is rejected by `forbidNonWhitelisted`. Platform routes take the tenant from the path. | REQ-NFR-002; AC-083 |

### 2.2 Authentication (ADR-007, ADR-012, ADR-013)

| Element | Design |
|---|---|
| Account | `user_account` (ENT-001): email (`citext`, unique globally), argon2id hash (m = 19 MiB, t = 2, p = 1), MFA secret (AES-256-GCM, key `MFA_ENC_KEY`) |
| Password policy | 12–128 characters, checked against a bundled common-password list; no composition rules. Lockout: 10 failures within 15 min locks the account for 15 min. Every sign-in error is the generic `INVALID_CREDENTIALS`. |
| Sign-in steps | (1) `login` email + password → `loginTicket` (opaque, 5 min, single use) and the list of available **contexts** (platform role and/or tenant memberships with status `active`). (2) `selectContext` when there is more than one context; it is automatic when there is one. (3) If the chosen context is `platform_admin` or `tenant_admin`: `verifyMfa` (TOTP), or `startMfaEnrolment` + `confirmMfaEnrolment` the first time. (4) Session issued. |
| MFA | TOTP (RFC 6238, SHA-1, 6 digits, 30 s step, ±1 step tolerance); 10 one-time recovery codes, argon2id-hashed, shown once. Required for the platform admin and tenant admin contexts (REQ-NFR-003; AC-084). |
| Access token | JWT ES256, 15 min. Claims: `iss`, `aud`, `sub` (account id), `sid` (session id), `ctx` (`platform`/`tenant`/`support`), `tid`, `mid` (membership id), `role`, `sgid` (support grant id, support context only), `iat`, `exp`, `jti`. The algorithm is pinned; issuer, audience and expiry are checked. Key ids rotate via `JWT_ACTIVE_KID`. |
| Refresh token | Opaque 256-bit value, stored hashed in `auth_session` (ENT-009). Sent as an `HttpOnly; Secure; SameSite=Strict` cookie, path `/api/v1/auth`. It rotates on every use. Reusing an old token revokes the whole session family. Idle expiry 12 h, absolute expiry 7 days. |
| Revocation | Logout, membership deactivation (REQ-FR-015) or detected reuse marks the session `revoked_at`, and Valkey key `revoked:sid:<sid>` is set with a 15 min TTL (the access-token lifetime). The auth guard checks this key on every request and on WebSocket messages, so a revoked session is refused on its next call (REQ-FR-016; AC-017). Deactivation revokes every session of that membership. |
| Permission freshness | Role and depot scope are **not** taken from the token. The guard loads them from Valkey `perm:<mid>:<version>` (falling back to the DB), so changes apply on the next request. |
| Web storage | The access token is kept in memory only; the refresh token is in the cookie. The refresh call also checks `Origin` against `CORS_ORIGINS`. |
| Invitation | `inviteUser` creates an `invitation` (ENT-008): a random token, stored hashed, valid 72 h, sent by email. `acceptInvitation` sets the password (new account) or activates the membership (existing account). |
| Password reset | `requestPasswordReset` always answers 202 (no account enumeration). The reset token is valid 30 min and single use. A successful reset revokes all of the account's sessions. Email depends on the provider (Q-14). |

### 2.3 Authorization (BR-001; REQ-FR-001 to -004; REQ-NFR-001)

- **Deny by default.** Every operation declares its roles (§7). The global `AuthGuard` then the `RolesGuard` run before the controller.
- **Contexts.** `platform` (roles `platform_admin`, `installer`), `tenant` (roles `tenant_admin`, `fleet_manager`, `dispatcher`, `accounts`, `maintenance_manager`, `driver`) and `support` (a platform admin inside one tenant, read-only).
- **Depot scope.** A membership has `all_depots` (boolean) or a set of `membership_depot` rows. Every tenant query on depot-owned data (vehicles, live state, trips, alerts, expenses, services, documents, exports) is filtered with `depot_id = ANY(:scope)` in the service. A record outside the scope returns 404 (`NOT_FOUND`). Drivers (ENT-015) have no depot in the inputs, so driver records are tenant-wide (open item OI-07).
- **Assigner subset rule (BR-002; AC-014).** On `inviteUser` and `updateUserAccess`, the requested scope must be a subset of the caller's scope (`all_depots` covers everything). Otherwise 403 `SCOPE_EXCEEDS_ASSIGNER`.
- **Driver own work (REQ-FR-003; AC-003).** For the `driver` role, the trip and expense services add `driver_id = :callerDriverId` (trips) and `submitted_by = :mid OR trip.driver_id = :callerDriverId` (expenses). Other drivers' records return 404.
- **Support grant (REQ-FR-004; AC-004).** `createSupportGrant` issues a support access token (`ctx=support`, `exp = min(grant end, 15 min)`, renewable through `refreshSession` until the grant ends). In the support context only `GET` operations in the tenant API are allowed (403 `SUPPORT_GRANT_READ_ONLY` otherwise). The DB transaction is opened `READ ONLY`. Every request writes an `audit_event` with `support_grant_id`. After `ends_at`, or after `endSupportGrant`, it gets 403 `SUPPORT_GRANT_EXPIRED`.
- **Installer cross-tenant binding (HLD §6.2).** The installer can only call device operations and `listTenantVehiclesForBinding`, which returns vehicle id, registration number and depot name only. Every bind and unbind is audited.

### 2.4 Tenant isolation in the database (ADR-008)

- Every tenant-owned table has `tenant_id uuid NOT NULL`, and every index on it starts with `tenant_id`.
- Row-level security is `ENABLED` and `FORCED` on every tenant-owned table with the policy `tenant_id = current_setting('app.tenant_id', true)::uuid`. A `TenantTransaction` helper in `libs/common/context` runs `SET LOCAL app.tenant_id = $1` at the start of every transaction. It is never set at session level, so pooled connections cannot leak it.
- Platform work (tenant management, installer binding, billing jobs, quarantine) runs under a second policy, `current_setting('app.platform', true) = 'on'`, which is set only by platform-context services and worker jobs. Each use is listed in §12.
- Database roles: `t7_migrator` (owner, migrations only); `t7_api`, `t7_processor`, `t7_worker` (DML on their tables only); `audit_event` has `INSERT` + `SELECT` only, and `billable_snapshot` has `INSERT` + `SELECT` only (immutability, REQ-FR-078).
- CI runs cross-tenant isolation tests (AC-082): for each tenant operation, a tenant-A token on a tenant-B id must give 404, and each list must contain no tenant-B rows.

### 2.5 Audit (REQ-NFR-011; REQ-FR-004, -045, -060)

`audit_event` (ENT-012) is append-only. Audited actions: `auth.login.success`, `auth.login.failure`, `auth.mfa.enrol`, `auth.mfa.failure`, `auth.password.reset`, `session.revoke`, `support_grant.create`, `support_grant.end`, `support.access` (every support request), `membership.invite`, `membership.access.update`, `membership.deactivate`, `device.bind`, `device.unbind`, `device.retire`, `alert.acknowledge`, `alert.resolve`, `expense.approve`, `expense.reject`, `expense.reverse`, `trip.cancel`, `subscription.assign`, `vehicle.block`, `vehicle.unblock`, `vehicle.status` (create, activate, deactivate — used to catch up a missed billable snapshot exactly, §5.10). Each event records the actor account, context, tenant, entity, a before/after JSON (with sensitive fields masked), the request id, the IP and the time.

### 2.6 Masking (REQ-NFR-009; A-002)

`driver.licence_no` is returned as `••••••1234` (last 4 characters) to every role except `fleet_manager` (the role that maintains it). It is never written to logs. The full list of identifiers waits for A-002 (OI-08).

### 2.7 Rate limiting (REQ-NFR-007; AC-088)

| Target | Limit | Key | Store |
|---|---|---|---|
| `login`, `verifyMfa`, `confirmMfaEnrolment`, `requestPasswordReset`, `confirmPasswordReset`, `acceptInvitation` | 5 per minute | IP + email (or ticket) | Valkey (`@nestjs/throttler` storage) |
| Every other API operation | 300 per minute | account id (IP when there is no account) | Valkey |
| `ingestVendorEvents` | 2,000 per minute | vendor key | Valkey |
| Device gateway | 10 messages/s per device; 1 open connection per `device_uid` (the newest replaces the old); idle timeout 10 min | device | in-process |

Over the limit → 429 `RATE_LIMITED` with `Retry-After`.

### 2.8 Unavailable integrations (REQ-FR-009; AC-009)

| Integration | Behaviour when down |
|---|---|
| Map tiles (browser) | The map panel shows "Map unavailable" and the vehicle **list** view stays usable (it is also the WCAG alternative, REQ-NFR-028). Positions are never interpolated. |
| Email | The worker retries 5 times with exponential backoff (30 s → 8 min). After that, `notification.email_status = failed` and the failure metric goes up. The in-app notification is unaffected. |
| Vendor API poller / webhook | Circuit breaker per vendor. No events means vehicles go offline and stale per BR-010. Nothing is synthesised. |
| Spaces (upload/download URL) | 503 `DEPENDENCY_UNAVAILABLE`; the web app shows a retry. |
| Kafka (gateway / ingest) | The gateway does not ack the device, so the device keeps its buffer (store-and-forward). Ingest returns 503 so the vendor retries. |

### 2.9 Web app conventions (REQ-FR-006, -010; REQ-NFR-026 to -028, -031)

- One React app with route groups `/console/*` (tenant roles), `/platform/*` (platform admin, installer) and `/driver/*` (responsive mobile layout). Screens (SCR-###) are UX's at Stage 9.
- A shared `DataList` component handles search, filter, sort and pagination plus distinct `empty`, `loading` and `error` states (REQ-NFR-031).
- A shared `useUnsavedChangesGuard` hook (router blocker + `beforeunload`) is used on every form (REQ-FR-010; AC-010).
- A 409 `VERSION_CONFLICT` shows "This record was changed by someone else. Reload to see the latest version." (AC-008).
- English strings are externalised; dates are formatted in IST (`Asia/Kolkata`).

---

## 3. Code organisation

Per `nestjs-coding-standards` and `react-coding-standards`. No `apps/mobile` (HLD ADR-009).

| Area | Path | Contents |
|---|---|---|
| Web | `apps/web` | React + TypeScript; `src/features/<module>` (auth, tenants, users, depots, vehicles, drivers, documents, devices, tracking, geofences, alerts, trips, expenses, maintenance, dashboard, reports, subscription, support, notifications); `src/shared/map` (the map adapter interface, ADR-010; provider awaits Q-14); `src/shared/api` (client generated from `openapi.yaml`) |
| API | `apps/api/src` | `modules/{auth, platform-tenants, support-access, memberships, depots, vehicles, drivers, documents, devices, tracking, geofences, alerts, trips, expenses, odometer, maintenance, dashboard, reports, files, notifications, subscriptions, billing, support-cases, audit}`; `gateways/realtime.gateway.ts` (WebSocket); `database/migrations` (**the only owner of schema migrations**); `database/seeds` |
| Device TCP gateway | `apps/gateway/src` | `server/` (TCP listener), `adapters/<protocol>/` (one per protocol, Q-8.1), `publisher/` (Kafka producer), `health/` |
| Ingest HTTP | `apps/ingest/src` | `modules/webhooks` (HMAC verify, normalise), `modules/pollers` (per-vendor, repeatable jobs), `publisher/` |
| Stream processor | `apps/processor/src` | `consumers/raw-telemetry.consumer.ts`, `pipeline/{resolve-binding, dedupe-store, live-state, rules, quarantine, publish}.ts` |
| Background worker | `apps/worker/src` | `jobs/{notify-alert, send-email, offline-sweep, reminders, billable-snapshot, monthly-statement, report-export, telemetry-archive, partition-maintenance}.ts` |
| Shared | `libs/common/src` | auth, request context (tenant/user/request id), decorators, envelope interceptor, exception filter, list-query DTO, base entities, Swagger helpers |
| Shared domain | `libs/domain/src` | Entities shared across apps (device, device_binding, position_event, vehicle_live_state, quarantined_event, alert_rule, rule_vehicle_state, alert, notification, odometer_reading); `vehicle-state.logic.ts` (BR-010); `geo.logic.ts` (point-in-polygon/circle); telemetry event schema `telemetry.raw.v1` |
| Tests | `apps/*/test` | Supertest e2e, cross-tenant isolation suite (AC-082), load-test scripts (AC-093) under `tests/load` |

---

## 4. Data model (PostgreSQL 16 + PostGIS, TypeORM)

Conventions: primary keys `uuid` (v7, generated by the app) except for the high-volume tables (noted below). Every mutable table has `version int NOT NULL DEFAULT 1`, `created_at`, `created_by`, `updated_at`, `updated_by` (REQ-FR-005); they are not repeated in the tables below. `citext` is used for emails and case-insensitive names. Extensions: `postgis`, `btree_gist`, `citext`, `pg_partman` (HLD ADR-002).

### 4.1 Identity, tenancy and audit

```mermaid
erDiagram
    USER_ACCOUNT ||--o{ TENANT_MEMBERSHIP : has
    USER_ACCOUNT ||--o{ PLATFORM_ROLE : holds
    USER_ACCOUNT ||--o{ AUTH_SESSION : opens
    USER_ACCOUNT ||--o{ MFA_RECOVERY_CODE : has
    TENANT ||--o{ TENANT_MEMBERSHIP : includes
    TENANT ||--o{ DEPOT : owns
    TENANT_MEMBERSHIP ||--o{ MEMBERSHIP_DEPOT : scoped_to
    DEPOT ||--o{ MEMBERSHIP_DEPOT : in
    TENANT_MEMBERSHIP ||--o| INVITATION : invited_by
    TENANT ||--o{ SUPPORT_GRANT : receives
    TENANT ||--o{ AUDIT_EVENT : logs
    TENANT_MEMBERSHIP ||--o{ NOTIFICATION : receives
```

#### ENT-001 user_account (platform-wide)
| Field | Type | Null | Default | Constraints | REQ |
|---|---|---|---|---|---|
| id | uuid | N | | PK | |
| email | citext | N | | UNIQUE; RFC 5322, ≤ 254 | REQ-FR-083 |
| password_hash | text | Y | | argon2id; null until the invitation is accepted | REQ-FR-083 |
| mfa_secret_enc | bytea | Y | | AES-256-GCM | REQ-NFR-003 |
| mfa_enabled_at | timestamptz | Y | | | REQ-NFR-003 |
| failed_logins | int | N | 0 | | REQ-NFR-007 |
| locked_until | timestamptz | Y | | | |
| status | text | N | 'active' | `active`, `disabled` (platform-level disable) | |

#### ENT-002 mfa_recovery_code
`id` uuid PK · `user_account_id` FK · `code_hash` text · `used_at` timestamptz null. Ten per account.

#### ENT-003 platform_role
`user_account_id` FK · `role` text (`platform_admin`, `installer`) · `status` (`active`, `disabled`) · PK (`user_account_id`, `role`). Q-4.2: installer is a platform/vendor role. The first platform admin is created with the CLI command `create-platform-admin` (no default password).

#### ENT-004 tenant
| Field | Type | Null | Default | Constraints | REQ |
|---|---|---|---|---|---|
| id | uuid | N | | PK | REQ-FR-011 |
| name | citext | N | | 2–120, UNIQUE | REQ-FR-011 |
| status | text | N | 'active' | `active`, `inactive` (subscription status is in ENT-034) | |

GSTIN and other statement fields: *(Open — Q-9.2)*.

#### ENT-005 depot
`id` · `tenant_id` · `name` citext 2–120 · `status` (`active`, `inactive`) · UNIQUE (`tenant_id`, `name`). Delete = hard delete with no linked rows, otherwise `inactive` (BR-003; AC-015). REQ-FR-014.

#### ENT-006 tenant_membership
| Field | Type | Null | Default | Constraints | REQ |
|---|---|---|---|---|---|
| id | uuid | N | | PK | |
| tenant_id | uuid | N | | FK tenant | REQ-FR-001 |
| user_account_id | uuid | N | | FK; UNIQUE (`tenant_id`, `user_account_id`) → email unique per tenant (BR-002) | REQ-FR-012 |
| name | text | N | | 2–120 (BR-002) | REQ-FR-012 |
| role | text | N | | `tenant_admin`, `fleet_manager`, `dispatcher`, `accounts`, `maintenance_manager`, `driver` (one role per membership, REQ-FR-013) | REQ-FR-013 |
| all_depots | boolean | N | false | | REQ-FR-013 |
| status | text | N | 'invited' | `invited`, `active`, `disabled` (BR-002) | REQ-FR-015 |
| deactivated_at / deactivated_by | timestamptz / uuid | Y | | | REQ-FR-015 |

#### ENT-007 membership_depot
PK (`membership_id`, `depot_id`) · `tenant_id`. There must be ≥ 1 row when `all_depots = false`.

#### ENT-008 invitation
`id` · `tenant_id` · `membership_id` · `token_hash` · `expires_at` (now + 72 h) · `accepted_at` null · `revoked_at` null.

#### ENT-009 auth_session
| Field | Type | Notes |
|---|---|---|
| id | uuid | `sid` claim |
| user_account_id | uuid | |
| context | text | `platform`, `tenant`, `support` |
| tenant_id, membership_id, support_grant_id | uuid null | per context |
| refresh_hash | text | hash of the current refresh token |
| family_id | uuid | reuse detection |
| idle_expires_at | timestamptz | last use + 12 h |
| absolute_expires_at | timestamptz | created + 7 days (or the grant end for support) |
| revoked_at, revoke_reason | timestamptz, text | |
| created_ip, user_agent | inet, text | |

#### ENT-010 password_reset_token
`id` · `user_account_id` · `token_hash` · `expires_at` (30 min) · `used_at`.

#### ENT-011 support_grant
| Field | Type | Null | Constraints | REQ |
|---|---|---|---|---|
| id | uuid | N | PK | REQ-FR-004 |
| tenant_id | uuid | N | FK | |
| granted_to | uuid | N | FK user_account (platform_admin) | |
| reason | text | N | 10–500 | |
| starts_at | timestamptz | N | | |
| ends_at | timestamptz | N | `ends_at − starts_at ≤ 8 h` (CHECK) | ADR-014 |
| ended_at / ended_by | timestamptz / uuid | Y | early end | |

#### ENT-012 audit_event (append-only; `INSERT`/`SELECT` grants only)
`id` bigint identity PK · `tenant_id` uuid null · `actor_account_id` uuid null (null = system) · `context` text · `support_grant_id` uuid null · `action` text · `entity_type` text · `entity_id` text · `before` jsonb · `after` jsonb · `request_id` text · `ip` inet · `occurred_at` timestamptz. Index (`tenant_id`, `occurred_at`). Retained with business data. REQ-NFR-011.

#### ENT-013 notification
| Field | Type | Notes |
|---|---|---|
| id | uuid | |
| tenant_id | uuid | |
| recipient_membership_id | uuid | |
| kind | text | `alert`, `service_due`, `document_expiry` |
| title, body | text | English (REQ-NFR-026) |
| entity_type, entity_id | text | link target |
| dedup_key | text | UNIQUE, e.g. `alert:<alertId>:<membershipId>` (REQ-FR-043) |
| read_at | timestamptz null | |
| email_status | text | `pending`, `sent`, `failed`, `skipped` |
| email_attempts | int | |

### 4.2 Fleet masters (M02)

```mermaid
erDiagram
    TENANT ||--o{ VEHICLE : owns
    DEPOT ||--o{ VEHICLE : based_at
    DRIVER ||--o{ VEHICLE : assigned_to
    TENANT ||--o{ DRIVER : employs
    TENANT_MEMBERSHIP ||--o| DRIVER : logs_in_as
    VEHICLE ||--o{ DOCUMENT : has
    DRIVER ||--o{ DOCUMENT : has
    VEHICLE ||--o{ ODOMETER_READING : records
    VEHICLE ||--o{ VEHICLE_BLOCK_PERIOD : blocked_during
```

#### ENT-014 vehicle
| Field | Type | Null | Default | Constraints | REQ |
|---|---|---|---|---|---|
| id | uuid | N | | PK | |
| tenant_id | uuid | N | | FK | |
| depot_id | uuid | N | | FK depot, active | BR-004; REQ-FR-017, -022 |
| registration_no | citext | N | | trimmed, stored upper case, 1–20; UNIQUE (`tenant_id`, `registration_no`) | REQ-FR-017, -018; AC-018, AC-019 |
| vehicle_type | text | N | | 1–50 (free text; no list in the inputs) | REQ-FR-017 |
| capacity | numeric(10,2) | N | | ≥ 0 (unit not stated — OI-06) | BR-004 |
| initial_odometer_km | numeric(12,1) | N | | ≥ 0; also written to ENT-030 | BR-004 |
| assigned_driver_id | uuid | Y | | FK driver, active | REQ-FR-022 |
| status | text | N | 'active' | `active` (enabled; counts toward the limit), `inactive` | REQ-FR-077; BR-003 |
| blocked | boolean | N | false | | REQ-FR-023 |
| blocked_reason / blocked_at / blocked_by | text / timestamptz / uuid | Y | | reason 3–500 | REQ-FR-023 |

"Enabled billable vehicle" = `status = 'active'`. There is no separate billable flag (Q-29.2, BA answer: enabled = billable). The `blocked_*` columns hold the current block. The history of block periods is in ENT-043 (for downtime).

#### ENT-015 driver
| Field | Type | Null | Constraints | REQ |
|---|---|---|---|---|
| id | uuid | N | PK | |
| tenant_id | uuid | N | | |
| name | text | N | 2–120 | REQ-FR-019 |
| licence_no | text | N | 4–30, trimmed upper case; UNIQUE (`tenant_id`, `licence_no`) — duplicate key, see §4.9; masked (§2.6) | REQ-FR-019; REQ-NFR-009 |
| licence_expiry | date | N | | REQ-FR-019 |
| membership_id | uuid | Y | UNIQUE; FK tenant_membership with role `driver` (D-04) | REQ-FR-003 |
| status | text | N | `active`, `inactive` | REQ-FR-047 |

`licence_expired` is computed in responses (`licence_expiry < today IST`) (REQ-FR-020; AC-021).

#### ENT-016 document
| Field | Type | Null | Constraints | REQ |
|---|---|---|---|---|
| id | uuid | N | | |
| tenant_id | uuid | N | | |
| owner_type | text | N | `vehicle`, `driver` | REQ-FR-021 |
| vehicle_id / driver_id | uuid | Y | exactly one set, matching `owner_type` (CHECK) | |
| document_type | text | N | must be in the configured list `DOCUMENT_TYPES` *(Open — Q-8.4)* | REQ-FR-021 |
| expiry_date | date | N | | REQ-FR-021; AC-022 |
| status | text | N | `active`, `inactive` | BR-003 |

Index (`tenant_id`, `expiry_date`) where `status = 'active'` (for reminders).

#### ENT-043 vehicle_block_period
| Field | Type | Null | Constraints | REQ |
|---|---|---|---|---|
| id | uuid | N | PK | |
| tenant_id, vehicle_id | uuid | N | | REQ-FR-023 |
| depot_id | uuid | N | the vehicle's depot when blocked (scope) | REQ-FR-072 |
| blocked_at / blocked_by | timestamptz / uuid | N | | REQ-FR-023 |
| reason | text | N | 3–500 | REQ-FR-023 |
| unblocked_at / unblocked_by | timestamptz / uuid | Y | > `blocked_at`; null while blocked | REQ-FR-023 |

Partial UNIQUE (`vehicle_id`) WHERE `unblocked_at IS NULL` (one open block per vehicle). It is written by `blockVehicle` and closed by `unblockVehicle` in the same transaction as the ENT-014 update, and read by the downtime report (Q-29.1; D-11).

### 4.3 Devices and telemetry (M03, M04)

```mermaid
erDiagram
    DEVICE ||--o{ DEVICE_BINDING : bound_by
    VEHICLE ||--o{ DEVICE_BINDING : bound_to
    DEVICE_BINDING ||--o{ POSITION_EVENT : attributes
    VEHICLE ||--|| VEHICLE_LIVE_STATE : has
    DEVICE ||--o{ QUARANTINED_EVENT : unknown_or_unbound
```

#### ENT-017 device (platform-owned, no `tenant_id`)
| Field | Type | Null | Default | Constraints | REQ |
|---|---|---|---|---|---|
| id | uuid | N | | PK | |
| device_uid | text | N | | 1–64; UNIQUE globally | REQ-FR-024; AC-025 |
| protocol | text | N | | must be a key in `SUPPORTED_PROTOCOLS` (gateway adapters + vendor adapters, D-07) *(Open — Q-8.1)* | REQ-FR-024 |
| status | text | N | 'pending' | `pending` → `active` (first bind) → `retired` (BR-005) | REQ-FR-024 |
| last_heartbeat_at | timestamptz | Y | | updated by any packet | REQ-FR-027 |
| last_event_at | timestamptz | Y | | | |

#### ENT-018 device_binding
| Field | Type | Null | Constraints | REQ |
|---|---|---|---|---|
| id | uuid | N | PK | |
| device_id | uuid | N | FK | REQ-FR-025 |
| tenant_id | uuid | N | FK | REQ-FR-031 |
| vehicle_id | uuid | N | FK; must belong to `tenant_id` | REQ-FR-025 |
| installed_at | timestamptz | N | required (AC-026); ≤ now | REQ-FR-025 |
| unbound_at | timestamptz | Y | > `installed_at` | REQ-FR-028 |
| validity | tstzrange | N | generated `[installed_at, unbound_at)` | REQ-FR-031 |

Constraints: partial UNIQUE (`device_id`) WHERE `unbound_at IS NULL`; partial UNIQUE (`vehicle_id`) WHERE `unbound_at IS NULL` (REQ-FR-026; AC-027). `EXCLUDE USING gist (device_id WITH =, validity WITH &&)` and the same on `vehicle_id`, so attribution at any event time is unambiguous (AC-032). RLS: readable in the tenant context for the tenant's own rows; writable in the platform context only.

#### ENT-019 position_event (partitioned daily on `event_time`, pg_partman, 30 days hot)
| Field | Type | Null | Notes | REQ |
|---|---|---|---|---|
| tenant_id | uuid | N | from the binding, never from the payload | REQ-FR-031; REQ-NFR-002 |
| vehicle_id | uuid | N | from the binding | REQ-FR-031 |
| device_id | uuid | N | | |
| binding_id | uuid | N | | |
| event_id | text | N | from the device or vendor; if the protocol has none, the adapter derives `sha256(device_uid, event_time, lat, lng)` | REQ-FR-033 |
| event_time | timestamptz | N | device time (original time for buffered data) | REQ-NFR-017 |
| received_at | timestamptz | N | gateway time | REQ-NFR-014 |
| lat, lng | double precision | N | CHECK −90…90 / −180…180 | REQ-FR-032 |
| speed_kmh | numeric(6,1) | Y | ≥ 0 | REQ-FR-035 |
| ignition | boolean | Y | | REQ-FR-035 |
| heading_deg | smallint | Y | 0–359 | |
| odometer_km | numeric(12,1) | Y | only if the protocol supplies it | D-08 |
| is_late | boolean | N | `event_time` ≤ the vehicle's latest event time at write | REQ-FR-034 |

UNIQUE (`device_id`, `event_id`, `event_time`) — the partition key has to be in the key. A true duplicate carries the same `event_time`, so `ON CONFLICT DO NOTHING` discards it (AC-034). Index (`tenant_id`, `vehicle_id`, `event_time`). Retention: §4.10.

#### ENT-020 vehicle_live_state (one row per vehicle with a binding)
`vehicle_id` PK · `tenant_id` · `depot_id` (copied from the vehicle; updated when the vehicle's depot changes) · `device_id` · `last_event_time` · `last_heartbeat_at` · `lat`, `lng`, `speed_kmh`, `ignition`, `odometer_km` · `state` (`moving`, `idle`, `stopped`, `offline`, `unknown`) · `is_stale` boolean · `updated_at`. It is updated only when `incoming.event_time > last_event_time` (REQ-FR-034; AC-035).

#### ENT-021 quarantined_event (partitioned daily on `received_at`, 30 days, platform-only RLS)
`id` bigint · `device_uid` · `protocol` · `source` (`tcp`, `vendor`) · `reason` (`unknown_device`, `unbound`, `retired`) · `received_at` · `payload` jsonb (decoded fields). No tenant attribution (REQ-FR-029; AC-030). No API reads it in the MVP (no REQ).

### 4.4 Geofences and alerts (M05)

```mermaid
erDiagram
    GEOFENCE ||--o{ ALERT_RULE : used_by
    ALERT_RULE ||--o{ RULE_VEHICLE_STATE : tracks
    ALERT_RULE ||--o{ ALERT : raises
    VEHICLE ||--o{ ALERT : about
    ALERT ||--o{ NOTIFICATION : notifies
```

#### ENT-022 geofence
| Field | Type | Null | Constraints | REQ |
|---|---|---|---|---|
| id | uuid | N | | |
| tenant_id | uuid | N | | |
| name | citext | N | 2–120; UNIQUE (`tenant_id`, `name`) | REQ-FR-040 |
| shape | text | N | `polygon`, `circle` | REQ-FR-040 |
| area | geography(Polygon,4326) | Y | for a polygon: `ST_IsValid`, 3–500 distinct vertices, closed ring, no self-intersection | AC-040 |
| center | geography(Point,4326) | Y | for a circle | |
| radius_m | numeric(9,1) | Y | for a circle: 50–100,000 | |
| status | text | N | `active`, `inactive` | BR-003 |

CHECK: polygon → `area` set and `center`/`radius_m` null; circle → the opposite. Invalid → 400 `INVALID_GEOMETRY` (AC-040). The 50 m minimum and 100 km maximum radius are SA limits, for the client to confirm at LLD approval.

#### ENT-023 alert_rule
| Field | Type | Null | Constraints | REQ |
|---|---|---|---|---|
| id | uuid | N | | |
| tenant_id | uuid | N | | |
| name | citext | N | 2–120; UNIQUE per tenant | REQ-FR-041 |
| rule_type | text | N | `geofence_enter`, `geofence_exit` (agreed). Further types *(Open — Q-6.3)* | REQ-FR-041 |
| geofence_id | uuid | Y | required for the geofence types | |
| threshold | numeric(10,2) | Y | null for the geofence types; for future types per Q-6.3 | REQ-FR-041 |
| cooldown_sec | int | N | 0–86,400 | REQ-FR-041, -043 |
| status | text | N | `active`, `inactive` | |

A rule applies to every vehicle of the tenant. Recipients are filtered by depot (§5.6).

#### ENT-024 rule_vehicle_state
PK (`rule_id`, `vehicle_id`) · `tenant_id` · `inside` boolean null (null = no baseline yet) · `last_event_time` · `last_alert_at`. It is cached in Valkey hash `rvs:<tenantId>:<ruleId>` and written to the DB on change.

#### ENT-025 alert
| Field | Type | Null | Constraints | REQ |
|---|---|---|---|---|
| id | uuid | N | | |
| tenant_id, vehicle_id, rule_id | uuid | N | | REQ-FR-042 |
| depot_id | uuid | N | the vehicle's depot at raise time (for scope and recipients) | Q-11.1 |
| transition | text | N | `enter`, `exit` | REQ-FR-042 |
| event_time | timestamptz | N | | |
| lat, lng | double precision | N | | |
| transition_key | text | N | UNIQUE (`tenant_id`, `transition_key`) = `<ruleId>:<vehicleId>:<deviceId>:<eventId>` — exactly one alert per transition | REQ-FR-043; BR-009 |
| status | text | N | `open` → `acknowledged` → `resolved` | REQ-FR-044 |
| acknowledged_by / acknowledged_at | uuid / timestamptz | Y | | REQ-FR-045 |
| resolved_by / resolved_at | uuid / timestamptz | Y | | REQ-FR-044 |

### 4.5 Trips (M06)

```mermaid
erDiagram
    VEHICLE ||--o{ TRIP : used_on
    DRIVER ||--o{ TRIP : drives
    TRIP ||--o{ TRIP_STOP : has
    TRIP ||--o{ EXPENSE : incurs
    TRIP ||--o{ TRIP_RECONCILIATION : reconciled_by
```

#### ENT-026 trip
| Field | Type | Null | Constraints | REQ |
|---|---|---|---|---|
| id | uuid | N | | |
| tenant_id | uuid | N | | |
| trip_no | text | N | `TRP-<YYYY>-<6-digit per-tenant sequence>` from ENT-042; UNIQUE (`tenant_id`, `trip_no`) | REQ-FR-046; AC-046 |
| vehicle_id, driver_id | uuid | N | active (REQ-FR-047) | REQ-FR-046 |
| depot_id | uuid | N | the vehicle's depot at planning (scope) | |
| origin, destination | text | N | 2–200 each | REQ-FR-046 |
| planned_start | timestamptz | N | | REQ-FR-046 |
| planned_end | timestamptz | N | > `planned_start` (400 `PLANNED_END_BEFORE_START`) | REQ-FR-048; Q-30.1 |
| occupancy | tstzrange | N | maintained by the service (below) | REQ-FR-048 |
| status | text | N | BR-006: `planned`, `dispatched`, `in_progress`, `completed`, `cancelled`. `draft` is not used in the MVP (Q-29.3, BA answer: no drafts) | REQ-FR-046 to -055 |
| actual_start | timestamptz | Y | set on dispatch | REQ-FR-049; AC-049 |
| start_odometer_km | numeric(12,1) | Y | latest valid odometer at dispatch (D-09) | REQ-FR-052 |
| actual_end | timestamptz | Y | ≥ `actual_start` | REQ-FR-052 |
| end_odometer_km | numeric(12,1) | Y | ≥ `start_odometer_km` | REQ-FR-052; AC-052 |
| cancel_reason | text | Y | 3–500; required when cancelled | REQ-FR-053 |
| cancelled_by / cancelled_at | uuid / timestamptz | Y | | REQ-FR-054 |

**Overlap (REQ-FR-048; AC-048)** — enforced in the database as well as the service. `EXCLUDE USING gist (tenant_id WITH =, vehicle_id WITH =, occupancy WITH &&) WHERE (status IN ('planned','dispatched','in_progress'))`, plus the same constraint on `driver_id`. A violation (`23P01`) → 409 `ASSIGNMENT_OVERLAP`. `occupancy` (Q-30.1, BA answer: add planned end; D-12):
- while `planned`: `[planned_start, planned_end)`;
- once `dispatched` / `in_progress`: `[actual_start, greatest(planned_end, actual_start + 1 min))`. In the same transaction the service also rejects the dispatch if the vehicle or driver has any other trip in `dispatched` or `in_progress`, whatever its times. This covers a previous trip that is running past its planned end;
- `completed` / `cancelled`: the row leaves the constraint (the `WHERE` clause), so completion never fails because a trip overran.

#### ENT-027 trip_stop
| Field | Type | Null | Constraints | REQ |
|---|---|---|---|---|
| id | uuid | N | PK | |
| tenant_id, trip_id | uuid | N | | REQ-FR-051 |
| place | text | N | 2–200 | Q-30.2 |
| arrived_at | timestamptz | N | ≥ trip `actual_start`, ≤ now | Q-30.2 |
| departed_at | timestamptz | Y | ≥ `arrived_at` (400 `DEPARTED_BEFORE_ARRIVED`), ≤ now | Q-30.2 |
| note | text | Y | ≤ 500 | Q-30.2 |
| lat, lng | double precision | Y | copied automatically from `vehicle_live_state` when the stop is recorded, if a live position exists; never entered by hand | Q-30.2 |
| recorded_by / recorded_at | uuid / timestamptz | N | | REQ-FR-005 |

Stops can be recorded only while the trip is `dispatched` or `in_progress` (AC-051). `departed_at` can be added later with `updateTripStop`. Who records them *(Open — Q-7.4)*.

#### ENT-041 trip_reconciliation
`id` · `tenant_id` · `trip_id` · `approved_total` numeric(12,2) · `approved_count` int · `expense_ids` uuid[] · `reconciled_by` · `reconciled_at`. A new row is written on each reconciliation, so it can be repeated after late approvals (REQ-FR-062; AC-062).

#### ENT-042 tenant_counter
PK (`tenant_id`, `name`) · `year` int · `value` bigint. Incremented with `SELECT … FOR UPDATE` in the trip-creation transaction.

### 4.6 Expenses, files and odometer (M07)

#### ENT-028 expense
| Field | Type | Null | Constraints | REQ |
|---|---|---|---|---|
| id | uuid | N | | |
| tenant_id | uuid | N | | |
| vehicle_id | uuid | N | in scope; for a driver, their assigned vehicle or the vehicle of one of their trips | REQ-FR-056 |
| trip_id | uuid | Y | same vehicle as the expense | REQ-FR-056 |
| depot_id | uuid | N | the vehicle's depot (scope) | REQ-FR-072 |
| category | text | N | `fuel`, `toll`, `parking`, `repair`, `food`, `other` (fixed list; Q-29.4, BA answer) | REQ-FR-056, -057 |
| amount | numeric(12,2) | N | > 0, max 2 decimals (CHECK + DTO) | REQ-FR-058; BR-011 |
| litres | numeric(10,2) | Y | required and > 0 when `category = 'fuel'` | REQ-FR-057, -058 |
| odometer_km | numeric(12,1) | Y | required and ≥ 0 when fuel | REQ-FR-057; BR-011 |
| spent_at | timestamptz | N | ≤ now | |
| note | text | Y | ≤ 500 | |
| evidence_file_id | uuid | Y | FK file_object; mandatory or not *(Open — Q-6.1)* | REQ-FR-056 |
| status | text | N | `submitted`, `approved`, `rejected`, `reversed`. `draft` is not used in the MVP (Q-29.3) | BR-008 |
| submitted_by / submitted_at | uuid / timestamptz | N | | |
| decided_by / decided_at | uuid / timestamptz | Y | | REQ-FR-059 |
| reject_reason | text | Y | 3–500; required on reject | REQ-FR-059 |
| reversed_by / reversed_at / reversal_reason | uuid / timestamptz / text | Y | reason 3–500 | REQ-FR-060 |

Indexes: (`tenant_id`, `trip_id`, `status`), (`tenant_id`, `vehicle_id`, `spent_at`), (`tenant_id`, `status`, `submitted_at`).

#### ENT-029 file_object
`id` · `tenant_id` · `purpose` (`expense_evidence`, `report_export`) · `object_key` (`<env>/<tenantId>/<purpose>/<uuid>`, not guessable) · `content_type` · `size_bytes` · `status` (`pending`, `uploaded`) · `uploaded_by`. Evidence: `image/jpeg`, `image/png`, `application/pdf`, ≤ 10 MB, checked by magic bytes on submit (REQ-NFR-006; AC-087).

#### ENT-030 odometer_reading (D-08)
| Field | Type | Constraints | REQ |
|---|---|---|---|
| id | uuid | | |
| tenant_id, vehicle_id | uuid | | |
| reading_km | numeric(12,1) | ≥ 0 | BR-011 |
| read_at | timestamptz | | |
| source | text | `vehicle_register`, `fuel_entry`, `trip_end`, `service_log`, `device` | |
| source_id | uuid | | |
| is_valid | boolean | true when `reading_km` ≥ the greatest valid reading with an earlier `read_at` | BR-012, BR-013 |

**Latest valid odometer** = the valid reading with the greatest `read_at`. `device` readings are written at most once every 15 min per vehicle, and only if the protocol supplies an odometer (Q-8.1). A reading from a rejected or reversed fuel entry is marked invalid.

### 4.7 Maintenance (M08)

#### ENT-031 service_schedule
| Field | Type | Null | Constraints | REQ |
|---|---|---|---|---|
| id | uuid | N | | |
| tenant_id, vehicle_id | uuid | N | | REQ-FR-064 |
| depot_id | uuid | N | the vehicle's depot (scope) | |
| title | text | N | 2–120 | REQ-FR-064 |
| due_date | date | Y | at least one of `due_date` / `due_km` (CHECK; AC-064) | REQ-FR-064 |
| due_km | numeric(12,1) | Y | ≥ 0 | REQ-FR-064 |
| interval_days | int | Y | 1–3,650; **required when `due_date` is set** (400 `INTERVAL_REQUIRED`) | REQ-FR-067; Q-31 |
| interval_km | numeric(10,1) | Y | > 0; **required when `due_km` is set** | REQ-FR-067; Q-31 |
| status | text | N | `scheduled`, `due`, `inactive` (recurring: completion returns it to `scheduled`) | |
| due_reason | text | Y | `date`, `km` — whichever was reached first (BR-013) | REQ-FR-065 |
| became_due_at | timestamptz | Y | when the current due point was reached (start of in-service downtime, D-11) | REQ-FR-065; Q-29.1 |
| last_reminded_at | timestamptz | Y | | REQ-FR-068 |

#### ENT-032 service_log
`id` · `tenant_id` · `vehicle_id` · `depot_id` · `schedule_id` (null for an unscheduled repair) · `kind` (`service`, `repair`) · `description` 2–500 · `completed_at` (≤ now) · `cost` numeric(12,2) ≥ 0 · `odometer_km` null (≥ 0; written to ENT-030) · `due_at` timestamptz null (copied from the schedule's `became_due_at` at completion; null if the service was logged before it became due, or for an unscheduled repair) · `logged_by`. REQ-FR-066; AC-066. The in-service downtime period is `[due_at, completed_at)` (D-11).

### 4.8 Subscription, billing, support, reports (M09, M10)

```mermaid
erDiagram
    PLAN ||--o{ SUBSCRIPTION : chosen_in
    TENANT ||--|| SUBSCRIPTION : has
    SUBSCRIPTION ||--o{ SUBSCRIPTION_HISTORY : versions
    TENANT ||--o{ SUBSCRIPTION_CHANGE_REQUEST : requests
    TENANT ||--o{ BILLABLE_SNAPSHOT : counted_daily
    TENANT ||--o{ BILLING_STATEMENT : billed
    TENANT ||--o{ SUPPORT_CASE : raises
    TENANT_MEMBERSHIP ||--o{ REPORT_EXPORT : requests
```

#### ENT-033 plan
`code` PK (`basic`, `professional`, `advanced`) · `name` · `list_unit_price` numeric(10,2) ≥ 0 · `active`. The seed uses the indicative prices INR 149 / 299 / 599 (BR-017; commercially unvalidated; editable only by migration). Every plan includes every P0 module, so there is no feature-gating table (REQ-FR-082; AC-081).

#### ENT-034 subscription (current; one per tenant)
| Field | Type | Constraints | REQ |
|---|---|---|---|
| tenant_id | uuid | PK | REQ-FR-075 |
| plan_code | text | FK plan | REQ-FR-075 |
| subscribed_vehicle_count | int | ≥ 0 | REQ-FR-077; Q-9.1 |
| unit_price | numeric(10,2) | ≥ 0 INR (BR-016) | REQ-FR-079 |
| status | text | `trial`, `active`, `past_due`, `suspended`, `cancelled` (BR-016). **No capability changes by status in the MVP** *(Open — Q-7.1)* | REQ-FR-080 |
| period_start / period_end | date | `period_end ≥ period_start` | BR-016 |
| billing_cycle | text | `monthly` only (CHECK) | Q-4.4 |

#### ENT-035 subscription_history
`id` · `tenant_id` · the ENT-034 fields · `effective_from` timestamptz · `effective_to` timestamptz null · `changed_by`. A row is written on every change. Snapshots read the row in effect at snapshot time (reproducibility, REQ-FR-078).

#### ENT-036 subscription_change_request
`id` · `tenant_id` · `requested_plan_code` null · `requested_vehicle_count` null (at least one set) · `note` ≤ 1,000 · `status` (`open` → `closed`; closed by the platform admin, Q-29.4) · `closed_by` / `closed_at` / `closing_note` (≤ 1,000) null · `requested_by`. REQ-FR-076; AC-075.

#### ENT-037 billable_snapshot (immutable; `INSERT`/`SELECT` only)
PK (`tenant_id`, `snapshot_date` — IST date) · `billable_count` int · `plan_code` · `unit_price` · `taken_at`. REQ-FR-078; AC-077.

#### ENT-038 billing_statement
| Field | Type | Notes | REQ |
|---|---|---|---|
| id | uuid | | |
| tenant_id | uuid | | REQ-FR-079 |
| period_month | date | first day of the month | |
| generation_no | int | 1, 2, … (regenerating adds a row); UNIQUE (`tenant_id`, `period_month`, `generation_no`) | |
| days_in_month | smallint | | BR-015 |
| lines | jsonb | per day: date, count, unit price, day charge (unrounded) | BR-015 |
| subtotal | numeric(12,2) | Σ(count × unit_price ÷ days_in_month), computed in exact `numeric`, rounded half-up to 2 decimals once | AC-078 |
| gst_rate | numeric(5,2) | from config `GST_RATE_PERCENT` *(Open — Q-9.2)* | BR-015 |
| gst_amount, total | numeric(12,2) | GST = round(subtotal × rate ÷ 100, 2) | BR-015 |
| statement fields (GSTIN, SAC) | — | *(Open — Q-9.2)* | |
| generated_by, generated_at | | | |

#### ENT-039 support_case
`id` · `tenant_id` · `subject` 3–150 · `description` 3–4,000 · `status` (`open` → `closed`; closed by the platform admin, Q-29.4) · `closed_by` / `closed_at` / `closing_note` (≤ 1,000) null · `raised_by` (account) · `raised_context` (`platform`, `tenant`). Who may raise one *(Open — Q-7.2)*. REQ-FR-081; AC-080.

#### ENT-040 report_export
`id` · `tenant_id` · `requested_by` (membership) · `report_type` (`trip`, `cost`, `downtime`) · `format` (`csv`, `xlsx`) · `from_date`, `to_date` (`to ≥ from`) · `depot_id` null (null = the whole caller scope) · `scope_snapshot` uuid[] (the depots resolved when requested) · `status` (`queued`, `running`, `ready`, `failed`) · `file_object_id` · `error_code` · `expires_at` (ready + 7 days; Spaces lifecycle deletes the file). REQ-FR-070 to -073.

### 4.9 Duplicate keys (REQ-FR-008)

| Entity | Duplicate when | Error |
|---|---|---|
| tenant | same `name` | `DUPLICATE_TENANT` |
| tenant_membership | same email in the tenant | `DUPLICATE_EMAIL` (BR-002) |
| depot | same `name` in the tenant | `DUPLICATE_DEPOT` |
| vehicle | same `registration_no` in the tenant, any case | `DUPLICATE_REGISTRATION` (AC-019) |
| driver | same `licence_no` in the tenant | `DUPLICATE_LICENCE` |
| device | same `device_uid` on the platform | `DUPLICATE_DEVICE_UID` (AC-025) |
| geofence, alert_rule | same `name` in the tenant | `DUPLICATE_NAME` |
| trip | `trip_no` (system-generated) | — |

The depot, driver, geofence and rule keys are SA choices for the client to confirm at LLD approval (OI-09).

### 4.10 Retention, partitions, migration and seed

- **Partitions:** `position_event` and `quarantined_event` are daily partitions (pg_partman, `premake = 7`). The worker job `partition-maintenance` runs hourly.
- **Telemetry retention (REQ-NFR-022; Q-16):** at 01:30 IST every day, `telemetry-archive` exports each partition older than 30 days to `archive/<yyyy>/<mm>/<dd>/position_event.csv.gz` in the private archive bucket, checks the row count against the file, then drops the partition. The Spaces lifecycle rule deletes archive files at 180 days after the event date. Quarantine partitions are dropped at 30 days without archiving.
- **Other data:** business data has no automatic deletion in the MVP (REQ-FR-080; legal review pending, R-4).
- **Migrations:** TypeORM, versioned and reversible, `synchronize: false`, held in `apps/api/src/database/migrations` only. Named `<timestamp>-<verb>-<what>`. They run as the App Platform pre-deploy job with `t7_migrator`. RLS policies, grants, exclusion constraints and partman set-up are created in migrations.
- **Seed:** `prod-safe`: the `plan` rows only. `local-demo`: synthetic tenants, depots, vehicles, drivers and positions, with no real data (Rule 05).

---

## 5. Module design

### 5.0 Core: identity, sessions, notifications (REQ-FR-001 to -010, -083; REQ-NFR-001 to -011)
- **Journeys / AC:** J1 · AC-001 to AC-011, AC-017, AC-082 to AC-092.
- **Components:** `AuthController`/`AuthService` (login ticket, context selection, MFA, refresh, logout, reset, invitation acceptance); `SessionService` (create, rotate, revoke, Valkey revocation list); `PermissionCache`; `AuthGuard`, `RolesGuard`, `SupportReadOnlyGuard`; `TenantContextInterceptor` (AsyncLocalStorage: tenant, membership, depot scope, request id); `AuditService`; `NotificationsController`/`Service`; `RealtimeGateway`.
- **Rules:** §2.2 to §2.8.
- **Operations:** `login`, `selectContext`, `startMfaEnrolment`, `confirmMfaEnrolment`, `verifyMfa`, `refreshSession`, `logout`, `requestPasswordReset`, `confirmPasswordReset`, `acceptInvitation`, `getMe`, `listNotifications`, `markNotificationRead`.
- **Entities:** ENT-001 to ENT-003, ENT-008 to ENT-010, ENT-012, ENT-013.
- **Errors:** `INVALID_CREDENTIALS`, `ACCOUNT_LOCKED`, `LOGIN_TICKET_INVALID`, `MFA_INVALID`, `SESSION_REVOKED`, `TOKEN_EXPIRED`, `INVITATION_INVALID`, `RESET_TOKEN_INVALID`, `WEAK_PASSWORD`, `RATE_LIMITED`.
- **WebSocket (`/ws`, ADR-006).** Clients connect with `auth: { token }`. The server checks the token and joins the rooms `t:<tenantId>:d:<depotId>` (each depot in scope, for tracking roles) and `m:<membershipId>`. Events: `vehicle.updated` {vehicleId, lat, lng, speedKmh, ignition, state, isStale, lastEventTime}, `alert.created` / `alert.updated`, `notification.created`. When the token expires the server sends `auth.expired` and disconnects, and the client reconnects after refreshing. Revocation is published on Valkey `session.revoked` and disconnects the socket. Valkey pub/sub channel `live:<tenantId>` fans out across API instances.

### 5.1 M01 Tenant & access (REQ-FR-011 to -016)
- **Journey / AC:** J1 · AC-012 to AC-017.
- **Components:** `PlatformTenantsController`/`Service`; `SupportAccessController`/`Service`; `MembershipsController`/`Service`; `DepotsController`/`Service`.
- **Rules:**
  - `createTenant` (platform admin) creates, in one transaction: tenant, subscription (plan, count, price, status, period; REQ-FR-075), history row, first `tenant_admin` membership (`all_depots = true`, status `invited`) and invitation email (AC-012).
  - `inviteUser`: name 2–120, valid email; the email must not already be a member of this tenant (409 `DUPLICATE_EMAIL`); scope ⊆ caller scope (BR-002; AC-013, AC-014). If `role = driver`, `driverId` is required and must be an active driver with no membership (D-04).
  - `updateUserAccess`: role and/or scope, with the `version` check. A tenant admin cannot remove the last active tenant admin (409 `LAST_TENANT_ADMIN`). The permission cache key is bumped.
  - `deactivateUser`: membership → `disabled`, all its sessions revoked, pending invitation revoked; audited (REQ-FR-015, -016; AC-016, AC-017). A user cannot deactivate themselves.
  - Depots: create, rename, `deleteDepot` (BR-003). A depot that still has active vehicles cannot be made inactive (409 `DEPOT_IN_USE`).
- **State:** membership `invited → active` (invitation accepted) `→ disabled`.
- **Operations:** `createTenant`, `listTenants`, `getTenant`, `createSupportGrant`, `endSupportGrant`, `listMembers`, `getMember`, `inviteUser`, `updateUserAccess`, `deactivateUser`, `listDepots`, `createDepot`, `updateDepot`, `deleteDepot`.
- **Entities:** ENT-004 to ENT-008, ENT-011.
- **Errors:** `DUPLICATE_TENANT`, `DUPLICATE_EMAIL`, `SCOPE_EXCEEDS_ASSIGNER`, `LAST_TENANT_ADMIN`, `DUPLICATE_DEPOT`, `DEPOT_IN_USE`, `DRIVER_LINK_INVALID`, `VERSION_CONFLICT`.

### 5.2 M02 Vehicle & driver masters (REQ-FR-017 to -023)
- **Journey / AC:** J2 · AC-018 to AC-024, AC-076.
- **Components:** `VehiclesController`/`Service`, `DriversController`/`Service`, `DocumentsController`/`Service`, `OdometerService`.
- **Rules:**
  - Registration number is trimmed, internal spaces are collapsed, and it is upper-cased before the unique check (BR-004; AC-018, AC-019). The depot must be active and in the caller's scope.
  - **Vehicle limit (REQ-FR-077; AC-076):** `createVehicle` and `activateVehicle` run `SELECT … FOR UPDATE` on the tenant's `subscription` row, count `vehicle.status = 'active'`, and reject with 409 `VEHICLE_LIMIT_REACHED` when count + 1 > `subscribed_vehicle_count`. This happens in the same transaction as the insert or update. Every active vehicle is billable (Q-29.2).
  - `updateVehicle` covers type, capacity, depot and assigned driver (REQ-FR-022; AC-023). Changing the depot updates `vehicle_live_state.depot_id`.
  - Block / unblock with a reason; audited (REQ-FR-023; AC-024). `blockVehicle` opens an ENT-043 period (409 `INVALID_STATE_TRANSITION` if already blocked); `unblockVehicle` closes it. The effect on planning or dispatch is *(Open — Q-7.3)*: the flag is stored and shown, and `TripsService` reads it through one function, `isVehicleAssignable()`, which today checks only `status = 'active'`.
  - A driver needs name, licence number and expiry (AC-020). `licenceExpired` is computed (AC-021). An expired licence is only flagged; it has no effect on trips (no REQ says it should).
  - Documents: type from `DOCUMENT_TYPES` (*Q-8.4*), expiry required (AC-022).
  - Delete: hard delete only with no linked trips, expenses, bindings, documents or services; otherwise → `inactive` (BR-003).
- **Operations:** `listVehicles`, `createVehicle`, `getVehicle`, `updateVehicle`, `deleteVehicle`, `activateVehicle`, `blockVehicle`, `unblockVehicle`, `getVehicleMileage` (§5.7), `listDrivers`, `createDriver`, `getDriver`, `updateDriver`, `deleteDriver`, `activateDriver`, `listDocuments`, `createDocument`, `updateDocument`, `deleteDocument`.
- **Entities:** ENT-014 to ENT-016, ENT-030, ENT-043.
- **Errors:** `DUPLICATE_REGISTRATION`, `DUPLICATE_LICENCE`, `VEHICLE_LIMIT_REACHED`, `DEPOT_INACTIVE`, `DRIVER_NOT_ACTIVE`, `UNKNOWN_DOCUMENT_TYPE`, `VALIDATION_FAILED`, `VERSION_CONFLICT`.

### 5.3 M03 Device onboarding (REQ-FR-024 to -029)
- **Journey / AC:** J2 · AC-025 to AC-030.
- **Components:** `DevicesController`/`Service` (platform context), `BindingCache` (Valkey `bind:<deviceUid>` → list of `{bindingId, tenantId, vehicleId, from, to}`; invalidated on Valkey `binding.changed`).
- **Rules:**
  - `registerDevice`: `device_uid` unique on the platform; protocol must be in `SUPPORTED_PROTOCOLS` (400 `UNSUPPORTED_PROTOCOL`); status `pending` (AC-025).
  - `bindDevice` {tenantId, vehicleId, installedAt}: the device is not retired; the vehicle is active in that tenant; no active binding on the device or the vehicle (409 `DEVICE_ALREADY_BOUND` / `VEHICLE_ALREADY_BOUND`; AC-027); `installedAt` ≤ now and not before the device's last `unbound_at`. On the first bind the device goes `pending → active`. It creates or resets `vehicle_live_state`. Audited (AC-026).
  - `unbindDevice` {unboundAt}: ≥ `installed_at`, ≤ now; the live state row is kept for history but the device link is removed; audited (AC-029).
  - `retireDevice`: only with no active binding; `active → retired`. Events from a retired device are quarantined (`reason = retired`).
  - Heartbeat check (REQ-FR-027; AC-028): `getDevice` returns `lastHeartbeatAt` and `heartbeatReceivedSinceBinding` (= `last_heartbeat_at ≥ installed_at`).
  - Quarantine (REQ-FR-029; AC-030): §5.4.
- **State:** device `pending → active → retired` (BR-005).
- **Operations:** `listProtocols`, `listDevices`, `registerDevice`, `getDevice`, `retireDevice`, `bindDevice`, `unbindDevice`, `listTenantVehiclesForBinding`.
- **Entities:** ENT-017, ENT-018, ENT-021.
- **Errors:** `DUPLICATE_DEVICE_UID`, `UNSUPPORTED_PROTOCOL`, `DEVICE_ALREADY_BOUND`, `VEHICLE_ALREADY_BOUND`, `DEVICE_RETIRED`, `DEVICE_HAS_ACTIVE_BINDING`, `VEHICLE_NOT_ACTIVE`, `INVALID_INSTALLED_AT`.

### 5.4 M04 Live tracking (REQ-FR-030 to -038; REQ-NFR-014 to -017)
- **Journey / AC:** J3 · AC-031 to AC-039, AC-093.
- **Gateway (`apps/gateway`).** A `ProtocolAdapter` interface: `decode(buffer) → Frame[]`, `identify(frame) → deviceUid`, `ack(frame) → Buffer`. One adapter per protocol in Q-8.1, so no adapter is built before the list arrives. Each frame is mapped to `telemetry.raw.v1` (below). Coordinates outside −90…90 / −180…180 are rejected and counted (`gateway_rejected_total{reason="coords"}`) and never published (REQ-FR-032; AC-033). The adapter acks the device only after Kafka confirms the write (`acks=all`) (REQ-NFR-017).
- **Ingest HTTP (`apps/ingest`).** `ingestVendorEvents` (`POST /ingest/v1/vendors/{vendorKey}/events`): checks the HMAC-SHA256 signature in `X-Signature` over the raw body with the vendor secret and a timestamp within ±5 min; normalises with the vendor adapter; publishes; answers 202. Pollers are BullMQ repeatable jobs, one per vendor, with an interval from config. Vendor list *(Open — Q-8.1)*.
- **Kafka.** Topic `telemetry.raw.v1`: key `deviceUid`, 24 partitions (sized for ≥ 2 × the 1,000/s burst, to be confirmed by the UAT load test, R-3), RF 3, retention 7 days. `telemetry.dlq.v1` takes events that fail processing after 3 tries.
- **Event schema `telemetry.raw.v1`:** `{ source: "tcp"|"vendor", protocol, deviceUid, eventId?, kind: "position"|"heartbeat", eventTime, receivedAt, lat?, lng?, speedKmh?, ignition?, headingDeg?, odometerKm? }`. A `tenantId` is never carried (REQ-NFR-002).
- **Processor (`apps/processor`).** Batches of up to 500 records or 100 ms. For each record:
  1. Resolve the binding valid at `eventTime` (`BindingCache`, falling back to the DB with `validity @> eventTime`). If there is none, or the device is unknown or retired → insert into `quarantined_event` and stop (AC-030).
  2. In a transaction with `SET LOCAL app.tenant_id`: insert `position_event … ON CONFLICT DO NOTHING`. If it was a duplicate, stop (AC-034).
  3. Set `device.last_heartbeat_at = greatest(existing, receivedAt)` (heartbeats and positions both count).
  4. If `eventTime > live.last_event_time`: update `vehicle_live_state` and derive the state (step 5). Otherwise mark `is_late = true` and do not touch the live state or rule state (REQ-FR-034; AC-035; D-10).
  5. **State (BR-010; AC-039):** `speed_kmh` null → `unknown`; > 5 → `moving`; else `ignition` null → `unknown`; true → `idle`; false → `stopped`. `is_stale = false`.
  6. Evaluate the rules (§5.5) for in-order position events.
  7. Publish `vehicle.updated` on `live:<tenantId>`.
- **Offline sweep (worker, every 15 s):** `UPDATE vehicle_live_state SET state = 'offline', is_stale = true WHERE last_heartbeat_at < now() − OFFLINE_THRESHOLD_SECONDS AND state <> 'offline' RETURNING …` → publish (REQ-FR-037; AC-038). The next packet clears `offline`.
- **Live map read:** `listLiveVehicles?depotId=` returns every vehicle in scope that has a live-state row, with registration number, depot, position, speed, ignition, state, `isStale` and `lastEventTime` (REQ-FR-035, -036; AC-036, AC-037). After that the web app applies WebSocket deltas.
- **Metrics (REQ-NFR-030):** `ingest_lag_seconds` (received → processed), Kafka consumer lag, `freshness_ratio` (share of online vehicles with `last_event_time` within 60 s, REQ-NFR-015), `event_to_push_seconds` (REQ-NFR-014), quarantine rate, DLQ count.
- **Operations:** `listLiveVehicles`, `ingestVendorEvents`.
- **Entities:** ENT-017 to ENT-021, ENT-030.

### 5.5 M05 Geofences & alerts (REQ-FR-040 to -045)
- **Journey / AC:** J3 · AC-040 to AC-045.
- **Components:** `GeofencesController`/`Service`, `AlertRulesController`/`Service`, `AlertsController`/`Service`; processor `RuleEvaluator`; worker `NotifyAlertJob`, `SendEmailJob`.
- **Rules:**
  - Geometry is checked with `ST_IsValid` plus the ENT-022 limits; input is GeoJSON `Polygon` or `{center: {lat, lng}, radiusM}` (AC-040).
  - Rule: a type from the agreed set, a geofence required for the geofence types, cooldown 0–86,400 s (AC-041). Q-6.3 decides further types. The `RuleEvaluator` has one evaluator per `rule_type`, so a new type adds an evaluator and an enum value only.
  - Rule changes publish `rules.changed:<tenantId>`, and processors reload their cached rules and geometries.
  - **Transition (REQ-FR-042; AC-042):** `inside_now` = point-in-polygon, or distance ≤ radius (in-memory on the cached geometry). If `rule_vehicle_state.inside` is null, it is set as the baseline and no alert is raised. `geofence_enter` fires on `false → true` and `geofence_exit` on `true → false`.
  - **Cooldown and dedup (REQ-FR-043; BR-009; AC-043):** if `event_time − last_alert_at < cooldown_sec`, the state is updated but no alert is raised. Otherwise `INSERT alert … ON CONFLICT (tenant_id, transition_key) DO NOTHING`, and only if a row was inserted → enqueue `notify-alert` with `jobId = alert:<id>` (BullMQ ignores a duplicate jobId).
  - **Recipients (Q-11.1):** active memberships with `role = dispatcher` and (`all_depots` or `alert.depot_id` in `membership_depot`). One `notification` row per recipient (unique `dedup_key`), an in-app push and one email each.
  - Acknowledge: `open → acknowledged`; resolve: `acknowledged → resolved`; anything else → 409 `INVALID_STATE_TRANSITION`. Both are audited with actor and time (REQ-FR-044, -045; AC-044, AC-045).
- **State:**

```mermaid
stateDiagram-v2
    [*] --> open: transition detected
    open --> acknowledged: acknowledgeAlert
    acknowledged --> resolved: resolveAlert
    resolved --> [*]
```

- **Operations:** `listGeofences`, `createGeofence`, `getGeofence`, `updateGeofence`, `deleteGeofence`, `listAlertRules`, `createAlertRule`, `updateAlertRule`, `deleteAlertRule`, `listAlerts`, `getAlert`, `acknowledgeAlert`, `resolveAlert`.
- **Entities:** ENT-013, ENT-022 to ENT-025.
- **Errors:** `INVALID_GEOMETRY`, `DUPLICATE_NAME`, `UNSUPPORTED_RULE_TYPE`, `GEOFENCE_REQUIRED`, `GEOFENCE_IN_USE`, `INVALID_STATE_TRANSITION`.

### 5.6 M06 Trip & dispatch (REQ-FR-046 to -055)
- **Journey / AC:** J4 · AC-046 to AC-055, AC-003.
- **Components:** `TripsController`/`Service`, `TripNumberService`, `TripStopsService`, `ReconciliationService` (M07).
- **Rules:**
  - `createTrip` (dispatcher): vehicle and driver active (`isVehicleAssignable`, `driver.status = 'active'`; 409 `VEHICLE_NOT_ACTIVE` / `DRIVER_NOT_ACTIVE`; AC-047); vehicle in the caller's scope; `plannedEnd > plannedStart` (Q-30.1); trip number allocated; status `planned` (AC-046); overlap by the exclusion constraint on `[planned_start, planned_end)` (AC-048). Q-7.3 (blocked) is open.
  - `dispatchTrip` (dispatcher): `planned → dispatched`, re-checks vehicle and driver are active, `actual_start = now`, `start_odometer_km` = latest valid odometer (D-09). It rejects with 409 `ASSIGNMENT_OVERLAP` if the vehicle or driver has another `dispatched`/`in_progress` trip, then updates occupancy, so the overlap constraint runs again (D-12; AC-048, AC-049).
  - `addTripStop` / `updateTripStop`: place, arrival, optional departure and note; position copied from live state (Q-30.2; ENT-027).
  - `startTrip`: `dispatched → in_progress`. Who may call it is *(Open — Q-7.4)*; the driver must be the trip's own driver (AC-050).
  - `completeTrip` {actualEnd, endOdometerKm} (dispatcher): from `in_progress` (from `dispatched` too if Q-7.4 allows); `actualEnd ≥ actual_start` and ≤ now (400 `END_BEFORE_START`); `endOdometerKm ≥ start_odometer_km` (400 `ODOMETER_BELOW_START`); writes an `odometer_reading` (`trip_end`); `completed` (REQ-FR-052; AC-052).
  - `cancelTrip` {reason}: reason 3–500 (AC-053). From `planned`: dispatcher. From `dispatched` or `in_progress`: **fleet manager only**, otherwise 403 `CANCEL_REQUIRES_FLEET_MANAGER` (REQ-FR-054; AC-054). Audited.
  - `completed` and `cancelled` are terminal; any state operation on them → 409 `TRIP_CLOSED` (REQ-FR-055; AC-055). There is no reopen operation.
  - A driver lists and reads only their own trips (AC-003, AC-050).
- **State (BR-006):**

```mermaid
stateDiagram-v2
    [*] --> planned: createTrip
    planned --> dispatched: dispatchTrip
    dispatched --> in_progress: startTrip (actor Q-7.4)
    in_progress --> completed: completeTrip
    planned --> cancelled: cancelTrip (dispatcher)
    dispatched --> cancelled: cancelTrip (fleet manager)
    in_progress --> cancelled: cancelTrip (fleet manager)
    completed --> [*]
    cancelled --> [*]
```

  (`draft` is not used in the MVP, Q-29.3.)
- **Operations:** `listTrips`, `createTrip`, `getTrip`, `dispatchTrip`, `startTrip`, `completeTrip`, `cancelTrip`, `listTripStops`, `addTripStop`, `updateTripStop`, `reconcileTrip`.
- **Entities:** ENT-026, ENT-027, ENT-041, ENT-042, ENT-030.
- **Errors:** `VEHICLE_NOT_ACTIVE`, `DRIVER_NOT_ACTIVE`, `ASSIGNMENT_OVERLAP`, `PLANNED_END_BEFORE_START`, `DEPARTED_BEFORE_ARRIVED`, `INVALID_STATE_TRANSITION`, `TRIP_CLOSED`, `CANCEL_REQUIRES_FLEET_MANAGER`, `END_BEFORE_START`, `ODOMETER_BELOW_START`, `REASON_REQUIRED`.

### 5.7 M07 Fuel & expenses (REQ-FR-056 to -063)
- **Journey / AC:** J5 · AC-056 to AC-063, AC-087.
- **Components:** `ExpensesController`/`Service`, `FilesController`/`Service` (Spaces presign), `ReconciliationService`, `MileageService`.
- **Rules:**
  - Create (driver, accounts): category from the fixed list (Q-29.4), amount > 0 with ≤ 2 decimals; fuel needs litres > 0 and odometer ≥ 0 (REQ-FR-057, -058; AC-057, AC-058). A driver may use only their assigned vehicle or a vehicle on their own trips; `tripId` must be on the same vehicle. Status `submitted` (AC-056). A fuel odometer is written to `odometer_reading` (`fuel_entry`).
  - Evidence: `createUploadUrl` {purpose: `expense_evidence`, contentType, sizeBytes} → presigned `PUT`, valid 5 min. On create/resubmit the service checks the object exists, its size, and its magic bytes (first 16 bytes via a ranged GET) and sets the file to `uploaded` (400 `EVIDENCE_NOT_UPLOADED`, `FILE_TYPE_NOT_ALLOWED`, `FILE_TOO_LARGE`). Mandatory or not *(Open — Q-6.1)*.
  - `approveExpense` / `rejectExpense` {reason} (accounts): only from `submitted` (AC-059). Approved rows cannot be updated (409 `EXPENSE_LOCKED`; AC-060).
  - `reverseExpense` {reason} (accounts): `approved → reversed`; audited; a fuel odometer reading is set invalid. A correction is entered as a new expense (REQ-FR-060; AC-060).
  - `resubmitExpense` (the original submitter): only from `rejected`; corrected fields + version → `submitted` (REQ-FR-061; AC-061).
  - `reconcileTrip` (accounts): the trip must be `completed` (409 `TRIP_NOT_COMPLETED`); sums **approved** expenses of the trip only; writes ENT-041 (REQ-FR-062; AC-062).
  - **Mileage (REQ-FR-063; BR-012; AC-063):** for a vehicle and a period, take approved fuel entries with valid odometer readings, ordered by odometer. `distance = last.odometer − first.odometer`; `litres = Σ litres of the entries after the first` (fill-to-fill). If fewer than 2 entries or litres = 0 → `mileageKmPerL = null` with `reason = "insufficient_data"` (no division). There is no fuel sensor in the MVP (M11 is P1), so every result is purchase-based and returned with `isEstimate = true` and labelled "Estimate" in the UI.
- **State (BR-008):**

```mermaid
stateDiagram-v2
    [*] --> submitted: createExpense
    submitted --> approved: approveExpense
    submitted --> rejected: rejectExpense (reason)
    rejected --> submitted: resubmitExpense
    approved --> reversed: reverseExpense (reason, audited)
    reversed --> [*]
```

- **Operations:** `createUploadUrl`, `getFileDownloadUrl`, `listExpenses`, `createExpense`, `getExpense`, `approveExpense`, `rejectExpense`, `reverseExpense`, `resubmitExpense`, `reconcileTrip` (§5.6), `getVehicleMileage`.
- **Entities:** ENT-028 to ENT-030, ENT-041.
- **Errors:** `VALIDATION_FAILED`, `EXPENSE_LOCKED`, `INVALID_STATE_TRANSITION`, `REASON_REQUIRED`, `EVIDENCE_NOT_UPLOADED`, `FILE_TYPE_NOT_ALLOWED`, `FILE_TOO_LARGE`, `TRIP_NOT_COMPLETED`, `VEHICLE_NOT_IN_SCOPE`.

### 5.8 M08 Maintenance & documents (REQ-FR-064 to -068)
- **Journey / AC:** J6 · AC-064 to AC-068.
- **Components:** `ServiceSchedulesController`/`Service`, `ServiceLogsController`/`Service`, worker `RemindersJob`.
- **Rules:**
  - Schedule: `dueDate` and/or `dueKm`, at least one (AC-064), each with its repeat interval (`intervalDays` with `dueDate`, `intervalKm` with `dueKm`; Q-31).
  - **Due (REQ-FR-065; BR-013; AC-065):** a schedule is due when `today (IST) ≥ due_date` OR `latest valid odometer ≥ due_km`. `due_reason` records whichever was met first, and `became_due_at` records the moment (start of in-service downtime, D-11). It is re-checked on each new valid odometer reading and by the daily job.
  - Log: `completedAt` ≤ now, `cost` ≥ 0 (AC-066). **Reset (REQ-FR-067; AC-067; Q-31, BA answer: recurring interval):** when the log is linked to a schedule, in the same transaction: `service_log.due_at = schedule.became_due_at`; next `due_date = date(completedAt, IST) + interval_days`; next `due_km = (log odometer, else latest valid odometer) + interval_km`; `status = scheduled`; `due_reason`, `became_due_at` and `last_reminded_at` cleared.
  - **Reminders (REQ-FR-068; AC-068):** `RemindersJob` runs daily at 08:00 IST. Services that became due → one `service_due` notification + email per recipient per due point (dedup `service:<id>:<dueReason>:<dueValue>`), sent to **active maintenance managers whose depot scope covers the vehicle**. Documents with `expiry_date − today ≤ DOCUMENT_REMINDER_LEAD_DAYS` → one `document_expiry` notification per document per expiry date, sent to **active fleet managers whose scope covers the vehicle's depot**. Driver documents go to every active fleet manager of the tenant, because drivers have no depot (OI-07). Recipients per Q-29.4 (BA answer); lead time and types *(Open — Q-8.4)*.
- **Operations:** `listServiceSchedules`, `createServiceSchedule`, `updateServiceSchedule`, `deleteServiceSchedule`, `listServiceLogs`, `createServiceLog`.
- **Entities:** ENT-016, ENT-030 to ENT-032, ENT-013.
- **Errors:** `DUE_RULE_REQUIRED`, `INTERVAL_REQUIRED`, `VALIDATION_FAILED`, `VERSION_CONFLICT`.

### 5.9 M09 Reports & dashboard (REQ-FR-069 to -073)
- **Journey / AC:** J8 · AC-069 to AC-073.
- **Components:** `DashboardController`/`Service`, `ReportsController`/`Service`, worker `ReportExportJob` (CSV streaming; XLSX via a streaming workbook writer).
- **Dashboard content** (Scope §4.10 leaves the detail to the LLD; derived from in-scope data only, for the client to confirm at LLD approval, OI-10): vehicles by state (moving, idle, stopped, offline, unknown) and blocked count; open and acknowledged alerts; trips by status in the date range; services due or overdue; documents expiring within the lead time; drivers with an expired licence. Filters `from`, `to`, `depotId`, always inside the caller's scope (REQ-FR-069, -071; AC-069, AC-071).
- **Exports:** `createReportExport` checks `to ≥ from` and that the depot is in scope, stores the resolved depot list (`scope_snapshot`), and enqueues the job. The job runs with the requester's tenant and scope (REQ-FR-072; AC-072). Files go to the private bucket and are downloaded through `getReportExport` → signed URL, valid 5 min.
  - **Trip report:** trip number, vehicle, driver, depot, origin, destination, planned and actual times, status, start/end odometer, distance, approved expense total.
  - **Cost report (Q-29.4, BA answer):** two sections with **separate totals**. (1) **Approved** fuel and expenses only (category, amount, litres, vehicle, trip, date), totals per vehicle and category (REQ-FR-073; AC-073). (2) Service and repair costs from `service_log` in the range (kind, description, cost, vehicle, completed at), totals per vehicle. Service logs have no approval flow, so they are never mixed into the approved-expense total.
  - **Downtime report (Q-29.1, BA answer; D-11):** for each vehicle in scope, the periods `[blocked_at, unblocked_at or now)` from ENT-043 (type `blocked`, with reason) and `[due_at, completed_at)` from `service_log` where `due_at` is set (type `in_service`, with the service title). It also includes schedules that are currently due but not yet logged, as `[became_due_at, now)`. Periods are clipped to `[from, to + 1 day)` in IST. Columns: vehicle, depot, type, start, end, hours, reason/title. The per-vehicle total merges overlapping periods so no time is counted twice. Unscheduled repairs have no due point and add no downtime.
- **Operations:** `getFleetDashboard`, `listReportExports`, `createReportExport`, `getReportExport`.
- **Entities:** ENT-040, ENT-029 (read: ENT-014, -020, -025, -026, -028, -031, -032, -043).
- **Errors:** `INVALID_DATE_RANGE`, `DEPOT_NOT_IN_SCOPE`, `EXPORT_NOT_READY`.

### 5.10 M10 Subscription & support (REQ-FR-075 to -082)
- **Journey / AC:** J7 · AC-074 to AC-081.
- **Components:** `SubscriptionsController`/`Service`, `BillingController`/`Service`, `SupportCasesController`/`Service`, worker `BillableSnapshotJob`, `MonthlyStatementJob`.
- **Rules:**
  - `assignSubscription` (platform admin): plan, `subscribedVehicleCount` ≥ 0, `unitPrice` ≥ 0 (defaulting to the plan list price), status, period. Writes a history row; audited (REQ-FR-075; AC-074). Lowering the count below the number of active vehicles is allowed, but blocks further activations. It **never** deactivates or deletes vehicles (REQ-FR-080; AC-079).
  - Tenant admin: `getMySubscription`, `createSubscriptionChangeRequest` (AC-075).
  - **Snapshot (REQ-FR-078; AC-077):** at 23:59 IST daily, for each tenant: `INSERT … ON CONFLICT DO NOTHING` (tenant, IST date, count of `vehicle.status = 'active'` at that instant, plan and price from `subscription_history` in effect). Re-running for the same date makes no change. A missed run is caught up for that date on the next start, using `vehicle` history at 23:59 IST rebuilt from the audit `created_at`/status timestamps. *SA note: to make the catch-up exact, vehicle status changes are also written to `audit_event` (`vehicle.status`).*
  - **Statement (REQ-FR-079; AC-078):** on the 1st of the month at 02:00 IST for the previous month, or on demand with `generateStatement`. Uses stored snapshots only: subtotal = Σ(count × unit_price ÷ days_in_month), rounded once; GST at `GST_RATE_PERCENT` *(Open — Q-9.2; until the rate is confirmed the job refuses to run with `GST_RATE_NOT_CONFIGURED`)*. Regenerating gives a new `generation_no` with the same figures for the same snapshots (reproducible).
  - Subscription status has **no effect on access** in the MVP *(Open — Q-7.1)*. No job deletes tenant data (REQ-FR-080).
  - Support cases: platform admin `createSupportCase` for a tenant; tenant admin raising one *(Open — Q-7.2)*. Lifecycle `open → closed`; only the platform admin closes, with an optional closing note (`closeSupportCase`; Q-29.4) (REQ-FR-081; AC-080).
  - Subscription change requests: `open → closed`; the platform admin closes one (`closeSubscriptionChangeRequest`) after acting on it, usually with `assignSubscription` (Q-29.4). Closing a closed item → 409 `INVALID_STATE_TRANSITION`.
  - Every module is available on every plan; there is no plan check in the guards (REQ-FR-082; AC-081).
- **Operations:** `listPlans`, `assignSubscription`, `getTenantSubscription`, `getMySubscription`, `createSubscriptionChangeRequest`, `listSubscriptionChangeRequests`, `closeSubscriptionChangeRequest`, `listBillableSnapshots`, `generateStatement`, `listStatements`, `getStatement`, `createSupportCase`, `listSupportCases`, `getSupportCase`, `closeSupportCase`.
- **Entities:** ENT-033 to ENT-039.
- **Errors:** `VEHICLE_LIMIT_REACHED`, `INVALID_PERIOD`, `GST_RATE_NOT_CONFIGURED`, `NO_SNAPSHOTS`, `VALIDATION_FAILED`.

---

## 6. API operation catalogue

Base `/api/v1` unless stated otherwise. Role keys: **PA** platform admin · **INS** installer · **TA** tenant admin · **FM** fleet manager · **DSP** dispatcher · **ACC** accounts · **MM** maintenance manager · **DRV** driver · **SUP** support context (read-only, GET only) · **Public** no token. Journeys J1–J8 are from Understanding v0.2.

### 6.1 Core (auth, me, notifications, files)
| # | operationId | Method + path | Purpose | Roles | REQ / AC | J |
|---|---|---|---|---|---|---|
| 1 | login | POST /auth/login | Email + password → login ticket and contexts | Public | REQ-FR-083; AC-011 | J1 |
| 2 | selectContext | POST /auth/context | Choose platform/tenant context; returns `next` (`mfa`, `mfa_enrolment`, `done`) and the session when done | Public (ticket) | REQ-FR-001 | J1 |
| 3 | startMfaEnrolment | POST /auth/mfa/enrolment | Get the TOTP secret / otpauth URI | Public (ticket) | REQ-NFR-003 | J1 |
| 4 | confirmMfaEnrolment | POST /auth/mfa/enrolment/confirm | Confirm the code; returns recovery codes + session | Public (ticket) | REQ-NFR-003; AC-084 | J1 |
| 5 | verifyMfa | POST /auth/mfa/verify | TOTP or recovery code → session | Public (ticket) | REQ-NFR-003; AC-084 | J1 |
| 6 | refreshSession | POST /auth/refresh | Rotate the refresh token, new access token | Public (cookie) | REQ-FR-016 | J1 |
| 7 | logout | POST /auth/logout | Revoke the current session | Any signed-in | REQ-FR-016 | J1 |
| 8 | requestPasswordReset | POST /auth/password-reset | Always 202 | Public | REQ-FR-083 | J1 |
| 9 | confirmPasswordReset | POST /auth/password-reset/confirm | Set a new password; revoke sessions | Public (token) | REQ-FR-083 | J1 |
| 10 | acceptInvitation | POST /auth/invitations/accept | Set the password / activate the membership | Public (token) | REQ-FR-012 | J1 |
| 11 | getMe | GET /me | Account, context, role, depot scope, driver id | Any signed-in | REQ-FR-001 | J1 |
| 12 | listNotifications | GET /notifications | Own in-app notifications | All tenant roles | REQ-FR-043, -068 | J3, J6 |
| 13 | markNotificationRead | POST /notifications/{notificationId}/read | Mark as read | All tenant roles | REQ-FR-043 | J3 |
| 14 | createUploadUrl | POST /files/upload-url | Presigned upload for evidence | DRV, ACC | REQ-NFR-006; AC-087 | J5 |
| 15 | getFileDownloadUrl | GET /files/{fileId}/download-url | Signed download (5 min) | ACC, FM, DRV (own) | REQ-NFR-006; AC-087 | J5 |

### 6.2 M01 Tenant & access
| # | operationId | Method + path | Purpose | Roles | REQ / AC | J |
|---|---|---|---|---|---|---|
| 16 | createTenant | POST /platform/tenants | Onboard a tenant + subscription + first admin | PA | REQ-FR-011, -075; AC-012 | J1 |
| 17 | listTenants | GET /platform/tenants | List tenants | PA | REQ-FR-011 | J1 |
| 18 | getTenant | GET /platform/tenants/{tenantId} | Tenant details | PA | REQ-FR-011 | J1 |
| 19 | createSupportGrant | POST /platform/tenants/{tenantId}/support-grants | Open a read-only grant (≤ 8 h) → support token | PA | REQ-FR-004; AC-004 | — |
| 20 | endSupportGrant | POST /platform/support-grants/{grantId}/end | End a grant early | PA | REQ-FR-004 | — |
| 21 | listMembers | GET /users | List the tenant's users | TA, SUP | REQ-FR-012 | J1 |
| 22 | getMember | GET /users/{membershipId} | User details | TA, SUP | REQ-FR-012 | J1 |
| 23 | inviteUser | POST /users | Invite with name, email, role, scope (+ driverId) | TA | REQ-FR-012, -013; AC-013, AC-014 | J1 |
| 24 | updateUserAccess | PATCH /users/{membershipId} | Change role / depot scope | TA | REQ-FR-013; AC-014 | J1 |
| 25 | deactivateUser | POST /users/{membershipId}/deactivate | Disable and revoke sessions | TA | REQ-FR-015, -016; AC-016, AC-017 | J1 |
| 26 | listDepots | GET /depots | List depots | All tenant roles except DRV, SUP | REQ-FR-014 | J1 |
| 27 | createDepot | POST /depots | Create a depot | TA | REQ-FR-014; AC-015 | J1 |
| 28 | updateDepot | PATCH /depots/{depotId} | Rename / reactivate | TA | REQ-FR-014; AC-015 | J1 |
| 29 | deleteDepot | DELETE /depots/{depotId} | Delete or deactivate (BR-003) | TA | REQ-FR-014; AC-015 | J1 |

### 6.3 M02 Vehicle & driver masters
| # | operationId | Method + path | Purpose | Roles | REQ / AC | J |
|---|---|---|---|---|---|---|
| 30 | listVehicles | GET /vehicles | List vehicles in scope | FM, DSP, MM, ACC, SUP | REQ-FR-017; BR-001 | J2 |
| 31 | createVehicle | POST /vehicles | Register a vehicle (limit check) | FM | REQ-FR-017, -018, -077; AC-018, AC-019, AC-076 | J2 |
| 32 | getVehicle | GET /vehicles/{vehicleId} | Vehicle + binding + heartbeat + live state | FM, DSP, MM, ACC, SUP | REQ-FR-017, -027 | J2 |
| 33 | updateVehicle | PATCH /vehicles/{vehicleId} | Edit; assign driver and depot | FM | REQ-FR-022; AC-023 | J2 |
| 34 | deleteVehicle | DELETE /vehicles/{vehicleId} | Delete or deactivate (BR-003) | FM | BR-003 | J2 |
| 35 | activateVehicle | POST /vehicles/{vehicleId}/activate | Re-enable (limit check) | FM | REQ-FR-077; AC-076 | J7 |
| 36 | blockVehicle | POST /vehicles/{vehicleId}/block | Block as unsafe (reason) | FM | REQ-FR-023; AC-024 | J2 |
| 37 | unblockVehicle | POST /vehicles/{vehicleId}/unblock | Unblock | FM | REQ-FR-023; AC-024 | J2 |
| 38 | getVehicleMileage | GET /vehicles/{vehicleId}/mileage | Mileage for a period (estimate) | FM, ACC | REQ-FR-063; AC-063 | J5 |
| 39 | listDrivers | GET /drivers | List drivers | FM, DSP, MM, ACC, TA, SUP | REQ-FR-019 | J2 |
| 40 | createDriver | POST /drivers | Register a driver | FM | REQ-FR-019; AC-020 | J2 |
| 41 | getDriver | GET /drivers/{driverId} | Driver (licence masked per role) | FM, DSP, MM, ACC, TA, SUP | REQ-FR-019, -020; AC-021, AC-090 | J2 |
| 42 | updateDriver | PATCH /drivers/{driverId} | Edit a driver | FM | REQ-FR-019 | J2 |
| 43 | deleteDriver | DELETE /drivers/{driverId} | Delete or deactivate | FM | BR-003 | J2 |
| 44 | activateDriver | POST /drivers/{driverId}/activate | Reactivate | FM | REQ-FR-047 | J2 |
| 45 | listDocuments | GET /documents | Documents by owner / expiry | FM, DSP, MM, ACC, SUP | REQ-FR-021 | J2 |
| 46 | createDocument | POST /documents | Record a document + expiry | FM | REQ-FR-021; AC-022 | J2 |
| 47 | updateDocument | PATCH /documents/{documentId} | Edit expiry / type | FM | REQ-FR-021 | J2 |
| 48 | deleteDocument | DELETE /documents/{documentId} | Remove (deactivate) | FM | BR-003 | J2 |

TA has read access to drivers only so that a driver record can be picked at invitation (D-04).

### 6.4 M03 Device onboarding (platform)
| # | operationId | Method + path | Purpose | Roles | REQ / AC | J |
|---|---|---|---|---|---|---|
| 49 | listProtocols | GET /platform/device-protocols | Supported protocol keys (config) | INS | REQ-FR-024 | J2 |
| 50 | listDevices | GET /platform/devices | List devices | INS | REQ-FR-024 | J2 |
| 51 | registerDevice | POST /platform/devices | Register a device | INS | REQ-FR-024; AC-025 | J2 |
| 52 | getDevice | GET /platform/devices/{deviceId} | Device + binding + heartbeat | INS | REQ-FR-027; AC-028 | J2 |
| 53 | retireDevice | POST /platform/devices/{deviceId}/retire | Retire | INS | BR-005 | J2 |
| 54 | bindDevice | POST /platform/devices/{deviceId}/bindings | Bind to a tenant vehicle | INS | REQ-FR-025, -026; AC-026, AC-027 | J2 |
| 55 | unbindDevice | POST /platform/devices/{deviceId}/bindings/{bindingId}/unbind | Unbind | INS | REQ-FR-028; AC-029 | J2 |
| 56 | listTenantVehiclesForBinding | GET /platform/tenants/{tenantId}/vehicles-for-binding | Minimal vehicle list for binding | INS | REQ-FR-025 | J2 |

### 6.5 M04 Live tracking
| # | operationId | Method + path | Purpose | Roles | REQ / AC | J |
|---|---|---|---|---|---|---|
| 57 | listLiveVehicles | GET /tracking/live | Live state of vehicles in scope (`depotId` filter) | DSP, FM, SUP | REQ-FR-035 to -038; AC-036 to AC-039 | J3 |
| 58 | ingestVendorEvents | POST /ingest/v1/vendors/{vendorKey}/events | Vendor webhook (HMAC) | Vendor (signature) | REQ-FR-030; AC-031 | J3 |
| — | WebSocket `/ws` | events `vehicle.updated`, `alert.*`, `notification.created` | Live push | per room scope | REQ-FR-035; REQ-NFR-014 | J3 |

### 6.6 M05 Geofences & alerts
| # | operationId | Method + path | Purpose | Roles | REQ / AC | J |
|---|---|---|---|---|---|---|
| 59 | listGeofences | GET /geofences | List | DSP, FM, SUP | REQ-FR-040 | J3 |
| 60 | createGeofence | POST /geofences | Create a polygon / circle | DSP | REQ-FR-040; AC-040 | J3 |
| 61 | getGeofence | GET /geofences/{geofenceId} | Details with geometry | DSP, FM, SUP | REQ-FR-040 | J3 |
| 62 | updateGeofence | PATCH /geofences/{geofenceId} | Edit | DSP | REQ-FR-040 | J3 |
| 63 | deleteGeofence | DELETE /geofences/{geofenceId} | Deactivate (refused if active rules use it) | DSP | BR-003 | J3 |
| 64 | listAlertRules | GET /alert-rules | List | DSP, FM, SUP | REQ-FR-041 | J3 |
| 65 | createAlertRule | POST /alert-rules | Create | DSP | REQ-FR-041; AC-041 | J3 |
| 66 | updateAlertRule | PATCH /alert-rules/{ruleId} | Edit / activate / deactivate | DSP | REQ-FR-041 | J3 |
| 67 | deleteAlertRule | DELETE /alert-rules/{ruleId} | Deactivate | DSP | BR-003 | J3 |
| 68 | listAlerts | GET /alerts | Alerts in scope (status, vehicle, date) | DSP, FM, SUP | REQ-FR-042 | J3 |
| 69 | getAlert | GET /alerts/{alertId} | Details | DSP, FM, SUP | REQ-FR-042 | J3 |
| 70 | acknowledgeAlert | POST /alerts/{alertId}/acknowledge | open → acknowledged (audited) | DSP | REQ-FR-044, -045; AC-044, AC-045 | J3 |
| 71 | resolveAlert | POST /alerts/{alertId}/resolve | acknowledged → resolved | DSP | REQ-FR-044; AC-044 | J3 |

### 6.7 M06 Trip & dispatch
| # | operationId | Method + path | Purpose | Roles | REQ / AC | J |
|---|---|---|---|---|---|---|
| 72 | listTrips | GET /trips | Trips in scope; own trips for DRV | DSP, FM, ACC, DRV (own), SUP | REQ-FR-003, -046; AC-003 | J4 |
| 73 | createTrip | POST /trips | Plan a trip (planned start and planned end) | DSP | REQ-FR-046 to -048; AC-046 to AC-048 | J4 |
| 74 | getTrip | GET /trips/{tripId} | Details | DSP, FM, ACC, DRV (own), SUP | REQ-FR-003 | J4 |
| 75 | dispatchTrip | POST /trips/{tripId}/dispatch | Dispatch | DSP | REQ-FR-048, -049; AC-049 | J4 |
| 76 | startTrip | POST /trips/{tripId}/start | dispatched → in_progress | DRV (own) / DSP — *Q-7.4* | REQ-FR-050; AC-050 | J4 |
| 77 | completeTrip | POST /trips/{tripId}/complete | Confirm arrival + end odometer | DSP | REQ-FR-052; AC-052 | J4 |
| 78 | cancelTrip | POST /trips/{tripId}/cancel | Cancel with reason | DSP (planned), FM (any open) | REQ-FR-053, -054; AC-053, AC-054 | J4 |
| 79 | listTripStops | GET /trips/{tripId}/stops | Stops | DSP, FM, DRV (own), SUP | REQ-FR-051 | J4 |
| 80 | addTripStop | POST /trips/{tripId}/stops | Record a stop: place, arrived at, optional departed at and note | DSP / DRV (own) — *Q-7.4* | REQ-FR-051; AC-051; Q-30.2 | J4 |
| 80a | updateTripStop | PATCH /trips/{tripId}/stops/{stopId} | Add departure time / edit note | DSP / DRV (own) — *Q-7.4* | REQ-FR-051; Q-30.2 | J4 |
| 81 | reconcileTrip | POST /trips/{tripId}/reconciliation | Reconcile approved expenses | ACC | REQ-FR-062; AC-062 | J4, J5 |

### 6.8 M07 Fuel & expenses
| # | operationId | Method + path | Purpose | Roles | REQ / AC | J |
|---|---|---|---|---|---|---|
| 82 | listExpenses | GET /expenses | Expenses in scope; own for DRV | ACC, FM, DRV (own), SUP | REQ-FR-003, -056 | J5 |
| 83 | createExpense | POST /expenses | Submit fuel / expense | DRV, ACC | REQ-FR-056 to -058; AC-056 to AC-058 | J5 |
| 84 | getExpense | GET /expenses/{expenseId} | Details | ACC, FM, DRV (own), SUP | REQ-FR-056 | J5 |
| 85 | approveExpense | POST /expenses/{expenseId}/approve | Approve (locks) | ACC | REQ-FR-059, -060; AC-059 | J5 |
| 86 | rejectExpense | POST /expenses/{expenseId}/reject | Reject with reason | ACC | REQ-FR-059; AC-059 | J5 |
| 87 | reverseExpense | POST /expenses/{expenseId}/reverse | Audited reversal | ACC | REQ-FR-060; AC-060 | J5 |
| 88 | resubmitExpense | POST /expenses/{expenseId}/resubmit | Correct and resubmit | Original submitter (DRV/ACC) | REQ-FR-061; AC-061 | J5 |

### 6.9 M08 Maintenance & documents
| # | operationId | Method + path | Purpose | Roles | REQ / AC | J |
|---|---|---|---|---|---|---|
| 89 | listServiceSchedules | GET /service-schedules | List with due status | MM, FM, DSP, SUP | REQ-FR-064, -065 | J6 |
| 90 | createServiceSchedule | POST /service-schedules | Schedule by date and/or km | MM | REQ-FR-064; AC-064 | J6 |
| 91 | updateServiceSchedule | PATCH /service-schedules/{scheduleId} | Edit due date / km | MM | REQ-FR-064 | J6 |
| 92 | deleteServiceSchedule | DELETE /service-schedules/{scheduleId} | Deactivate | MM | BR-003 | J6 |
| 93 | listServiceLogs | GET /service-logs | Service / repair history | MM, FM, DSP, SUP | REQ-FR-066 | J6 |
| 94 | createServiceLog | POST /service-logs | Log a completed service / repair (resets schedule) | MM | REQ-FR-066, -067; AC-066, AC-067 | J6 |

### 6.10 M09 Reports & dashboard
| # | operationId | Method + path | Purpose | Roles | REQ / AC | J |
|---|---|---|---|---|---|---|
| 95 | getFleetDashboard | GET /dashboard/fleet-status | Fleet status (date, depot) | FM, SUP | REQ-FR-069, -071; AC-069, AC-071 | J8 |
| 96 | listReportExports | GET /reports/exports | Own exports | FM | REQ-FR-070 | J8 |
| 97 | createReportExport | POST /reports/exports | Request a CSV / XLSX export | FM | REQ-FR-070 to -073; AC-070 to AC-073 | J8 |
| 98 | getReportExport | GET /reports/exports/{exportId} | Status + signed URL when ready | FM | REQ-FR-070; REQ-NFR-006 | J8 |

### 6.11 M10 Subscription & support
| # | operationId | Method + path | Purpose | Roles | REQ / AC | J |
|---|---|---|---|---|---|---|
| 99 | listPlans | GET /platform/plans | Plan catalogue | PA | REQ-FR-075 | J7 |
| 100 | assignSubscription | PUT /platform/tenants/{tenantId}/subscription | Assign plan, count, price, status, period | PA | REQ-FR-075, -080; AC-074, AC-079 | J7 |
| 101 | getTenantSubscription | GET /platform/tenants/{tenantId}/subscription | Platform view | PA | REQ-FR-075 | J7 |
| 102 | getMySubscription | GET /subscription | Tenant view | TA, SUP | REQ-FR-076; AC-075 | J7 |
| 103 | createSubscriptionChangeRequest | POST /subscription/change-requests | Request a change | TA | REQ-FR-076; AC-075 | J7 |
| 104 | listSubscriptionChangeRequests | GET /platform/subscription-change-requests | Requests across tenants | PA | REQ-FR-076 | J7 |
| 105 | listBillableSnapshots | GET /platform/tenants/{tenantId}/billable-snapshots | Daily counts for a month | PA | REQ-FR-078; AC-077 | J7 |
| 106 | generateStatement | POST /platform/tenants/{tenantId}/statements | Generate / regenerate for a month | PA | REQ-FR-079; AC-078 | J7 |
| 107 | listStatements | GET /platform/tenants/{tenantId}/statements | Statements | PA | REQ-FR-079 | J7 |
| 108 | getStatement | GET /platform/statements/{statementId} | Statement with daily lines | PA | REQ-FR-079 | J7 |
| 109 | createSupportCase | POST /platform/tenants/{tenantId}/support-cases | Record a case | PA (TA *Q-7.2*) | REQ-FR-081; AC-080 | J7 |
| 110 | listSupportCases | GET /platform/support-cases | Cases | PA | REQ-FR-081 | J7 |
| 111 | getSupportCase | GET /platform/support-cases/{caseId} | Case details | PA | REQ-FR-081 | J7 |
| 112 | closeSupportCase | POST /platform/support-cases/{caseId}/close | open → closed, optional note | PA | REQ-FR-081; Q-29.4 | J7 |
| 113 | closeSubscriptionChangeRequest | POST /platform/subscription-change-requests/{requestId}/close | open → closed, optional note | PA | REQ-FR-076; Q-29.4 | J7 |

**Total: 114 HTTP operations (rows 1–113 plus 80a) + 1 WebSocket channel.** Every state-change operation takes `version` in its body.

---

## 7. Roles matrix

Y = allowed · own = only own records (driver) or own submission · ro = read in support context · Q = waits for the query named · – = denied (403, or 404 for out-of-scope ids). Depot scope applies to every tenant role.

| Area / operations | PA | INS | TA | FM | DSP | ACC | MM | DRV | SUP |
|---|---|---|---|---|---|---|---|---|---|
| Auth, `getMe`, notifications | Y | Y | Y | Y | Y | Y | Y | Y | getMe |
| Tenants: create / list / get | Y | – | – | – | – | – | – | – | – |
| Support grants | Y | – | – | – | – | – | – | – | – |
| Users: list / get | – | – | Y | – | – | – | – | – | ro |
| Users: invite / update / deactivate | – | – | Y | – | – | – | – | – | – |
| Depots: list | – | – | Y | Y | Y | Y | Y | – | ro |
| Depots: create / update / delete | – | – | Y | – | – | – | – | – | – |
| Vehicles: list / get | – | – | – | Y | Y | Y | Y | – | ro |
| Vehicles: create / update / delete / activate / block / unblock | – | – | – | Y | – | – | – | – | – |
| Vehicle mileage | – | – | – | Y | – | Y | – | – | ro |
| Drivers: list / get | – | – | Y | Y | Y | Y | Y | – | ro |
| Drivers: create / update / delete / activate | – | – | – | Y | – | – | – | – | – |
| Documents: list | – | – | – | Y | Y | Y | Y | – | ro |
| Documents: create / update / delete | – | – | – | Y | – | – | – | – | – |
| Devices + bindings (all M03 operations) | – | Y | – | – | – | – | – | – | – |
| Live map `listLiveVehicles` + WS tracking | – | – | – | Y | Y | – | – | – | ro |
| Geofences / rules: list / get | – | – | – | Y | Y | – | – | – | ro |
| Geofences / rules: create / update / delete | – | – | – | – | Y | – | – | – | – |
| Alerts: list / get | – | – | – | Y | Y | – | – | – | ro |
| Alerts: acknowledge / resolve | – | – | – | – | Y | – | – | – | – |
| Trips: list / get / stops list | – | – | – | Y | Y | Y | – | own | ro |
| Trips: create / dispatch / complete | – | – | – | – | Y | – | – | – | – |
| `startTrip` | – | – | – | – | Q-7.4 | – | – | own, Q-7.4 | – |
| `addTripStop`, `updateTripStop` | – | – | – | – | Q-7.4 | – | – | own, Q-7.4 | – |
| `cancelTrip` (planned) | – | – | – | – | Y | – | – | – | – |
| `cancelTrip` (dispatched / in progress) | – | – | – | Y | – | – | – | – | – |
| `reconcileTrip` | – | – | – | – | – | Y | – | – | – |
| Expenses: list / get | – | – | – | Y | – | Y | – | own | ro |
| Expenses: create | – | – | – | – | – | Y | – | Y | – |
| Expenses: approve / reject / reverse | – | – | – | – | – | Y | – | – | – |
| Expenses: resubmit | – | – | – | – | – | own | – | own | – |
| Files: upload URL | – | – | – | – | – | Y | – | Y | – |
| Files: download URL | – | – | – | Y | – | Y | – | own | ro |
| Service schedules / logs: list | – | – | – | Y | Y | – | Y | – | ro |
| Service schedules / logs: write | – | – | – | – | – | – | Y | – | – |
| Dashboard | – | – | – | Y | – | – | – | – | ro |
| Report exports | – | – | – | Y | – | – | – | – | – |
| Plans, assign subscription, snapshots, statements | Y | – | – | – | – | – | – | – | – |
| `getMySubscription` | – | – | Y | – | – | – | – | – | ro |
| `createSubscriptionChangeRequest` | – | – | Y | – | – | – | – | – | – |
| Support cases: create | Y | – | Q-7.2 | – | – | – | – | – | – |
| Support cases: list / get / close | Y | – | – | – | – | – | – | – | – |
| Close subscription change request | Y | – | – | – | – | – | – | – | – |
| `ingestVendorEvents` | vendor HMAC only | | | | | | | | |

Source: BR-001 (with Q-2.3, Q-4.2, Q-4.3), REQ-FR-003, -004. A few reads are SA additions **needed by a flow** and are flagged here for the client to confirm at LLD approval: TA reads drivers (to link at invitation, D-04); FM reads the live map, geofences and alerts (BR-001 "Trips & alerts — read: Fleet manager"); ACC reads trips (to reconcile, REQ-FR-062).

---

## 8. Sequence diagrams

### 8.1 Sign-in with context selection and MFA (REQ-FR-083; REQ-NFR-003)

```mermaid
sequenceDiagram
    autonumber
    participant U as User browser
    participant A as API AuthService
    participant DB as PostgreSQL
    participant V as Valkey
    U->>A: login email, password
    A->>V: Rate-limit check IP and email
    alt Over limit
        A-->>U: 429 RATE_LIMITED
    end
    A->>DB: Load account, verify argon2id, check lock
    alt Wrong password or locked
        A->>DB: failed_logins plus 1, lock at 10, audit failure
        A-->>U: 401 INVALID_CREDENTIALS (generic)
    else Correct
        A->>DB: Load active platform roles and memberships
        A-->>U: loginTicket and contexts
    end
    U->>A: selectContext ticket, contextId
    alt Context is platform_admin or tenant_admin
        A-->>U: next mfa or mfa_enrolment
        U->>A: verifyMfa ticket, TOTP
        alt Code invalid
            A-->>U: 401 MFA_INVALID, audit
        end
    end
    A->>DB: Create auth_session, store refresh hash
    A-->>U: Access JWT 15 min, refresh cookie, audit success
```

### 8.2 Refresh, rotation and revocation (REQ-FR-015, -016)

```mermaid
sequenceDiagram
    autonumber
    participant U as Browser
    participant A as API
    participant DB as PostgreSQL
    participant V as Valkey
    participant TA as Tenant admin
    U->>A: refreshSession with cookie
    A->>DB: Find session by refresh hash
    alt Hash matches an older token in the family
        A->>DB: Revoke the whole family
        A->>V: Set revoked sid keys
        A-->>U: 401 SESSION_REVOKED
    else Idle or absolute expiry passed, or revoked
        A-->>U: 401 SESSION_REVOKED
    else Valid
        A->>DB: Rotate refresh hash, extend idle expiry
        A-->>U: New access JWT and cookie
    end
    TA->>A: deactivateUser membershipId, version
    A->>DB: Membership disabled, sessions revoked, audit
    A->>V: Set revoked sid keys TTL 15 min, publish session.revoked
    U->>A: Any request with old access token
    A->>V: Check revoked sid
    A-->>U: 401 SESSION_REVOKED
```

### 8.3 Telemetry: ingest, dedup, late events, quarantine, offline (M03, M04)

```mermaid
sequenceDiagram
    autonumber
    participant D as Device
    participant G as Gateway adapter
    participant K as Kafka telemetry.raw.v1
    participant P as Processor
    participant C as Valkey binding cache
    participant DB as PostgreSQL
    participant W as Worker offline sweep
    participant A as API WebSocket
    D->>G: Packet
    G->>G: Decode, check lat and lng ranges
    alt Coordinates invalid
        G->>G: Count and drop (REQ-FR-032)
    else Valid
        G->>K: Publish keyed by deviceUid, acks all
        K-->>G: Write confirmed
        G-->>D: Protocol ack
    end
    K->>P: Batch in device order
    P->>C: Binding valid at eventTime
    alt No binding, unknown or retired device
        P->>DB: Insert quarantined_event, no tenant
    else Bound
        P->>DB: SET LOCAL tenant, insert position_event ON CONFLICT DO NOTHING
        alt Duplicate
            P->>P: Stop
        else New and eventTime newer than live state
            P->>DB: Update live state and derived state, heartbeat
            P->>P: Evaluate rules
            P->>A: Publish vehicle.updated via Valkey
        else New but late
            P->>DB: Keep in history, is_late true, heartbeat only
        end
    end
    W->>DB: Every 15 s mark offline and stale past threshold
    W->>A: Publish vehicle.updated offline
```

### 8.4 Geofence transition, alert and notification (M05)

```mermaid
sequenceDiagram
    autonumber
    participant P as Processor RuleEvaluator
    participant DB as PostgreSQL
    participant Q as BullMQ on Valkey
    participant N as Worker
    participant E as Email adapter
    participant A as API
    participant Dp as Dispatcher
    P->>P: inside_now from cached geometry
    alt No baseline yet
        P->>DB: Store inside, no alert
    else Transition matches rule type
        alt Within cooldown
            P->>DB: Update inside only
        else Outside cooldown
            P->>DB: Insert alert ON CONFLICT transition_key DO NOTHING
            alt Row inserted
                P->>Q: Add notify-alert jobId alert id
            end
            P->>DB: Update inside and last_alert_at
        end
    end
    Q->>N: notify-alert once
    N->>DB: Active dispatchers whose scope covers alert depot
    N->>DB: Insert notifications ON CONFLICT dedup_key DO NOTHING
    N->>A: Publish notification.created
    A->>Dp: In-app alert
    N->>E: Send email, retry 5 times with backoff
    alt Email fails finally
        N->>DB: email_status failed, metric
    end
    Dp->>A: acknowledgeAlert version
    A->>DB: open to acknowledged, audit actor and time
    Dp->>A: resolveAlert version
    A->>DB: acknowledged to resolved, audit
```

### 8.5 Plan, dispatch, complete, cancel (M06)

```mermaid
sequenceDiagram
    autonumber
    participant Dp as Dispatcher
    participant FM as Fleet manager
    participant A as API TripsService
    participant DB as PostgreSQL
    Dp->>A: createTrip vehicle, driver, origin, destination, plannedStart, plannedEnd
    alt plannedEnd not after plannedStart
        A-->>Dp: 400 PLANNED_END_BEFORE_START
    end
    A->>DB: Begin, SET LOCAL tenant
    A->>DB: Vehicle and driver active and in scope
    alt Not active
        A-->>Dp: 409 VEHICLE_NOT_ACTIVE or DRIVER_NOT_ACTIVE
    end
    A->>DB: Next trip number FOR UPDATE, insert trip planned
    alt Exclusion constraint violated
        A-->>Dp: 409 ASSIGNMENT_OVERLAP
    else Inserted
        A-->>Dp: 201 trip with trip number
    end
    Dp->>A: dispatchTrip version
    A->>DB: Recheck active, no other dispatched or in-progress trip for vehicle or driver
    A->>DB: Set dispatched, actual start, start odometer, occupancy
    alt Version stale or overlap
        A-->>Dp: 409 VERSION_CONFLICT or ASSIGNMENT_OVERLAP
    end
    Dp->>A: completeTrip actualEnd, endOdometerKm
    alt End before start or odometer below start
        A-->>Dp: 400 END_BEFORE_START or ODOMETER_BELOW_START
    else Valid
        A->>DB: completed, odometer reading trip_end
    end
    Dp->>A: cancelTrip on dispatched trip
    A-->>Dp: 403 CANCEL_REQUIRES_FLEET_MANAGER
    FM->>A: cancelTrip reason
    A->>DB: cancelled, audit
```

### 8.6 Expense with evidence, approval and reversal (M07)

```mermaid
sequenceDiagram
    autonumber
    participant Dr as Driver
    participant Ac as Accounts
    participant A as API
    participant S as Spaces
    participant DB as PostgreSQL
    Dr->>A: createUploadUrl expense_evidence, type, size
    alt Type or size not allowed
        A-->>Dr: 400 FILE_TYPE_NOT_ALLOWED or FILE_TOO_LARGE
    end
    A->>DB: file_object pending
    A-->>Dr: Presigned PUT 5 min
    Dr->>S: Upload file
    Dr->>A: createExpense vehicle, trip, category, amount, litres, odometer, fileId
    A->>S: Head and ranged read, check size and magic bytes
    alt Missing or wrong type
        A-->>Dr: 400 EVIDENCE_NOT_UPLOADED or FILE_TYPE_NOT_ALLOWED
    end
    A->>DB: Insert expense submitted, odometer reading if fuel
    Ac->>A: rejectExpense reason
    A->>DB: rejected, audit
    Dr->>A: resubmitExpense corrected fields, version
    A->>DB: submitted
    Ac->>A: approveExpense version
    A->>DB: approved and locked, audit
    Ac->>A: reverseExpense reason
    A->>DB: reversed, odometer reading invalid, audit
```

### 8.7 Daily snapshot and monthly statement (M10)

```mermaid
sequenceDiagram
    autonumber
    participant J as Worker scheduler
    participant DB as PostgreSQL
    participant PA as Platform admin
    participant A as API
    J->>DB: 23:59 IST for each tenant count active vehicles
    J->>DB: Price and plan from subscription_history in effect
    J->>DB: Insert billable_snapshot ON CONFLICT DO NOTHING
    J->>DB: 1st of month 02:00 IST read snapshots of previous month
    alt GST rate not configured
        J->>J: Stop with GST_RATE_NOT_CONFIGURED, alert OPS
    else Configured
        J->>DB: Subtotal sum count x price / days, round once, add GST
        J->>DB: Insert statement generation 1
    end
    PA->>A: generateStatement month
    A->>DB: Same calculation from stored snapshots, generation n plus 1
    A-->>PA: Statement with daily lines
```

### 8.8 Report export (M09)

```mermaid
sequenceDiagram
    autonumber
    participant FM as Fleet manager
    participant A as API
    participant Q as BullMQ
    participant W as Worker
    participant DB as PostgreSQL
    participant S as Spaces
    FM->>A: createReportExport type, format, from, to, depotId
    alt to before from or depot out of scope
        A-->>FM: 400 INVALID_DATE_RANGE or 404
    end
    A->>DB: report_export queued with scope snapshot
    A->>Q: report-export job
    A-->>FM: 202 exportId
    Q->>W: Run job
    W->>DB: SET LOCAL tenant, query within scope snapshot, approved entries only for cost
    W->>S: Stream CSV or XLSX to private bucket
    W->>DB: ready, file object, expires in 7 days
    FM->>A: getReportExport
    A-->>FM: Signed URL 5 min
```

### 8.9 Support grant (REQ-FR-004)

```mermaid
sequenceDiagram
    autonumber
    participant PA as Platform admin
    participant A as API
    participant DB as PostgreSQL
    PA->>A: createSupportGrant tenantId, reason, durationMinutes up to 480
    A->>DB: Insert support_grant, audit
    A-->>PA: Support access token ctx support
    PA->>A: GET tenant resource
    A->>DB: READ ONLY transaction, SET LOCAL tenant, audit support.access
    A-->>PA: Data
    PA->>A: PATCH or POST tenant resource
    A-->>PA: 403 SUPPORT_GRANT_READ_ONLY
    PA->>A: Any request after ends_at
    A-->>PA: 403 SUPPORT_GRANT_EXPIRED
```

---

## 9. Error code catalogue

User messages are proposed; UX may reword them at Stage 9 without changing the code.

| Code | HTTP | Meaning | User message |
|---|---|---|---|
| VALIDATION_FAILED | 400 | Field validation failed (`errors[]` lists fields) | Please correct the highlighted fields. |
| INVALID_DATE_RANGE | 400 | `to` before `from` | The end date cannot be before the start date. |
| UNSUPPORTED_PROTOCOL | 400 | Protocol not in the supported list | This device protocol is not supported. |
| INVALID_GEOMETRY | 400 | Polygon/circle invalid or outside limits | The geofence shape is not valid. |
| UNSUPPORTED_RULE_TYPE | 400 | Rule type not enabled | This alert rule type is not available. |
| GEOFENCE_REQUIRED | 400 | Geofence rule without a geofence | Choose a geofence for this rule. |
| DUE_RULE_REQUIRED | 400 | Neither due date nor due km | Enter a due date, a due distance, or both. |
| END_BEFORE_START | 400 | Trip end before actual start | The end time cannot be before the trip started. |
| ODOMETER_BELOW_START | 400 | End odometer below start odometer | The end odometer cannot be lower than the start odometer. |
| REASON_REQUIRED | 400 | Cancel / reject / reverse / block without a reason | Please give a reason. |
| EVIDENCE_NOT_UPLOADED | 400 | Referenced file missing | The evidence file was not uploaded. Please try again. |
| FILE_TYPE_NOT_ALLOWED | 400 | Not JPEG, PNG or PDF | Only JPEG, PNG or PDF files are allowed. |
| FILE_TOO_LARGE | 400 | Over 10 MB | The file is larger than 10 MB. |
| UNKNOWN_DOCUMENT_TYPE | 400 | Type not in the configured list | Choose a document type from the list. |
| INVALID_INSTALLED_AT | 400 | Installation time in the future or overlapping a previous binding | Check the installation time. |
| INVALID_PERIOD | 400 | Period end before period start | The period end cannot be before its start. |
| PLANNED_END_BEFORE_START | 400 | Trip planned end not after planned start (Q-30.1) | The planned end must be after the planned start. |
| DEPARTED_BEFORE_ARRIVED | 400 | Stop departure before arrival (Q-30.2) | The departure time cannot be before the arrival time. |
| INTERVAL_REQUIRED | 400 | Due date without interval days, or due km without interval km (Q-31) | Enter how often this service repeats. |
| WEAK_PASSWORD | 400 | Password fails the policy | Use at least 12 characters that are not a common password. |
| INVITATION_INVALID | 400 | Invitation token expired, used or revoked | This invitation link is no longer valid. Ask your administrator for a new one. |
| RESET_TOKEN_INVALID | 400 | Reset token expired or used | This reset link is no longer valid. |
| UNAUTHENTICATED | 401 | No or invalid token | Please sign in. |
| TOKEN_EXPIRED | 401 | Access token expired (client refreshes) | — (silent refresh) |
| INVALID_CREDENTIALS | 401 | Wrong email/password (generic) | The email or password is incorrect. |
| ACCOUNT_LOCKED | 401 | Too many failures | Too many attempts. Try again in 15 minutes. |
| LOGIN_TICKET_INVALID | 401 | Ticket expired or used | Your sign-in timed out. Please start again. |
| MFA_INVALID | 401 | Wrong TOTP / recovery code | The code is not valid. |
| SESSION_REVOKED | 401 | Session revoked, expired or reused | Your session has ended. Please sign in again. |
| FORBIDDEN | 403 | Role not allowed | You do not have permission to do this. |
| SCOPE_EXCEEDS_ASSIGNER | 403 | Depot scope wider than the assigner's | You can only assign depots within your own scope. |
| CANCEL_REQUIRES_FLEET_MANAGER | 403 | Non-FM cancelling a dispatched trip | Only a fleet manager can cancel a dispatched trip. |
| SUPPORT_GRANT_READ_ONLY | 403 | Write in support context | Support access is read-only. |
| SUPPORT_GRANT_EXPIRED | 403 | Grant ended | Your support access has ended. |
| NOT_FOUND | 404 | Missing **or** outside the tenant / scope | The item was not found. |
| DEPOT_NOT_IN_SCOPE / VEHICLE_NOT_IN_SCOPE | 404 | Referenced depot/vehicle outside scope | The item was not found. |
| VERSION_CONFLICT | 409 | Stale `version` | This record was changed by someone else. Reload to see the latest version. |
| DUPLICATE_TENANT / DUPLICATE_EMAIL / DUPLICATE_DEPOT / DUPLICATE_REGISTRATION / DUPLICATE_LICENCE / DUPLICATE_DEVICE_UID / DUPLICATE_NAME | 409 | Duplicate key (§4.9) | A record with this {field} already exists. |
| LAST_TENANT_ADMIN | 409 | Removing the last tenant admin | The tenant must keep at least one active tenant admin. |
| DEPOT_IN_USE / GEOFENCE_IN_USE | 409 | Has active dependants | This item is still in use. |
| DEPOT_INACTIVE | 409 | Depot inactive | This depot is inactive. |
| DRIVER_LINK_INVALID | 409 | Driver inactive or already linked | This driver is already linked to a user or is inactive. |
| VEHICLE_LIMIT_REACHED | 409 | Active vehicles would exceed the subscribed count | Your subscription vehicle limit has been reached. |
| VEHICLE_NOT_ACTIVE / DRIVER_NOT_ACTIVE | 409 | Inactive vehicle / driver | The vehicle (or driver) is not active. |
| ASSIGNMENT_OVERLAP | 409 | Vehicle or driver already on an overlapping trip | The vehicle or driver is already assigned to an overlapping trip. |
| INVALID_STATE_TRANSITION | 409 | Operation not allowed in the current status | This action is not allowed in the current status. |
| TRIP_CLOSED | 409 | Completed / cancelled trip | This trip is closed and cannot be changed. |
| TRIP_NOT_COMPLETED | 409 | Reconcile before completion | Reconciliation is available after the trip is completed. |
| EXPENSE_LOCKED | 409 | Editing an approved expense | Approved expenses are locked. Use a reversal. |
| DEVICE_ALREADY_BOUND / VEHICLE_ALREADY_BOUND | 409 | Active binding exists | This device (or vehicle) already has an active binding. |
| DEVICE_RETIRED | 409 | Device retired | This device is retired. |
| DEVICE_HAS_ACTIVE_BINDING | 409 | Retire while bound | Unbind the device before retiring it. |
| EXPORT_NOT_READY | 409 | Download before ready | The export is still being prepared. |
| GST_RATE_NOT_CONFIGURED | 409 | Q-9.2 pending | The GST rate has not been configured. |
| NO_SNAPSHOTS | 409 | No snapshots for the month | No billable counts exist for this month. |
| RATE_LIMITED | 429 | Over the limit (`Retry-After`) | Too many requests. Please wait and try again. |
| INTERNAL_ERROR | 500 | Unexpected (no detail returned) | Something went wrong. Please try again. |
| DEPENDENCY_UNAVAILABLE | 503 | Spaces, email or vendor down | This service is temporarily unavailable. Please try again shortly. |

---

## 10. Configuration (feeds `.env.example`; placeholders only)

| Variable | Purpose | App | Example (placeholder) |
|---|---|---|---|
| NODE_ENV | Environment | all | `production` |
| APP_ENV | `dev` / `uat` / `prod` (REQ-NFR-029) | all | `dev` |
| DATABASE_URL | PostgreSQL (TLS) | api, processor, worker | `postgres://user:<secret>@host:25060/t7?sslmode=require` |
| DATABASE_CA_CERT | Managed DB CA | api, processor, worker | `<base64-ca>` |
| DATABASE_POOL_MAX | Pool size per instance | api, processor, worker | `20` |
| VALKEY_URL | Cache, queues, pub/sub (TLS) | api, processor, worker, ingest | `rediss://user:<secret>@host:25061` |
| KAFKA_BROKERS | Broker list | gateway, ingest, processor | `host1:25073,host2:25073` |
| KAFKA_USERNAME / KAFKA_PASSWORD | SASL | gateway, ingest, processor | `<user>` / `<secret>` |
| KAFKA_CA_CERT | Kafka CA | gateway, ingest, processor | `<base64-ca>` |
| KAFKA_TOPIC_RAW | Raw topic | gateway, ingest, processor | `telemetry.raw.v1` |
| KAFKA_TOPIC_DLQ | Dead-letter topic | processor | `telemetry.dlq.v1` |
| KAFKA_CONSUMER_GROUP | Processor group | processor | `t7-processor` |
| JWT_PRIVATE_KEYS | ES256 private keys by kid (JSON) | api | `{"k1":"<pem>"}` |
| JWT_PUBLIC_KEYS | ES256 public keys by kid | api | `{"k1":"<pem>"}` |
| JWT_ACTIVE_KID | Signing key id | api | `k1` |
| JWT_ISSUER / JWT_AUDIENCE | Token claims | api | `https://api.example.invalid` / `t7-web` |
| ACCESS_TOKEN_TTL_SECONDS | 900 (ADR-013) | api | `900` |
| REFRESH_IDLE_TTL_SECONDS | 43200 | api | `43200` |
| REFRESH_ABSOLUTE_TTL_SECONDS | 604800 | api | `604800` |
| SUPPORT_GRANT_MAX_MINUTES | 480 (ADR-014) | api | `480` |
| MFA_ENC_KEY | AES-256-GCM key for TOTP secrets | api | `<32-byte-base64>` |
| INVITATION_TTL_HOURS | 72 | api | `72` |
| PASSWORD_RESET_TTL_MINUTES | 30 | api | `30` |
| RATE_LIMIT_AUTH_PER_MIN | 5 | api | `5` |
| RATE_LIMIT_API_PER_MIN | 300 | api | `300` |
| CORS_ORIGINS | Allowed web origins | api | `https://app.example.invalid` |
| WEB_BASE_URL | Links in emails | api, worker | `https://app.example.invalid` |
| SPACES_ENDPOINT | Spaces BLR1 endpoint | api, worker | `https://blr1.digitaloceanspaces.com` |
| SPACES_KEY / SPACES_SECRET | Access keys | api, worker | `<key>` / `<secret>` |
| SPACES_BUCKET_EVIDENCE / SPACES_BUCKET_EXPORTS / SPACES_BUCKET_ARCHIVE | Private buckets | api, worker | `t7-dev-evidence` … |
| SIGNED_URL_TTL_SECONDS | 300 | api | `300` |
| EVIDENCE_MAX_BYTES | 10 MB | api | `10485760` |
| OFFLINE_THRESHOLD_SECONDS | BR-010 (D-05) | worker, api | `120` |
| OFFLINE_SWEEP_INTERVAL_SECONDS | Sweep cadence | worker | `15` |
| SUPPORTED_PROTOCOLS | Adapter keys (Q-8.1) | api, gateway, ingest | `<proto-a>,<vendor-x>` |
| GATEWAY_PORTS | Listener port per protocol | gateway | `{"<proto-a>":5001}` |
| GATEWAY_MAX_MSG_PER_SEC | 10 per device | gateway | `10` |
| VENDOR_<KEY>_WEBHOOK_SECRET | HMAC secret per vendor (Q-8.1) | ingest | `<secret>` |
| VENDOR_<KEY>_API_BASE / VENDOR_<KEY>_API_KEY / VENDOR_<KEY>_POLL_SECONDS | Poller per vendor | ingest | `https://vendor.example.invalid` / `<secret>` / `30` |
| EMAIL_PROVIDER | Adapter key (Q-14) | worker, api | `<provider>` |
| EMAIL_API_KEY | Provider credential | worker | `<secret>` |
| EMAIL_FROM | Sender address | worker | `no-reply@example.invalid` |
| MAP_PROVIDER / MAP_API_KEY | Web map adapter (Q-14), referrer-restricted key | web (build-time) | `<provider>` / `<browser-key>` |
| DOCUMENT_TYPES | Allowed document types (Q-8.4) | api | `<type-a>,<type-b>` |
| DOCUMENT_REMINDER_LEAD_DAYS | Lead time (Q-8.4) | worker | `<n>` |
| GST_RATE_PERCENT | GST rate (Q-9.2; unset → statement blocked) | worker, api | `<rate>` |
| SNAPSHOT_CRON_IST | 23:59 IST (Q-16) | worker | `59 23 * * *` |
| STATEMENT_CRON_IST | 02:00 IST on the 1st | worker | `0 2 1 * *` |
| REMINDER_CRON_IST | 08:00 IST | worker | `0 8 * * *` |
| TELEMETRY_HOT_DAYS / TELEMETRY_TOTAL_DAYS | 30 / 180 (REQ-NFR-022) | worker | `30` / `180` |
| EXPORT_RETENTION_DAYS | 7 | worker | `7` |
| LOG_LEVEL | Logging | all | `info` |
| METRICS_PORT | Prometheus scrape (ADR-011) | all back-end apps | `9464` |

Secrets are delivered as described in HLD §6.4. Values marked with a Q are not set until the answer is recorded.

---

## 11. Traceability (REQ → operations / entities)

| REQ | Operations | Entities | AC |
|---|---|---|---|
| REQ-FR-001, -002 | all (guards, §7) | ENT-003, -006, -007 | AC-001, AC-002 |
| REQ-FR-003 | listTrips, getTrip, listExpenses, getExpense (driver filter) | ENT-015, -026, -028 | AC-003 |
| REQ-FR-004 | createSupportGrant, endSupportGrant | ENT-011, -012 | AC-004 |
| REQ-FR-005 | all writes | stamp columns | AC-005 |
| REQ-FR-006 | all `list*` | — | AC-006 |
| REQ-FR-007 | all writes (DTO + filter) | — | AC-007 |
| REQ-FR-008 | all updates (`version`), §4.9 | `version` | AC-008 |
| REQ-FR-009 | §2.8 | ENT-013 | AC-009 |
| REQ-FR-010 | web `useUnsavedChangesGuard` | — | AC-010 |
| REQ-FR-083 | login … acceptInvitation | ENT-001, -009 | AC-011 |
| REQ-FR-011 | createTenant, listTenants, getTenant | ENT-004 | AC-012 |
| REQ-FR-012, -013 | inviteUser, updateUserAccess, listMembers, getMember | ENT-006 to -008 | AC-013, AC-014 |
| REQ-FR-014 | list/create/update/deleteDepot | ENT-005 | AC-015 |
| REQ-FR-015, -016 | deactivateUser, refreshSession, guard | ENT-006, -009 | AC-016, AC-017 |
| REQ-FR-017, -018 | createVehicle, updateVehicle | ENT-014 | AC-018, AC-019 |
| REQ-FR-019, -020 | create/get/updateDriver | ENT-015 | AC-020, AC-021 |
| REQ-FR-021 | document operations | ENT-016 | AC-022 |
| REQ-FR-022 | updateVehicle | ENT-014 | AC-023 |
| REQ-FR-023 | block/unblockVehicle | ENT-014, -043 | AC-024 |
| REQ-FR-024 | registerDevice, listProtocols | ENT-017 | AC-025 |
| REQ-FR-025, -026 | bindDevice, listTenantVehiclesForBinding | ENT-018 | AC-026, AC-027 |
| REQ-FR-027 | getDevice, getVehicle | ENT-017 | AC-028 |
| REQ-FR-028 | unbindDevice | ENT-018 | AC-029 |
| REQ-FR-029 | processor quarantine | ENT-021 | AC-030 |
| REQ-FR-030 | gateway, ingestVendorEvents | ENT-019 | AC-031 |
| REQ-FR-031 to -034 | processor pipeline | ENT-018 to -020 | AC-032 to AC-035 |
| REQ-FR-035 to -038 | listLiveVehicles, WebSocket, offline sweep | ENT-020 | AC-036 to AC-039 |
| REQ-FR-040 | geofence operations | ENT-022 | AC-040 |
| REQ-FR-041 | alert-rule operations | ENT-023 | AC-041 |
| REQ-FR-042, -043 | RuleEvaluator, notify-alert, listNotifications | ENT-024, -025, -013 | AC-042, AC-043 |
| REQ-FR-044, -045 | acknowledgeAlert, resolveAlert | ENT-025, -012 | AC-044, AC-045 |
| REQ-FR-046 to -049 | createTrip, dispatchTrip | ENT-026, -042 | AC-046 to AC-049 |
| REQ-FR-050, -051 | startTrip, addTripStop, updateTripStop, listTripStops | ENT-026, -027 | AC-050, AC-051 |
| REQ-FR-052 | completeTrip | ENT-026, -030 | AC-052 |
| REQ-FR-053 to -055 | cancelTrip, state guard | ENT-026 | AC-053 to AC-055 |
| REQ-FR-056 to -058 | createUploadUrl, createExpense | ENT-028 to -030 | AC-056 to AC-058 |
| REQ-FR-059 to -061 | approve/reject/reverse/resubmitExpense | ENT-028, -012 | AC-059 to AC-061 |
| REQ-FR-062 | reconcileTrip | ENT-041 | AC-062 |
| REQ-FR-063 | getVehicleMileage | ENT-028, -030 | AC-063 |
| REQ-FR-064, -065 | service-schedule operations, due check | ENT-031, -030 | AC-064, AC-065 |
| REQ-FR-066, -067 | createServiceLog | ENT-032, -031 | AC-066, AC-067 |
| REQ-FR-068 | RemindersJob, listNotifications | ENT-013, -016, -031 | AC-068 |
| REQ-FR-069, -071 | getFleetDashboard | read models | AC-069, AC-071 |
| REQ-FR-070, -072, -073 | report-export operations (trip, cost, downtime) | ENT-040, -029, -043, -032 | AC-070, AC-072, AC-073 |
| REQ-FR-075 | createTenant, assignSubscription, listPlans | ENT-033 to -035 | AC-074 |
| REQ-FR-076 | getMySubscription, createSubscriptionChangeRequest, listSubscriptionChangeRequests, closeSubscriptionChangeRequest | ENT-034, -036 | AC-075 |
| REQ-FR-077 | createVehicle, activateVehicle | ENT-014, -034 | AC-076 |
| REQ-FR-078 | BillableSnapshotJob, listBillableSnapshots | ENT-037 | AC-077 |
| REQ-FR-079 | generateStatement, list/getStatement | ENT-038 | AC-078 |
| REQ-FR-080 | assignSubscription (no deletion path) | ENT-034 | AC-079 |
| REQ-FR-081 | support-case operations incl. closeSupportCase | ENT-039 | AC-080 |
| REQ-FR-082 | no plan gating | ENT-033 | AC-081 |
| REQ-NFR-001, -002 | §2.3, §2.4 | RLS | AC-082, AC-083 |
| REQ-NFR-003 | MFA operations | ENT-001, -002 | AC-084 |
| REQ-NFR-004 to -006 | TLS (HLD), Spaces signed URLs | ENT-029 | AC-085 to AC-087 |
| REQ-NFR-007 to -009 | §2.7, error filter, §2.6 | — | AC-088 to AC-090 |
| REQ-NFR-011 | §2.5 | ENT-012 | AC-092 |
| REQ-NFR-016, -017 | §5.4 (Kafka, partitions, batches) | ENT-019 | AC-093, AC-035 |
| REQ-NFR-020 to -022 | §2.1, §4.10 | — | AC-095 to AC-097 |
| REQ-NFR-030 | §5.4 metrics, §2.8 | — | AC-103 |
| REQ-NFR-031 | web `DataList` | — | AC-104 |

REQ-NFR-010, -012 to -015, -018, -019, -023 to -029 are covered by the HLD (operations, hosting, test and SEC/OPS activities) and need no API or entity. REQ-FR-039 and REQ-FR-074 are not in the baseline.

---

## 12. Platform-context database access (RLS bypass list)

| Caller | Tables | Why |
|---|---|---|
| API `PlatformTenantsService`, `SubscriptionsService`, `BillingService`, `SupportCasesService` | tenant, subscription*, billable_snapshot (read), billing_statement, support_case, tenant_membership (first admin), invitation | REQ-FR-011, -075 to -081 |
| API `DevicesService` | device, device_binding, vehicle (id, registration, depot, status only), vehicle_live_state (create/reset) | REQ-FR-024 to -028 |
| Processor quarantine | quarantined_event | REQ-FR-029 |
| Processor binding resolve | device, device_binding (read) | REQ-FR-031 |
| Worker snapshot / statement / offline sweep / reminders / archive | vehicle (count), billable_snapshot, billing_statement, vehicle_live_state, position_event partitions | REQ-FR-037, -068, -078, -079; REQ-NFR-022 |

Every other tenant table access sets `app.tenant_id`. SEC reviews this list (OI-11).

---

## 13. Architecture decision records (new in this LLD)

| ADR | Title | Status |
|---|---|---|
| ADR-012 | Global user account + tenant memberships; driver linked at invitation | Proposed |
| ADR-013 | Token lifetimes, rotation and rate limits | Proposed |
| ADR-014 | Read-only, time-boxed platform support grants | Proposed |
| ADR-015 | Single expense entity for fuel and expenses | Proposed |
| ADR-016 | Vendor-API sources modelled as devices with vendor protocol keys | Proposed |
| ADR-017 | Odometer reading ledger with validity rule | Proposed |

**ADR-012 — Account + membership.** *Context:* email is unique per tenant (BR-002) and sign-in has no tenant field (REQ-FR-083). *Options:* globally unique email (one tenant per person, stricter than BR-002); account + memberships. *Decision:* account + memberships, with context selection after the password step. MFA is required when the chosen context is an admin one. The driver record links to a `driver` membership at invitation. *Consequences:* one password per person across tenants; deactivation is per tenant; one extra sign-in step for multi-tenant users.

**ADR-013 — Tokens and limits.** *Decision:* access 15 min ES256; refresh rotating, 12 h idle, 7 days absolute, reuse detection; Valkey revocation list; limits per §2.7. *Consequences:* drivers sign in at least weekly; revocation applies on the next request (REQ-FR-016).

**ADR-014 — Support grants.** *Decision:* read-only, ≤ 8 h, every request audited, `READ ONLY` transactions. *Consequences:* support cannot fix tenant data for them. A change needs the tenant's own admin, or a CR to add write support.

**ADR-015 — One expense entity.** *Context:* REQ-FR-056/057 treat fuel as an expense with litres and odometer, and the approval flow (BR-008) is the same. *Decision:* `expense` with category `fuel`. *Consequences:* one approval flow, one report source; fuel-only fields are checked by category.

**ADR-016 — Vendor sources as devices.** *Context:* REQ-FR-030 needs both sources; REQ-FR-031 attribution and REQ-FR-029 quarantine must apply to both. *Decision:* a vendor vehicle is a `device` (`protocol` = vendor key, `device_uid` = vendor device id), bound by the installer. *Consequences:* one pipeline from Kafka onwards; the installer registers vendor-reported vehicles too.

**ADR-017 — Odometer ledger.** *Context:* REQ-FR-052, -063 and -065 all need "valid odometer", and readings come from several places. *Decision:* one ledger table with an `is_valid` rule (non-decreasing in time). *Consequences:* one place for due calculation and mileage; a reversed fuel entry invalidates its reading.

The ADRs are written as separate files in `docs/roles/sa/architecture/adr/` when this LLD is approved. The BA links them in `DECISIONS_LOG.md`.

---

## 14. Open items, assumptions and risks

### 14.1 Open questions (not designed beyond the agreed part)

| ID | Item | Affects | Owner | Ref |
|---|---|---|---|---|
| Q-6.1 | Evidence mandatory | REQ-FR-056 | BA → CLIENT | existing |
| Q-6.3 | Alert rule types beyond geofence enter/exit | REQ-FR-041 | BA → CLIENT | existing |
| Q-7.1 | Capabilities per subscription status | REQ-FR-080 | BA → CLIENT | existing |
| Q-7.2 | Who raises support cases | REQ-FR-081 | BA → CLIENT | existing |
| Q-7.3 | Effect of blocking a vehicle | REQ-FR-023, -047 | BA → CLIENT | existing |
| Q-7.4 | Who starts trips and records stops | REQ-FR-050, -051 | BA → CLIENT | existing |
| Q-8.1 | Device protocols and vendor APIs (adapters, `SUPPORTED_PROTOCOLS`) | REQ-FR-024, -030 | CLIENT via BA | existing |
| Q-8.4 | Document types and reminder lead time | REQ-FR-021, -068 | CLIENT via BA | existing |
| Q-9.2 | GST rate and statement fields | REQ-FR-079 | CLIENT finance via BA | existing |
| Q-14 | Map and email providers (adapters, residency check of email) | REQ-FR-035, -043, -068; REQ-NFR-025 | CLIENT via BA | existing |
| A-002 | Full list of identifiers to mask | REQ-NFR-009 | CLIENT via BA | existing |

**Answered by the BA and applied in v0.2** (Requirement Register v0.4 does not yet record these answers; the BA/RA carry them into the register and scope):

| Q | Answer applied | Where |
|---|---|---|
| Q-29.1 | Downtime = blocked periods + in-service periods (due point → completion) | ENT-043, ENT-031 `became_due_at`, ENT-032 `due_at`, §5.9, D-11 |
| Q-29.2 | Enabled (active) = billable; no separate flag | ENT-014, §5.2 |
| Q-29.3 | No drafts in the MVP | ENT-026, ENT-028 |
| Q-29.4 | Service reminders → maintenance managers in scope, document reminders → fleet managers in scope; expense types fuel, toll, parking, repair, food, other; cost report = approved fuel/expenses + service costs as separate totals; support cases and change requests `open → closed` by the platform admin | ENT-028, -036, -039; §5.8, §5.9, §5.10; ops 112–113 |
| Q-30.1 | Planned end added; overlap on `[planned_start, planned_end)` | ENT-026, §5.6, D-12 |
| Q-30.2 | Stop = place, arrived at, optional departed at, optional note, position from live state | ENT-027, ops 80, 80a |
| Q-31 | Recurring interval; next due = completion + interval | ENT-031, §5.8 |

### 14.2 Items for confirmation at LLD approval (SA proposals; no query raised)

| ID | Item |
|---|---|
| OI-01 | Operations trace to journeys J1–J8. Re-check them against FLOW-### once `application-flow.md` exists |
| OI-02 | `openapi.yaml`, `api-specification.md` and `database-design.md` to be generated from this LLD and linted (`npx @redocly/cli lint`) in a later SA session. **No lint has been run yet.** |
| OI-03 | Geofence radius limits 50 m – 100 km; polygon ≤ 500 vertices |
| OI-04 | Evidence file types (JPEG, PNG, PDF) and the 10 MB limit |
| OI-05 | Trip number format `TRP-<YYYY>-<6 digits>` |
| OI-06 | Vehicle capacity unit (tonnes, seats …) is not stated; stored as a number |
| OI-07 | Drivers have no depot in the inputs, so they are visible tenant-wide to roles that read drivers |
| OI-08 | Masking: licence number masked except for the fleet manager, until A-002 is answered |
| OI-09 | Duplicate keys for depot, driver licence, geofence and rule names (§4.9) |
| OI-10 | Dashboard content (§5.9) |
| OI-11 | SEC review of the RLS bypass list (§12) and of ADR-013 / ADR-014 |
| OI-12 | Kafka partition count (24) and processor batching, to be confirmed by the UAT load test (R-3) |

### 14.3 Risks carried from the HLD

| ID | Risk | Status in this LLD |
|---|---|---|
| R-1 | Legacy device protocols without TLS | Unchanged; depends on Q-8.1 |
| R-3 | Telemetry volume vs database capacity | Partition + batch design in §4.3/§5.4; load test before pilot |
| R-5 | No managed secrets store | Secret list in §10 for OPS/SEC |
| R-6 | App Platform WebSocket limits and VPC egress not yet verified by OPS | **Still open.** The WebSocket design (§5.0) assumes App Platform supports long-lived WebSocket connections at the pilot scale. For PM to chase with OPS |

---

## 15. Sign-offs

Approvals are recorded in the portal, not in this file.

| Role | Name | Decision | Date | APPROVALS_LOG ref |
|---|---|---|---|---|
| PM (schedule/scope alignment) | | | | |
| CLIENT | | | | |

## 16. Revision history

| Version | Date | Author | Change | Reason |
|---|---|---|---|---|
| v0.1 | 2026-12-12 | SA | First draft from Register v0.4, Understanding v0.2, HLD v0.2, Scope v0.2, Proposal v0.1; SA decisions D-01 to D-10; Q-29, Q-30, Q-31 raised | — |
| v0.2 | 2026-12-12 | SA | BA answers applied: downtime report and ENT-043; billable = active; no drafts; reminder recipients, expense types, cost report, close lifecycles (+2 operations); trip planned end and overlap rule (D-11, D-12); stop fields (+1 operation); recurring service intervals | Q-29, Q-30, Q-31 |
