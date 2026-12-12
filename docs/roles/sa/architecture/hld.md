# High Level Design (HLD)

| Field | Value |
|---|---|
| Project | Transport Telematics & Fleet Management (T7) |
| Version | v0.2 |
| Status | Approved — v2, 2026-12-12 (onboarding app) |
| Author (role) | SA |
| Reviewers (roles) | SEC (security architecture), OPS (deployment topology) |
| Approval ref | — (recorded by the portal) |
| Change reason | v0.2: BA answers to Q-14 (client names map and email providers; names awaited) and Q-16 (snapshot 23:59 IST; backup/drill proposal accepted; telemetry deleted at 180 days total) applied |
| Inputs | Requirement Register v0.4 (`docs/roles/ra/requirements/requirement-register.md`, approved in the portal); Understanding Document v0.2 (`docs/roles/ba/understanding/understanding-document.md`, approved in the portal) |

> Owner: SA · Skill: `hld-generation` · Gate: G3 · Save as `docs/roles/sa/architecture/hld.md`

**Scope of this design.** MVP (phase P0), modules M01–M10, exactly as in the Requirement Register v0.4. P1/P2 modules (M11–M15), a native driver app, SMS/WhatsApp/push, multilingual UI and annual billing are out of scope (register §8) and nothing here is built for them. The HLD stays at architecture level: field lists, endpoint schemas and detailed sequences belong in the LLD (Stage 6).

**SA decisions taken in this session** (recorded as ADRs in §8): hosting on DigitalOcean BLR1 (Bangalore), PostgreSQL + PostGIS as the project database, DigitalOcean Managed Kafka as the telemetry bus, App Platform for HTTP services and workers with Droplets for the device TCP gateway, map and email providers behind adapters — the client will name both providers (Q-14, BA answer); the names are awaited.

**Pending items that shape parts of this design** are marked *(open — Q-n)* and listed in §9.

---

## 1. Context

### 1.1 System context

```mermaid
architecture-beta
    group users(internet)[Users]
    service console(internet)[Console users] in users
    service drivers(internet)[Drivers on mobile browser] in users
    service platformstaff(internet)[Platform admin and Installer] in users

    group t7(cloud)[T7 Fleet Platform DigitalOcean BLR1]
    service platform(server)[T7 Fleet Platform] in t7

    group ext(cloud)[External systems]
    service devices(internet)[GPS devices direct protocols] in ext
    service vendors(internet)[GPS vendor APIs] in ext
    service maps(internet)[Map tile provider TBC Q14] in ext
    service email(internet)[Email provider TBC Q14] in ext

    console:R --> L:platform
    drivers:R --> L:platform
    platformstaff:B --> T:platform
    devices:L --> R:platform
    vendors:L --> R:platform
    platform:B --> T:maps
    platform:B --> T:email
```

| Actor / external system | Interaction with T7 | Source |
|---|---|---|
| Platform admin (client staff) | Tenants, plans, billing statements, support cases, time-limited audited support access | REQ-FR-004, -011, -075, -079, -081 |
| Installer (platform/vendor role) | Registers devices, binds/unbinds them to tenant vehicles, verifies heartbeat | REQ-FR-024 to -028; Q-4.2 |
| Tenant admin, Fleet manager, Dispatcher, Accounts, Maintenance manager | Web console within role and depot scope | BR-001; REQ-FR-001, -002 |
| Driver | Responsive mobile-web workflow, own assigned work only | REQ-FR-003; REQ-NFR-027 |
| GPS devices (direct) | Push position/heartbeat packets over device protocols *(named list open — Q-8.1)* | REQ-FR-030; REQ-NFR-004, -017 |
| GPS vendor APIs | Webhook events or polled APIs *(named list open — Q-8.1)* | REQ-FR-030 |
| Map tile provider | Base map for live map and geofence drawing; browser loads tiles *(client names provider — Q-14; name awaited)* | REQ-FR-035, -036, -040 |
| Email provider | Sends alert and reminder emails *(client names provider — Q-14; name awaited)* | REQ-FR-043, -068; Q-2.2 |

No other external system is in scope. There is no SMS, push, payment gateway, tax-filing, ERP or FASTag integration in the MVP (register §8).

### 1.2 Containers

```mermaid
architecture-beta
    group app(cloud)[App Platform BLR1]
    service web(internet)[Web app React console and driver routes] in app
    service api(server)[API NestJS modular monolith] in app
    service ingesthttp(server)[Ingest HTTP vendor webhooks and pollers] in app
    service processor(server)[Stream processor worker] in app
    service worker(server)[Background worker jobs and notifications] in app

    group drop(cloud)[Droplets BLR1]
    service gateway(server)[Device TCP gateway] in drop

    group data(cloud)[Managed data BLR1]
    service pg(database)[PostgreSQL with PostGIS] in data
    service kafka(server)[Managed Kafka] in data
    service valkey(database)[Valkey cache queues pubsub] in data
    service spaces(disk)[Spaces object storage] in data

    web:R --> L:api
    api:R --> L:pg
    api:B --> T:valkey
    api:B --> T:spaces
    gateway:R --> L:kafka
    ingesthttp:R --> L:kafka
    kafka:R --> L:processor
    processor:B --> T:pg
    processor:R --> L:valkey
    worker:L --> R:valkey
    worker:B --> T:pg
    worker:R --> L:spaces
```

