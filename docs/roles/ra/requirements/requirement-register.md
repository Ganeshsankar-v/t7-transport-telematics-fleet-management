# Client Requirement Document — Requirement Register

| Field | Value |
|---|---|
| Project | Transport Telematics & Fleet Management (T7) |
| Version | v0.5 |
| Status | Approved — v6, 2026-12-14 (onboarding app) |
| Author (role) | RA |
| Reviewers (roles) | BA (then client confirmation at G1) |
| Approval ref | — (recorded by the portal) |
| Change reason | v0.2: BA answers to Q-2, Q-3, Q-4, Q-5 applied; follow-up Q-8 raised. v0.3: BA answers to Q-8 applied; follow-up Q-9 raised. v0.4: BA answers to Q-9 applied. v0.5: change history (§9) added on request; see §9 |

> Owner: RA · Skill: `requirement-analysis` · Gate: G1

**Scope of this version:** P0 / MVP only, modules M01–M10 (decided by the RA in this session). P1 and P2 modules (M11–M15) are listed in §8, *Mentioned, not requested*.
**Priority:** the phase stated in the source (all items here are **P0**). MoSCoW within the MVP has not been given by the client.
**Use of HLD/FLD (SRC-004, SRC-005):** only client-stated business rules, validations and quality targets are taken from them. Stack, endpoints, entities and field types are solution design and belong to the SA.
**Query references:** `Q-n.m` means question *m* of portal query `Q-n` (raised to the BA).
**Answers applied (v0.2–v0.4):** the BA answered Q-2 to Q-5, Q-8 and Q-9. Where an answer is "client sends list", the requirement stays pending until the BA stores the list as a new `SRC-###` item. Requirements that rest on those answers cite them as "per Q-n.m (BA answer)". The client confirms them together with the register at G1.

## 1. Sources analysed

| SRC | Title | Received | Analysed in this version? |
|---|---|---|---|
| SRC-001 | Product Scope v0.1 | 12 Dec 2026 | Yes — in full |
| SRC-002 | Business Requirements Document (BRD) v0.1 | 12 Dec 2026 | Yes — in full |
| SRC-003 | Functional Requirements Document (FRD) v0.1 | 12 Dec 2026 | Yes — in full |
| SRC-004 | High-Level Design (HLD) v0.1 | 12 Dec 2026 | Yes — rules and NFRs only |
| SRC-005 | Functional-Level Design (FLD) v0.1 | 12 Dec 2026 | Yes — rules and validations only |

Every source says *"All targets, vendor choices and commercial terms are proposed, not approved."* Every target below therefore needs client confirmation (see Q-3.4).

## 2. Functional requirements

Platform key: **Web** = web console · **Drv** = responsive/mobile driver workflow · **API** = server/back end · **Int** = device or provider integration.

### 2.1 Cross-cutting (all modules)

| ID | Requirement ("The system shall…") | Actor | Platform(s) | Priority (as stated) | Source (SRC § + quote) | Status |
|---|---|---|---|---|---|---|
| REQ-FR-001 | The system shall allow an action only when the user is authenticated, is a member of the tenant and holds a role and depot scope that permit it. | All users | Web, Drv, API | P0 | SRC-003 §1: "Every action requires authenticated tenant membership and role/depot scope." | Draft |
| REQ-FR-002 | The system shall enforce the write/read permissions per role in BR-001. | All users | Web, Drv, API | P0 | SRC-003 §1, permission table; Installer is a platform/vendor role per Q-4.2 (BA answer) | Draft |
| REQ-FR-003 | The system shall limit a driver's views to the work assigned to that driver. | Driver | Drv, API | P0 | SRC-003 §1: "Driver views are limited to assigned work." | Draft |
| REQ-FR-004 | The system shall make platform support access to a tenant time-limited and record it in the audit trail. | Platform admin | API | P0 | SRC-003 §1: "Platform support access is time-limited and audited." | Draft |
| REQ-FR-005 | The system shall record the acting user and the timestamp on every create and update. | All users | API | P0 | SRC-003 §1: "record actor and timestamp" | Draft |
| REQ-FR-006 | The system shall provide search, filters, sorting and pagination on every list. | All users | Web, Drv | P0 | SRC-003 §1: "support pagination and filters for lists"; SRC-005 §1: "All lists: search, filters, pagination, sort" | Draft |
| REQ-FR-007 | The system shall validate inputs on the server and return field-level errors for invalid input. | All users | API | P0 | SRC-003 §1: "Create/update operations validate inputs, use consistent errors"; SRC-005 §1: "server-side validation" | Draft |
| REQ-FR-008 | The system shall reject an update made against a stale version of a record, or one that would create a duplicate record, with a conflict response. | All users | API | P0 | SRC-005 §2–11: "reject stale version or duplicate record" | Draft |
| REQ-FR-009 | When an integration is unavailable, the system shall retry or show the data as unavailable, and shall never display fabricated data. | All users | Web, API | P0 | SRC-003 §2, each FR: "integration unavailable → retry or display unavailable without fabricating data" | Draft |
| REQ-FR-010 | The system shall warn a user who leaves a form with unsaved changes. | All users | Web, Drv | P0 | SRC-005 §1: "unsaved-change warning" | Draft |
| REQ-FR-083 | The system shall let every user (console users and drivers) sign in with email and password. | All users | Web, Drv | P0 | Q-4.1 (BA answer): "Email+password, MFA admins"; SRC-003 §1: "authenticated tenant membership" | Draft |

### 2.2 M01 — Tenant & access

| ID | Requirement ("The system shall…") | Actor | Platform(s) | Priority (as stated) | Source (SRC § + quote) | Status |
|---|---|---|---|---|---|---|
| REQ-FR-011 | The system shall let a platform admin onboard a new tenant. | Platform admin | Web | P0 | SRC-002 §2: "Platform admin — Tenant onboarding" | Draft |
| REQ-FR-012 | The system shall let a tenant admin invite users to the tenant by name and email. | Tenant admin | Web | P0 | SRC-003 FR-01: "Invite users"; SRC-005 FLD-01 fields name, email | Draft |
| REQ-FR-013 | The system shall let a tenant admin assign a role and a depot scope to each user. | Tenant admin | Web | P0 | SRC-003 FR-01: "assign roles and depot scope" | Draft |
| REQ-FR-014 | The system shall let a tenant admin manage the tenant's depots. | Tenant admin | Web | P0 | SRC-002 §2: "Tenant admin — Users, depots, policy and permissions" | Draft |
| REQ-FR-015 | The system shall let a tenant admin deactivate a user account. | Tenant admin | Web | P0 | SRC-003 FR-01: "deactivate accounts" | Draft |
| REQ-FR-016 | The system shall reject every request from a session that has been revoked, including sessions of deactivated users. | System | API | P0 | SRC-002 BR-01 / SRC-003 FR-01: "revoked sessions rejected" | Draft |

