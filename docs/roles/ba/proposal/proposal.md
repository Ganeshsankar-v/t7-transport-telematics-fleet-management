# Project Proposal — Transport Telematics & Fleet Management

**TZ_<YYMM>_P_<NN>_Transport_Telematics_Fleet_Management** *(REF NO to be issued)*

**REF NO:** To be issued
**DATE:** 12/12/2026

| Prepared by: |
|---|
| Name: to be issued <br> Business Analyst <br> Tamilzorous Private Limited <br> 10, Second Floor, Tidel Neo, Karuppur (Po), Omalur (Tk) <br> Salem (Dt), Tamil Nadu 636502 <br> Mobile: to be issued <br> Email id: to be issued |

| Field | Value |
|---|---|
| Document type | Proposal |
| Project | Transport Telematics & Fleet Management (T7) |
| Client | Mohan |
| Version | v0.1 |
| Status | Approved — v1, 2026-12-12 (onboarding app) |
| Author (role) | BA |
| Reviewers (roles) | PM (timeline), SA (architecture); then CLIENT |

> Owner: BA · Skill: `proposal-generation` · Stage 5 — Proposal · Approved by: PM + CLIENT

**Basis of this proposal.** This proposal is based on the approved Scope Document v0.2, the approved High Level Design v0.2, the approved Understanding Document v0.2 and the approved Requirement Register v0.4. It does not change the approved scope or add anything to it. The approved Scope Document is the binding baseline for content and acceptance criteria, and the approved HLD is the binding baseline for the architecture. Where the two differ in wording, they take precedence over this proposal.

**Not yet complete.** The timeline (§9) and the need-by dates for client inputs (§11) wait for the PM's figures (**Q-23**). This proposal will not be sent to the client until they are filled in.

---

## 1. Project Overview

Transport Telematics & Fleet Management is a multi-tenant, subscription-based (SaaS) platform for transport operators with roughly 10–200 vehicles each. It combines GPS telematics with day-to-day fleet operations in one product: live vehicle tracking, geofences and alerts, trip planning and dispatch, fuel and expense control, maintenance and document reminders, and reports.

Each operator (a "tenant") gets a web console for its office staff: tenant admin, fleet manager, dispatcher, accounts and maintenance manager. Each user sees and changes only what their role and depot allow. Drivers use a mobile-friendly web workflow on their phone's browser and see only the work assigned to them. The platform team (platform admin and installer) onboards tenants, registers and binds GPS devices to vehicles, assigns subscription plans, bills tenants monthly per vehicle and records support cases.

GPS positions arrive both directly from supported GPS devices and from supported GPS vendor platforms. Each position is matched to the right tenant and vehicle, checked, and shown on a live map with the vehicle's current state (moving, idle, stopped, offline). Alerts and reminders are sent in the app and by email.

This proposal covers the **MVP (modules M01–M10)**, delivered as a **single release**. Later-phase modules (M11–M15) and the items in §13 are not included. Only the software is in scope. GPS hardware, installation, SIM cards, map licences and regulatory certification are separate workstreams on the client side.

## 2. Project Objectives

The primary objectives of Transport Telematics & Fleet Management are:

| # | Objective | Measure of success |
|---|---|---|
| 1 | Show where every vehicle is and whether its data is current | Pilot target: ≥ 95% of online devices have a position no older than 60 s; position-to-dashboard within 10 s (95th percentile) |
| 2 | Alert operators when vehicles cross geofences or break rules, and let them act on the alerts | One notification per transition; every acknowledgement recorded |
| 3 | Plan, dispatch and close trips without double-booking | Overlapping vehicle or driver assignments rejected at planning and dispatch |
| 4 | Capture, approve and reconcile fuel and expenses by trip | Pilot KPI: 90% of expenses reconciled within 2 days |
| 5 | Keep services and document renewals on time | Pilot KPI: 90% of maintenance completed on time |
| 6 | Report trips, costs and downtime within each user's scope | Report cost totals match approved entries |
| 7 | Onboard, bill and support tenants with strict data isolation | Cross-tenant isolation tests pass; billing counts reproducible |

