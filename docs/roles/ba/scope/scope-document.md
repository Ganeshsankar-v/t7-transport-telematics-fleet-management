# Project Scope Document — Transport Telematics & Fleet Management

**TZ_<YYMM>_P_<NN>_Transport_Telematics_Fleet_Management_Scope** *(REF NO to be issued)*

**REF NO:** To be issued (no signed proposal exists yet to reuse)
**DATE:** 12/12/2026

| Prepared by: |
|---|
| Name: to be issued <br> Business Analyst <br> Tamilzorous Private Limited <br> 10, Second Floor, Tidel Neo, Karuppur (Po), Omalur (Tk) <br> Salem (Dt), Tamil Nadu 636502 <br> Mobile: to be issued <br> Email id: to be issued |

| Field | Value |
|---|---|
| Document type | Scope |
| Project | Transport Telematics & Fleet Management (T7) |
| Client | Mohan |
| Version | v0.2 |
| Status | Approved — v3, 2026-12-14 (onboarding app) |
| Author (role) | BA |
| Reviewers (roles) | SA, PM, QA, SEC, OPS; then CLIENT |
| Approval ref | — (recorded by the portal) |
| Change reason | v0.2: Q-18 answer applied (single release); timeline figures requested in Q-19 |
| Sources | Requirement Register v0.4 (`docs/roles/ra/requirements/requirement-register.md`); Understanding Document v0.2 (`docs/roles/ba/understanding/understanding-document.md`); HLD v0.2 (`docs/roles/sa/architecture/hld.md`). No signed proposal (`SRC-###`) exists. |

> Owner: BA · Skill: `scope-document-generation` · Gate: G2 · Save as `docs/roles/ba/scope/scope-document.md`

**How to read this document.** Every line traces to a `REQ-FR-###` / `REQ-NFR-###` or `BR-###` in the Requirement Register v0.4, or to a recorded client answer (`Q-n.m`). `AC-###` are the acceptance criteria for this baseline. Items marked **Open — Q-n** are in scope only for the part already agreed; the open behaviour is not baselined until the client answers (see §10.2). This document adds no requirement of its own.

---

## 1. Project Overview

The client is building a multi-tenant, subscription-based (SaaS) platform for transport operators with roughly 10–200 vehicles per tenant. It combines GPS telematics with day-to-day fleet operations: live tracking, geofences and alerts, trip planning and dispatch, fuel and expense control, maintenance and document reminders, and reports (SRC-001 §1; Understanding §1).

Tenant users (tenant admin, fleet manager, dispatcher, accounts, maintenance manager) work in a web console, each limited to their role and depot scope. Drivers use a responsive mobile-web workflow and see only the work assigned to them. Platform staff (platform admin and the installer, a platform/vendor role) onboard tenants, register and bind GPS devices, assign subscription plans, bill tenants monthly per vehicle and record support cases (REQ-FR-001 to -003; BR-001; Q-4.2).

GPS positions arrive both directly from supported devices and from supported GPS vendor APIs. Each position is attributed to the tenant and vehicle bound at the event time, validated, de-duplicated, and shown on a live map with the vehicle's state; alerts are notified in-app and by email (REQ-FR-030 to -043; Q-2.1, Q-2.2).

This scope covers the **MVP (phase P0), modules M01–M10** only. P1/P2 modules M11–M15 and the other items in §13 are out of scope. The software only is in scope; GPS hardware, installation, SIM, mapping licences and regulatory certification are separate workstreams (SRC-001 §3, §4, §7).

## 2. Project Objectives

The primary objectives of Transport Telematics & Fleet Management are:

| # | Objective | Measure of success | REQ |
|---|---|---|---|
| 1 | Show where every vehicle is and whether its data is current | Pilot target (non-binding): ≥ 95% of online devices have a position no older than 60 s; event-to-dashboard p95 ≤ 10 s | REQ-FR-030 to -038; REQ-NFR-014, -015 |
| 2 | Alert operators to geofence and rule transitions and let them act on them | One notification per rule transition; acknowledgement audited | REQ-FR-040 to -045 |
| 3 | Plan, dispatch and close trips without double-booking | Overlapping vehicle/driver assignments rejected at planning and dispatch | REQ-FR-046 to -055 |
| 4 | Capture, approve and reconcile fuel and expenses by trip | Business KPI (pilot): 90% of expenses reconciled within 2 days | REQ-FR-056 to -063 |
| 5 | Keep services and document renewals on time | Business KPI (pilot): 90% of maintenance completed on time | REQ-FR-064 to -068 |
| 6 | Report trips, costs and downtime within each user's scope | Report cost totals reconcile with approved entries | REQ-FR-069 to -073 |
| 7 | Onboard, bill and support tenants with strict isolation | Cross-tenant isolation tests pass; billing counts reproducible | REQ-FR-011, -075 to -082; REQ-NFR-001 |

Pilot measures are not binding acceptance criteria (Q-3.4: "Pilot targets only"); binding NFRs for them are set after the pilot. The utilisation KPI waits for the client's definition of "scheduled available time" (Q-11.2).

## 3. Scope of Work

Increment: the MVP is delivered as a **single release** covering every row (Q-18, PM answer).

| S.NO | Module | Scope | Platform(s) | REQ IDs | Increment |
|---|---|---|---|---|---|
| 1 | Cross-cutting (core) | Sign-in, role and depot scope, driver own-work only, audited support access, actor/time stamping, list conventions, validation, conflicts, honest "unavailable", unsaved-change warning | Web, Drv, API | REQ-FR-001 to -010, -083 | Single release |
| 2 | M01 Tenant & access | Tenant onboarding, user invite, roles and depot scope, depots, deactivation and session revocation | Web, API | REQ-FR-011 to -016 | Single release |
| 3 | M02 Vehicle & driver masters | Vehicles, drivers, documents with expiry, driver/depot assignment, block/unblock | Web, API | REQ-FR-017 to -023 | Single release |
| 4 | M03 Device onboarding | Device registry, binding, heartbeat verification, unbinding, quarantine of unknown-device data | Web, API, Int | REQ-FR-024 to -029 | Single release |
| 5 | M04 Live tracking | Ingestion from devices and vendor APIs, attribution, validation, de-duplication, late events, live map and vehicle state | Web, API, Int | REQ-FR-030 to -038 (REQ-FR-039 pending Q-6.4) | Single release |
| 6 | M05 Geofences & alerts | Geofences, alert rules, transition detection, in-app + email notification, acknowledge/resolve with audit | Web, API | REQ-FR-040 to -045 | Single release |
| 7 | M06 Trip & dispatch | Plan, validate, dispatch, driver progress, stops, completion, cancellation, no reopen | Web, Drv, API | REQ-FR-046 to -055 | Single release |
| 8 | M07 Fuel & expenses | Fuel and expense entry with evidence, approval, lock and reversal, resubmission, reconciliation, mileage | Web, Drv, API | REQ-FR-056 to -063 | Single release |
| 9 | M08 Maintenance & documents | Service schedules by date/km, due calculation, service log, reset, reminders | Web, API | REQ-FR-064 to -068 | Single release |
| 10 | M09 Reports & dashboard | Fleet-status dashboard, CSV/XLSX exports, filters, scoped exports, totals from approved entries | Web, API | REQ-FR-069 to -073 (REQ-FR-074 pending Q-6.2) | Single release |
| 11 | M10 Subscription & support | Plans, subscription view and change request, vehicle limit, daily billable count, monthly statement, no silent deletion, support cases | Web, API | REQ-FR-075 to -082 | Single release |
| 12 | Non-functional | Security, audit, scale, reliability, recovery, data, residency, localisation, platforms, accessibility, environments, observability, usability | All | REQ-NFR-001 to -031 | Single release |

