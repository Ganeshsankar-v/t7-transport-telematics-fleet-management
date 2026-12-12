# Understanding Document — Transport Telematics & Fleet Management

| Field | Value |
|---|---|
| Project | Transport Telematics & Fleet Management (T7) |
| Client | Mohan |
| Version | v0.2 |
| Status | Approved — v3, 2026-12-12 (onboarding app) |
| Author (role) | BA |
| Reviewers / Approvers (roles) | RA, CLIENT |
| Approval ref | — (recorded by the portal) |
| Change reason | v0.2: Q-11 answers applied (alert recipients = depot dispatchers; utilisation definition to come from the client); RA agreed to carry Q-11.1 into register v0.5 (Q-12) |
| Sources | Requirement Register v0.4 (Stage 1, approved in the portal) — `docs/roles/ra/requirements/requirement-register.md`; through it SRC-001 Product Scope v0.1, SRC-002 BRD v0.1, SRC-003 FRD v0.1, SRC-004 HLD v0.1 (rules and NFRs only), SRC-005 FLD v0.1 (rules and validations only) |

> Owner: **BA** · Skill: `understanding-document-generation` · Stage: **2 — Understanding** · Approved by: **RA + CLIENT** · Save as: `docs/roles/ba/understanding/understanding-document.md`

**What this document is.** It restates, in plain business language, what the pod understands the client wants for the **MVP (phase P0, modules M01–M10)**, so the client can confirm that understanding before architecture (Stage 3 HLD) and the scope baseline (Stage 4) begin. It adds nothing to the Requirement Register: every statement traces to a `REQ-*`, `BR-*` or `SRC-###` item. It contains no technical design, data model or screen layout; those belong to the SA and UX in later stages.

**How to read the IDs.** `REQ-FR-###` / `REQ-NFR-###` and `BR-###` are from the Requirement Register. `Q-n.m` is question *m* of portal query `Q-n`. Items marked **Pending client decision** are open and must not be treated as agreed.

---

## 1. Business Context & Problem Statement

**The business.** The client plans a multi-tenant, subscription-based (SaaS) platform for transport operators that combines GPS telematics with day-to-day fleet operations. The target market is operators with roughly **10–200 vehicles per tenant**, with enterprise expansion considered only after the pilot (SRC-001 §1). The client provides the software only; GPS hardware, installation, SIM and mapping are separate workstreams (SRC-001 §3, §4, §7).

**The problem it solves.** Each operator needs one place to:
- see where every vehicle is and whether its data is current (M04);
- be told when a vehicle enters or leaves an area or breaks a rule, and act on it (M05);
- plan, dispatch and close trips without double-booking vehicles or drivers (M06);
- capture fuel and expenses with evidence, approve them and reconcile them by trip (M07);
- keep services and document renewals on time to reduce downtime and expiry risk (M08, SRC-001 M08);
- report on trips, costs and downtime within each user's depot scope (M09).

The platform operator (the client) must also onboard tenants, assign subscription plans, bill them monthly per vehicle and support them (M01, M10).

**What success looks like (pilot).** The sources give these as proposed **pilot measures**, not binding system requirements (Q-3.4: "Pilot targets only"):

| Pilot measure | Source |
|---|---|
| ≥ 95% of online devices have a position no older than 60 s | SRC-002 §1; REQ-NFR-015 |
| Expense reconciliation: 90% within 2 days | SRC-002 §1 (business KPI) |
| Maintenance: 90% completed on time | SRC-002 §1 (business KPI) |
| User adoption: 80% | SRC-002 §1 (business KPI) |
| Vehicle utilisation | SRC-002 §1 — the client will define "scheduled available time" (Q-11.2); definition awaited |
| Availability ≥ 99.9%, API p95 ≤ 500 ms, event-to-dashboard p95 ≤ 10 s, RPO 15 min / RTO 4 h | REQ-NFR-012, -013, -014, -018 |