| Container | Responsibility | Tech | Runs on |
|---|---|---|---|
| Web app | Web console for all tenant and platform roles; responsive driver workflow (same app, driver routes and layout) | React + TypeScript (`react-coding-standards`); map component behind a map adapter (ADR-010) | App Platform service (served from BLR1) |
| API | All business modules M01–M10, authentication, authorization, REST API, WebSocket gateway for live map and in-app notifications | NestJS + TypeScript (`nestjs-coding-standards`), TypeORM | App Platform service, ≥ 2 instances |
| Device TCP gateway | Terminates device connections, protocol adapters decode packets, basic validation, publishes raw events to Kafka, acknowledges devices | Node.js/TypeScript service, adapter per protocol *(open — Q-8.1)* | Droplets (≥ 2) behind a DO TCP Load Balancer |
| Ingest HTTP | Receives vendor-API webhooks and runs vendor pollers; normalises to the same raw-event shape; publishes to Kafka | NestJS app (separate deployable, same repo) | App Platform service |
| Stream processor | Consumes raw events: device→binding→tenant resolution, validation, deduplication, history write, latest-state update, vehicle state, geofence/rule evaluation, alert raise, live push | NestJS standalone app (Kafka consumer group) | App Platform worker, ≥ 2 instances |
| Background worker | Notifications (in-app + email), reminders (service due, document expiry), offline detection sweep, daily billable snapshot, monthly statements, report exports, telemetry archival | NestJS standalone app; BullMQ queues on Valkey with repeatable jobs | App Platform worker |
| PostgreSQL + PostGIS | System of record for all business data; telemetry history in time-partitioned tables (pg_partman); geofence geometry | DO Managed PostgreSQL (primary + standby) | Managed, BLR1 |
| Managed Kafka | Durable buffer between ingestion and processing; replay; burst absorption | DO Managed Kafka (3 nodes) | Managed, BLR1 |
| Valkey | Cache (bindings, geofences, sessions denylist), WebSocket pub/sub fan-out, job queues, rate-limit counters | DO Managed Valkey | Managed, BLR1 |
| Spaces | Expense evidence, report exports, telemetry archive files — private buckets, signed URLs | DO Spaces (Standard) | BLR1 |

Driver workflow is a responsive web app, not a native app: REQ-NFR-027 and register §8 ("native app later if required"). The KMP mobile stack is therefore not used in the MVP (ADR-009).

---

## 2. Modules

The API is a **modular monolith** (ADR-005): one NestJS deployable, one Nest module per business module, no cross-module database access except through the owning module's service. Telemetry-heavy work runs in the separate gateway, ingest and processor deployables, which share the domain library for bindings and vehicle state.