Platform key: **Web** = web console · **Drv** = responsive mobile-web driver workflow · **API** = server · **Int** = device or vendor integration.

## 4. Functional Scope

### 4.1 Cross-cutting (core) — REQ: REQ-FR-001 to -010, REQ-FR-083

**Objective**
Every user signs in, sees and changes only what their role and depot scope allow, and every list, form and change behaves consistently.

**Functional Flow**
User signs in with email and password (MFA for admins) → system checks tenant membership, role and depot scope → user works on permitted data → every change records actor and time.

**Features**

| Component | Subcomponent / Feature | Remarks | REQ |
|---|---|---|---|
| Access | Sign-in with email and password | All users, console and driver | REQ-FR-083 |
| Access | Authenticated tenant membership + role + depot scope for every action | Deny otherwise | REQ-FR-001 |
| Access | Permissions per role | BR-001 matrix | REQ-FR-002 |
| Access | Driver sees only assigned work | | REQ-FR-003 |
| Support | Time-limited, audited platform support access | | REQ-FR-004 |
| Records | Actor and timestamp on every create/update | | REQ-FR-005 |
| Lists | Search, filters, sorting, pagination | Every list | REQ-FR-006 |
| Validation | Server-side validation with field-level errors | BR-018 error categories | REQ-FR-007 |
| Concurrency | Conflict on stale version or duplicate record | | REQ-FR-008 |
| Integrations | Retry or show "unavailable"; never fabricate data | | REQ-FR-009 |
| Forms | Unsaved-change warning | | REQ-FR-010 |