**Commercial frame (indicative, not validated).** Monthly software-only price per vehicle: Basic INR 149, Professional INR 299, Advanced INR 599 (BR-017). In the MVP every plan includes every P0 module; plans differ only in the vehicle count subscribed and, later, in P1/P2 features (Q-2.4, Q-8.2, Q-9.1).

**Out of the MVP** (register §8): modules M11–M15 (sensor & driver analytics, customer portal & freight billing, FASTag & tyre, diagnostics & AI, video telematics), a native driver app, multilingual UI, annual billing, SMS/WhatsApp/push notifications, and the items SRC-001 §3 excludes outright: own GPS hardware, marketplace/load matching, lending, automated vehicle control, route optimisation, payroll, full accounting ERP, video capture, predictive maintenance and automatic tax filing.

## 2. Target Users, Personas & Roles

Every user signs in with email and password; platform admins and tenant admins also use multi-factor authentication (REQ-FR-083, REQ-NFR-003). Each user sees and changes only what their role and depot scope allow (REQ-FR-001, -002, BR-001).

| Persona / Role | Description & Responsibilities | Key Goals | Related REQ IDs |
|---|---|---|---|
| Platform admin | Client staff running the platform. Onboards tenants, assigns subscription plans, generates billing statements, records support cases. Support access to a tenant is time-limited and audited. | Onboard and bill tenants correctly; support them without breaching tenant isolation. | REQ-FR-004, -011, -075, -079, -081; REQ-NFR-003 |
| Installer | Platform/vendor role, not a tenant user (Q-4.2). Registers GPS devices, binds them to tenant vehicles, verifies the heartbeat, unbinds on replacement. | Get a device reporting against the right vehicle on the first visit. | REQ-FR-024 to -028 |
| Tenant admin | The operator's administrator. Invites users, assigns roles and depot scope, manages depots, deactivates users, views the subscription and requests changes, may raise support cases (Q-7.2 open). | Control who can do what, depot by depot. | REQ-FR-012 to -016, -076, -081; REQ-NFR-003 |
| Fleet manager | Owns vehicles and drivers. Registers them with their documents, assigns driver and depot, blocks unsafe vehicles, cancels trips after dispatch, views the dashboard and exports reports. | Keep a safe, compliant, well-used fleet and see its cost. | REQ-FR-017 to -023, -054, -069 to -071, -074 |
| Dispatcher | Runs daily operations. Watches the live map, sets up geofences and alert rules, handles alerts, plans, dispatches, closes and cancels trips. | Right vehicle and driver on every trip; react fast to alerts. | REQ-FR-035 to -036, -040 to -044, -046, -049, -051 to -053 |
| Driver | Uses the responsive mobile web workflow and sees only work assigned to them. Updates their trip status, records fuel and expenses with evidence, corrects rejected expenses. | Simple recording of trip progress and spending. | REQ-FR-003, -050, -051, -056, -057, -061 |
| Accounts | Records fuel and expenses, approves or rejects submitted expenses, reverses approved ones through an audited reversal, reconciles expenses by trip. | Accurate, auditable costs that reconcile with reports. | REQ-FR-057, -059, -060, -062 |
| Maintenance manager | Schedules services by date and/or km, logs completed services and repairs with cost. | No missed service; less downtime. | REQ-FR-064, -066 |
| System (automatic) | Ingests GPS data, derives vehicle state, detects alerts, sends reminders, counts billable vehicles, enforces rules. | Correct, current data with no fabricated values. | REQ-FR-009, -029 to -034, -042, -063, -065, -067, -068, -078 |

Roles **not** in the MVP: Customer (read-only, M12) and Safety manager (M15) — both P1/P2 (register §8).

## 3. High-Level Solution Understanding (Modules & Flows)