The pilot targets and KPIs are goals to measure during the pilot. As agreed, they are not binding acceptance criteria. The utilisation KPI waits for the client's definition of "scheduled available time".

## 3. Scope of Work

| S.NO | Module | Scope | Platform(s) |
|---|---|---|---|
| 1 | Core (all modules) | Sign-in, MFA for admins, role and depot access, driver sees own work only, audited support access, audit trail, consistent lists, validation and error handling | Web, Driver, API |
| 2 | M01 Tenant & access | Tenant onboarding, user invites, roles and depot scope, depots, user deactivation | Web, API |
| 3 | M02 Vehicle & driver masters | Vehicles, drivers, documents with expiry dates, driver/depot assignment, block/unblock of unsafe vehicles | Web, API |
| 4 | M03 Device onboarding | Device registry, binding devices to vehicles, heartbeat check, unbinding, quarantine of data from unknown devices | Web, API, Integration |
| 5 | M04 Live tracking | Position intake from devices and vendor platforms, checks, duplicate removal, late-data handling, live map with vehicle state | Web, API, Integration |
| 6 | M05 Geofences & alerts | Geofences, alert rules, alert detection, in-app + email notification, acknowledge and resolve | Web, API |
| 7 | M06 Trip & dispatch | Plan, dispatch, driver progress, stops, completion, cancellation | Web, Driver, API |
| 8 | M07 Fuel & expenses | Fuel and expense entry with evidence, approval, lock and reversal, resubmission, reconciliation, mileage | Web, Driver, API |
| 9 | M08 Maintenance & documents | Service schedules by date and/or km, service log, reminders for due services and expiring documents | Web, API |
| 10 | M09 Reports & dashboard | Fleet-status dashboard, trip, cost and downtime exports (CSV/XLSX), date and depot filters | Web, API |
| 11 | M10 Subscription & support | Plans, subscription view and change request, vehicle limit, daily billable count, monthly statement with GST, support cases | Web, API |
| 12 | Quality & operations | Security, audit, scale, reliability, backup and recovery, India data residency, accessibility, three environments, monitoring | All |

Platform key: **Web** = web console · **Driver** = mobile-friendly web workflow for drivers (no app-store app) · **API** = server · **Integration** = GPS devices and vendor platforms.

## 4. Functional Scope

Points marked **Open — Q-n** are included only for the part already agreed. The rest is settled when the client answers (see §10.2).

### 4.1 Core (all modules)

**Objective**
Every user signs in, sees and changes only what their role and depot allow, and every screen behaves the same way.

**Functional Flow**
User signs in with email and password (plus a one-time code for admins) → system checks tenant, role and depot → user works on permitted data → every change records who made it and when.

**Features**

| Component | Subcomponent / Feature | Remarks |
|---|---|---|
| Access | Sign-in with email and password | All users |
| Access | Multi-factor sign-in | Platform and tenant admins |
| Access | Role and depot-based permissions | Per the agreed role matrix |
| Access | Drivers see only their assigned work | |
| Support | Time-limited, audited support access by platform staff | |
| Records | Who and when on every change | |
| Lists | Search, filter, sort, page | Every list |
| Validation | Field-level error messages; conflict warning when someone else changed the record | |
| Integrations | Shows "unavailable" when an external service is down; never shows invented data | |
| Forms | Warning before leaving unsaved changes | |

### 4.2 M01 Tenant & access

**Objective**
Platform admin onboards tenants. Tenant admins manage their users, roles, depot scope and depots.

**Functional Flow**
Onboard tenant → set up depots → invite users → assign role and depot scope → deactivate leavers (their sessions end immediately).

**Features**