| Module | Responsibility | Scope items / REQ | Apps involved |
|---|---|---|---|
| Core: identity & access | Sign-in (email + password), TOTP MFA for platform and tenant admins, sessions and revocation, tenant context, RBAC + depot scope, driver own-work filter, platform support-access grants, audit trail, actor/timestamp stamping, list query conventions (search, filter, sort, paginate), validation and error contract, optimistic concurrency (version) and duplicate conflicts, unavailable-integration handling | REQ-FR-001 to -010, -083; REQ-NFR-001 to -003, -007 to -009, -011; BR-001, BR-018 | Web, API |
| M01 Tenant & access | Tenant onboarding; user invite (name, email); role and depot-scope assignment (subset of assigner's); depots; deactivation with session revocation | REQ-FR-011 to -016; BR-002, BR-003 | Web, API |
| M02 Vehicle & driver masters | Vehicles (registration upper-case, unique per tenant), drivers (licence + expiry, expired flag), documents with expiry *(types open — Q-8.4)*, driver/depot assignment, block/unblock *(effect open — Q-7.3)* | REQ-FR-017 to -023; BR-003, BR-004 | Web, API, Worker (expiry flag) |
| M03 Device onboarding | Device registry (globally unique UID, supported protocol), status pending → active → retired, binding with installed time, one active binding per device and per vehicle, heartbeat verification, unbind; quarantine of unknown-device data | REQ-FR-024 to -029; BR-005 | Web, API, Gateway, Ingest HTTP, Processor |
| M04 Live tracking | Ingestion from devices and vendor APIs; binding-at-event-time attribution; coordinate validation; dedup; late events kept in history without regressing latest state; store-and-forward acceptance; vehicle state (BR-010) and staleness; live map with depot filter; route history *(open — Q-6.4)* | REQ-FR-030 to -038 (-039 open); REQ-NFR-014 to -017 | Gateway, Ingest HTTP, Processor, API (WebSocket), Web |
| M05 Geofences & alerts | Geofences (polygon/circle, PostGIS), alert rules with threshold and cooldown *(rule types open — Q-6.3)*, transition detection, alert lifecycle open → acknowledged → resolved, single notification per transition (cooldown + dedup) to depot dispatchers covering the vehicle (Q-11.1), audited acknowledgement | REQ-FR-040 to -045; BR-009 | Web, API, Processor, Worker |
| M06 Trip & dispatch | Trip planning with unique trip number, active vehicle/driver check, overlap rejection at plan and dispatch, dispatch, driver status updates *(transitions open — Q-7.4)*, stops, completion with end time and end odometer ≥ start, cancel with reason, fleet-manager-only cancel after dispatch, no reopen | REQ-FR-046 to -055; BR-006, BR-007 | Web (console + driver routes), API |
| M07 Fuel & expenses | Fuel and expense entry by driver and accounts, evidence upload *(mandatory? open — Q-6.1)*, positive amount/litres, approve/reject with reason, lock + audited reversal, resubmit, reconcile by trip, mileage (BR-012) | REQ-FR-056 to -063; BR-008, BR-011, BR-012 | Web, API, Spaces |
| M08 Maintenance & documents | Service schedules by date and/or km (first reached, BR-013) from latest valid odometer, service/repair log with cost, due-rule reset, reminders in-app + email for due services and expiring documents *(types and lead time open — Q-8.4)* | REQ-FR-064 to -068; BR-013 | Web, API, Worker |
| M09 Reports & dashboard | Fleet-status dashboard; trip, cost and downtime exports (CSV/XLSX) generated asynchronously; date-range and depot filters; role/depot-scoped exports; totals from approved entries only; profitability *(open — Q-6.2)* | REQ-FR-069 to -073 (-074 open); BR-009 (register), BR-014 | Web, API, Worker, Spaces |
| M10 Subscription & support | Plan assignment, tenant view and change request, subscribed-vehicle limit enforced at vehicle enable, daily billable snapshot at 23:59 IST (Q-16, BA answer), monthly statement with daily pro-rata + GST *(rate and fields open — Q-9.2)*, no silent deletion *(status behaviour open — Q-7.1)*, support cases *(raiser open — Q-7.2)*, all P0 modules in all plans | REQ-FR-075 to -082; BR-015 to BR-017 | Web, API, Worker |

**Coverage check:** every REQ-FR-001 to REQ-FR-083 is mapped above. REQ-FR-039 and REQ-FR-074 are open (Q-6.4, Q-6.2) and are designed for only as noted in §4.

---

## 3. Integrations

| System | Purpose | Protocol / auth | REQ | Owner of credentials |
|---|---|---|---|---|
| GPS devices (direct) | Position, ignition, speed, heartbeat and buffered (store-and-forward) packets | TCP (and UDP only if a named protocol needs it) to the Device TCP gateway via DO Load Balancer; TLS where the protocol supports it, otherwise device-identity checks in the protocol adapter plus private APN/VPN per REQ-NFR-004. Device identity = registered `device_uid`; unknown devices are quarantined. *Named protocols open — Q-8.1* | REQ-FR-024, -029 to -034; REQ-NFR-004, -017 | Device/SIM credentials: client hardware workstream (SRC-001 §3) — confirm under Q-8.1 |
| GPS vendor APIs | Positions from vendor platforms | HTTPS. Webhooks: per-vendor shared secret / HMAC signature verified by Ingest HTTP; Polling: vendor API key/OAuth client held as a secret. *Named vendors open — Q-8.1* | REQ-FR-030 to -034 | Vendor API accounts: client (or tenant) — confirm under Q-8.1; stored by OPS as platform secrets |
| Map tile provider | Base map and tiles for live map and geofence drawing | HTTPS from the browser; provider API key restricted by referrer/domain. Only map tiles are fetched; no customer data is sent to the provider. *Client names the provider and holds the licence (Q-14); name awaited* | REQ-FR-035, -036, -040 | Client (licence holder, per Q-14) |
| Email provider | Alert and reminder emails | HTTPS API or SMTP over TLS from the Background worker; API key as secret; SPF/DKIM/DMARC on the sender domain. *Client names the provider (Q-14); name and its data-processing location awaited* | REQ-FR-043, -068 | Client (provider account and sender domain, per Q-14) + OPS (stores the API key) |

Every integration is wrapped in an adapter with timeouts, bounded retries with backoff and a circuit breaker. When it is unavailable the system retries or shows the data as unavailable; it never fabricates data (REQ-FR-009). Positions with no bound device are stored in quarantine, attributed to no tenant (REQ-FR-029).

---

## 4. Data flow

### 4.1 Telemetry ingestion to live map (M03, M04)

```mermaid
sequenceDiagram
    autonumber
    participant D as GPS device or vendor API
    participant G as Gateway or Ingest HTTP
    participant K as Kafka raw topic
    participant P as Stream processor
    participant DB as PostgreSQL
    participant V as Valkey pubsub
    participant A as API WebSocket
    participant W as Dispatcher browser
    D->>G: Position packet or webhook
    G->>G: Decode via protocol adapter, check coordinate ranges
    G->>K: Publish raw event keyed by device_uid
    G-->>D: Protocol ack after Kafka write
    K->>P: Consume in device order
    P->>P: Resolve binding valid at event time (cache, fallback DB)
    alt Unknown or unbound device
        P->>DB: Write to quarantine, no tenant
    else Bound device
        P->>DB: Insert history, deduplicate on device and event id
        P->>DB: Update latest state only if event time is newer
        P->>V: Publish tenant and depot scoped update
        V->>A: Fan-out
        A->>W: Push vehicle position, state, last update
    end
```

- **Ordering and dedup:** Kafka partitions by `device_uid`, so one device's events are processed in order. Duplicates are discarded by a unique key on device + event id (REQ-FR-033).
- **Late events:** always written to history. The latest-state row is updated only when the event time is newer than the stored one, so a late event never regresses state (REQ-FR-034, REQ-NFR-017).
- **Attribution:** tenant and vehicle come from the binding valid at event time, never from the payload (REQ-FR-031, REQ-NFR-002).
- **Vehicle state:** moving/idle/stopped/unknown is derived on each event. Offline (no heartbeat within the configurable threshold, initially 120 s) is set by a Background-worker sweep and the location is labelled stale (BR-010, REQ-FR-037, -038).
- **Live push:** WebSocket subscriptions are filtered server-side by tenant and depot scope (REQ-FR-036, REQ-NFR-001).

### 4.2 Geofence/rule alert and notification (M05)

```mermaid
sequenceDiagram
    autonumber
    participant P as Stream processor
    participant DB as PostgreSQL
    participant Q as Valkey job queue
    participant N as Background worker
    participant E as Email provider
    participant A as API
    participant U as Dispatcher
    P->>P: Evaluate cached geofences and rules for vehicle
    P->>DB: Detect transition vs stored rule state
    alt Transition and outside cooldown
        P->>DB: Create alert open, unique per rule transition
        P->>Q: Enqueue notification job with alert id
        Q->>N: Process job once
        N->>DB: Resolve depot dispatchers covering vehicle
        N->>A: In-app notification via pubsub
        N->>E: Send email, retry on failure
        A->>U: Show alert
    else Inside cooldown or duplicate
        P->>P: No new alert, no notification
    end
    U->>A: Acknowledge, then resolve
    A->>DB: Update status, write audit event with actor and time
```

The alert row's unique key per rule transition and the notification job keyed by alert id give at most one notification per transition (REQ-FR-043, BR-009). Rule types beyond geofence enter/exit wait for Q-6.3.

### 4.3 Trip lifecycle (M06) and expense approval (M07)

```mermaid
sequenceDiagram
    autonumber
    participant Dp as Dispatcher
    participant Dr as Driver mobile web
    participant Ac as Accounts
    participant A as API
    participant DB as PostgreSQL
    participant S as Spaces
    Dp->>A: Plan trip
    A->>DB: Check active vehicle and driver, no overlapping trip, in one transaction
    A-->>Dp: Planned with unique trip number
    Dp->>A: Dispatch
    A->>DB: Re-check overlap, set dispatched and actual start
    Dr->>A: Update own trip status and stops
    Dr->>A: Request upload URL for evidence
    A-->>Dr: Signed time-limited upload URL
    Dr->>S: Upload evidence
    Dr->>A: Submit expense with evidence reference
    Ac->>A: Approve or reject with reason
    A->>DB: Lock approved entry, audit event
    Dp->>A: Confirm arrival with end time and end odometer
    A->>DB: Complete trip
    Ac->>A: Reconcile approved expenses by trip
```

Overlap rejection is enforced in the database (an exclusion constraint on vehicle/driver time ranges, detailed in the LLD) as well as in the service, so concurrent requests cannot double-book (REQ-FR-048). Stale updates are rejected by a record version check with a conflict response (REQ-FR-008).

### 4.4 Daily billable snapshot and monthly statement (M10)

```mermaid
sequenceDiagram
    autonumber
    participant J as Background worker scheduler
    participant DB as PostgreSQL
    participant S as Spaces
    participant PA as Platform admin
    J->>DB: Daily at 23:59 IST, count distinct enabled billable vehicles per tenant
    DB-->>J: Store immutable daily snapshot rows
    J->>DB: Month end, compute sum of daily count x unit price / days in month
    J->>DB: Add GST at configured rate Q9.2, store statement
    PA->>DB: View or regenerate statement from stored snapshots
```

Snapshots are immutable and statements are computed only from stored snapshots and the price in effect, so the same inputs always give the same result (REQ-FR-078, -079). The vehicle limit is checked in the same transaction that enables a vehicle (REQ-FR-077).

### 4.5 Reports and exports (M09)

Exports run as Background-worker jobs. The query is scoped to the requesting user's tenant, role and depot scope (REQ-FR-072), and cost totals use only approved entries (REQ-FR-073). The CSV/XLSX file goes to a private Spaces bucket and the user downloads it through a signed, time-limited URL (REQ-NFR-006). The dashboard reads aggregates through the API. A read replica is added only if pilot measurements show report load affects the REQ-NFR-013 target.

### 4.6 Telemetry retention

History lives in daily partitions in PostgreSQL. After 30 days a worker job exports a partition as a compressed file to the private archive bucket in Spaces, verifies it and drops the partition. A Spaces lifecycle rule deletes archive files when the telemetry is 180 days old in total, so days 31–180 are in archive (REQ-NFR-022; Q-16, BA answer; *legal review pending*). Archived telemetry is not queryable online in the MVP: no REQ asks for it.

---

## 5. NFR approach

| REQ-NFR | Approach |
|---|---|
| 001 Tenant isolation | Shared database and schema with `tenant_id` on every tenant-owned table. Service queries always filter by tenant from the request context (object-level authorization per `nestjs-coding-standards`). PostgreSQL row-level security policies keyed on a per-transaction tenant setting are the second line of defence (ADR-008). WebSocket channels and export jobs are tenant-scoped. Automated cross-tenant isolation tests in CI. |
| 002 Tenant from identity | Tenant comes from the verified token (users) or the device binding (telemetry); any tenant id in a request body or query is ignored. |
| 003 MFA for admins | TOTP MFA required for platform admins and tenant admins at sign-in; enrolment on first login (ADR-007). |
| 004 TLS | App Platform managed TLS (HTTPS/WSS) for web, API and webhooks; TLS to managed databases, Kafka and Valkey. Device traffic: TLS where the protocol supports it, otherwise protocol-level device checks plus private APN/VPN *(depends on Q-8.1; risk R-1)*. |
| 005 Encryption at rest | DO Managed PostgreSQL, Kafka, Valkey, Spaces and their backups use platform encryption at rest. Droplet gateway holds no data at rest beyond logs. OPS confirms and evidences platform encryption during review. |
| 006 Private files | Private Spaces buckets; uploads and downloads only through API-issued signed URLs with short expiry; object keys never guessable; access checked against tenant and role before a URL is issued. |
| 007 Rate limiting | API throttling with Valkey-backed counters per user and per IP; stricter limits on sign-in, MFA and password reset; HTTP 429. Gateway: per-device connection and message-rate limits. Limit values set in the LLD. |
| 008 No secrets in errors | Global exception filter returns the BR-018 error shape (code, message, field errors, request id); stack traces only in server logs; secrets never logged. |
| 009 Masking | Response serialisation masks sensitive identifiers unless the caller's role permits; driver licence number is masked by default *(full list open — A-002)*. |
| 010 Scanning and pen test | CI: dependency (SCA) scan, container image scan and SAST on every PR; High/Critical block merge. Third-party penetration test before production release (SEC owns). |
| 011 Audit | Append-only audit table (actor, tenant, action, entity, before/after reference, time, request id) for support access, alert acknowledgement, expense approval/reject/reversal, role/scope changes, sign-in and MFA events. The application role has insert-only rights on it. |
| 012 Availability 99.9% (pilot) | ≥ 2 instances of API, Ingest HTTP and processor; ≥ 2 gateway Droplets behind the load balancer; PostgreSQL primary + standby with automatic failover; Kafka 3 nodes with replication factor 3; zero-downtime rolling deploys. Single region (BLR1) — see R-2. |
| 013 API p95 ≤ 500 ms (pilot) | Indexed, tenant-first queries; mandatory pagination; Valkey cache for reference data; heavy reports offloaded to async exports; measured by API latency metrics. |
| 014 Event-to-dashboard p95 ≤ 10 s (pilot) | Gateway → Kafka → processor → Valkey pub/sub → WebSocket, no polling; end-to-end lag metric from event receive time to push. |
| 015 Freshness ≥ 95% within 60 s (pilot) | Freshness metric computed from latest-state table per online device; dashboard and alert on breach. |
| 016 10,000 vehicles every 30 s, burst 1,000/s | Kafka absorbs bursts; processor scales horizontally by partition count (sized for ≥ 2× burst); batched inserts into daily partitions; latest-state table updated in place (one row per vehicle). Load test at 1,000 events/s sustained in UAT before pilot. |
| 017 Store-and-forward | Late/buffered events accepted with their original event time; history kept; latest state not regressed (§4.1). Kafka retention (7 days) allows replay after a processor outage. |
| 018 RPO 15 min / RTO 4 h (pilot) | Managed PostgreSQL continuous backup with point-in-time restore gives RPO within minutes. RTO: restore to a new cluster and repoint apps via App Platform spec; runbook rehearsed in drills. Kafka replay covers telemetry received but not yet processed. |
| 019 Backups and drills | **Accepted by the client (Q-16, BA answer):** managed PostgreSQL continuous backup with 7-day point-in-time restore and daily backups; Spaces versioning on evidence bucket; quarterly restore drill in UAT with recorded RPO/RTO. |
| 020 UTC stored, IST shown | `timestamptz` in UTC everywhere; the web app formats in IST; scheduled jobs defined in IST. |
| 021 Units | INR (numeric, 2 decimals), km, km/h, litres as canonical units; conversions only at the device adapter boundary. |
| 022 Retention 30/180 | Daily partitions (hot, days 1–30) + archive to Spaces (days 31–180) + lifecycle deletion at 180 days total (§4.6; Q-16). *Legal review pending.* |
| 023 Privacy | Location visible only to roles with tracking permission within depot scope; driver sees only own work; retention enforced automatically; notice, access and deletion obligations to be designed when the client's legal review arrives (dependency, R-4). |
| 024 Compliance (AIS-140) | No certification claimed; the device adapter design does not preclude a later regulated protocol. Validation by client specialists (dependency). |
| 025 India residency | All compute, databases, Kafka, Valkey, Spaces, backups and logs in DO BLR1. Web assets served from App Platform in BLR1 (not the global static-site CDN). Map tiles carry no customer data. Email provider is named by the client (Q-14); its processing location is checked against this NFR when the name arrives (OQ-2). Monitoring stack self-hosted in BLR1 (ADR-011). |
| 026 English only | English UI strings; no i18n framework beyond string externalisation required by `react-coding-standards`. |
| 027 Browsers and mobile | One responsive React app; tested on the latest two versions of Chrome, Edge, Safari, Firefox and on Android/iOS mobile browsers. |
| 028 WCAG 2.1 AA | Accessible component library, keyboard support, contrast, labels; map views have a list alternative for vehicle status; automated a11y checks in CI plus manual audit by QA. |
| 029 Separate environments | dev, UAT and production as separate DO projects, VPCs, App Platform apps and database/Kafka/Valkey clusters (§7). |
| 030 Observability | Metrics: ingestion lag, Kafka consumer lag/queue depth, freshness, API error rate and latency, notification failures, DB connections/CPU/storage, Valkey memory; DO billing alerts for cloud cost. Dashboards and alerts in the self-hosted monitoring stack (ADR-011). |
| 031 Empty/loading/error states | Standard list component pattern in the web app (UX defines visuals). |

---

## 6. Security architecture

### 6.1 Authentication
- **Users:** email + password for every user (REQ-FR-083). Passwords hashed with argon2id; generic error messages; login, MFA and reset rate-limited (ADR-007).
- **MFA:** TOTP for platform admins and tenant admins (REQ-NFR-003), with one-time recovery codes.
- **Tokens:** short-lived JWT access token (signed with an asymmetric key, algorithm pinned, issuer/audience/expiry checked) plus a rotating refresh token tied to a server-side session record. Deactivating a user or revoking a session marks it revoked; refresh fails immediately and access tokens are checked against a Valkey revocation list, so revoked sessions are rejected on the next request (REQ-FR-015, -016).
- **Devices:** identified by registered `device_uid` per protocol; vendor webhooks by HMAC/shared secret; pollers by vendor API credentials.

### 6.2 Authorization
- Deny by default; every route declares required permissions (BR-001 permission matrix becomes the permission catalogue in the LLD).
- **Scopes:** *platform* scope (Platform admin, Installer — not tenant members) and *tenant* scope (tenant roles). Tenant users also carry a depot scope that filters every query and subscription. Assigners can grant only depot scopes within their own (BR-002).
- **Driver:** queries filtered to trips and expenses assigned to the driver (REQ-FR-003).
- **Support access:** a platform admin requests a time-boxed grant for one tenant; the grant is checked on every request, expires automatically and every use is audited (REQ-FR-004).
- **Installer cross-tenant binding:** only device and binding operations, and only listing the target tenant's vehicle identifiers needed to bind; audited.

### 6.3 Data protection
- TLS in transit everywhere (§5, NFR-004); encryption at rest by the managed services (NFR-005).
- Private Spaces buckets with signed, time-limited URLs (NFR-006); evidence file type and size checked on upload request.
- Masking of sensitive identifiers (NFR-009, A-002).
- Row-level security as defence in depth for tenant isolation (ADR-008).
- Databases, Kafka and Valkey accept connections only from the environment's VPC/trusted sources (App Platform VPC egress IPs, gateway Droplets); no public database access.

### 6.4 Secrets
- No secrets in code or images; `.env.example` with placeholders only (Rule 05).
- App Platform: secrets stored as encrypted app-level environment variables. Droplets: secrets delivered by the CI/CD deploy job from the protected GitHub environment into a root-only file; rotated on staff change or suspected exposure. JWT signing keys, vendor credentials, map and email API keys follow the same path. *DigitalOcean has no dedicated secrets manager — R-5 for SEC/OPS review.*

### 6.5 Audit and logging
- Audit events per REQ-NFR-011 (§5) in an append-only table, retained with the business data.
- Structured JSON application logs with request id; never passwords, tokens, OTPs or licence numbers; shipped to the self-hosted log store in BLR1.

---

## 7. Deployment topology

```mermaid
architecture-beta
    group do(cloud)[DigitalOcean BLR1 production project]
    group vpc(cloud)[Production VPC] in do

    service lb(internet)[TCP Load Balancer devices] in vpc
    service gw1(server)[Gateway Droplet 1] in vpc
    service gw2(server)[Gateway Droplet 2] in vpc
    service mon(server)[Monitoring Droplet] in vpc

    group ap(cloud)[App Platform app] in do
    service web(internet)[Web service] in ap
    service api(server)[API service x2] in ap
    service ing(server)[Ingest HTTP service x2] in ap
    service proc(server)[Processor worker x2] in ap
    service bw(server)[Background worker] in ap

    group md(cloud)[Managed services] in vpc
    service pg(database)[PostgreSQL primary and standby] in md
    service kf(server)[Kafka 3 nodes] in md
    service vk(database)[Valkey] in md
    service sp(disk)[Spaces buckets] in do

    service devices(internet)[GPS devices]
    service users(internet)[Users and vendor webhooks]

    devices:R --> L:lb
    lb:R --> L:gw1
    lb:B --> T:gw2
    gw1:R --> L:kf
    users:B --> T:web
    api:B --> T:pg
    ing:R --> L:kf
    kf:B --> T:proc
    proc:R --> L:vk
    bw:B --> T:sp
```

| Aspect | Design |
|---|---|
| Region | DigitalOcean **BLR1** only, for every environment (REQ-NFR-025, ADR-001) |
| Environments | **dev**, **UAT**, **production** — separate DO projects, VPCs, App Platform apps, PostgreSQL, Kafka and Valkey clusters and Spaces buckets (REQ-NFR-029). dev/UAT use smaller single-node database plans; production uses primary + standby. Load and restore tests run in UAT. |
| Compute | App Platform for Web, API, Ingest HTTP (services) and Processor, Background worker (workers), with VPC egress to managed services. Droplets (≥ 2) for the Device TCP gateway behind a regional TCP Load Balancer, because App Platform accepts HTTP traffic only (ADR-003). |
| Network | Public entry points only: App Platform HTTPS (web, API, WebSocket, webhooks) and the device Load Balancer ports. Managed databases restricted to trusted sources (App Platform VPC egress IPs, gateway Droplets). Droplet firewall: device ports from the Load Balancer only; SSH only through a restricted admin path defined by OPS. |
| Images and registry | Docker images built in CI, pushed to DO Container Registry; App Platform and Droplets pull by immutable tag. |
| CI/CD | GitHub Actions: lint, unit tests and coverage, SCA/SAST/image scan, build on PR; on merge to `develop` deploy to dev; release branches deploy to UAT; tagged releases deploy to production behind the OPS environment reviewers (Rule 05). Database migrations (TypeORM, versioned, `synchronize: false`) run as a pre-deploy job. Gateway Droplets updated by rolling restart one at a time. |
| Backups | §5 REQ-NFR-019, accepted by the client (Q-16); Spaces versioning on evidence; telemetry archive in Spaces; Kafka 7-day retention for replay. |
| Monitoring | DO Monitoring for Droplets and managed services; self-hosted Prometheus, Grafana and Loki on a monitoring Droplet in BLR1 for application metrics, logs and alerts (ADR-011); DO billing alerts for cost. Uptime checks on public endpoints. |
| Scaling | API/Ingest HTTP scale by instance count (App Platform autoscaling on CPU); processor scales up to the Kafka partition count; gateway Droplets added behind the Load Balancer. |

---

## 8. Architecture decisions

ADRs are recorded inline below (this session's output is `hld.md` only). They can be split into `docs/roles/sa/architecture/adr/ADR-###-*.md` when this HLD is approved, and linked from `DECISIONS_LOG.md` by the BA.

| ADR | Title | Status |
|---|---|---|
| ADR-001 | Host on DigitalOcean BLR1 (Bangalore) | Proposed |
| ADR-002 | PostgreSQL + PostGIS with time-partitioned telemetry | Proposed |
| ADR-003 | App Platform for HTTP services and workers; Droplets for the device TCP gateway | Proposed |
| ADR-004 | DigitalOcean Managed Kafka as the telemetry bus | Proposed |
| ADR-005 | NestJS modular monolith plus separate telemetry deployables | Proposed |
| ADR-006 | WebSocket push for live map and in-app notifications | Proposed |
| ADR-007 | In-house authentication with TOTP MFA and revocable sessions | Proposed |
| ADR-008 | Shared-schema multi-tenancy with row-level security | Proposed |
| ADR-009 | Driver workflow as responsive web; no native or KMP app in MVP | Proposed |
| ADR-010 | Map and email providers behind adapters | Proposed — client names providers (Q-14); names awaited |
| ADR-011 | Self-hosted monitoring and logs in BLR1 | Proposed |

### ADR-001 — Host on DigitalOcean BLR1
- **Context:** India-only storage and processing (REQ-NFR-025); 10k-vehicle telemetry load (REQ-NFR-016); base standards allow DigitalOcean or AWS.
- **Options:** AWS Mumbai (richer managed services, second India region for DR, native email); DigitalOcean BLR1 (simpler, lower cost, all needed managed services in-region: PostgreSQL, Kafka, Valkey, Spaces, App Platform, Load Balancers, VPC).
- **Decision:** DigitalOcean BLR1 (SA decision, this session).
- **Consequences:** single India region, so a region-wide outage cannot fail over in-country (R-2); no native email service — third-party email provider needed (Q-14); no dedicated secrets manager (R-5).

### ADR-002 — PostgreSQL + PostGIS, time-partitioned telemetry
- **Context:** strong relational rules (unique per tenant, one active binding, no overlapping trips, stale-version conflicts, reconcilable totals); geofence geometry; ~28.8 M position events/day with 30-day hot retention.
- **Options:** PostgreSQL + PostGIS; MongoDB.
- **Decision:** PostgreSQL (DO Managed, standard edition) with PostGIS for geofences and pg_partman daily partitions for telemetry; TypeORM per base standards.
- **Consequences:** constraints (unique, exclusion) enforce rules in the database; partition drop makes retention cheap. Hot telemetry (~860 M rows) needs a storage-optimized plan; sizing confirmed by the UAT load test. Extension availability must be checked on the chosen cluster edition — DigitalOcean notes that Advanced Edition clusters no longer allow installing extensions without a support request.

### ADR-003 — App Platform + Droplets
- **Context:** HTTP services and workers, plus raw TCP device connections.
- **Options:** DOKS (one platform, TCP via Load Balancer, more to operate); App Platform + Droplets.
- **Decision:** App Platform for HTTP services and workers (managed TLS, deploys, scaling); Droplets behind a TCP Load Balancer for the device gateway (SA decision, this session).
- **Consequences:** two runtime models for OPS to operate; Droplets need OS patching and hardening; App Platform needs VPC egress enabled and its egress IPs in database trusted sources (App Platform cannot be added to Kafka trusted sources directly). WebSocket support and connection limits on App Platform to be confirmed by OPS before LLD.

### ADR-004 — Managed Kafka as telemetry bus
- **Context:** bursts of 1,000 events/s, store-and-forward, no data loss on processor outage, per-device ordering.
- **Options:** Managed Kafka; Valkey Streams.
- **Decision:** DO Managed Kafka, 3 nodes, replication factor 3, partitioned by `device_uid`, 7-day retention.
- **Consequences:** durable, replayable buffer; higher fixed monthly cost than Valkey for dev/UAT/prod (smallest plans in dev/UAT).

### ADR-005 — Modular monolith plus telemetry deployables
- **Context:** ten business modules with shared rules; telemetry path has very different load.
- **Options:** microservices per module; single monolith; modular monolith + separate telemetry deployables.
- **Decision:** one NestJS API (module per M01–M10) and separate Gateway, Ingest HTTP, Processor and Background-worker deployables in the same repository sharing domain libraries.
- **Consequences:** simple transactions across business modules; telemetry scales independently; module boundaries enforced by code review (REV).

### ADR-006 — WebSocket push
- **Context:** event-to-dashboard p95 ≤ 10 s (REQ-NFR-014); in-app notifications.
- **Options:** client polling; Server-Sent Events; WebSocket.
- **Decision:** WebSocket gateway in the API with Valkey pub/sub fan-out across instances; scoped channels per tenant/depot/user.
- **Consequences:** low latency without polling load; reconnect logic in the web app.

### ADR-007 — In-house authentication
- **Context:** email + password for all, MFA for admins (REQ-FR-083, REQ-NFR-003); immediate revocation (REQ-FR-016); India residency.
- **Options:** third-party identity provider (adds an external integration not in scope, residency questions); in-house auth in NestJS.
- **Decision:** in-house: argon2id, TOTP MFA, short-lived JWT + rotating server-side refresh sessions, Valkey revocation list.
- **Consequences:** no extra vendor; the team owns password reset and MFA recovery flows (email reset depends on Q-14); SEC reviews the design in the LLD.

### ADR-008 — Shared-schema multi-tenancy with RLS
- **Context:** 10–200 vehicles per tenant, many tenants; strict isolation (REQ-NFR-001).
- **Options:** database per tenant; schema per tenant; shared schema with `tenant_id`.
- **Decision:** shared schema with `tenant_id`, service-level scoping plus PostgreSQL row-level security.
- **Consequences:** simple operations and migrations; RLS needs the tenant setting on every transaction (connection-pool discipline, tested in CI isolation tests).

### ADR-009 — Responsive web driver workflow
- **Context:** REQ-NFR-027 (mobile browsers); register §8 defers a native app.
- **Decision:** driver workflow is part of the React app; no KMP/native app in the MVP.
- **Consequences:** no app-store release; evidence capture uses the browser file/camera input; offline-first driver use is not provided (not requested).

### ADR-010 — Map and email adapters
- **Context:** neither provider is named in the inputs; per Q-14 (BA answer) the client will name both, and the names have not yet been received.
- **Decision:** web map component behind a map adapter; email sending behind a notification-channel adapter in the Background worker.
- **Consequences:** provider choice does not change the architecture; LLD integration detail waits for Q-14.

### ADR-011 — Self-hosted monitoring in BLR1
- **Context:** REQ-NFR-030 metrics; logs may contain personal data and must stay in India (REQ-NFR-025).
- **Options:** SaaS observability (data leaves India); DO Monitoring only (infra metrics only); self-hosted Prometheus/Grafana/Loki.
- **Decision:** DO Monitoring for infrastructure plus self-hosted Prometheus, Grafana and Loki on a monitoring Droplet in BLR1.
- **Consequences:** OPS operates and backs up the monitoring Droplet; for OPS to confirm or replace in review.

---

## 9. Risks and open questions

| ID | Item | Q / R ref |
|---|---|---|
| OQ-1 | Named device protocols/models and vendor APIs with documents and samples — blocks gateway adapters, device security measure and vendor credential ownership | Q-8.1 (awaiting client) |
| OQ-2 | Client to name the map tile provider (with licence) and the email provider; the email provider's processing location to be checked against REQ-NFR-025 when named | Q-14 — answered "client names provider"; **names awaited** |
| OQ-3 | **Closed** — snapshot 23:59 IST; backup and quarterly drill proposal accepted; telemetry deleted at 180 days total | Q-16 — answered (BA) |
| OQ-4 | Alert rule types at MVP — affects processor rule evaluators | Q-6.3 |
| OQ-5 | Route history in MVP — if yes, served from 30-day hot partitions | Q-6.4 |
| OQ-6 | Profitability revenue source — affects M09 data and M06 trip data | Q-6.2 |
| OQ-7 | Tenant capabilities per subscription status — affects authorization guards | Q-7.1 |
| OQ-8 | Who raises support cases; effect of blocking a vehicle; driver trip transitions; evidence mandatory | Q-7.2, Q-7.3, Q-7.4, Q-6.1 |
| OQ-9 | Document types and reminder lead time | Q-8.4 |
| OQ-10 | GST rate and statement fields | Q-9.2 |
| OQ-11 | Full list of sensitive identifiers to mask | A-002 |
| OQ-12 | Driver-location privacy obligations and retention confirmation (legal review) | Client dependency (Q-3.1) |
| R-1 | Legacy device protocols may not support TLS; private APN/VPN adds cost and a SIM-provider dependency | For PM to log in RAID (depends on Q-8.1) |
| R-2 | Single India region on DigitalOcean: a BLR1-wide outage cannot fail over in-country; RTO then depends on DO recovery | For PM to log in RAID; accepted trade-off of ADR-001 |
| R-3 | Telemetry volume (~860 M hot rows) may exceed planned database size or write capacity | For PM to log in RAID; mitigated by UAT load test before pilot |
| R-4 | Privacy obligations from legal review may require design changes (access, deletion) before rollout | For PM to log in RAID |
| R-5 | No managed secrets store on DigitalOcean; secrets in App Platform env vars and CI-delivered files | For PM to log in RAID; SEC/OPS to accept or propose alternative |
| R-6 | App Platform WebSocket limits and VPC egress constraints not yet verified for this load | For PM to log in RAID; OPS to verify before LLD |

---

## 10. References

- DigitalOcean regional availability matrix (BLR1 services): https://docs.digitalocean.com/products/platform/availability-matrix/
- DigitalOcean Managed PostgreSQL availability: https://docs.digitalocean.com/products/databases/postgresql/details/availability/
- DigitalOcean Managed PostgreSQL supported extensions (PostGIS, pg_partman): https://docs.digitalocean.com/products/databases/postgresql/details/supported-extensions/
- DigitalOcean PostgreSQL release notes (Advanced Edition extension change): https://docs.digitalocean.com/release-notes/postgresql
- DigitalOcean App Platform VPC: https://docs.digitalocean.com/products/app-platform/how-to/enable-vpc/
- DigitalOcean App Platform limits: https://docs.digitalocean.com/products/app-platform/details/limits