| # | Module / Capability | Business Purpose | Primary Actors | Related REQ IDs |
|---|---|---|---|---|
| — | Cross-cutting rules | Sign-in, role and depot scope, driver sees own work only, audited support access, actor/time on every change, searchable lists, validation, conflict on stale or duplicate updates, honest "unavailable" when an integration is down, unsaved-change warning. | All users | REQ-FR-001 to -010, -083 |
| M01 | Tenant & access | Onboard tenants; invite users; assign roles and depot scope; manage depots; deactivate users and reject their sessions. | Platform admin, Tenant admin | REQ-FR-011 to -016 |
| M02 | Vehicle & driver masters | Register vehicles (unique registration per tenant) and drivers (licence and expiry); record documents with expiry; assign driver and depot; block/unblock unsafe vehicles. | Fleet manager | REQ-FR-017 to -023 |
| M03 | Device onboarding | Register devices, bind one device to one vehicle, verify heartbeat, unbind on replacement; quarantine data from unknown devices. | Installer, System | REQ-FR-024 to -029 |
| M04 | Live tracking | Take GPS data from devices and vendor APIs; attribute it to the right tenant and vehicle; reject bad or duplicate data; never let late data overwrite newer data; show the map with state, speed, ignition, last update and staleness. | Dispatcher, System | REQ-FR-030 to -038; REQ-FR-039 route history **pending client decision (Q-6.4)** |
| M05 | Geofences & alerts | Define geofences and alert rules; raise alerts from movements; notify in-app and by email once per transition; acknowledge and resolve with audit. | Dispatcher, System | REQ-FR-040 to -045 |
| M06 | Trip & dispatch | Plan trips with active, non-overlapping vehicle and driver; dispatch; driver progress; stops; closure with end time and odometer; cancellation with reason (fleet manager after dispatch); no reopening. | Dispatcher, Driver, Fleet manager | REQ-FR-046 to -055 |
| M07 | Fuel & expenses | Record fuel and expenses; approve/reject; lock approved entries (audited reversal only); resubmit rejected entries; reconcile by trip; calculate mileage. | Driver, Accounts | REQ-FR-056 to -063 |
| M08 | Maintenance & documents | Schedule services by date/km; calculate due from latest valid odometer; log repairs; reset on completion; in-app and email reminders for due services and expiring documents. | Maintenance manager, System | REQ-FR-064 to -068 |
| M09 | Reports & dashboard | Fleet-status dashboard; trip, cost and downtime exports (CSV/XLSX) filtered by date and depot, scoped to the user, totals from approved entries only. | Fleet manager | REQ-FR-069 to -073; REQ-FR-074 profitability **pending client decision (Q-6.2)** |
| M10 | Subscription & support | Assign plans; tenant views and requests changes; enforce subscribed vehicle count; daily-snapshot billable count; monthly statement with daily pro-rata plus GST; no silent data deletion; support cases. | Platform admin, Tenant admin | REQ-FR-075 to -082 |

### 3.1 End-to-End Business Journeys

Each journey shows the business steps only; screens and system design come later. Steps marked **(open)** depend on an unanswered question in §6.

#### J1 — Tenant onboarding and access

```mermaid
flowchart LR
    A["Platform admin onboards tenant"] --> B["Platform admin assigns subscription plan"]
    B --> C["Tenant admin sets up depots"]
    C --> D["Tenant admin invites users by name and email"]
    D --> E["Tenant admin assigns role and depot scope"]
    E --> F["User signs in: email + password, MFA for admins"]
    F --> G["User works within role and depot scope"]
    G --> H{"User leaves?"}
    H -- Yes --> I["Tenant admin deactivates user; sessions rejected"]
```

1. The platform admin onboards the tenant and assigns its subscription plan (REQ-FR-011, -075).
2. The tenant admin sets up depots, invites users (email unique in the tenant) and gives each a role and a depot scope no wider than their own (REQ-FR-012 to -014, BR-002).
3. Users sign in with email and password; admins also use MFA (REQ-FR-083, REQ-NFR-003).
4. When a user leaves, the tenant admin deactivates them and every session they hold is rejected (REQ-FR-015, -016).

#### J2 — Vehicle, driver and device set-up