| Component | Subcomponent / Feature | Remarks |
|---|---|---|
| Tenants | Onboard a tenant | Platform admin |
| Users | Invite by name and email | Email unique in the tenant |
| Users | Assign role and depot scope | Never wider than the assigner's own |
| Depots | Manage depots | Depots with history are deactivated, not deleted |
| Users | Deactivate users and end their sessions | |

### 4.3 M02 Vehicle & driver masters

**Objective**
Fleet manager keeps the register of vehicles, drivers and their documents.

**Functional Flow**
Register vehicle and driver → record documents with expiry dates → assign driver and depot → block a vehicle if unsafe.

**Features**

| Component | Subcomponent / Feature | Remarks |
|---|---|---|
| Vehicles | Registration no., type, capacity, odometer, depot | Registration no. unique per tenant |
| Drivers | Name, licence number, licence expiry; expired licence flagged | |
| Documents | Vehicle and driver documents with expiry dates | **Document types: client to send the list (Q-8.4)** |
| Assignment | Assign driver and depot to a vehicle | |
| Safety | Block / unblock an unsafe vehicle | **What a block prevents: Open — Q-7.3** |

### 4.4 M03 Device onboarding

**Objective**
The installer gets a GPS device reporting against the right vehicle of the right tenant.

**Functional Flow**
Register device → bind to vehicle with installation time → check heartbeat → unbind on replacement.

**Features**

| Component | Subcomponent / Feature | Remarks |
|---|---|---|
| Devices | Register device with a unique identifier and a supported protocol | **Supported devices: client to send the list (Q-8.1)** |
| Binding | Bind to a vehicle with installation time; one active binding per device and per vehicle | |
| Verification | Show whether the device's heartbeat has been received | |
| Binding | Unbind on replacement | |
| Quarantine | Data from unknown devices is held apart and never shown to any tenant | |

### 4.5 M04 Live tracking

**Objective**
Dispatchers see each vehicle on a map with current, trustworthy data.

**Functional Flow**
Device or vendor platform sends a position → matched to the vehicle bound at that time → bad and duplicate data rejected → late data kept in history without overwriting newer data → map shows position, state, speed, ignition and last update.

**Features**

| Component | Subcomponent / Feature | Remarks |
|---|---|---|
| Intake | Direct GPS devices and GPS vendor platforms, including data a device buffered while offline | **Named list awaited (Q-8.1)** |
| Data checks | Invalid coordinates rejected; duplicates removed; late data kept in history | |
| Live map | Vehicles with last update, speed and ignition; filter by depot | |
| Vehicle state | Moving / idle / stopped / offline / unknown; offline after no heartbeat for a configurable time (initially 120 s), last position labelled stale | |
| Route history | Replay of past routes | **Not included unless the client decides so — Open — Q-6.4** |

### 4.6 M05 Geofences & alerts

**Objective**
Dispatchers define areas and rules, get one notification when a vehicle crosses them, and act on it.

**Functional Flow**
Create geofence / rule → system detects the crossing → alert raised and sent in-app and by email → dispatcher acknowledges → resolves.

**Features**

| Component | Subcomponent / Feature | Remarks |
|---|---|---|
| Geofences | Named area as a polygon or circle | |
| Rules | Alert rule with type, threshold and cooldown | Geofence enter/exit agreed; **other rule types: Open — Q-6.3** |
| Notification | In-app + email, once per transition | Sent to dispatchers whose depot covers the vehicle |
| Lifecycle | Open → acknowledged → resolved, with who and when recorded | |

**Dependencies**
- Email provider named by the client (Q-14; name awaited).

### 4.7 M06 Trip & dispatch

**Objective**
Dispatchers plan and dispatch trips with no double-booking. Drivers record progress, and trips close with verified end data.

**Functional Flow**
Plan trip → dispatch → driver updates progress and stops → dispatcher confirms arrival with end time and end odometer → completed. A trip can be cancelled with a reason before completion. After dispatch, only the fleet manager can cancel it.