**Scope**
- Email + password for every user; MFA for platform and tenant admins (REQ-NFR-003).
- Error responses use the client-stated categories in BR-018 (final API design is the SA's).

### 4.2 M01 Tenant & access — REQ: REQ-FR-011 to -016

**Objective**
Platform admin onboards tenants; tenant admin controls users, roles, depot scope and depots.

**Functional Flow**
Platform admin onboards tenant → tenant admin sets up depots → invites users by name and email → assigns role and depot scope → deactivates users who leave (their sessions are rejected).

**Features**

| Component | Subcomponent / Feature | Remarks | REQ |
|---|---|---|---|
| Tenants | Onboard a tenant | Platform admin | REQ-FR-011 |
| Users | Invite by name and email | Email unique in tenant; name 2–120 chars; status invited / active / disabled (BR-002) | REQ-FR-012 |
| Users | Assign role and depot scope | Scope no wider than the assigner's (BR-002) | REQ-FR-013 |
| Depots | Manage depots | "Delete" means deactivate where history exists (BR-003) | REQ-FR-014 |
| Users | Deactivate account | | REQ-FR-015 |
| Sessions | Reject revoked sessions, incl. deactivated users | | REQ-FR-016 |

**Scope**
- Tenant admin role and platform admin role as defined in BR-001.

### 4.3 M02 Vehicle & driver masters — REQ: REQ-FR-017 to -023

**Objective**
Fleet manager keeps the register of vehicles, drivers and their documents, and assigns drivers and depots.

**Functional Flow**
Register vehicle and driver → record documents with expiry → assign driver and depot → block a vehicle if unsafe.

**Features**

| Component | Subcomponent / Feature | Remarks | REQ |
|---|---|---|---|
| Vehicles | Register vehicle: registration no., type, capacity, odometer, depot | Registration upper case, unique per tenant; capacity and odometer non-negative; depot required (BR-004) | REQ-FR-017, -018 |
| Drivers | Register driver: name, licence number, licence expiry | | REQ-FR-019 |
| Drivers | Flag expired licence | | REQ-FR-020 |
| Documents | Vehicle and driver documents with expiry dates | **Document types awaited from client (Q-8.4)** | REQ-FR-021 |
| Assignment | Assign driver and depot to vehicle | | REQ-FR-022 |
| Safety | Block / unblock unsafe vehicle | **Effect of block open (Q-7.3)** | REQ-FR-023 |

**Dependencies**
- Document types list from the client (Q-8.4).

### 4.4 M03 Device onboarding — REQ: REQ-FR-024 to -029

**Objective**
The installer (platform/vendor role, Q-4.2) gets a GPS device reporting against the right tenant vehicle.

**Functional Flow**
Register device → bind to vehicle with installation time → verify heartbeat → unbind on replacement.

**Features**

| Component | Subcomponent / Feature | Remarks | REQ |
|---|---|---|---|
| Devices | Register device with globally unique identifier and supported protocol | Status pending → active → retired (BR-005); **protocol list awaited (Q-8.1)** | REQ-FR-024 |
| Binding | Bind device to a tenant vehicle with installation time | | REQ-FR-025 |
| Binding | At most one active binding per device and per vehicle | | REQ-FR-026 |
| Verification | Show whether heartbeat received | | REQ-FR-027 |
| Binding | Unbind on replacement | | REQ-FR-028 |
| Quarantine | Data from unknown devices quarantined, attributed to no tenant | | REQ-FR-029 |

**Dependencies**
- Named device protocols/models and vendor APIs with protocol documents and samples (Q-8.1).

### 4.5 M04 Live tracking — REQ: REQ-FR-030 to -038 (REQ-FR-039 pending Q-6.4)

**Objective**
Dispatchers see each vehicle on a map with current, trustworthy data.

**Functional Flow**
Device or vendor API sends position → system attributes it to the tenant and vehicle bound at event time → rejects malformed and duplicate data → keeps late data in history without overwriting newer state → map shows position, state, speed, ignition and last update.

**Features**

| Component | Subcomponent / Feature | Remarks | REQ |
|---|---|---|---|
| Ingestion | Direct device protocols and GPS vendor APIs | Q-2.1 "Both"; named list Q-8.1 | REQ-FR-030 |
| Ingestion | Store-and-forward data from devices reconnecting | | REQ-NFR-017 |
| Attribution | Tenant and vehicle from binding valid at event time | | REQ-FR-031 |
| Validation | Reject latitude outside −90…90 or longitude outside −180…180 | | REQ-FR-032 |
| Validation | Discard duplicate events from the same device | | REQ-FR-033 |
| History | Late event kept in history; never overwrites newer state | | REQ-FR-034 |
| Live map | Vehicle on map with last update, speed, ignition | | REQ-FR-035 |
| Live map | Filter by depot | | REQ-FR-036 |
| State | Offline + stale last known location after no heartbeat for the threshold (initially 120 s, configurable) | BR-010; Q-5.1 | REQ-FR-037 |
| State | Offline / moving / idle / stopped / unknown | BR-010 | REQ-FR-038 |
| History | Route history for a past period | **Pending client decision (Q-6.4) — not in baseline** | REQ-FR-039 |

### 4.6 M05 Geofences & alerts — REQ: REQ-FR-040 to -045

**Objective**
Dispatchers define areas and rules, are told once when a vehicle crosses them, and act on the alert.

**Functional Flow**
Create geofence / alert rule → system detects transition → alert raised and notified in-app and by email → dispatcher acknowledges → resolves.

**Features**

| Component | Subcomponent / Feature | Remarks | REQ |
|---|---|---|---|
| Geofences | Named geofence, valid polygon or circle | | REQ-FR-040 |
| Rules | Alert rule with type, threshold where applicable, cooldown | **Rule types open (Q-6.3)**; geofence transitions are agreed | REQ-FR-041 |
| Detection | Detect geofence and rule transitions and raise alert | | REQ-FR-042 |
| Notification | In-app + email, at most one per rule transition (cooldown + dedup) | Recipients: dispatchers whose depot scope covers the vehicle (Q-11.1, client answer; RA adds to register v0.5 per Q-12) | REQ-FR-043 |
| Lifecycle | Open → acknowledged → resolved (BR-009) | | REQ-FR-044 |
| Audit | Who acknowledged and when | | REQ-FR-045 |

**Dependencies**
- Email provider named by the client (Q-14; name awaited).

### 4.7 M06 Trip & dispatch — REQ: REQ-FR-046 to -055

**Objective**
Dispatchers plan and dispatch trips with no double-booking; drivers record progress; trips close with verified end data.

**Functional Flow**
Plan trip (active, non-overlapping vehicle and driver) → dispatch (actual start) → driver updates progress, stops recorded → dispatcher confirms arrival with end time and end odometer → completed. Cancellation with reason before completion; after dispatch only by the fleet manager.

**Features**

| Component | Subcomponent / Feature | Remarks | REQ |
|---|---|---|---|
| Planning | Plan trip: vehicle, driver, origin, destination, planned start; unique trip number | | REQ-FR-046 |
| Validation | Only active vehicle and driver | **Blocked-vehicle effect open (Q-7.3)** | REQ-FR-047 |
| Validation | Reject overlapping assignments at planning and dispatch | | REQ-FR-048 |
| Dispatch | Dispatch, recording actual start | | REQ-FR-049 |
| Driver | Driver updates status of own trip | **Which transitions open (Q-7.4)** | REQ-FR-050 |
| Stops | Record stops against a trip | **Actor open (Q-7.4)** | REQ-FR-051 |
| Completion | Complete only with end time and end odometer ≥ start | | REQ-FR-052 |
| Cancellation | Cancel with reason before completion | | REQ-FR-053 |
| Cancellation | After dispatch: fleet manager only | Q-2.3 | REQ-FR-054 |
| Closure | No reopening of completed/cancelled trips | Status flow BR-006 | REQ-FR-055 |

### 4.8 M07 Fuel & expenses — REQ: REQ-FR-056 to -063

**Objective**
Drivers and accounts record fuel and expenses; accounts approves, locks and reconciles them by trip.

**Functional Flow**
Driver or accounts records fuel/expense → submitted → accounts approves (locked) or rejects with reason → rejected entries corrected and resubmitted → approved entries reconciled by trip; changes only by audited reversal.

**Features**

| Component | Subcomponent / Feature | Remarks | REQ |
|---|---|---|---|
| Entry | Driver submits expense against vehicle (optionally trip): type, amount, evidence | **Whether evidence is mandatory open (Q-6.1)** | REQ-FR-056 |
| Entry | Driver or accounts records fuel (litres, amount, odometer) and expenses | Q-4.3 | REQ-FR-057 |
| Validation | Amount and fuel litres positive; INR, 2 decimals; odometer non-negative | BR-011 | REQ-FR-058 |
| Approval | Approve, or reject with reason | Status flow BR-008 | REQ-FR-059 |
| Control | Approved entry locked; change only by audited reversal | | REQ-FR-060 |
| Correction | Correct and resubmit a rejected expense | | REQ-FR-061 |
| Reconciliation | Reconcile approved expenses by trip after closure | | REQ-FR-062 |
| Mileage | Odometer delta ÷ litres; estimates labelled; no division by zero | BR-012 | REQ-FR-063 |

### 4.9 M08 Maintenance & documents — REQ: REQ-FR-064 to -068

**Objective**
Maintenance manager keeps services on time; users are reminded of due services and expiring documents.

**Functional Flow**
Schedule service by date and/or km → system tracks latest valid odometer → reminder when due → maintenance manager logs completed service and cost → due rule resets.

**Features**

| Component | Subcomponent / Feature | Remarks | REQ |
|---|---|---|---|
| Schedule | Service by due date, due km or both | | REQ-FR-064 |
| Due calculation | From latest valid odometer; whichever comes first | BR-013 | REQ-FR-065 |
| Log | Completed service/repair with completion time and cost | | REQ-FR-066 |
| Reset | Due rule reset on completion | | REQ-FR-067 |
| Reminders | In-app + email for due services and expiring documents | **Document types and lead time awaited (Q-8.4)** | REQ-FR-068 |

### 4.10 M09 Reports & dashboard — REQ: REQ-FR-069 to -073 (REQ-FR-074 pending Q-6.2)

**Objective**
Fleet managers see fleet status and export trip, cost and downtime data within their scope.

**Functional Flow**
Open dashboard → filter by date range and depot → export report as CSV or XLSX → download scoped file.

**Features**

| Component | Subcomponent / Feature | Remarks | REQ |
|---|---|---|---|
| Dashboard | Fleet-status dashboard | Content detailed at LLD/UI design | REQ-FR-069 |
| Exports | Trip, cost and downtime reports as CSV or XLSX | | REQ-FR-070 |
| Filters | Date range (end not before start) and depot | | REQ-FR-071 |
| Scope | Exports contain only data within role and depot scope | | REQ-FR-072 |
| Totals | Cost totals from approved entries only | | REQ-FR-073 |
| Profitability | Freight revenue − approved allocated expenses (BR-014) | **Pending client decision (Q-6.2, conflict C-04) — not in baseline** | REQ-FR-074 |

### 4.11 M10 Subscription & support — REQ: REQ-FR-075 to -082

**Objective**
Platform admin assigns plans and bills tenants monthly per vehicle; tenants see their subscription; support cases are recorded.

**Functional Flow**
Platform admin assigns plan and subscribed vehicle count → tenant enables vehicles up to that count → daily snapshot of enabled billable vehicles → month end: daily pro-rata charge + GST → monthly statement.

**Features**

| Component | Subcomponent / Feature | Remarks | REQ |
|---|---|---|---|
| Plans | Assign plan (Basic / Professional / Advanced) to tenant | Indicative prices in BR-017, commercially unvalidated | REQ-FR-075 |
| Tenant view | View subscription; request change | | REQ-FR-076 |
| Limit | Enabled billable vehicles ≤ subscribed count | Q-9.1 | REQ-FR-077 |
| Billing count | Distinct enabled billable vehicles at each daily snapshot, reproducible | Snapshot at 23:59 IST (Q-16, per HLD §4.4) | REQ-FR-078 |
| Statement | Monthly statement, daily pro-rata, GST on top | BR-015; **GST rate and statement fields awaited (Q-9.2)** | REQ-FR-079 |
| Data safety | No silent deletion of tenant data on any subscription change | **Behaviour per status open (Q-7.1)** | REQ-FR-080 |
| Support | Record support cases | **Who raises them open (Q-7.2)** | REQ-FR-081 |
| Plans | All P0 modules on every plan | Q-8.2 | REQ-FR-082 |

**Dependencies**
- GST rate and statement fields (GSTIN, SAC code) from client finance (Q-9.2).

## 5. Platform / Protocol / Integration Support

| Item | Scope |
|---|---|
| Web console | All tenant and platform roles; latest two versions of Chrome, Edge, Safari, Firefox (REQ-NFR-027) |
| Driver workflow | Responsive mobile web on Android and iOS mobile browsers; no native app (REQ-NFR-027; HLD ADR-009) |
| GPS devices (direct) | Supported device protocols — **named list awaited (Q-8.1)**; TLS where the protocol allows, otherwise a protocol-specific measure or private APN/VPN (REQ-NFR-004) |
| GPS vendor APIs | Supported vendor APIs — **named list awaited (Q-8.1)** |
| Email | Alerts and reminders by email — **provider named by client (Q-14), awaited** |
| Map tiles | Base map for live map and geofence drawing — **provider and licence named by client (Q-14), awaited** |
| In-app notifications | Alerts and reminders inside the web console |
| Exports | CSV and XLSX (REQ-FR-070) |
| Hosting | India only (REQ-NFR-025); per the approved HLD, DigitalOcean BLR1 |
| Not integrated in MVP | SMS, WhatsApp, push, payment gateway, tax filing, ERP, FASTag (register §8; HLD §1.1) |

## 6. Acceptance Criteria

Criteria use only the register, its business rules and recorded client answers. Where behaviour is open, the criterion covers only the agreed part and the open point is in §10.2.

### 6.1 Cross-cutting

| AC | Module / REQ | Given | When | Then |
|---|---|---|---|---|
| AC-001 | Core / REQ-FR-001 | A request from a user who is not authenticated, not a member of the tenant, or whose role or depot scope does not permit the action | The action is attempted | It is refused (401 or 403 per BR-018) and no data changes |
| AC-002 | Core / REQ-FR-002 | The BR-001 permission matrix | Each role attempts each write and read in it | Only the operations BR-001 grants to that role succeed; every other one is refused |
| AC-003 | Core / REQ-FR-003 | A driver with assigned trips and expenses, and other drivers' work in the same tenant | The driver lists or opens trips and expenses | Only work assigned to that driver is returned |
| AC-004 | Core / REQ-FR-004 | A platform admin with a time-limited support grant for a tenant | The admin accesses the tenant during and after the grant period | Access works only during the grant; access after expiry is refused; every access is in the audit trail with actor and time |
| AC-005 | Core / REQ-FR-005 | Any create or update | The record is saved | The record holds the acting user and the timestamp |
| AC-006 | Core / REQ-FR-006 | Any list | The user searches, filters, sorts or changes page | The list shows only matching records, in the chosen order, one page at a time |
| AC-007 | Core / REQ-FR-007 | Input that breaks a validation rule | It is submitted | The server rejects it with 400 and field-level errors, and the body carries code, message, field errors and request id (BR-018) |
| AC-008 | Core / REQ-FR-008 | A record changed by someone else since the user loaded it, or input that would create a duplicate record | The user saves | The save is rejected with 409 and the stored record is unchanged |
| AC-009 | Core / REQ-FR-009 | An integration that is unavailable | Data from it is needed | The system retries or shows the data as unavailable, and no fabricated value is displayed |
| AC-010 | Core / REQ-FR-010 | A form with unsaved changes | The user leaves the form | A warning is shown before the changes are lost |
| AC-011 | Core / REQ-FR-083 | A console user or driver with an account | They sign in with their email and password | Correct credentials give access; wrong credentials are refused |

### 6.2 M01 Tenant & access

| AC | Module / REQ | Given | When | Then |
|---|---|---|---|---|
| AC-012 | M01 / REQ-FR-011 | A platform admin | They onboard a new tenant | The tenant exists and its users can be set up within it only |
| AC-013 | M01 / REQ-FR-012, BR-002 | A tenant admin | They invite a user with name and email | The user is created with status invited; a name outside 2–120 characters or an email already used in the tenant is rejected |
| AC-014 | M01 / REQ-FR-013, BR-002 | A tenant admin | They assign a role and depot scope to a user | The role and scope are saved; a depot scope outside the assigner's own scope is rejected |
| AC-015 | M01 / REQ-FR-014, BR-003 | A tenant admin | They create, edit or remove a depot | The change is saved; a depot with linked history is deactivated, not deleted |
| AC-016 | M01 / REQ-FR-015 | An active user | The tenant admin deactivates them | The user's status is disabled and they can no longer sign in |
| AC-017 | M01 / REQ-FR-016 | A session that has been revoked, including any session of a deactivated user | Any further request is made with it | The request is rejected |

### 6.3 M02 Vehicle & driver masters

| AC | Module / REQ | Given | When | Then |
|---|---|---|---|---|
| AC-018 | M02 / REQ-FR-017, BR-004 | A fleet manager | They register a vehicle with registration number, type, capacity, odometer and depot | The vehicle is saved with the registration number in upper case; a missing depot or a negative capacity or odometer is rejected |
| AC-019 | M02 / REQ-FR-018 | A vehicle with a registration number already in the tenant | Another vehicle is registered with the same number (any letter case) | The registration is rejected |
| AC-020 | M02 / REQ-FR-019, BR-004 | A fleet manager | They register a driver | The driver is saved only with name, licence number and licence expiry date |
| AC-021 | M02 / REQ-FR-020 | A driver whose licence expiry date is in the past | The driver is viewed | The driver is flagged as having an expired licence |
| AC-022 | M02 / REQ-FR-021 | A vehicle or driver | The fleet manager records a document with an expiry date | The document and its expiry date are saved against it (document types per Q-8.4) |
| AC-023 | M02 / REQ-FR-022 | A vehicle | The fleet manager assigns a driver and a depot | The vehicle shows the assigned driver and depot |
| AC-024 | M02 / REQ-FR-023 | A vehicle | The fleet manager blocks it as unsafe, then unblocks it | The vehicle shows as blocked, then as not blocked (effect on assignment/dispatch per Q-7.3) |

### 6.4 M03 Device onboarding

| AC | Module / REQ | Given | When | Then |
|---|---|---|---|---|
| AC-025 | M03 / REQ-FR-024, BR-005 | An installer | They register a device with a device identifier and a supported protocol | The device is saved with status pending; an identifier already registered anywhere on the platform, or an unsupported protocol, is rejected |
| AC-026 | M03 / REQ-FR-025 | A registered device and a tenant vehicle | The installer binds them with an installation time | An active binding exists with that installation time; a binding without installation time is rejected |
| AC-027 | M03 / REQ-FR-026 | A device or a vehicle that already has an active binding | A second active binding is attempted for it | The binding is rejected |
| AC-028 | M03 / REQ-FR-027 | A bound device | The installer views the binding | They see whether a heartbeat from the device has been received |
| AC-029 | M03 / REQ-FR-028 | An active binding | The installer unbinds it | The binding ends, and the device and the vehicle can each be bound again |
| AC-030 | M03 / REQ-FR-029 | Data from a device that is unregistered or has no active binding | The data arrives | It is quarantined and does not appear in any tenant's data |

### 6.5 M04 Live tracking

| AC | Module / REQ | Given | When | Then |
|---|---|---|---|---|
| AC-031 | M04 / REQ-FR-030 | A bound device on a supported protocol and a vehicle reported through a supported vendor API (lists per Q-8.1) | Each sends a valid position | Both positions are accepted and shown for the right vehicles |
| AC-032 | M04 / REQ-FR-031 | A device bound to vehicle A, then rebound to vehicle B at time T | Events arrive with event times before and after T | Events before T are attributed to vehicle A's tenant and vehicle; events after T to vehicle B's |
| AC-033 | M04 / REQ-FR-032 | A position with latitude outside −90…90 or longitude outside −180…180 | It arrives | It is rejected |
| AC-034 | M04 / REQ-FR-033 | A position event already received from a device | The same event arrives again from that device | It is stored once only |
| AC-035 | M04 / REQ-FR-034, REQ-NFR-017 | A vehicle whose current position has event time t2 | An event with event time t1 < t2 arrives (late or buffered) | It is kept in history and the current position and state stay at t2 |
| AC-036 | M04 / REQ-FR-035 | A dispatcher | They open the live map | Each vehicle in their scope is shown with its last update time, speed (km/h) and ignition status |
| AC-037 | M04 / REQ-FR-036 | A dispatcher on the live map | They filter by a depot | Only that depot's vehicles are shown |
| AC-038 | M04 / REQ-FR-037, BR-010 | A vehicle with no heartbeat for longer than the offline threshold (initially 120 s) | The map is viewed | The vehicle is shown offline at its last known location, labelled stale |
| AC-039 | M04 / REQ-FR-038, BR-010 | A vehicle within the offline threshold | Its state is shown | It is moving if speed > 5 km/h; otherwise idle if ignition is on; otherwise stopped; unknown if the input is insufficient |

### 6.6 M05 Geofences & alerts

| AC | Module / REQ | Given | When | Then |
|---|---|---|---|---|
| AC-040 | M05 / REQ-FR-040 | A dispatcher | They create a named geofence | A valid polygon or circle is saved; invalid geometry is rejected |
| AC-041 | M05 / REQ-FR-041 | A dispatcher | They create an alert rule with a rule type, a threshold where the type needs one, and a cooldown | The rule is saved (rule types beyond geofence per Q-6.3) |
| AC-042 | M05 / REQ-FR-042 | An active geofence and a vehicle reporting positions | The vehicle's positions cross the geofence boundary | An alert is raised with status open |
| AC-043 | M05 / REQ-FR-043; Q-11.1 | An alert raised for a rule transition | Notifications are sent | Each dispatcher whose depot scope covers the vehicle gets one in-app notification and one email; a repeat of the same transition within the cooldown, or a duplicate event, sends no further notification |
| AC-044 | M05 / REQ-FR-044, BR-009 | An open alert | The dispatcher acknowledges it, then resolves it | Its status moves open → acknowledged → resolved |
| AC-045 | M05 / REQ-FR-045 | An open alert | A dispatcher acknowledges it | The audit trail records who acknowledged it and when |

### 6.7 M06 Trip & dispatch

| AC | Module / REQ | Given | When | Then |
|---|---|---|---|---|
| AC-046 | M06 / REQ-FR-046 | A dispatcher | They plan a trip with vehicle, driver, origin, destination and planned start | The trip is saved as planned with a trip number unique in the tenant |
| AC-047 | M06 / REQ-FR-047 | A vehicle or driver that is not active | It is used to plan or dispatch a trip | The trip is rejected (blocked-vehicle effect per Q-7.3) |
| AC-048 | M06 / REQ-FR-048 | A vehicle or driver already on a trip with an overlapping time | Another trip using it is planned or dispatched | It is rejected with a conflict |
| AC-049 | M06 / REQ-FR-049 | A planned trip | The dispatcher dispatches it | The status becomes dispatched and the actual start is recorded |
| AC-050 | M06 / REQ-FR-050 | A driver with an assigned trip | They update its status; or try to update another driver's trip | Their own trip's status is updated; the other trip is refused (allowed transitions per Q-7.4) |
| AC-051 | M06 / REQ-FR-051 | A trip in progress | A stop is recorded against it | The stop is saved on the trip (actor per Q-7.4) |
| AC-052 | M06 / REQ-FR-052 | A trip in progress | The dispatcher confirms arrival | The trip completes only when an end time and an end odometer not lower than the start odometer are entered; otherwise it is rejected |
| AC-053 | M06 / REQ-FR-053 | A trip not yet completed | It is cancelled | Cancellation succeeds only with a reason |
| AC-054 | M06 / REQ-FR-054 | A dispatched trip | A user other than a fleet manager tries to cancel it; then a fleet manager cancels it with a reason | The first attempt is refused; the fleet manager's cancellation succeeds |
| AC-055 | M06 / REQ-FR-055, BR-006 | A completed or cancelled trip | Anyone tries to reopen it | It is refused |

### 6.8 M07 Fuel & expenses

| AC | Module / REQ | Given | When | Then |
|---|---|---|---|---|
| AC-056 | M07 / REQ-FR-056 | A driver | They submit an expense against a vehicle (optionally a trip) with type, amount and evidence | The expense is saved as submitted with its evidence (whether evidence is mandatory per Q-6.1) |
| AC-057 | M07 / REQ-FR-057; Q-4.3 | A driver or an accounts user | They record a fuel purchase with litres, amount and odometer | The fuel entry is saved |
| AC-058 | M07 / REQ-FR-058, BR-011 | An expense or fuel entry | The amount is zero or negative, the fuel litres are zero or negative, or the amount has more than 2 decimals | The entry is rejected |
| AC-059 | M07 / REQ-FR-059, BR-008 | A submitted expense | Accounts approves it, or rejects it | Approval sets it to approved; rejection succeeds only with a reason |
| AC-060 | M07 / REQ-FR-060 | An approved expense | Anyone tries to edit it; accounts reverses it | Editing is refused; the reversal is recorded with actor and time in the audit trail |
| AC-061 | M07 / REQ-FR-061 | A rejected expense | The submitter corrects and resubmits it | It returns to submitted |
| AC-062 | M07 / REQ-FR-062 | A closed trip with expenses in several statuses | Accounts reconciles the trip | Only approved expenses of that trip are reconciled |
| AC-063 | M07 / REQ-FR-063, BR-012 | A vehicle with valid odometer readings and fuel litres | Mileage is calculated | Mileage = odometer delta ÷ litres; a purchase-based estimate is labelled as an estimate; with zero litres no value is divided and none is shown |

### 6.9 M08 Maintenance & documents

| AC | Module / REQ | Given | When | Then |
|---|---|---|---|---|
| AC-064 | M08 / REQ-FR-064 | A maintenance manager | They schedule a service | It is saved with a due date, a due km or both; with neither it is rejected |
| AC-065 | M08 / REQ-FR-065, BR-013 | A service with both a due date and a due km | Either the date or the vehicle's latest valid odometer reaches its limit first | The service is due at that point |
| AC-066 | M08 / REQ-FR-066 | A due service | The maintenance manager logs it as completed | The completion time and cost are saved |
| AC-067 | M08 / REQ-FR-067 | A service with a due rule | It is completed | The due rule is reset |
| AC-068 | M08 / REQ-FR-068 | A service that is due, or a document about to expire | The reminder is triggered | An in-app notification and an email are sent (document types and lead time per Q-8.4) |

### 6.10 M09 Reports & dashboard

| AC | Module / REQ | Given | When | Then |
|---|---|---|---|---|
| AC-069 | M09 / REQ-FR-069 | A fleet manager | They open the dashboard | The fleet status is shown for the vehicles within their role and depot scope only |
| AC-070 | M09 / REQ-FR-070 | A fleet manager | They export the trip, cost or downtime report as CSV or as XLSX | A file in the chosen format is produced |
| AC-071 | M09 / REQ-FR-071 | A report or the dashboard | A date range and a depot are selected | Only data in that range and depot is shown; an end date before the start date is rejected |
| AC-072 | M09 / REQ-FR-072 | A user with a limited depot scope | They export a report | The file contains only data within their role and depot scope |
| AC-073 | M09 / REQ-FR-073 | Expenses in submitted, approved, rejected and reversed statuses | A cost report is produced | Totals equal the sum of approved entries only |

### 6.11 M10 Subscription & support

| AC | Module / REQ | Given | When | Then |
|---|---|---|---|---|
| AC-074 | M10 / REQ-FR-075 | A platform admin and a tenant | They assign a plan (Basic, Professional or Advanced) with a subscribed vehicle count | The tenant's subscription shows that plan and count |
| AC-075 | M10 / REQ-FR-076 | A tenant admin | They view the subscription and submit a change request | The subscription is shown and the request is recorded |
| AC-076 | M10 / REQ-FR-077; Q-9.1 | A tenant at its subscribed vehicle count | One more billable vehicle is enabled | It is rejected |
| AC-077 | M10 / REQ-FR-078, BR-015 | A day's daily snapshot (23:59 IST) | The billable count is computed, and computed again from the same inputs | The count is the distinct enabled billable vehicles at the snapshot, and both computations give the same number |
| AC-078 | M10 / REQ-FR-079, BR-015 | A month of daily snapshots and a monthly unit price | The monthly statement is generated | Charge = Σ (daily count × monthly unit price ÷ days in month), with GST added on top at the rate confirmed by client finance (Q-9.2) |
| AC-079 | M10 / REQ-FR-080 | A tenant with data | Its subscription is changed in any way | No tenant data is deleted (behaviour per status per Q-7.1) |
| AC-080 | M10 / REQ-FR-081 | A support case for a tenant | It is recorded | The case is saved against the tenant (raiser per Q-7.2) |
| AC-081 | M10 / REQ-FR-082; Q-8.2 | A tenant on any of the three plans | Its users use the system | Every MVP module M01–M10 is available to them |

### 6.12 Non-functional

| AC | Module / REQ | Given | When | Then |
|---|---|---|---|---|
| AC-082 | Security / REQ-NFR-001 | Users of tenant A and data of tenant B | The cross-tenant isolation tests run | No tenant-A user can read or change any tenant-B record |
| AC-083 | Security / REQ-NFR-002 | A request or event carrying a tenant value different from the authenticated identity or device binding | It is processed | The sent value is ignored and the tenant comes from the identity or binding |
| AC-084 | Security / REQ-NFR-003 | A platform admin or tenant admin | They sign in | Access needs the MFA step after email and password |
| AC-085 | Security / REQ-NFR-004 | Client and vendor-API traffic | A connection is made | It uses TLS; a legacy device protocol without encryption uses a protocol-specific measure or private APN/VPN |
| AC-086 | Security / REQ-NFR-005 | Stored data and backups | OPS/SEC review the environment | Evidence shows encryption at rest for both |
| AC-087 | Security / REQ-NFR-006 | A stored file (for example expense evidence) | It is accessed | It is reachable only through a signed, time-limited URL; an expired URL or direct access is refused |
| AC-088 | Security / REQ-NFR-007 | A client exceeding the request limit | It sends another request | It gets HTTP 429 |
| AC-089 | Security / REQ-NFR-008 | Any error | The response is returned | It contains no secret and no internal stack trace |
| AC-090 | Security / REQ-NFR-009 | A user not authorised to see a sensitive identifier (at least the driver licence number, A-002) | They view the record | The identifier is masked |
| AC-091 | Security / REQ-NFR-010 | A release candidate for production | Before production release | A dependency scan and a penetration test have been run and their reports are on record |
| AC-092 | Audit / REQ-NFR-011 | Support access, alert acknowledgement, expense approval or reversal | It happens | An audit event records the actor and time |
| AC-093 | Scale / REQ-NFR-016 | 10,000 vehicles reporting every 30 s, with a burst of 1,000 events/s | The load test runs | The system sustains the load and accepts the events |
| AC-094 | Recovery / REQ-NFR-019; Q-16 | The production environment | Backups and drills are checked | Daily backups with 7-day point-in-time restore exist, and a restore drill is run quarterly in UAT with RPO/RTO recorded |
| AC-095 | Data / REQ-NFR-020 | Any timestamp | It is stored and displayed | It is stored in UTC and displayed in IST |
| AC-096 | Data / REQ-NFR-021 | Money, distance, speed and volume | They are shown | They are in INR, km, km/h and litres |
| AC-097 | Data / REQ-NFR-022; Q-16 | Telemetry of different ages | Retention runs | Telemetry up to 30 days is in hot storage, days 31–180 in archive, and none is kept beyond 180 days (pending client legal review) |
| AC-098 | Residency / REQ-NFR-025 | All customer and telemetry data, backups and logs | Their location is checked | They are stored and processed in India |
| AC-099 | Localisation / REQ-NFR-026 | The console and the driver workflow | They are used | The UI is in English |
| AC-100 | Platforms / REQ-NFR-027 | The latest two versions of Chrome, Edge, Safari, Firefox, and Android and iOS mobile browsers | The console and driver workflow are tested on each | They work on all of them |
| AC-101 | Accessibility / REQ-NFR-028 | The console and the driver workflow | They are audited | They conform to WCAG 2.1 level AA |
| AC-102 | Environments / REQ-NFR-029 | The project | Environments are checked | Separate dev, UAT and production environments exist, each with its own database |
| AC-103 | Observability / REQ-NFR-030 | The production environment | Monitoring is checked | Ingestion lag, queue depth, data freshness, API errors, notification failures, database saturation and cloud cost are monitored |
| AC-104 | Usability / REQ-NFR-031 | Any list | It is empty, loading or fails | A distinct empty, loading or error state is shown |

**NFRs without a baseline acceptance criterion:**
- REQ-NFR-012, -013, -014, -015, -018 are **pilot targets** (Q-3.4): measured and reported at the pilot, not acceptance criteria.
- REQ-NFR-023 (privacy obligations): notice, access, retention and deletion obligations come from the client's legal review; the AC is added when that arrives (§10.2).
- REQ-NFR-024 (compliance, AIS-140 applicability): validated by the client's qualified specialists outside the software scope (§11).

## 7. End-to-End User Journey

The detailed flows (`FLOW-###`) are produced at the LLD stage.

```mermaid
flowchart TD
    A["Platform admin onboards tenant and assigns plan"] --> B["Tenant admin sets up depots, invites users, assigns roles and scope"]
    B --> C["Fleet manager registers vehicles, drivers and documents"]
    C --> D["Installer registers GPS device and binds it to a vehicle"]
    D --> E["Positions flow in; dispatcher watches the live map"]
    E --> F["Geofence or rule transition raises an alert; dispatcher acknowledges and resolves"]
    E --> G["Dispatcher plans and dispatches trips; driver records progress"]
    G --> H["Driver or accounts records fuel and expenses; accounts approves"]
    H --> I["Trip completed; accounts reconciles approved expenses"]
    C --> J["Maintenance manager schedules services; reminders for due services and expiring documents"]
    I --> K["Fleet manager views dashboard and exports reports"]
    J --> K
    A --> L["Daily billable snapshot; monthly statement with GST"]
```

## 8. Scope Summary

| Module | In Scope | Key Deliverables | REQ IDs |
|---|---|---|---|
| Cross-cutting (core) | Yes | Sign-in, MFA for admins, role/depot authorization, audit, list and validation conventions | REQ-FR-001 to -010, -083 |
| M01 Tenant & access | Yes | Tenant onboarding, users, roles, depot scope, depots | REQ-FR-011 to -016 |
| M02 Vehicle & driver masters | Yes | Vehicle, driver and document registers; block/unblock | REQ-FR-017 to -023 |
| M03 Device onboarding | Yes | Device registry, binding, heartbeat check, quarantine | REQ-FR-024 to -029 |
| M04 Live tracking | Yes (route history pending Q-6.4) | Ingestion pipeline, live map, vehicle state | REQ-FR-030 to -038 |
| M05 Geofences & alerts | Yes (rule types beyond geofence pending Q-6.3) | Geofences, rules, alerts, notifications | REQ-FR-040 to -045 |
| M06 Trip & dispatch | Yes | Trip lifecycle in console and driver workflow | REQ-FR-046 to -055 |
| M07 Fuel & expenses | Yes | Fuel/expense entry, approval, reversal, reconciliation, mileage | REQ-FR-056 to -063 |
| M08 Maintenance & documents | Yes | Service schedules, log, reminders | REQ-FR-064 to -068 |
| M09 Reports & dashboard | Yes (profitability pending Q-6.2) | Dashboard; CSV/XLSX exports | REQ-FR-069 to -073 |
| M10 Subscription & support | Yes | Plans, vehicle limit, billing count, monthly statement, support cases | REQ-FR-075 to -082 |
| Non-functional | Yes | As §6.12 | REQ-NFR-001 to -031 |
| M11 Sensor & driver analytics | No | — (P1) | — |
| M12 Customer portal & freight billing | No | — (P1) | — |
| M13 FASTag & tyre management | No | — (P1) | — |
| M14 Diagnostics & AI | No | — (P2) | — |
| M15 Video telematics | No | — (P2) | — |

**Coverage:** REQ-FR-001 to -083 — 81 in scope with AC; REQ-FR-039 and REQ-FR-074 pending client decision (not baselined). REQ-NFR-001 to -031 — 23 in scope with AC; 5 pilot targets; REQ-NFR-023 AC pending legal review; REQ-NFR-024 a client dependency.

## 9. Proposed Project Timeline / Milestones

**Single release** (Q-18, PM answer). Duration and phase target dates: **awaiting PM — Q-19** (Q-18 confirmed the PM provides the figures but gave none). The BA does not estimate.

**Estimated Duration:** Awaiting PM (Q-19)

| Phase / Milestone | Activities | Estimated duration / target date | Gate |
|---|---|---|---|
| Phase 1 | Requirement Analysis & Scope Finalization | Awaiting PM (Q-19) | G1–G2 |
| Phase 2 | Proposal and LLD | Awaiting PM (Q-19) | Stage 5 – G3 |
| Phase 3 | User stories, test cases and UI design | Awaiting PM (Q-19) | Stages 7–10 |
| Phase 4 | Sprint plan; build (single release) | Awaiting PM (Q-19) | G4–G5 |
| Phase 5 | Integration & QA | Awaiting PM (Q-19) | G6 |
| Phase 6 | UAT & client feedback | Awaiting PM (Q-19) | G7 |
| Phase 7 | Production release | Awaiting PM (Q-19) | G7 |

## 10. Key Assumptions and Open Questions

### 10.1 Assumptions

| ID | Assumption | Acceptance evidence |
|---|---|---|
| — | Any new requirement identified after scope freeze is treated as a change request unless it is already covered by the agreed scope. | Company standard term; client confirms with this document |
| — | Proposed targets in the sources (availability, latency, freshness, RPO/RTO) are pilot targets only, not binding. | Q-3.4 client answer, confirmed with the approved register |
| — | Telemetry retention 30 days hot / 180 days archive is accepted provisionally, pending client legal review. | Q-3.1 client answer; Q-16 |
| — | Indicative plan prices (BR-017) and commercial terms are not validated. | SRC-001 §4; client confirmation pending commercially |
| A-002 | Sensitive identifiers to mask include at least the driver licence number. | **Not yet accepted** by the client — see §10.2 |

### 10.2 Open questions (not baselined until answered)

| Ref | Question | Affects | Owner | Blocking G2? |
|---|---|---|---|---|
| Q-6.1 | Is expense evidence mandatory (always / above a limit / optional)? Conflict C-03 | REQ-FR-056, AC-056 | CLIENT via BA | No |
| Q-6.2 | How is trip profitability delivered in the MVP (manual freight per trip / cost-only, profitability in P1)? Conflict C-04 | REQ-FR-074, BR-014 | CLIENT via BA | Yes |
| Q-6.3 | Which alert rule types are in the MVP? | REQ-FR-041, AC-041 | CLIENT via BA | Yes |
| Q-6.4 | Is route history/playback in the MVP? | REQ-FR-039 | CLIENT via BA | No |
| Q-7.1 | Tenant capabilities and data handling per subscription status | REQ-FR-080, AC-079 | CLIENT via BA | Yes |
| Q-7.2 | Who raises support cases? | REQ-FR-081, AC-080 | CLIENT via BA | No |
| Q-7.3 | Effect of blocking an unsafe vehicle | REQ-FR-023, -047; AC-024, AC-047 | CLIENT via BA | No |
| Q-7.4 | Who starts and completes trips; who records stops | REQ-FR-050, -051; AC-050, AC-051 | CLIENT via BA | No |
| Q-11.1 / Q-12 | Alert recipients = depot dispatchers (client answer) to be added to REQ-FR-043 in register v0.5 | REQ-FR-043, AC-043 | RA | No |
| A-002 | Full list of sensitive identifiers to mask | REQ-NFR-009, AC-090 | CLIENT via BA | No |
| Q-18 | Increment split — answered: single release | §3, §9 | PM | Closed |
| Q-19 | Duration, phase target dates and need-by dates for client inputs | §9, §11 | PM | Yes |

Blocking status follows the Requirement Register v0.4 §7, except Q-19, which blocks the timeline sections.

## 11. Dependencies (client and third-party)

Need-by dates come from the PM's plan (Q-19).

| ID | Dependency | Owner | Needed by |
|---|---|---|---|
| Q-8.1 | Named device protocols/models and GPS vendor APIs, with protocol documents and samples, and who holds device/SIM and vendor-API credentials | CLIENT (via BA) | Before LLD — date awaiting PM (Q-19) |
| Q-8.4 | Document types tracked for expiry and reminder lead time | CLIENT (via BA) | Before LLD — date awaiting PM (Q-19) |
| Q-9.2 | GST rate and statement fields (GSTIN, SAC code) | CLIENT finance (via BA) | Before LLD — date awaiting PM (Q-19) |
| Q-14 | Names of the map tile provider (with licence) and the email provider; provider accounts and sender domain | CLIENT (via BA) | Before LLD — date awaiting PM (Q-19) |
| Legal review | Driver-location privacy obligations (notice, access, deletion) and confirmation of 30/180-day retention | CLIENT legal | Before rollout (REQ-NFR-023) |
| Compliance | Regulatory validation incl. AIS-140 applicability by qualified specialists | CLIENT | Before rollout (REQ-NFR-024) |
| Q-11.2 | Definition of "scheduled available time" for the pilot utilisation KPI | CLIENT (via BA) | Before pilot |
| Hardware | GPS hardware, installation, SIM | CLIENT (separate workstream) | Before pilot — date awaiting PM (Q-19) |
| Test devices | Devices or vendor-API test accounts for integration testing in UAT | CLIENT | Before integration testing — date awaiting PM (Q-19) |

## 12. Constraints

- **Data residency:** all customer and telemetry data stored and processed in India (REQ-NFR-025).
- **Hosting:** per the approved HLD, DigitalOcean BLR1 for every environment (HLD ADR-001).
- **Language:** English only in the MVP (REQ-NFR-026).
- **Platforms:** web console and responsive mobile-web driver workflow only; no native app (REQ-NFR-027; HLD ADR-009).
- **Notifications:** in-app and email only (Q-2.2).
- **Billing:** monthly cycle only; INR (BR-015, BR-016).
- **Units and time:** UTC stored, IST shown; INR, km, km/h, litres (REQ-NFR-020, -021).
- **Accessibility:** WCAG 2.1 AA (REQ-NFR-028).
- **Compliance:** the product claims no regulatory certification (REQ-NFR-024).
- **Targets:** all source targets and commercial terms are proposed, not approved; performance targets are pilot targets (Q-3.4).

## 13. Out of Scope / Change Control

The following items are not part of the baseline scope unless specifically approved:

| # | Item | Reason (deferred / not requested / client-provided) |
|---|---|---|
| 1 | M11 Sensor & driver analytics | Deferred — phase P1 (SRC-001 §5) |
| 2 | M12 Customer portal & freight billing, including the Customer read-only role | Deferred — phase P1 |
| 3 | M13 FASTag & tyre management | Deferred — phase P1 |
| 4 | M14 Diagnostics & AI | Deferred — phase P2 |
| 5 | M15 Video telematics, including the Safety manager role | Deferred — phase P2 |
| 6 | Route history / playback (REQ-FR-039) | Pending client decision (Q-6.4); enters scope only by client answer recorded before G2, or by CR after |
| 7 | Trip profitability (REQ-FR-074) | Pending client decision (Q-6.2); same rule as row 6 |
| 8 | Native driver app (Android/iOS store apps) and offline-first driver use | Not requested — responsive web only (register §8; HLD ADR-009) |
| 9 | Multilingual UI | Deferred beyond MVP (Q-3.2) |
| 10 | Annual billing cycle | Not in MVP (Q-4.4) |
| 11 | SMS, WhatsApp and push notifications | Not in MVP (Q-2.2) |
| 12 | Feature differences between plans | P1/P2 only; all P0 modules on every plan (Q-8.2) |
| 13 | Online query of archived telemetry (days 31–180) | Not requested (HLD §4.6) |
| 14 | Own GPS hardware, hardware procurement, installation, SIM | Client-provided / separate workstream (SRC-001 §3, §4) |
| 15 | Map licence and email provider accounts | Client-provided (Q-14) |
| 16 | Regulatory certification (incl. AIS-140) | Client's specialists (SRC-001 §7) |
| 17 | Marketplace / load matching, lending, automated vehicle control, route optimisation, payroll, full accounting ERP, video capture, predictive maintenance, automatic tax filing | Explicitly excluded (SRC-001 §3) |
| 18 | Payment gateway / online payment of statements | Not requested (HLD §1.1) |
| 19 | Data migration from existing systems | Not requested |
| 20 | Enterprise expansion (beyond 10–200 vehicles per tenant market) | Future market after pilot (SRC-001 §1) |
| 21 | Business KPIs as system functions (reconciliation, on-time maintenance, adoption, utilisation) | Pilot success measures, not system functions (register §8) |

Any new requirement that affects scope, timeline, resources, architecture or third-party dependencies goes through the change-control process (Rule 02): CR candidate → impact assessment → client decision → new scope version.

## 14. Expected Project Deliverables

At project completion, Transport Telematics & Fleet Management is expected to deliver:

| # | Deliverable | Format / location | Gate |
|---|---|---|---|
| 1 | Low-level design, application flows, OpenAPI contract | `docs/roles/sa/` | G3 |
| 2 | User stories and acceptance criteria | `docs/roles/ba/` | Stage 7 |
| 3 | UI designs | Design tool / `docs/roles/ux/` | Stage 9 |
| 4 | Test-case baseline | `docs/roles/qa/` | Stage 10 |
| 5 | Web console and responsive driver workflow | Web application (source in project repo) | G5 |
| 6 | API and telemetry services (device gateway, vendor ingestion, stream processor, background worker) | Source in project repo; deployable images | G5 |
| 7 | dev, UAT and production environments in India | DigitalOcean BLR1 (REQ-NFR-029) | G4–G7 |
| 8 | Security evidence: dependency scan and penetration test reports | `docs/roles/sec/` | G6 |
| 9 | Load-test and restore-drill results | `docs/roles/ops/` / `docs/roles/qa/` | G6 |
| 10 | QA/UAT build | UAT environment | G6 |
| 11 | Production release build and release notes | Production environment | G7 |
| 12 | Handover: deployment and rollback runbook, monitoring dashboards | `docs/roles/ops/deployment/` | G7 |

No app-store releases are included (no native app).

## 15. High-Level Architecture

Indicative summary of the approved HLD v0.2; the HLD is binding.

```mermaid
architecture-beta
    group ext(internet)[Users and external]
    service users(internet)[Console users and drivers] in ext
    service devices(internet)[GPS devices and vendor APIs] in ext
    service email(internet)[Email provider TBC] in ext

    group do(cloud)[DigitalOcean BLR1]
    service web(internet)[Web app] in do
    service api(server)[API modular monolith] in do
    service ingest(server)[Device gateway and ingest HTTP] in do
    service proc(server)[Stream processor] in do
    service worker(server)[Background worker] in do
    service kafka(server)[Managed Kafka] in do
    service pg(database)[PostgreSQL PostGIS] in do
    service spaces(disk)[Spaces object storage] in do

    users:R --> L:web
    web:R --> L:api
    devices:R --> L:ingest
    ingest:R --> L:kafka
    kafka:R --> L:proc
    proc:B --> T:pg
    api:B --> T:pg
    worker:B --> T:spaces
    worker:R --> L:email
```

## 16. Requirement Traceability

Every item in this document is traced in the requirement register (`docs/roles/ra/requirements/requirement-register.md`, v0.4) using the pod IDs `REQ-FR-###` / `REQ-NFR-###` (Rule 03). This document does not assign its own requirement IDs; it assigns acceptance criteria `AC-001` to `AC-104`, each citing its REQ.

## 17. Terms & Conditions

- Tamilzorous Private Limited will develop the modules and features as specified in the approved project proposal / scope document.
- Any additional requirements outside the agreed scope will be considered new requests and will be subject to additional charges.
- Payments will be made upon delivery, and payment must be released within 15 days of work completion.
- A support period of one month will be provided for bug fixes within the agreed scope. Any additional changes or enhancements will be charged separately.
- Tamilzorous Private Limited will maintain the confidentiality of client data. Any delays caused by client dependencies may impact the agreed timelines.
- Either party may terminate this agreement by providing a 30-day written notice.
- This agreement is governed by and shall be interpreted in accordance with the laws of India.

## 18. Sign-offs

Approvals are recorded in the portal, not in this file.

| Role | Name | Decision | Date | APPROVALS_LOG ref |
|---|---|---|---|---|
| SA (feasibility) | | | | |
| PM (effort/timeline) | | | | |
| QA (testability) | | | | |
| SEC (security NFRs) | | | | |
| OPS (hosting/environments) | | | | |
| Client | | | | |

## 19. Revision History

| S. No | MODIFICATIONS | AUTHOR | DATE | Version / reason (Q-### / CR-###) |
|---|---|---|---|---|
| 1 | Initial Scope | BA | 12-12-2026 | v0.1 |
| 2 | Single release applied to §3 and §9; timeline figures re-requested from PM | BA | 12-12-2026 | v0.2 / Q-18, Q-19 |