```mermaid
flowchart LR
    A["Fleet manager registers vehicle and driver"] --> B["Fleet manager records documents and expiry dates"]
    B --> C["Fleet manager assigns driver and depot"]
    C --> D["Installer registers GPS device"]
    D --> E["Installer binds device to vehicle"]
    E --> F{"Heartbeat received?"}
    F -- Yes --> G["Vehicle appears on live map"]
    F -- No --> H["Installer checks installation"]
    G --> I["Device replaced later: installer unbinds"]
```

1. The fleet manager registers the vehicle (unique registration, depot, capacity, odometer) and the driver (licence number and expiry); an expired licence is flagged (REQ-FR-017 to -020, BR-004).
2. The fleet manager records vehicle and driver documents with expiry dates (REQ-FR-021; document types awaited from the client — **Q-8.4**) and assigns a driver and depot (REQ-FR-022).
3. The installer registers the GPS device (globally unique, supported protocol — list awaited, **Q-8.1**) and binds it to one vehicle; one active binding per device and per vehicle (REQ-FR-024 to -026).
4. The installer confirms the heartbeat; on replacement the device is unbound (REQ-FR-027, -028). Data from an unknown device is quarantined and belongs to no tenant (REQ-FR-029).

#### J3 — Live tracking and alert handling

```mermaid
flowchart LR
    A["Device or vendor API sends position"] --> B{"Known, bound device?"}
    B -- No --> Q["Quarantine"]
    B -- Yes --> C{"Valid and not duplicate?"}
    C -- No --> R["Reject or discard"]
    C -- Yes --> D["Attribute to tenant and vehicle at event time"]
    D --> E["Update map unless event is late"]
    D --> F{"Geofence or rule transition?"}
    F -- Yes --> G["Raise alert; notify in-app + email once"]
    G --> H["Dispatcher acknowledges"]
    H --> I["Dispatcher resolves"]
```

1. Positions arrive both directly from devices and from GPS vendor APIs, including data a device buffered while offline (REQ-FR-030, REQ-NFR-017).
2. Each position is attributed to the tenant and vehicle bound at the event time; malformed or duplicate positions are rejected; a late position is kept in history but never overwrites newer data (REQ-FR-031 to -034).
3. The dispatcher sees each vehicle on the map with state, speed, ignition and last update, filtered by depot. A vehicle with no heartbeat for the threshold (initially 120 s) is shown offline, at its last known location, labelled stale (REQ-FR-035 to -038, BR-010).
4. Route history for a past period: **(open — Q-6.4)**.
5. The dispatcher sets up geofences and alert rules (rule types **(open — Q-6.3)**). When a vehicle crosses a geofence or breaks a rule, an alert is raised and notified once, in-app and by email, to the dispatchers whose depot scope covers the vehicle (Q-11.1, client answer; the RA adds it to the register in v0.5 per Q-12) (REQ-FR-040 to -043).
6. The dispatcher acknowledges and then resolves the alert; who acknowledged it and when is audited (REQ-FR-044, -045).

#### J4 — Trip lifecycle

```mermaid
flowchart LR
    A["Dispatcher plans trip"] --> B{"Vehicle and driver active, no overlap?"}
    B -- No --> X["Rejected"]
    B -- Yes --> C["Planned"]
    C --> D["Dispatcher dispatches: actual start recorded"]
    D --> E["Driver updates progress; stops recorded"]
    E --> F["Dispatcher confirms arrival: end time + end odometer"]
    F --> G["Completed"]
    G --> H["Accounts reconciles approved expenses by trip"]
    C -. "Cancel with reason" .-> K["Cancelled"]
    D -. "Cancel: fleet manager only" .-> K
```

1. The dispatcher plans a trip with vehicle, driver, origin, destination and planned start; it gets a unique trip number. The vehicle and driver must be active and not booked on an overlapping trip (REQ-FR-046 to -048). Whether a blocked vehicle can be assigned **(open — Q-7.3)**.
2. The dispatcher dispatches the trip and the actual start is recorded; the overlap check runs again (REQ-FR-048, -049).
3. The assigned driver updates the trip's status and stops are recorded (REQ-FR-050, -051). Which transitions the driver makes and who records stops **(open — Q-7.4)**.
4. The dispatcher confirms arrival and completes the trip only with an end time and an end odometer not below the start (REQ-FR-052).
5. A trip can be cancelled with a reason before completion; after dispatch only the fleet manager can cancel. Completed or cancelled trips cannot be reopened (REQ-FR-053 to -055, BR-006).
6. After closure, accounts reconciles approved expenses by trip (REQ-FR-062, BR-007).