**Features**

| Component | Subcomponent / Feature | Remarks |
|---|---|---|
| Planning | Vehicle, driver, origin, destination, planned start; unique trip number | Only active vehicles and drivers; overlaps rejected |
| Dispatch | Dispatch with actual start time | Overlaps checked again |
| Driver | Driver updates their own trip; stops recorded | **Which steps the driver does: Open — Q-7.4** |
| Completion | End time and end odometer (not lower than start) required | |
| Cancellation | With reason; after dispatch by fleet manager only; no reopening | |

### 4.8 M07 Fuel & expenses

**Objective**
Drivers and accounts record fuel and expenses. Accounts approves, locks and reconciles them by trip.

**Functional Flow**
Record fuel/expense with evidence → accounts approves (locked) or rejects with reason → rejected entry corrected and resubmitted → approved entries reconciled by trip. After approval, an entry can be changed only by a recorded reversal.

**Features**

| Component | Subcomponent / Feature | Remarks |
|---|---|---|
| Entry | Expense (type, amount, evidence photo/file) and fuel (litres, amount, odometer) by driver or accounts | **Evidence mandatory or optional: Open — Q-6.1** |
| Validation | Positive amounts and litres; INR, 2 decimals | |
| Approval | Approve or reject with reason; approved entries locked; audited reversal | |
| Reconciliation | Approved expenses reconciled by trip after it closes | |
| Mileage | Distance ÷ litres; estimates labelled as estimates | |

### 4.9 M08 Maintenance & documents

**Objective**
Maintenance manager keeps services on time. Users are reminded of due services and expiring documents.

**Functional Flow**
Schedule service by date and/or km → system tracks odometer → reminder when due → service logged with cost → schedule resets.

**Features**

| Component | Subcomponent / Feature | Remarks |
|---|---|---|
| Schedule | Service due by date, by km, or whichever comes first | |
| Log | Completed service or repair with completion time and cost | |
| Reminders | In-app + email for due services and expiring documents | **Document types and lead time awaited (Q-8.4)** |

### 4.10 M09 Reports & dashboard

**Objective**
Fleet managers see fleet status and export trip, cost and downtime data within their scope.

**Functional Flow**
Open dashboard → filter by date range and depot → export as CSV or XLSX → download.

**Features**

| Component | Subcomponent / Feature | Remarks |
|---|---|---|
| Dashboard | Fleet-status dashboard | Content detailed in the design stage |
| Exports | Trip, cost and downtime reports as CSV or XLSX | Only data within the user's role and depot |
| Totals | Cost totals from approved entries only | |
| Profitability | Trip profitability | **Not included unless the client decides so — Open — Q-6.2** |

### 4.11 M10 Subscription & support

**Objective**
Platform admin assigns plans and bills tenants monthly per vehicle. Tenants see their subscription, and support cases are recorded.

**Functional Flow**
Assign plan and subscribed vehicle count → tenant enables vehicles up to that count → daily count of billable vehicles at 23:59 IST → monthly statement with daily pro-rata charge plus GST.

**Features**

| Component | Subcomponent / Feature | Remarks |
|---|---|---|
| Plans | Basic / Professional / Advanced; all MVP modules on every plan | |
| Tenant view | View subscription; request a change | |
| Limit | Enabled vehicles cannot exceed the subscribed count | |
| Billing | Daily billable count; monthly statement (daily pro-rata + GST) | **GST rate and statement fields awaited from client finance (Q-9.2)** |
| Data safety | No tenant data silently deleted on any subscription change | **Behaviour per subscription status: Open — Q-7.1** |
| Support | Record support cases | **Who raises them: Open — Q-7.2** |

## 5. Platform / Protocol / Integration Support