### 2.3 M02 — Vehicle & driver masters

| ID | Requirement ("The system shall…") | Actor | Platform(s) | Priority (as stated) | Source (SRC § + quote) | Status |
|---|---|---|---|---|---|---|
| REQ-FR-017 | The system shall let a fleet manager register a vehicle with its registration number, vehicle type, capacity, odometer and depot. | Fleet manager | Web | P0 | SRC-003 FR-02: "Register vehicles"; SRC-005 FLD-02 | Draft |
| REQ-FR-018 | The system shall reject a vehicle registration number that already exists in the tenant (BR-004). | System | API | P0 | SRC-002 BR-02: "Duplicate registration rejected" | Draft |
| REQ-FR-019 | The system shall let a fleet manager register a driver with name, licence number and licence expiry date. | Fleet manager | Web | P0 | SRC-003 FR-02: "Register … drivers"; SRC-005 FLD-02 | Draft |
| REQ-FR-020 | The system shall flag a driver whose licence has expired. | System | Web | P0 | SRC-002 BR-02: "expired licence flagged" | Draft |
| REQ-FR-021 | The system shall let a fleet manager record vehicle and driver documents with their expiry dates. | Fleet manager | Web | P0 | SRC-003 FR-02: "Register … documents"; SRC-005 FLD-08: "document_expiry — required for expiring document" | Draft — the client will send the document types (Q-8.4); awaiting it as a new SRC item |
| REQ-FR-022 | The system shall let a fleet manager assign a driver and a depot to a vehicle. | Fleet manager | Web | P0 | SRC-003 FR-02: "assign driver and depot" | Draft |
| REQ-FR-023 | The system shall let a fleet manager block a vehicle as unsafe, and unblock it. | Fleet manager | Web | P0 | SRC-002 §4: "Fleet manager may block unsafe vehicles." | Draft — effect of block open (Q-7.3) |

### 2.4 M03 — Device onboarding

| ID | Requirement ("The system shall…") | Actor | Platform(s) | Priority (as stated) | Source (SRC § + quote) | Status |
|---|---|---|---|---|---|---|
| REQ-FR-024 | The system shall let an installer (a platform/vendor user, per Q-4.2) register a GPS device with a globally unique device identifier and a supported protocol. | Installer (platform/vendor) | Web, Int | P0 | SRC-003 FR-03: "Register device"; SRC-005 FLD-03: "device_uid — required globally unique; protocol — supported adapter"; Q-4.2 (BA answer): "Platform/vendor role" | Draft — the client will send the device/API list (Q-8.1); awaiting it as a new SRC item |
| REQ-FR-025 | The system shall let an installer bind a registered device to a vehicle of a tenant, recording the installation time. | Installer (platform/vendor) | Web | P0 | SRC-003 FR-03: "bind vehicle"; SRC-005 FLD-03: "installed_at — required" | Draft |
| REQ-FR-026 | The system shall allow at most one active binding per device and at most one active binding per vehicle. | System | API | P0 | SRC-002 BR-03: "One active binding per device and vehicle" | Draft |
| REQ-FR-027 | The system shall show the installer whether a bound device's heartbeat has been received, to verify the installation. | Installer (platform/vendor) | Web | P0 | SRC-003 FR-03: "verify heartbeat" | Draft |
| REQ-FR-028 | The system shall let an installer unbind a device from a vehicle when the device is replaced. | Installer (platform/vendor) | Web | P0 | SRC-003 FR-03: "unbind on replacement" | Draft |
| REQ-FR-029 | The system shall quarantine data received from an unknown (unregistered or unbound) device and not attribute it to any tenant. | System | Int, API | P0 | SRC-002 BR-03: "unknown device quarantined"; SRC-004 §5: "Tenant ID derived from identity/device binding" | Draft |

### 2.5 M04 — Live tracking

| ID | Requirement ("The system shall…") | Actor | Platform(s) | Priority (as stated) | Source (SRC § + quote) | Status |
|---|---|---|---|---|---|---|
| REQ-FR-030 | The system shall ingest GPS position events both directly from supported devices and from supported GPS vendor APIs. | System | Int | P0 | SRC-003 FR-04: "Ingest GPS"; SRC-004 §2: "Authenticated packets or webhook events"; Q-2.1 (BA answer): "Both" | Draft — the client will send the device/API list with protocol documents and samples (Q-8.1); awaiting it as a new SRC item |
| REQ-FR-031 | The system shall attribute each position event to the tenant and vehicle of the device binding that was valid at the event time. | System | API | P0 | SRC-005 §17: "Resolve tenant from valid binding at event time" | Draft |
| REQ-FR-032 | The system shall reject position events whose coordinates are malformed (latitude outside −90…90 or longitude outside −180…180). | System | Int | P0 | SRC-005 §17: "reject malformed coordinates"; FLD-04 latitude/longitude ranges | Draft |
| REQ-FR-033 | The system shall discard duplicates of a position event already received from the same device. | System | Int | P0 | SRC-005 §17: "deduplicate event key"; FLD-04: "event_id — required unique per device" | Draft |
| REQ-FR-034 | The system shall keep a late-arriving event in history without letting it overwrite a newer current position or state. | System | API | P0 | SRC-002 BR-04: "Late events do not overwrite newer state"; SRC-005 §17: "retain late events without regressing latest state" | Draft |
| REQ-FR-035 | The system shall show the dispatcher each vehicle on a map with its last update time, speed and ignition status. | Dispatcher | Web | P0 | SRC-003 FR-04: "show map, last update, speed and ignition" | Draft |
| REQ-FR-036 | The system shall let the dispatcher filter the live map by depot. | Dispatcher | Web | P0 | SRC-003 FR-04: "filter depot" | Draft |
| REQ-FR-037 | The system shall label a vehicle's location as stale, and show it as the last known location, when the vehicle is offline under BR-010 (no heartbeat within the configurable threshold, initially 120 s). | System | Web | P0 | SRC-002 BR-04: "stale locations labelled"; SRC-002 §5: "show last known location and staleness"; Q-5.1 (BA answer): "Same as Offline" | Draft |
| REQ-FR-038 | The system shall show each vehicle's state (offline, moving, idle, stopped or unknown) using BR-010. | System | Web | P0 | SRC-003 §7, "Vehicle state" | Draft |
| REQ-FR-039 | The system shall show a vehicle's past route for a selected period. | Dispatcher | Web | P0 (if confirmed) | SRC-004 §3: "/tracking/history" — no FR/BR asks for it | **Open — Q-6.4** (not yet a requirement) |