#### J5 — Fuel and expense approval

```mermaid
flowchart LR
    A["Driver or Accounts records fuel / expense"] --> B{"Amount and litres positive?"}
    B -- No --> X["Rejected at entry"]
    B -- Yes --> C["Submitted"]
    C --> D{"Accounts decision"}
    D -- Approve --> E["Approved and locked"]
    D -- Reject with reason --> F["Rejected"]
    F --> G["Submitter corrects and resubmits"]
    G --> C
    E -. "Change needed" .-> H["Audited reversal"]
    E --> I["Reconciled by trip; used in mileage and reports"]
```

1. The driver (with supporting evidence — whether evidence is mandatory **(open — Q-6.1)**) or accounts records fuel (litres, amount, odometer) or an expense against a vehicle and optionally a trip; amounts and litres must be positive, INR to 2 decimals (REQ-FR-056 to -058, BR-011).
2. Accounts approves, or rejects with a reason; a rejected entry can be corrected and resubmitted (REQ-FR-059, -061).
3. An approved entry is locked; any change is an audited reversal (REQ-FR-060).
4. Approved entries feed trip reconciliation, mileage (odometer delta ÷ litres, estimates labelled, no division by zero) and report totals (REQ-FR-062, -063, -073, BR-012).

#### J6 — Maintenance and document reminders

```mermaid
flowchart LR
    A["Maintenance manager schedules service: date and/or km"] --> B["System tracks latest valid odometer"]
    B --> C{"Due date or due km reached first?"}
    C -- Yes --> D["Reminder: in-app + email"]
    D --> E["Maintenance manager logs completed service and cost"]
    E --> F["Due rule resets"]
    F --> B
    G["Document nearing expiry"] --> H["Reminder: in-app + email"]
```

1. The maintenance manager schedules a service by due date, due km or both; it is due at whichever comes first, using the latest valid odometer (REQ-FR-064, -065, BR-013).
2. Reminders go in-app and by email for due services and for documents nearing expiry (REQ-FR-068; document types and lead time awaited — **Q-8.4**).
3. The maintenance manager logs the completed service or repair with time and cost, and the due rule resets (REQ-FR-066, -067).

#### J7 — Subscription, billing and support

```mermaid
flowchart LR
    A["Platform admin assigns plan and subscribed vehicle count"] --> B["Tenant enables vehicles up to subscribed count"]
    B --> C["Daily snapshot of enabled billable vehicles"]
    C --> D["Month end: daily pro-rata charge"]
    D --> E["GST added at confirmed rate"]
    E --> F["Monthly billing statement"]
    G["Tenant admin views subscription / requests change"] --> A
```

1. The platform admin assigns a plan; the tenant cannot enable more billable vehicles than it subscribed for (REQ-FR-075, -077, BR-017).
2. Each day the platform counts the distinct enabled billable vehicles; the same inputs always give the same count (REQ-FR-078).
3. Each month the platform generates a statement: Σ (daily count × monthly unit price ÷ days in month), plus GST (REQ-FR-079, BR-015; GST rate and statement fields awaited — **Q-9.2**).
4. The tenant admin views the subscription and requests changes; no subscription change deletes tenant data silently (REQ-FR-076, -080). What a tenant can do in each subscription status (trial, active, past_due, suspended, cancelled) **(open — Q-7.1)**.
5. Support cases are recorded (REQ-FR-081); who raises them **(open — Q-7.2)**.

#### J8 — Dashboard and reports