| Item | Scope |
|---|---|
| Web console | Latest two versions of Chrome, Edge, Safari and Firefox |
| Driver workflow | Mobile-friendly web on Android and iOS phone browsers; no app-store app |
| GPS devices (direct) | Supported device protocols — **client to send the list (Q-8.1)** |
| GPS vendor platforms | Supported vendor APIs — **client to send the list (Q-8.1)** |
| Email | Alert and reminder emails — **provider named by the client (Q-14), awaited** |
| Map | Base map for the live map and geofence drawing — **provider and licence named by the client (Q-14), awaited** |
| Exports | CSV and XLSX |
| Hosting | India only: DigitalOcean, Bangalore region (BLR1) |
| Not integrated in the MVP | SMS, WhatsApp, push notifications, payment gateway, tax filing, ERP, FASTag |

## 7. End-to-End User Journey

The overall expected workflow is:

```mermaid
flowchart TD
    A["Platform admin onboards tenant and assigns plan"] --> B["Tenant admin sets up depots, users, roles and scope"]
    B --> C["Fleet manager registers vehicles, drivers and documents"]
    C --> D["Installer registers GPS device and binds it to a vehicle"]
    D --> E["Positions flow in; dispatcher watches the live map"]
    E --> F["Geofence or rule crossing raises an alert; dispatcher acknowledges and resolves"]
    E --> G["Dispatcher plans and dispatches trips; driver records progress"]
    G --> H["Driver or accounts records fuel and expenses; accounts approves"]
    H --> I["Trip completed; accounts reconciles approved expenses"]
    C --> J["Maintenance manager schedules services; reminders for due services and expiring documents"]
    I --> K["Fleet manager views dashboard and exports reports"]
    J --> K
    A --> L["Daily billable count; monthly statement with GST"]
```

The detailed flows are produced in the design stage (LLD).

## 8. Scope Summary

| Module | In Scope | Key Deliverables |
|---|---|---|
| Core (all modules) | Yes | Sign-in, admin MFA, role/depot access, audit, consistent lists and validation |
| M01 Tenant & access | Yes | Tenant onboarding, users, roles, depot scope, depots |
| M02 Vehicle & driver masters | Yes | Vehicle, driver and document registers; block/unblock |
| M03 Device onboarding | Yes | Device registry, binding, heartbeat check, quarantine |
| M04 Live tracking | Yes (route history pending Q-6.4) | Position intake, live map, vehicle state |
| M05 Geofences & alerts | Yes (rule types beyond geofence pending Q-6.3) | Geofences, rules, alerts, notifications |
| M06 Trip & dispatch | Yes | Trip lifecycle in console and driver workflow |
| M07 Fuel & expenses | Yes | Entry, approval, reversal, reconciliation, mileage |
| M08 Maintenance & documents | Yes | Service schedules, service log, reminders |
| M09 Reports & dashboard | Yes (profitability pending Q-6.2) | Dashboard; CSV/XLSX exports |
| M10 Subscription & support | Yes | Plans, vehicle limit, billing count, monthly statement, support cases |
| Quality & operations | Yes | Security, scale, recovery, residency, accessibility, environments, monitoring |
| M11 Sensor & driver analytics | No | Later phase (P1) |
| M12 Customer portal & freight billing | No | Later phase (P1) |
| M13 FASTag & tyre management | No | Later phase (P1) |
| M14 Diagnostics & AI | No | Later phase (P2) |
| M15 Video telematics | No | Later phase (P2) |

## 9. Proposed Project Timeline / Milestones

Indicative timeline for planning purposes. The MVP is delivered as a **single release**. Every duration and date comes from the PM; the BA does not estimate. **The figures are awaited from the PM (Q-23).**

**Estimated Duration:** Awaiting PM (Q-23)