### 2.6 M05 — Geofences & alerts

| ID | Requirement ("The system shall…") | Actor | Platform(s) | Priority (as stated) | Source (SRC § + quote) | Status |
|---|---|---|---|---|---|---|
| REQ-FR-040 | The system shall let a dispatcher create a named geofence as a valid polygon or circle. | Dispatcher | Web | P0 | SRC-003 FR-05: "Create geofence"; SRC-005 FLD-05: "geometry — valid polygon or circle" | Draft |
| REQ-FR-041 | The system shall let a dispatcher create alert rules with a rule type, a threshold where applicable and a cooldown period. | Dispatcher | Web | P0 | SRC-003 FR-05: "Create … alert rules"; SRC-005 FLD-05: rule_type, threshold, cooldown_sec | Draft — rule types open (Q-6.3) |
| REQ-FR-042 | The system shall detect geofence and rule transitions from incoming position events and raise an alert. | System | API | P0 | SRC-003 FR-05: "detect transitions" | Draft |
| REQ-FR-043 | The system shall notify each alert by in-app notification and by email, sending no more than one notification for the same rule transition (applying the rule cooldown and event deduplication). | System | Web, API | P0 | SRC-002 BR-05: "No duplicate notification for same rule transition"; SRC-003 §7: "rule cooldown and event deduplication"; Q-2.2 (BA answer): "In-app + email" | Draft — recipients per alert not stated |
| REQ-FR-044 | The system shall let a dispatcher acknowledge an alert and then resolve it (open → acknowledged → resolved). | Dispatcher | Web | P0 | SRC-003 FR-05: "acknowledge alerts"; §7: "open → acknowledged → resolved" | Draft |
| REQ-FR-045 | The system shall record in the audit trail who acknowledged each alert and when. | System | API | P0 | SRC-002 BR-05: "audit acknowledgement" | Draft |

### 2.7 M06 — Trip & dispatch

| ID | Requirement ("The system shall…") | Actor | Platform(s) | Priority (as stated) | Source (SRC § + quote) | Status |
|---|---|---|---|---|---|---|
| REQ-FR-046 | The system shall let a dispatcher plan a trip with vehicle, driver, origin, destination and planned start, and assign a unique trip number. | Dispatcher | Web | P0 | SRC-003 FR-06: "Plan trip; assign vehicle/driver"; SRC-005 §17 POST /trips request fields | Draft |
| REQ-FR-047 | The system shall allow a trip to be planned or dispatched only with a vehicle and a driver that are active. | System | API | P0 | SRC-002 §4: "validates active vehicle and driver" | Draft — blocked-vehicle effect open (Q-7.3) |
| REQ-FR-048 | The system shall reject a trip whose vehicle or driver assignment overlaps another trip, at planning and at dispatch. | System | API | P0 | SRC-002 BR-06: "Conflicting assignments rejected"; SRC-005 §17: "Reject overlapping assignments at planning/dispatch" | Draft |
| REQ-FR-049 | The system shall let a dispatcher dispatch a planned trip, recording the actual start. | Dispatcher | Web | P0 | SRC-003 FR-06: "dispatch"; SRC-005 FLD-06: "actual_start — on dispatch" | Draft |
| REQ-FR-050 | The system shall let the assigned driver update the status of their own trip. | Driver | Drv | P0 | SRC-003 §1: "driver assigned status only"; SRC-002 §4: "driver records progress" | Draft — which transitions open (Q-7.4) |
| REQ-FR-051 | The system shall let trip stops be recorded against a trip. | Dispatcher / Driver | Web, Drv | P0 | SRC-003 FR-06: "record stops" | Draft — actor not stated (Q-7.4) |
| REQ-FR-052 | The system shall let a dispatcher confirm arrival and complete a trip only when the end time and an end odometer not lower than the start odometer are entered. | Dispatcher | Web | P0 | SRC-002 BR-06: "closure requires end time and odometer"; SRC-005 FLD-06: "end_km >= start" | Draft |
| REQ-FR-053 | The system shall let a trip be cancelled before completion only with a reason. | Dispatcher | Web | P0 | SRC-003 §7: "cancelled with reason before completion" | Draft |
| REQ-FR-054 | The system shall allow only a fleet manager to cancel a trip that has already been dispatched. | Fleet manager | Web | P0 | SRC-002 §4: "after dispatch require supervisor authority"; Q-2.3 (BA answer): "Fleet manager" | Draft |
| REQ-FR-055 | The system shall not allow a completed or cancelled trip to be reopened. | System | API | P0 | SRC-003 §7: "no direct reopen" | Draft |

### 2.8 M07 — Fuel & expenses