1. The fleet manager views the fleet-status dashboard and filters it by date range and depot (REQ-FR-069, -071).
2. The fleet manager exports trip, cost and downtime reports as CSV or XLSX. Exports contain only data within the user's role and depot scope, and cost totals come only from approved entries (REQ-FR-070, -072, -073).
3. Trip profitability (freight revenue − approved allocated expenses) **(open — Q-6.2)**: freight billing is a P1 module (M12), so the MVP needs a decision on where revenue comes from (C-04, REQ-FR-074, BR-014).

## 4. Key Business Rules & Constraints

| Rule / Constraint ID | Summary | Source (`REQ-*` / `SRC-###`) | Clarifications (`Q-###`) |
|---|---|---|---|
| BR-001 | Who may write and read each area (users, vehicles/devices, trips/alerts, expenses, maintenance, subscription), by role and depot scope. | REQ-FR-002; SRC-003 §1 | Q-2.3, Q-4.2, Q-4.3 (answered) |
| BR-002 | User email required and unique in a tenant; name 2–120 characters; status invited / active / disabled; depot scope no wider than the assigner's. | REQ-FR-012, -013, -015; SRC-005 | — |
| BR-003 | Where linked history exists, "delete" means deactivate. | All masters; SRC-005 §1 | — |
| BR-004 | Vehicle registration required, upper case, unique per tenant; capacity and odometer non-negative; driver needs licence number and expiry; vehicle needs a depot. | REQ-FR-017 to -019 | — |
| BR-005 | Device status: pending → active → retired. One active binding per device and per vehicle. | REQ-FR-024 to -028 | Q-8.1 (list awaited) |
| BR-006 / BR-007 | Trip: draft → planned → dispatched → in_progress → completed; cancel with reason before completion; no reopen. Lifecycle ends with expense reconciliation. | REQ-FR-046 to -062 | Q-7.3, Q-7.4 (open) |
| BR-008 | Expense: draft → submitted → approved / rejected; approved → reversed with audit; rejected may be resubmitted. | REQ-FR-056 to -061 | Q-6.1 (open) |
| BR-009 | Alert: open → acknowledged → resolved, with rule cooldown and event deduplication. | REQ-FR-043, -044 | Q-6.3 (open); Q-11.1 (answered: depot dispatchers) |
| BR-010 | Vehicle state: offline if no heartbeat within the configurable threshold (initially 120 s), else moving (> 5 km/h), idle (ignition on), stopped, or unknown. Offline location labelled stale. | REQ-FR-037, -038 | Q-5.1 (answered) |
| BR-011 | Expense amount positive, INR, 2 decimals; fuel litres positive; odometer non-negative. | REQ-FR-058 | — |
| BR-012 | Mileage = valid odometer delta ÷ litres; purchase-based estimate labelled; no division by zero. | REQ-FR-063 | — |
| BR-013 | Service due at whichever of due date or due km comes first. | REQ-FR-064, -065 | — |
| BR-014 | Profitability = freight revenue − approved allocated expenses; unallocated fixed costs excluded unless configured. | REQ-FR-074 | Q-6.2 (open) |
| BR-015 | Monthly billing; daily snapshot count; daily pro-rata; GST on top. | REQ-FR-078, -079 | Q-9.2 (awaited) |
| BR-016 | Subscription status trial / active / past_due / suspended / cancelled; unit price non-negative INR; monthly cycle only in MVP. | REQ-FR-075 to -080 | Q-7.1 (open) |
| BR-017 | Indicative prices Basic 149 / Professional 299 / Advanced 599 INR per vehicle per month (not validated); all P0 modules in all plans; limit = subscribed vehicle count. | REQ-FR-075, -077, -082 | Q-2.4, Q-8.2, Q-9.1 (answered) |
| BR-018 | Client-stated error categories (invalid input, unauthenticated, forbidden, not found, conflict, rate limited, temporary failure) with field errors and request id. Final API design is the SA's. | REQ-FR-007 to -009 | — |
| Constraint | All targets, vendor choices and commercial terms in the sources are proposed, not approved. | SRC-001 to SRC-005 | Q-3.4 (answered: pilot targets only) |
| Constraint | Compliance validation (including AIS-140 applicability) is done by qualified specialists outside the software scope; the product claims no certification. | REQ-NFR-024; SRC-001 §7 | — |