| Phase / Milestone | Activities | Estimated duration / target date | Gate |
|---|---|---|---|
| Phase 1 | Requirement analysis & scope finalisation | Completed | G1–G2 |
| Phase 2 | Proposal and low-level design (LLD) | Awaiting PM (Q-23) | Stage 5 – G3 |
| Phase 3 | User stories, test cases and UI design | Awaiting PM (Q-23) | Stages 7–10 |
| Phase 4 | Sprint plan and build (single release) | Awaiting PM (Q-23) | G4–G5 |
| Phase 5 | Integration & QA | Awaiting PM (Q-23) | G6 |
| Phase 6 | UAT & client feedback | Awaiting PM (Q-23) | G7 |
| Phase 7 | Production release | Awaiting PM (Q-23) | G7 |

Delays in the client inputs listed in §11 may move these dates (see §17).

## 10. Key Assumptions and Open Questions

### 10.1 Assumptions

| ID | Assumption |
|---|---|
| — | Any new requirement identified after scope freeze is treated as a change request unless it is already covered by the agreed scope. |
| — | Availability, speed, data-freshness and recovery figures are pilot targets to measure, not binding acceptance criteria (agreed, Q-3.4). |
| — | Telemetry is kept 30 days online and 180 days in total (days 31–180 in archive, not searchable online). This is accepted provisionally, pending the client's legal review. |
| — | The indicative subscription plan prices are the client's own commercial terms. They are not validated by this project, and the system bills at whatever prices the platform admin sets. |
| A-002 | Sensitive identifiers to mask include at least the driver licence number. **Not yet accepted by the client.** |
| — | The client supplies the third-party accounts and inputs in §11 by the agreed need-by dates. |

### 10.2 Open questions (decided by the client)

| Ref | Question | Affects |
|---|---|---|
| Q-6.1 | Is expense evidence mandatory (always / above a limit / optional)? | M07 |
| Q-6.2 | How is trip profitability handled in the MVP (manual freight per trip, or cost-only with profitability in P1)? | M09 |
| Q-6.3 | Which alert rule types besides geofence enter/exit are in the MVP? | M05 |
| Q-6.4 | Is route history / playback in the MVP? | M04 |
| Q-7.1 | What can a tenant do, and what happens to its data, in each subscription status? | M10 |
| Q-7.2 | Who raises support cases? | M10 |
| Q-7.3 | What does blocking an unsafe vehicle prevent? | M02, M06 |
| Q-7.4 | Who starts and completes trips, and who records stops? | M06 |
| A-002 | Full list of sensitive identifiers to mask | Security |

Answers that add to the agreed scope after it is approved go through change control (§13).

## 11. Dependencies (client and third-party)

Need-by dates come from the PM's plan (Q-23).

| ID | Dependency | Owner | Needed by |
|---|---|---|---|
| Q-8.1 | Named GPS device protocols/models and vendor APIs, with protocol documents and sample data; who holds device/SIM and vendor-API credentials | Client | Before LLD — date awaiting PM (Q-23) |
| Q-8.4 | Document types tracked for expiry, and reminder lead time | Client | Before LLD — date awaiting PM (Q-23) |
| Q-9.2 | GST rate and statement fields (GSTIN, SAC code) | Client finance | Before LLD — date awaiting PM (Q-23) |
| Q-14 | Map provider (with licence) and email provider; provider accounts and sender domain | Client | Before LLD — date awaiting PM (Q-23) |
| Hardware | GPS hardware, installation and SIM cards | Client (separate workstream) | Before pilot — date awaiting PM (Q-23) |
| Test devices | Devices or vendor test accounts for integration testing in UAT | Client | Before integration testing — date awaiting PM (Q-23) |
| Legal review | Driver-location privacy obligations (notice, access, deletion) and confirmation of 30/180-day retention | Client legal | Before rollout |
| Compliance | Regulatory validation, including whether AIS-140 applies, by qualified specialists | Client | Before rollout |
| Q-11.2 | Definition of "scheduled available time" for the utilisation KPI | Client | Before pilot |
| Sign-off turnaround | Timely client review and approval at each stage (LLD, UI design, UAT) | Client | Per PM plan (Q-23) |