| ID | Requirement ("The system shall…") | Actor | Platform(s) | Priority (as stated) | Source (SRC § + quote) | Status |
|---|---|---|---|---|---|---|
| REQ-FR-056 | The system shall let a driver submit an expense against a vehicle (and optionally a trip) with type, amount and supporting evidence. | Driver | Drv | P0 | SRC-002 §4: "Driver submits expense with supporting evidence"; SRC-005 FLD-07 | Draft — evidence rule open (Q-6.1, C-03) |
| REQ-FR-057 | The system shall let a driver or an accounts user record fuel purchases (litres, amount, odometer) and expenses. | Driver, Accounts | Web, Drv | P0 | SRC-003 FR-07: "Enter fuel purchases and expenses"; SRC-005 FLD-07; Q-4.3 (BA answer): "Driver and Accounts" | Draft |
| REQ-FR-058 | The system shall reject an expense or fuel entry whose amount, or whose litres for fuel, is not positive. | System | API | P0 | SRC-002 BR-07: "Positive quantity and amount" | Draft |
| REQ-FR-059 | The system shall let accounts approve a submitted expense, or reject it with a reason. | Accounts | Web | P0 | SRC-002 §4: "accounts approves or rejects with reason" | Draft |
| REQ-FR-060 | The system shall lock an approved expense against editing, and allow a change only through an audited reversal. | Accounts | Web, API | P0 | SRC-002 BR-07: "approved entries locked; reversal audited"; §4: "Approved expense changes use reversal" | Draft |
| REQ-FR-061 | The system shall let the submitter correct and resubmit a rejected expense. | Driver | Drv | P0 | SRC-003 §7: "rejected may be corrected and resubmitted" | Draft |
| REQ-FR-062 | The system shall let accounts reconcile approved expenses by trip after trip closure. | Accounts | Web | P0 | SRC-003 FR-07: "reconcile by trip"; SRC-002 §4: "accounts reconciles approved expenses" | Draft |
| REQ-FR-063 | The system shall calculate vehicle mileage using BR-012. | System | API | P0 | SRC-003 §7, "Mileage" | Draft |

### 2.9 M08 — Maintenance & documents

| ID | Requirement ("The system shall…") | Actor | Platform(s) | Priority (as stated) | Source (SRC § + quote) | Status |
|---|---|---|---|---|---|---|
| REQ-FR-064 | The system shall let a maintenance manager schedule a service for a vehicle by due date, due distance (km) or both. | Maintenance manager | Web | P0 | SRC-003 FR-08: "Schedule service by date/km"; SRC-005 FLD-08: "date or km required" | Draft |
| REQ-FR-065 | The system shall calculate when a service is due from the vehicle's latest valid odometer, using BR-013. | System | API | P0 | SRC-002 BR-08: "Due service calculated from latest valid odometer" | Draft |
| REQ-FR-066 | The system shall let a maintenance manager log a completed service or repair with its completion time and cost. | Maintenance manager | Web | P0 | SRC-003 FR-08: "log repair"; SRC-005 FLD-08: completed_at, cost | Draft |
| REQ-FR-067 | The system shall reset a service's due rule when the service is completed. | System | API | P0 | SRC-002 BR-08: "completion resets due rule" | Draft |
| REQ-FR-068 | The system shall issue reminders, by in-app notification and by email, for services that are due and documents that are about to expire. | System | Web, API | P0 | SRC-003 FR-08: "issue reminders"; SRC-001 M08: "Reduce downtime and expiry risk"; Q-2.2 (BA answer): "In-app + email" | Draft — the client will send the document types and lead time (Q-8.4); awaiting it as a new SRC item |

### 2.10 M09 — Reports & dashboard

| ID | Requirement ("The system shall…") | Actor | Platform(s) | Priority (as stated) | Source (SRC § + quote) | Status |
|---|---|---|---|---|---|---|
| REQ-FR-069 | The system shall show a fleet-status dashboard. | Fleet manager | Web | P0 | SRC-003 FR-09: "Display fleet status" | Draft |
| REQ-FR-070 | The system shall let a fleet manager export trip, cost and downtime reports as CSV or XLSX. | Fleet manager | Web | P0 | SRC-003 FR-09: "export trips, costs and downtime"; SRC-005 FLD-09: "format — csv/xlsx" | Draft |
| REQ-FR-071 | The system shall let reports and the dashboard be filtered by date range (end not before start) and by depot. | Fleet manager | Web | P0 | SRC-003 FR-09: "filter time/depot"; SRC-005 FLD-09: "to_date >= from_date" | Draft |
| REQ-FR-072 | The system shall include in exports only the data within the user's role and depot scope. | System | API | P0 | SRC-002 BR-09: "export respects role scope" | Draft |
| REQ-FR-073 | The system shall calculate report cost totals only from approved entries, so that they reconcile with them. | System | API | P0 | SRC-002 BR-09: "Totals reconcile with approved entries" | Draft |
| REQ-FR-074 | The system shall report trip profitability using BR-014. | Fleet manager | Web | P0 | SRC-002 BR-09: "Measure utilisation and profitability"; SRC-003 §7 | **Open — Q-6.2** (conflict C-04) |

### 2.11 M10 — Subscription & support

| ID | Requirement ("The system shall…") | Actor | Platform(s) | Priority (as stated) | Source (SRC § + quote) | Status |
|---|---|---|---|---|---|---|
| REQ-FR-075 | The system shall let a platform admin assign a subscription plan to a tenant. | Platform admin | Web | P0 | SRC-003 FR-10: "Assign plan" | Draft |
| REQ-FR-076 | The system shall let a tenant admin request a subscription change and view the tenant's subscription. | Tenant admin | Web | P0 | SRC-003 §1: "Subscription — Platform admin; tenant admin request — Read: Tenant admin" | Draft |
| REQ-FR-077 | The system shall prevent a tenant from having more enabled billable vehicles than the number of vehicles in its subscription. | System | API | P0 | SRC-002 BR-10: "Plan limits enforced"; Q-2.4 (BA answer): "Both"; Q-9.1 (BA answer): "Subscribed count" | Draft |
| REQ-FR-078 | The system shall count billable vehicles per tenant as the distinct enabled billable vehicles at each daily snapshot (BR-015), so that the same inputs always give the same count. | System | API | P0 | SRC-003 FR-10: "count active vehicles"; SRC-002 BR-10: "billing counts reproducible"; Q-4.4 (BA answer): "Monthly, daily-snapshot" | Draft |
| REQ-FR-079 | The system shall generate a monthly billing statement for each tenant, with the charge prorated daily and GST added on top, as defined in BR-015. | Platform admin | Web | P0 | SRC-003 FR-10: "generate billing statement"; Q-4.4 (BA answer): "Monthly"; Q-8.3 (BA answer): "Daily pro-rata + GST" | Draft — GST rate and statement fields (GSTIN, SAC code) to be confirmed by client finance (Q-9.2); awaiting their input |
| REQ-FR-080 | The system shall not delete tenant data silently on any subscription change. | System | API | P0 | SRC-002 BR-10: "no silent data deletion" | Draft — status behaviour open (Q-7.1) |
| REQ-FR-081 | The system shall record support cases for tenants. | Platform admin / Tenant admin | Web | P0 | SRC-003 FR-10: "log support"; SRC-002 §2: "Platform admin — … support" | Draft — who raises open (Q-7.2) |
| REQ-FR-082 | The system shall make every MVP (P0) module available to tenants on every plan (Basic, Professional and Advanced). | System | Web, API | P0 | SRC-002 BR-10: "Plan limits enforced"; Q-2.4 (BA answer): "Both"; Q-8.2 (BA answer): "All P0 in all plans" | Draft |