## 5. Integrations, Data & NFR Understanding

| Category | Client Expectation / Known Constraint | Source (`REQ-NFR-*` / `SRC-###`) | Open Questions (`Q-###`) |
|---|---|---|---|
| GPS integration | Both direct device protocols and GPS vendor APIs; store-and-forward from offline devices accepted. Named protocols, models and vendor APIs (with protocol documents and samples) not yet received. | REQ-FR-030; REQ-NFR-017 | Q-8.1 (awaited) |
| Notifications | In-app and email only in the MVP (no SMS, WhatsApp or push). Alert notifications go to the depot dispatchers covering the vehicle (Q-11.1). | REQ-FR-043, -068; Q-2.2; Q-11.1 | — |
| Tenant isolation | No user can read or change another tenant's data, proven by isolation tests; tenant comes from the authenticated identity or device binding, never from client input. | REQ-NFR-001, -002 | — |
| Authentication | Email + password for everyone; MFA for platform and tenant admins. | REQ-FR-083; REQ-NFR-003 | — |
| Security | TLS for all traffic (or device-specific measures / private APN-VPN for legacy protocols); encryption at rest including backups; private files via signed, time-limited links; rate limiting; no secrets or stack traces in errors; masking of sensitive identifiers; dependency scanning and penetration test before production. | REQ-NFR-004 to -010 | A-002 (which identifiers) |
| Audit | Support access, alert acknowledgement, expense approval and reversal are audited with actor and time; every change records actor and time. | REQ-NFR-011; REQ-FR-004, -005 | — |
| Scale | 10,000 vehicles reporting every 30 s (~333 events/s, 28.8 M/day) with bursts of 1,000 events/s. | REQ-NFR-016; Q-5.3 | — |
| Pilot targets (non-binding) | Availability ≥ 99.9%; API p95 ≤ 500 ms; event-to-dashboard p95 ≤ 10 s; ≥ 95% of online devices fresher than 60 s; RPO 15 min, RTO 4 h. Measured at the pilot; binding NFRs set after it. | REQ-NFR-012 to -015, -018; Q-3.4 | — |
| Backup & recovery | Scheduled backups and restore drills. | REQ-NFR-019 | Frequency not stated (for SA/OPS at HLD) |
| Retention | Telemetry: 30 days hot, 180 days archive — provisional, pending client legal review. | REQ-NFR-022; Q-3.1 | Legal review (client dependency) |
| Privacy | Driver location used only for legitimate fleet operations; notice, access, retention and deletion obligations defined before rollout. | REQ-NFR-023 | Legal review (client dependency) |
| Data residency | All customer and telemetry data stored and processed in India. | REQ-NFR-025; Q-5.4 | — |
| Units & time | UTC stored, IST shown; INR, km, km/h, litres. | REQ-NFR-020, -021 | — |
| Language | English only in the MVP. | REQ-NFR-026; Q-3.2 | — |
| Platforms & accessibility | Web console and responsive driver workflow on the latest two versions of Chrome, Edge, Safari, Firefox, plus Android and iOS mobile browsers; WCAG 2.1 AA. | REQ-NFR-027, -028; Q-3.3 | — |
| Environments & monitoring | Separate dev, UAT and production with separate databases; monitoring of ingestion lag, queue depth, freshness, API errors, notification failures, database saturation and cloud cost. | REQ-NFR-029, -030 | — |
| Usability | Every list shows distinct empty, loading and error states; search, filter, sort and pagination; unsaved-change warning. | REQ-NFR-031; REQ-FR-006, -010 | — |
| Reports | CSV and XLSX export. | REQ-FR-070 | — |

## 6. Assumptions, Gaps & Open Questions

**Open client decisions** (raised in the portal to the BA to put to the client; unchanged from the Requirement Register v0.4):