## 12. Constraints

- **Data residency:** all customer and telemetry data, backups and logs are stored and processed in India.
- **Hosting:** DigitalOcean, Bangalore region (BLR1), for every environment.
- **Language:** English only in the MVP.
- **Platforms:** web console and mobile-friendly web driver workflow only; no native app.
- **Notifications:** in-app and email only.
- **Billing:** monthly cycle only, in INR.
- **Units and time:** times shown in IST; INR, km, km/h, litres.
- **Accessibility:** WCAG 2.1 level AA.
- **Compliance:** the product claims no regulatory certification.

## 13. Out of Scope / Change Control

The following items are not part of the baseline scope unless specifically approved:

| # | Item | Reason (deferred / not requested / client-provided) |
|---|---|---|
| 1 | M11 Sensor & driver analytics | Deferred — phase P1 |
| 2 | M12 Customer portal & freight billing (incl. customer read-only role) | Deferred — phase P1 |
| 3 | M13 FASTag & tyre management | Deferred — phase P1 |
| 4 | M14 Diagnostics & AI | Deferred — phase P2 |
| 5 | M15 Video telematics (incl. safety manager role) | Deferred — phase P2 |
| 6 | Route history / playback | Pending client decision (Q-6.4) |
| 7 | Trip profitability | Pending client decision (Q-6.2) |
| 8 | Native driver app (Android/iOS store apps) and offline-first driver use | Not requested — mobile web only |
| 9 | Multilingual UI | Deferred beyond MVP |
| 10 | Annual billing cycle | Not in MVP |
| 11 | SMS, WhatsApp and push notifications | Not in MVP |
| 12 | Feature differences between plans | Later phases only; all MVP modules on every plan |
| 13 | Online search of archived telemetry (days 31–180) | Not requested |
| 14 | GPS hardware, procurement, installation, SIM | Client-provided / separate workstream |
| 15 | Map licence and email provider accounts | Client-provided |
| 16 | Regulatory certification (incl. AIS-140) | Client's specialists |
| 17 | Marketplace / load matching, lending, automated vehicle control, route optimisation, payroll, full accounting ERP, video capture, predictive maintenance, automatic tax filing | Explicitly excluded |
| 18 | Payment gateway / online payment of statements | Not requested |
| 19 | Data migration from existing systems | Not requested |
| 20 | Enterprise expansion beyond the 10–200 vehicles per tenant market | Future, after pilot |
| 21 | Business KPIs as system functions (reconciliation, on-time maintenance, adoption, utilisation) | Pilot measures, not system functions |
| 22 | App-store publishing | No native app |

Any new requirement that affects scope, timeline, resources, architecture or third-party dependencies goes through the change-control process (Rule 02): CR candidate → impact assessment → client decision → new scope version.

## 14. Expected Project Deliverables

At project completion, Transport Telematics & Fleet Management is expected to deliver:

| # | Deliverable | Format / location | Gate |
|---|---|---|---|
| 1 | Low-level design, application flows and API contract | Design documents | G3 |
| 2 | User stories and acceptance criteria | Project documents | Stage 7 |
| 3 | UI designs | Design tool | Stage 9 |
| 4 | Test-case baseline | QA documents | Stage 10 |
| 5 | Web console and mobile-friendly driver workflow | Web application | G5 |
| 6 | API and telemetry services (device gateway, vendor intake, stream processor, background worker) | Deployable services | G5 |
| 7 | Dev, UAT and production environments in India | DigitalOcean BLR1 | G4–G7 |
| 8 | Security evidence: dependency scan and penetration test reports | Security reports | G6 |
| 9 | Load-test and restore-drill results | Test reports | G6 |
| 10 | QA/UAT build | UAT environment | G6 |
| 11 | Production release build and release notes | Production environment | G7 |
| 12 | Handover: deployment and rollback runbook, monitoring dashboards | Operations documents | G7 |