## 3. Non-functional requirements

Per Q-3.4 (BA answer: "Pilot targets only"), the proposed availability, performance, freshness and RPO/RTO figures are recorded as **pilot targets**. They are measured at the pilot but are not binding requirements; NFRs for them are set after the pilot.

| ID | Category | Requirement (measurable) | Source | Status |
|---|---|---|---|---|
| REQ-NFR-001 | Security | A user of one tenant shall never be able to read or change another tenant's data (verified by cross-tenant isolation tests). | SRC-002 BR-01; SRC-003 §8: "no cross-tenant leakage"; SRC-001 §2: "isolation tests" | Draft |
| REQ-NFR-002 | Security | The tenant of a request or event shall be derived from the authenticated identity or the device binding, never from a value sent by the client. | SRC-004 §5 | Draft |
| REQ-NFR-003 | Security | Platform admins and tenant admins shall sign in with multi-factor authentication in addition to email and password. | SRC-004 §5: "MFA for admins"; Q-4.1 (BA answer): "Email+password, MFA admins" | Draft |
| REQ-NFR-004 | Security | All client and vendor-API traffic shall use TLS. Where a legacy device protocol cannot encrypt, a protocol-specific device security measure or private APN/VPN shall be used. | SRC-004 §5 | Draft |
| REQ-NFR-005 | Security | Stored data and backups shall be encrypted at rest. | SRC-004 §5, §6 | Draft |
| REQ-NFR-006 | Security | Stored files (for example expense evidence) shall be private and reachable only through signed, time-limited URLs. | SRC-004 §5: "private signed object URLs" | Draft |
| REQ-NFR-007 | Security | The system shall rate-limit API requests and answer limited requests with HTTP 429. | SRC-004 §5; SRC-005 §17 | Draft |
| REQ-NFR-008 | Security | Error responses shall never contain secrets or internal stack traces. | SRC-005 §17: "Never return secrets or internal stack traces." | Draft |
| REQ-NFR-009 | Security | Sensitive identifiers shall be masked in views for users not authorised to see them. | SRC-005 §1 | Draft — which identifiers not listed (see A-002) |
| REQ-NFR-010 | Security | The system shall undergo dependency scanning and penetration testing before production release. | SRC-004 §5 | Draft |
| REQ-NFR-011 | Audit | Security-relevant and financial actions (support access, alert acknowledgement, expense approval/reversal) shall produce audit events that record actor and time. | SRC-003 §1; SRC-002 BR-05, BR-07; SRC-004 §5: "audit events" | Draft |
| REQ-NFR-012 | Availability | Pilot target (non-binding): monthly service availability of at least 99.9%. | SRC-003 §8 (proposed); Q-3.4 (BA answer): "Pilot targets only" | Pilot target — not baselined |
| REQ-NFR-013 | Performance | Pilot target (non-binding): API reads within 500 ms at the 95th percentile, excluding external calls. | SRC-003 §8 (proposed); Q-3.4 | Pilot target — not baselined |
| REQ-NFR-014 | Performance | Pilot target (non-binding): an accepted online event appears on the dashboard within 10 s at the 95th percentile. | SRC-003 §8 (proposed); Q-3.4 | Pilot target — not baselined |
| REQ-NFR-015 | Performance | Pilot target (non-binding): at least 95% of online devices have a position no older than 60 s. | SRC-002 §1 (proposed pilot KPI); Q-3.4 | Pilot target — not baselined |
| REQ-NFR-016 | Scalability | The system shall sustain 10,000 vehicles reporting every 30 s (~333 events/s average, 28.8 million events/day) and a burst of 1,000 events/s. | SRC-004 §4 (sizing baseline); Q-5.3 (BA answer): "Use HLD baseline" | Draft |
| REQ-NFR-017 | Reliability | Position data buffered by a device while offline shall be accepted when the device reconnects (store-and-forward). | SRC-002 §5: "Store-and-forward"; SRC-004 §2: "offline buffer" | Draft |
| REQ-NFR-018 | Recovery | Pilot target (non-binding): restore drills achieve a recovery point objective of 15 minutes and a recovery time objective of 4 hours. | SRC-003 §8 (proposed); Q-3.4 | Pilot target — not baselined |
| REQ-NFR-019 | Recovery | Backups shall be taken and restore drills run on a schedule. | SRC-004 §6; SRC-001 §6 | Draft — frequency not stated |
| REQ-NFR-020 | Data | Timestamps shall be stored in UTC and displayed in IST. | All SRC, planning assumptions | Draft |
| REQ-NFR-021 | Data / localisation | Money shall be in INR, distance in km, speed in km/h and volume in litres. | SRC-005 §1; all SRC: "INR" | Draft |
| REQ-NFR-022 | Data retention | Telemetry shall be kept in hot storage for 30 days and in archive for 180 days. | SRC-004 §4 (proposed); Q-3.1 (BA answer): "Accept HLD proposal" (provisional, pending legal review) | Draft — subject to client legal review |
| REQ-NFR-023 | Privacy / compliance | Driver location shall be used only for legitimate fleet operations, with defined notice, access, retention and deletion obligations in place before rollout. | SRC-002 §4; Q-3.1 (BA answer): retention per REQ-NFR-022, pending legal review | Draft — notice, access and deletion obligations to come from the client's legal review before rollout |
| REQ-NFR-024 | Compliance | The applicable vehicle-tracking regulations (including AIS-140 applicability) shall be validated by qualified specialists. The product claims no certification. | SRC-001 §7; SRC-004 §7 | Draft — dependency, outside the software scope |
| REQ-NFR-025 | Data residency | All customer and telemetry data shall be stored and processed in India. | SRC-004 §7: "data residency" pending; Q-5.4 (BA answer): "India only" | Draft |
| REQ-NFR-026 | Localisation | The user interface (console and driver workflow) shall be in English for the MVP. | SRC-002 §5: "multilingual UX"; Q-3.2 (BA answer): "English only (MVP)" | Draft |
| REQ-NFR-027 | Platforms | The web console and the responsive driver workflow shall work on the latest two versions of Chrome, Edge, Safari and Firefox and on Android and iOS mobile browsers. | All SRC planning assumptions; SRC-004 §1; Q-3.3 (BA answer): "Evergreen + WCAG AA" | Draft |
| REQ-NFR-028 | Accessibility | The web console and the driver workflow shall conform to WCAG 2.1 level AA. | Q-3.3 (BA answer): "Evergreen + WCAG AA" | Draft |
| REQ-NFR-029 | Environments | Separate dev, UAT and production environments with separate databases shall exist. | SRC-004 §6 | Draft |
| REQ-NFR-030 | Observability | The system shall monitor ingestion lag, queue depth, data freshness, API errors, notification failures, database saturation and cloud cost. | SRC-004 §6 | Draft |
| REQ-NFR-031 | Usability | Every list shall show distinct empty, loading and error states. | SRC-005 §1 | Draft |