| ID (`A-###` / `Q-###`) | Type | Description | Owner | Status |
|---|---|---|---|---|
| Q-6.1 | Open question | Is expense evidence mandatory (always / above a limit / optional)? Conflict C-03. Affects REQ-FR-056. | BA → CLIENT | Open |
| Q-6.2 | Open question (blocking) | How is trip profitability delivered in the MVP — manual freight per trip, or cost-only with profitability in P1? Conflict C-04. Affects REQ-FR-074, BR-014. | BA → CLIENT | Open |
| Q-6.3 | Open question (blocking) | Which alert rule types are in the MVP (geofence only / plus overspeed, idle, offline / client list)? Affects REQ-FR-041. | BA → CLIENT | Open |
| Q-6.4 | Open question | Is route history/playback in the MVP? Affects REQ-FR-039. | BA → CLIENT | Open |
| Q-7.1 | Open question (blocking) | What a tenant can do, and what happens to its data, in each subscription status. Affects REQ-FR-080. | BA → CLIENT | Open |
| Q-7.2 | Open question | Who raises support cases (tenant in console / platform only)? Affects REQ-FR-081. | BA → CLIENT | Open |
| Q-7.3 | Open question | Effect of blocking an unsafe vehicle (no assign/dispatch, or warning only). Affects REQ-FR-023, -047. | BA → CLIENT | Open |
| Q-7.4 | Open question | Who starts and completes trips, and who records stops. Affects REQ-FR-050, -051. | BA → CLIENT | Open |
| Q-11.1 | Answered | Alert notifications (REQ-FR-043) go to the **depot dispatchers** whose depot scope covers the vehicle. Client answer. The RA has agreed (Q-12) to add it to REQ-FR-043 in Requirement Register v0.5; v0.4 still reads "recipients per alert not stated". | RA (register update) | Answered — RA to update register v0.5 (Q-12) |

**Client dependencies** (answered, but the promised input has not yet been received as an `SRC-###` item):

| ID (`A-###` / `Q-###`) | Type | Description | Owner | Status |
|---|---|---|---|---|
| Q-8.1 | Dependency (blocking) | Named device protocols/models and GPS vendor APIs, with protocol documents and samples. Blocks REQ-FR-024, -030. | CLIENT (via BA) | Awaiting input |
| Q-8.4 | Dependency (blocking) | Document types tracked for expiry and reminder lead time. Blocks REQ-FR-021, -068. | CLIENT (via BA) | Awaiting input |
| Q-9.2 | Dependency (blocking) | GST rate and statement fields (GSTIN, SAC code) from client finance. Blocks REQ-FR-079, BR-015. | CLIENT finance (via BA) | Awaiting input |
| Legal review | Dependency | Driver-location privacy obligations and confirmation of the 30/180-day retention (Q-3.1 accepted provisionally). Affects REQ-NFR-022, -023. Needed before rollout. | CLIENT legal | Awaiting input |
| Q-11.2 | Dependency | The client will send its definition of "scheduled available time" for the pilot utilisation KPI (SRC-002 §1). A pilot measure, not a system function; does not block HLD. | CLIENT (via BA) | Awaiting input |
| Compliance | Dependency | Regulatory validation, including AIS-140 applicability, by qualified specialists. Outside the software scope. REQ-NFR-024. | CLIENT | Awaiting input |

**Assumptions and other gaps:**

| ID (`A-###` / `Q-###`) | Type | Description | Owner | Status |
|---|---|---|---|---|
| A-002 | Assumption | "Sensitive identifiers" to mask include at least the driver licence number; full list to be confirmed. REQ-NFR-009. | RA (PM to add to RAID) | Pending client acceptance |
| Gap | Gap | Backup frequency and restore-drill schedule are not stated (REQ-NFR-019). To be proposed by SA/OPS in the HLD and confirmed by the client. | SA / OPS | Open |
| Note | Commercial | Indicative plan prices (BR-017) and all source targets are proposed, not validated commercially. | CLIENT | Pending validation |

## 7. Sign-off & Review Record

Approvals are recorded in the portal, not in this file.

| Role | Reviewer / Approver | Decision | Date | Evidence |
|---|---|---|---|---|
| RA | | | | |
| CLIENT | | | | |