## 15. High-Level Architecture

Indicative summary of the approved HLD v0.2; the HLD is binding.

```mermaid
architecture-beta
    group ext(internet)[Users and external]
    service users(internet)[Console users and drivers] in ext
    service devices(internet)[GPS devices and vendor APIs] in ext
    service email(internet)[Email provider TBC] in ext
    service maps(internet)[Map provider TBC] in ext

    group do(cloud)[DigitalOcean BLR1 India]
    service web(internet)[Web app] in do
    service api(server)[API] in do
    service ingest(server)[Device gateway and vendor intake] in do
    service kafka(server)[Managed Kafka] in do
    service proc(server)[Stream processor] in do
    service worker(server)[Background worker] in do
    service pg(database)[PostgreSQL PostGIS] in do
    service spaces(disk)[Spaces object storage] in do

    users:R --> L:web
    web:R --> L:api
    web:T --> B:maps
    devices:R --> L:ingest
    ingest:R --> L:kafka
    kafka:R --> L:proc
    proc:B --> T:pg
    api:B --> T:pg
    worker:B --> T:spaces
    worker:R --> L:email
```

| Layer | Approach (from the approved HLD) |
|---|---|
| Front end | One responsive React + TypeScript web app for the console and the driver workflow |
| Back end | NestJS modular monolith (one module per M01–M10), with separate services for device intake, vendor intake, stream processing and background jobs |
| Real-time | Live map and in-app notifications pushed over WebSocket |
| Telemetry | Positions buffered in managed Kafka for burst handling and replay; processed in device order |
| Data | Managed PostgreSQL with PostGIS (geofences) and daily-partitioned telemetry; private object storage for evidence, exports and archives |
| Multi-tenancy | Shared database with tenant isolation enforced in the application and by database row-level security |
| Security | Email + password, TOTP MFA for admins, revocable sessions, TLS everywhere, encryption at rest, signed time-limited file links, audit trail, dependency scans and a penetration test before release |
| Hosting & operations | DigitalOcean BLR1 only; separate dev, UAT and production; primary + standby database with daily backups and 7-day point-in-time restore; quarterly restore drill; monitoring and logs hosted in India |
| Scale | Designed for 10,000 vehicles reporting every 30 s with bursts of 1,000 events/s, confirmed by a UAT load test before the pilot |

Known architecture trade-offs, shared for transparency: a single India region means a region-wide cloud outage cannot fail over within India; older device protocols may need a private APN/VPN where encryption is not supported (depends on Q-8.1).

## 16. Requirement Traceability

Every item in this document is traced in the requirement register (`docs/roles/ra/requirements/requirement-register.md`, v0.4) using the pod IDs `REQ-FR-###` / `REQ-NFR-###` (Rule 03), and in the approved Scope Document v0.2 with acceptance criteria `AC-001` to `AC-104`. This document does not assign its own requirement IDs.

## 17. Terms & Conditions

- Tamilzorous Private Limited will develop the modules and features as specified in the approved project proposal / scope document.
- Any additional requirements outside the agreed scope will be considered new requests and will be subject to additional charges.
- Payments will be made upon delivery, and payment must be released within 15 days of work completion.
- A support period of one month will be provided for bug fixes within the agreed scope. Any additional changes or enhancements will be charged separately.
- Tamilzorous Private Limited will maintain the confidentiality of client data. Any delays caused by client dependencies may impact the agreed timelines.
- Either party may terminate this agreement by providing a 30-day written notice.
- This agreement is governed by and shall be interpreted in accordance with the laws of India.

## 19. Revision History

| S. No | MODIFICATIONS | AUTHOR | DATE | Version / reason (Q-### / CR-###) |
|---|---|---|---|---|
| 1 | Initial proposal from approved Scope v0.2 and HLD v0.2; timeline and need-by dates awaiting PM | BA | 12-12-2026 | v0.1 / Q-23 |