## 4. Business rules

| ID | Rule | Applies to REQ | Source |
|---|---|---|---|
| BR-001 | Permissions: Users & roles — write and read: Tenant admin. Vehicles/devices — write: Fleet manager (Installer, a platform/vendor role per Q-4.2, for device binding); read: Dispatcher, maintenance, accounts as scoped. Trips & alerts — write: Dispatcher (driver: assigned status only; post-dispatch cancellation: Fleet manager per Q-2.3); read: Fleet manager, assigned driver. Expenses — write: Driver and Accounts create (Q-4.3), Accounts approve; read: Accounts, Fleet manager. Maintenance — write: Maintenance manager; read: Fleet manager, Dispatcher. Subscription — write: Platform admin (Tenant admin request); read: Tenant admin. | REQ-FR-002 | SRC-003 §1 |
| BR-002 | User email is required and unique within a tenant. Name is 2–120 characters. User status is invited / active / disabled. A user's depot scope must be a subset the assigner is authorised for. | REQ-FR-012, -013, -015 | SRC-005 FLD-01 |
| BR-003 | Where linked history exists, "delete" means deactivate. | All masters | SRC-005 §1 |
| BR-004 | A vehicle registration number is required, stored in upper case and unique per tenant. Capacity and odometer are non-negative. A driver needs a licence number and a licence expiry date. A vehicle needs a depot. | REQ-FR-017 to -019 | SRC-005 FLD-02 |
| BR-005 | Device status: pending → active → retired. | REQ-FR-024 to -028 | SRC-005 FLD-03 |
| BR-006 | Trip status flow: draft → planned → dispatched → in_progress → completed. Cancelled (with a reason) is allowed only before completion. There is no direct reopen. | REQ-FR-046 to -055 | SRC-003 §7 |
| BR-007 | Trip lifecycle: the dispatcher plans → validates active vehicle and driver → dispatches → the driver records progress → the dispatcher confirms arrival → closes → accounts reconciles approved expenses. | REQ-FR-046 to -062 | SRC-002 §4 |
| BR-008 | Expense status flow: draft → submitted → approved / rejected. Approved → reversed, with audit. Rejected may be corrected and resubmitted. | REQ-FR-056 to -061 | SRC-003 §7 |
| BR-009 | Alert status flow: open → acknowledged → resolved, with rule cooldown and event deduplication. | REQ-FR-043, -044 | SRC-003 §7 |
| BR-010 | Vehicle state: **offline** if the last heartbeat is older than a configurable threshold (initially 120 s); otherwise **moving** if speed > 5 km/h; **idle** if the ignition is on; **stopped** otherwise; **unknown** if the input is insufficient. An offline vehicle's location is labelled stale. | REQ-FR-037, -038 | SRC-003 §7; Q-5.1 (BA answer) |
| BR-011 | Expense amount is positive, in INR, with 2 decimals. Litres are positive for fuel. Odometer is non-negative. | REQ-FR-058 | SRC-005 FLD-07 |
| BR-012 | Mileage = valid odometer delta ÷ litres consumed. An estimate based on purchases is labelled as such. No division by zero. | REQ-FR-063 | SRC-003 §7 |
| BR-013 | When both a due date and a due distance are set, the service is due at whichever occurs first. | REQ-FR-064, -065 | SRC-002 §4 |
| BR-014 | Profitability = freight revenue − approved allocated expenses. Unallocated fixed costs are excluded unless configured. | REQ-FR-074 | SRC-003 §7 |
| BR-015 | Billing is monthly. The billable count for each day is the distinct enabled billable vehicles at that day's snapshot. Monthly charge = Σ over the days of the month of (daily billable count × monthly unit price ÷ days in the month). GST is then added on top at the rate confirmed by client finance (Q-9.2, rate not yet received). | REQ-FR-078, -079 | SRC-002 §4; Q-4.4 (BA answer): "Monthly, daily-snapshot"; Q-8.3 (BA answer): "Daily pro-rata + GST" |
| BR-016 | Subscription status: trial / active / past_due / suspended / cancelled. Unit price is non-negative INR. Period end is not before period start. The billing cycle is monthly only for the MVP (Q-4.4). | REQ-FR-075 to -080 | SRC-005 FLD-10 |
| BR-017 | Indicative monthly price per vehicle (software only): Basic INR 149, Professional INR 299, Advanced INR 599. Commercial validation is pending. Each plan limits both vehicle count and features (Q-2.4). In the MVP every plan includes every P0 module; plans differ in P1/P2 features (Q-8.2). The vehicle limit is the tenant's subscribed vehicle count, whatever the plan (Q-9.1). | REQ-FR-075, -077, -082 | SRC-001 §4; Q-2.4, Q-8.2, Q-9.1 (BA answers) |
| BR-018 | Error mapping: 400 invalid input, 401 unauthenticated, 403 forbidden, 404 missing or inaccessible scoped resource, 409 conflict, 429 rate limited, 503 temporary dependency failure. The body carries code, message, field errors and request id. | REQ-FR-007 to -009 | SRC-005 §17 (client-stated contract; final API design is the SA's) |

## 5. Conflicts

| # | Between | Source A (quote) | Source B (quote) | Question raised (Q-###) / resolution |
|---|---|---|---|---|
| C-01 | Trip cancellation authority | SRC-002 §4: "after dispatch require supervisor authority" | SRC-002 §2: stakeholder list has no Supervisor role. SRC-003 §7: "cancelled with reason before completion" (no authority rule) | Q-2.3 — **Resolved**: Fleet manager (REQ-FR-054) |
| C-02 | Who enters expenses | SRC-002 §4: "Driver submits expense with supporting evidence; accounts approves" | SRC-003 FR-07: "Primary actor: Accounts. Main flow: Enter fuel purchases and expenses" | Q-4.3 — **Resolved**: Driver and Accounts (REQ-FR-057) |
| C-03 | Expense evidence | SRC-002 §4: "with supporting evidence" | SRC-005 FLD-07: "receipt_ref — optional" | Q-6.1 — Open |
| C-04 | Profitability in MVP | SRC-002 BR-09 (P0): "Measure utilisation and profitability"; SRC-003 §7: "Freight revenue − approved allocated expenses" | SRC-001 §5: freight billing is M12, **P1** | Q-6.2 — Open |
| C-05 | Billing cycle | SRC-001 §4: "Indicative software-only **monthly** pricing" | SRC-005 FLD-10: "billing_cycle — monthly/annual" | Q-4.4 — **Resolved**: monthly only for MVP (BR-015) |
| C-06 | Roles not in the stakeholder list | SRC-003 FR-03: "Primary actor: Installer" | SRC-002 §2: no Installer role | Q-4.2 — **Resolved**: platform/vendor role (REQ-FR-024 to -028) |
| C-07 | Freshness vs offline threshold | SRC-002 §1: "95% within 60 seconds" | SRC-003 §7: offline after "initial 120s"; BR-04: "stale locations labelled" (no threshold) | Q-5.1 — **Resolved**: stale = offline (REQ-FR-037); the 60 s figure is a pilot target (Q-3.4) |
| C-08 | Volume baseline | SRC-001 §1: "10–200 vehicles per tenant" (no tenant count) | SRC-004 §4: "10,000 vehicles reporting every 30 seconds" | Q-5.3 — **Resolved**: HLD baseline (REQ-NFR-016) |

## 6. Assumptions (pending client acceptance until marked)

| ID | Assumption | Related REQ | Accepted by client? (evidence) |
|---|---|---|---|
| A-001 | **Withdrawn (v0.2)** — superseded by Q-4.2 (BA answer): Installer is a platform/vendor role. | REQ-FR-024 to -029 | n/a |
| A-002 | "Sensitive identifiers" (SRC-005 §1) include at least the driver licence number. The full list is to be confirmed with the BA during review. | REQ-NFR-009 | No — pending |
| A-003 | **Withdrawn (v0.2)** — superseded by Q-3.4 (BA answer): the proposed targets are pilot targets only. | REQ-NFR-012 to -015, -018 | n/a |

*The PM is asked to add A-002 to the RAID log.*

## 7. Open questions

All are raised in the portal to the **BA** (to put to the client).

| Q | Question | Options | Blocking? | Status |
|---|---|---|---|---|
| Q-2.1 | Supported GPS device makes/protocols and vendor APIs for MVP | Client lists models / vendor APIs only / both | Yes | Answered — Both; named list pending (Q-8.1) |
| Q-2.2 | Notification channels for alerts and reminders | In-app + email / + SMS / in-app only / + WhatsApp/push | Yes | Answered — In-app + email |
| Q-2.3 | Who holds "supervisor authority" for post-dispatch cancellation | Fleet manager / Tenant admin / new Supervisor role | Yes | Answered — Fleet manager |
| Q-2.4 | What each plan limits | Vehicle count / feature tiers / both | Yes | Answered — Both; matrix pending (Q-8.2) |
| Q-3.1 | Driver-location privacy obligations and telemetry retention | Client legal provides / accept HLD 30/180 days provisionally | Yes | Answered — HLD proposal accepted, pending legal review |
| Q-3.2 | MVP languages | English only / English + Hindi / client lists | No | Answered — English only (MVP) |
| Q-3.3 | Supported browsers/devices and accessibility level | Evergreen + WCAG 2.1 AA / client specifies | No | Answered — Evergreen + WCAG 2.1 AA |
| Q-3.4 | Baseline the proposed NFR targets or keep them as pilot goals | Baseline / pilot only | Yes | Answered — Pilot targets only |
| Q-4.1 | Login method and MFA scope | Email+password & MFA admins / drivers by mobile OTP / SSO | Yes | Answered — Email+password, MFA for admins |
| Q-4.2 | Nature of the Installer role | Tenant role / platform or vendor role / fleet manager does it | Yes | Answered — Platform/vendor role |
| Q-4.3 | Who may create expense and fuel entries | Driver and Accounts / Driver only / client confirms | Yes | Answered — Driver and Accounts |
| Q-4.4 | Billing cycle, active-vehicle count, proration and GST | Monthly daily-snapshot / monthly + annual | Yes | Answered — Monthly, daily snapshot; proration/GST pending (Q-8.3) |
| Q-5.1 | Stale-location threshold vs offline threshold | Same as offline / separate threshold | No | Answered — Same as offline |
| Q-5.2 | Document types tracked for expiry, and reminder lead time | Client lists types / licence only | Yes | Answered — Client lists types; list pending (Q-8.4) |
| Q-5.3 | Tenant and vehicle volumes at launch and year 1 | HLD baseline / client numbers | No | Answered — HLD baseline |
| Q-5.4 | Data residency | India only / no restriction | Yes | Answered — India only |
| Q-6.1 | Is expense evidence mandatory | Always / above a limit / optional | No | Open |
| Q-6.2 | How profitability is delivered in the MVP | Manual freight per trip / cost-only, profitability in P1 | Yes | Open |
| Q-6.3 | Alert rule types at MVP | Geofence only / + overspeed, idle, offline / client lists | Yes | Open |
| Q-6.4 | Route history/playback at MVP | Required / not in MVP | No | Open |
| Q-7.1 | Tenant capabilities and data handling per subscription status | Read-only then export / client defines | Yes | Open |
| Q-7.2 | Who raises support cases | Tenant in console / platform logs only | No | Open |
| Q-7.3 | Effect of blocking an unsafe vehicle | No assign/dispatch / warning only | No | Open |
| Q-7.4 | Who starts and completes trips; who records stops | Driver starts, dispatcher closes / driver does both | No | Open |
| Q-8.1 | Named direct-device protocols/models and GPS vendor APIs, with protocol documents and samples | Client sends list / pilot-fleet devices | Yes | Answered — client sends list; **awaiting new SRC item** (blocks REQ-FR-024, -030) |
| Q-8.2 | Vehicle limit and feature matrix per plan | Client sends matrix / all P0 in all plans | Yes | Answered — all P0 modules in all plans; limit values in Q-9.1 |
| Q-8.3 | Proration of mid-month vehicle changes and GST on the statement | Daily pro-rata + GST / peak count + GST / client defines | Yes | Answered — daily pro-rata + GST; rate in Q-9.2 |
| Q-8.4 | Document types tracked for expiry and reminder lead time | Client sends list / configurable per tenant | Yes | Answered — client sends list; **awaiting new SRC item** (blocks REQ-FR-021, -068) |
| Q-9.1 | Vehicle limit the MVP enforces per tenant | Subscribed count / fixed cap per plan | Yes | Answered — subscribed count |
| Q-9.2 | GST rate and required statement fields (GSTIN, SAC code) | Client finance confirms / configurable rate with initial value | Yes | Answered — client finance confirms; **awaiting their input** (blocks REQ-FR-079) |
| OQ-01 | The request "CR add the document" (14 Dec 2026) was taken to mean "record the changes made to this register" (§9). Was a different action meant: analysing a new client/CR document (none is stored in `source/` yet), or opening a formal change request (BA only, and only after G1)? | Change history in register / analyse a new SRC item / BA opens a CR | No | Open — assumption pending the RA's confirmation |

Other gaps noted, with no query needed yet: the utilisation KPI's "scheduled available time" (SRC-002 §1) is undefined. It is a pilot KPI, not a system function, and is flagged for BA review.

## 8. Mentioned, not requested

| Item | Source | Note |
|---|---|---|
| M11 Sensor & driver analytics | SRC-001 §5; SRC-002 BR-11; SRC-003 FR-11 | Phase P1 — excluded from this MVP register |
| M12 Customer portal & freight billing (incl. Customer read-only role) | SRC-001 §5; SRC-002 §2, BR-12; SRC-003 FR-12 | Phase P1 — see C-04 for its effect on MVP profitability |
| M13 FASTag & tyre management | SRC-001 §5; SRC-002 BR-13; SRC-003 FR-13 | Phase P1 |
| M14 Diagnostics & AI | SRC-001 §5; SRC-002 BR-14; SRC-003 FR-14 | Phase P2 |
| M15 Video telematics (incl. Safety manager role) | SRC-001 §5; SRC-002 BR-15; SRC-003 FR-15 | Phase P2 |
| Native driver app | SRC-004 §1: "native app later if required" | Future option only |
| Multilingual UX | SRC-002 §5: "multilingual UX" | Deferred beyond the MVP per Q-3.2 (English only) |
| Feature differences between plans | SRC-001 §4 (three tiers) | In the MVP every plan has every P0 module; tier differences apply to P1/P2 features (Q-8.2) |
| Annual billing cycle | SRC-005 FLD-10: "monthly/annual" | Not in the MVP per Q-4.4 (monthly only) |
| SMS / WhatsApp / push notifications | — (offered as options in Q-2.2) | Not in the MVP per Q-2.2 (in-app + email) |
| Enterprise expansion | SRC-001 §1: "enterprise expansion after pilot" | Future market, not a requirement |
| Explicitly out of MVP scope: own GPS hardware, marketplace/load matching, lending, automated vehicle control, route optimisation, payroll, full accounting ERP, video capture, predictive maintenance, automatic tax filing | SRC-001 §3 | Recorded for the BA's out-of-scope list at G2 |
| Hardware procurement, installation, SIM, mapping, regulatory certification | SRC-001 §3, §4, §7 | Separate workstreams / commercial validation |
| Business KPIs (expense reconciliation 90% in 2 days, maintenance 90% on time, adoption 80%) | SRC-002 §1 | Pilot success measures, not system functions |

## 9. Change history

The register is still **Draft** and pre-G1, so changes are revisions made by the RA, not formal change requests. After G1 (baseline), any change needs a `CR-###` opened by the BA.

| Version | Date | Reason (Q / CR) | Changes |
|---|---|---|---|
| v0.1 | 2026-12-12 | First draft from SRC-001 to SRC-005; scope P0 MVP (M01–M10) per RA decision | Created 81 FR, 31 NFR, 18 BR, 8 conflicts, 3 assumptions. Raised Q-2 to Q-7 (24 questions) to the BA. |
| v0.2 | 2026-12-12 | Q-2, Q-3, Q-4, Q-5 (BA answers) | Added REQ-FR-082 (plan features) and REQ-FR-083 (email + password sign-in). Updated about 25 REQs: Installer is a platform/vendor role; ingestion both from devices and vendor APIs; stale = offline; in-app + email notifications; fleet manager cancels after dispatch; Driver + Accounts enter expenses; monthly billing with daily snapshot; MFA for admins; India-only data; English-only MVP; evergreen browsers + WCAG 2.1 AA; telemetry retention 30/180 days (pending legal review); HLD load baseline. REQ-NFR-012 to 015 and 018 became pilot targets. Resolved C-01, C-02, C-05, C-06, C-07, C-08. Withdrew A-001 and A-003. Raised Q-8. |
| v0.3 | 2026-12-12 | Q-8 (BA answers) | REQ-FR-082: all P0 modules in every plan. BR-015: daily pro-rata charge formula + GST on top. REQ-FR-021, -024, -030 and -068 wait for the client's device and document-type lists (new SRC items). Raised Q-9. |
| v0.4 | 2026-12-12 | Q-9 (BA answers) | REQ-FR-077: vehicle limit = subscribed vehicle count. REQ-FR-079: GST rate and statement fields wait for client finance. |
| v0.5 | 2026-12-14 | Request "CR add the document" (interpreted, see OQ-01) | Added this change history (§9) and open question OQ-01. No requirement changed. |
