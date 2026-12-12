# Sprint Plan & Milestones — Transport Telematics & Fleet Management

| Field | Value |
|---|---|
| Project | Transport Telematics & Fleet Management (T7) |
| Version | v0.2 |
| Status | Approved — v2, 2026-12-12 (onboarding app) |
| Author (role) | PM |
| Reviewers (roles) | SA (technical sequence / LLD alignment), QA (test window / frozen TC alignment), BA (plan approval and task assignment) |
| Approval ref | — (recorded by the portal) |
| Change reason | First version. Gives the durations and dates asked for in Q-19 (Scope §9) and Q-23 (Proposal §9). v0.2 applies the BA's Q-41 answers: client need-by dates accepted, only 3 holidays, names supplied |

> Owner: PM · Skills: `sprint-plan-and-milestones`, then `sprint-task-generation` · Gate: G4 · Tasks will be cut onto `docs/sprint/TASK_BOARD.md`.
>
> **Inputs (all approved in the portal):** Requirement Register, Understanding Document, Scope Document, Proposal, HLD, LLD, User Stories (US-001 – US-082, AC-001 – AC-259), Test Cases (TC-001 – TC-328), UI Design.
>
> **Dates are internal planning targets.** They go to the BA, and only the BA gives committed dates to the client (SPM-05). They depend on the client inputs in §7.2 arriving by the need-by dates, which the client accepted through the BA (Q-41).

## 0. Planning basis (confirmed by the PM in this session)

| Item | Value |
|---|---|
| Team | 4 Backend (BE), 2 Frontend (FE), 2 QA, 1 OPS. The BA has supplied the names (Q-41); they are to be recorded in TEAM.md |
| Cadence | 2-week sprints (Mon → Fri); Sprint 0 for foundations |
| Plan start | Sprint 0 starts Mon 2026-12-14 |
| Holidays deducted | 25 Dec 2026, 1 Jan 2027, 26 Jan 2027. No other holidays apply (Q-41) |
| Release model | Single release, `REL-1.0.0` (Q-18) |
| Production target | Fri 2027-05-21 (internal target, range 2027-05-21 → 2027-06-04, see §5) |

## 1. Increments

| Increment | Scope items | REQ | Target release |
|---|---|---|---|
| INC-1 (single release, Q-18) | US-001 – US-082 (E00–E11), 82 stories, 259 ACs | REQ-FR-001 – REQ-FR-083 except REQ-FR-039 and REQ-FR-074 (81 FR); 23 in-scope REQ-NFR | `REL-1.0.0`: production on DigitalOcean BLR1, target 2027-05-21 |

The client chose one release (Q-18), so there is one increment. Inside it, the sprints are ordered by the epic dependencies in User Stories §2: Core → Tenant & access → Masters → Devices → Telemetry/live tracking → Alerts, with Trips → Expenses, Maintenance and Reports following the masters. REQ-FR-039 (route history, Q-6.4) and REQ-FR-074 (profitability, Q-6.2) are not in the baseline and are not planned. They can enter only through change control.

## 2. Capacity

### 2.1 Team

The BA confirmed the team and has supplied the names (Q-41). The seats below become named people once the BA records them in TEAM.md; the BA then assigns tasks to them.

| Seat | Role | Available days / sprint | Net productive h / sprint (10-day sprint) | Notes |
|---|---|---|---|---|
| BE-1 – BE-4 | Backend (NestJS, PostgreSQL/PostGIS, Kafka processors) | 10 (9 in S0, S1, S3) | 54 each, 216 total | Owns APIs, telemetry pipeline, jobs, migrations |
| FE-1 – FE-2 | Frontend (web console + responsive driver web) | 10 (9 in S0, S1, S3) | 54 each, 108 total | **Bottleneck role**: the highest load each sprint (§2.2) |
| QA-1 – QA-2 | QA (manual + automation) | 10 (9 in S0, S1, S3) | 54 each, 108 total | Run the frozen TCs per story in sprint; full regression in S9 |
| OPS-1 | DevOps (DigitalOcean BLR1, CI/CD, monitoring, backups) | 10 (9 in S0, S1, S3) | 54 | Also carries the R-6 WebSocket check in S0 |
| SA, SEC, UX, BA | Support roles (from TEAM.md) | Part-time | — | SA: contract/OpenAPI (LLD OI-02) and PR design review. SEC: VAPT in S9. UX: design queries. BA: assignment and client inputs |

The Q-41 answer recorded no planned leave, so none is deducted. Any leave the BA records in TEAM.md later is deducted in a new version.

### 2.2 Net capacity and planned load per sprint

Net hours = (working days − 1 ceremony day) × 6 productive h × people. The feature cap is 80 % of net (SPM-01). The other 20 % covers code review, defect fixing, QA retest and environment work.

| Sprint | Working days | BE planned / net (load) | FE planned / net (load) | OPS planned / net (load) |
|---|---|---|---|---|
| S0 | 9 | 76 / 192 (40%) | 32 / 96 (33%) | 32 / 48 (67%) |
| S1 | 9 | 128 / 192 (67%) | 58 / 96 (60%) | 16 / 48 (33%) |
| S2 | 10 | 128 / 216 (59%) | 80 / 108 (74%) | 28 / 54 (52%) |
| S3 | 9 | 114 / 192 (59%) | 74 / 96 (77%) | 0 / 48 (0%) |
| S4 | 10 | 154 / 216 (71%) | 42 / 108 (39%) | 8 / 54 (15%) |
| S5 | 10 | 130 / 216 (60%) | 54 / 108 (50%) | 28 / 54 (52%) |
| S6 | 10 | 114 / 216 (53%) | 82 / 108 (76%) | 0 / 54 (0%) |
| S7 | 10 | 106 / 216 (49%) | 70 / 108 (65%) | 0 / 54 (0%) |
| S8 | 10 | 100 / 216 (46%) | 72 / 108 (67%) | 24 / 54 (44%) |
| S9 | 10 | Defect fixing / support (no feature load) / 216 | Defect fixing / 108 | Release prep / 54 |
| S10 | 10 | Defect fixing / support (no feature load) / 216 | Defect fixing / 108 | Release prep / 54 |

**Total planned build effort:** 1750 h (BE 1050 h, FE 564 h, OPS 136 h), range 1400–2275 h.

## 3. Sprints

| Sprint | Dates | Goal | Stories | Planned h (BE+FE+OPS) | Milestone at exit |
|---|---|---|---|---|---|
| S0 | 2026-12-14 → 2026-12-25 | Sprint 0 — foundations: repos, CI/CD, dev/test/staging in BLR1, schema baseline, RLS tenant isolation, error/list/audit frameworks, OpenAPI contract published | US-006, US-007, US-008, US-068, US-077, US-079, US-081 | 140 | M-001 |
| S1 | 2026-12-28 → 2027-01-08 | Sign-in, MFA, role/depot scope, driver scope, platform support access, audit trail, rate limiting, encryption in transit and at rest | US-001, US-002, US-003, US-004, US-005, US-009, US-011, US-069, US-071, US-074 | 202 | — |
| S2 | 2027-01-11 → 2027-01-22 | M01 tenant & access, notifications, masking, signed file links, plan assignment, monitoring stack | US-010, US-012, US-013, US-014, US-015, US-016, US-017, US-061, US-070, US-072, US-082 | 236 | M-002 |
| S3 | 2027-01-25 → 2027-02-05 | M02 vehicle & driver masters, device registration and binding, vehicle-limit enforcement | US-018, US-019, US-020, US-021, US-022, US-023, US-024, US-025, US-062, US-063 | 188 | M-003 |
| S4 | 2027-02-08 → 2027-02-19 | Telemetry ingestion pipeline (adapters, attribution, dedupe, late events), heartbeat, quarantine, geofences, billable snapshot, support cases | US-026, US-027, US-028, US-029, US-030, US-031, US-032, US-035, US-064, US-067 | 204 | — |
| S5 | 2027-02-22 → 2027-03-05 | Live map and vehicle state, telemetry scale and retention, alert rules, geofence detection, alert notification | US-033, US-034, US-036, US-037, US-038, US-075, US-078 | 212 | M-004 |
| S6 | 2027-03-08 → 2027-03-19 | M06 trip & dispatch end to end (incl. driver mobile web), alert acknowledgement, service schedules | US-039, US-040, US-041, US-042, US-043, US-044, US-045, US-046, US-054, US-055 | 196 | — |
| S7 | 2027-03-22 → 2027-04-02 | M07 fuel & expenses, completed services, reminders | US-047, US-048, US-049, US-050, US-051, US-052, US-053, US-056, US-057 | 176 | — |
| S8 | 2027-04-05 → 2027-04-16 | M09 dashboard & reports, billing statement, data-retention on status, backups, accessibility, security-test readiness — feature complete | US-058, US-059, US-060, US-065, US-066, US-073, US-076, US-080 | 196 | M-005 |
| S9 | 2027-04-19 → 2027-04-30 | Hardening: full system + regression run of 328 TCs, SEC VAPT, telemetry load test, defect fixing — no new features | — (no new stories) | — | M-006 |
| S10 | 2027-05-03 → 2027-05-14 | UAT on staging with client test devices, UAT defect fixing, release readiness | — (no new stories) | — | M-007 |

Release week: 2027-05-17 → 2027-05-21 (production deploy, hypercare start, M-008).

### 3.1 Story allocation

| Story | Title | Epic | Sprint | Owner role | Estimate h (range) | REQ | ACs |
|---|---|---|---|---|---|---|---|
| US-001 | Sign in with email and password | E00 | S1 | BE + FE | 36 (29–47) | REQ-FR-083, REQ-FR-001 | AC-011, AC-105, AC-106, AC-107, AC-108, AC-109 |
| US-002 | Multi-factor authentication for admins | E00 | S1 | BE + FE | 24 (19–31) | REQ-NFR-003 | AC-084, AC-110, AC-111, AC-112 |
| US-003 | Role and depot-scoped access | E00 | S1 | BE + FE | 30 (24–39) | REQ-FR-001, -002; BR-001 | AC-001, AC-002, AC-113, AC-114 |
| US-004 | Driver sees only their own work | E00 | S1 | BE + FE | 12 (10–16) | REQ-FR-003 | AC-003, AC-115 |
| US-005 | Time-limited, audited platform support access | E00 | S1 | BE + FE | 24 (19–31) | REQ-FR-004; REQ-NFR-011 | AC-004, AC-116, AC-117, AC-118 |
| US-006 | Actor and time on every change | E00 | S0 | BE + FE | 12 (10–16) | REQ-FR-005 | AC-005, AC-119 |
| US-007 | Consistent lists: search, filter, sort, page and states | E00 | S0 | BE + FE | 32 (26–42) | REQ-FR-006; REQ-NFR-031 | AC-006, AC-104, AC-120 |
| US-008 | Server-side validation and safe error responses | E00 | S0 | BE + FE | 20 (16–26) | REQ-FR-007; REQ-NFR-008; BR-018 | AC-007, AC-089, AC-121, AC-122 |
| US-009 | Conflict on stale edits and duplicates | E00 | S1 | BE + FE | 14 (11–18) | REQ-FR-008 | AC-008, AC-123 |
| US-010 | Honest "unavailable" when an integration is down | E00 | S2 | BE + FE | 18 (14–23) | REQ-FR-009 | AC-009, AC-124, AC-125, AC-126, AC-127 |
| US-011 | Unsaved-change warning | E00 | S1 | FE | 6 (5–8) | REQ-FR-010 | AC-010, AC-128 |
| US-012 | In-app notifications | E00 | S2 | BE + FE | 28 (22–36) | REQ-FR-043, -068 | AC-129, AC-130, AC-131 |
| US-013 | Onboard a tenant | E01 | S2 | BE + FE | 26 (21–34) | REQ-FR-011, -075 | AC-012, AC-132, AC-133, AC-134 |
| US-014 | Invite users | E01 | S2 | BE + FE | 22 (18–29) | REQ-FR-012; BR-002 | AC-013, AC-135, AC-136, AC-137 |
| US-015 | Assign role and depot scope | E01 | S2 | BE + FE | 20 (16–26) | REQ-FR-013; BR-002 | AC-014, AC-138, AC-139, AC-140 |
| US-016 | Manage depots | E01 | S2 | BE + FE | 16 (13–21) | REQ-FR-014; BR-003 | AC-015, AC-141, AC-142 |
| US-017 | Deactivate users and end their sessions | E01 | S2 | BE + FE | 14 (11–18) | REQ-FR-015, -016 | AC-016, AC-017, AC-143, AC-144, AC-145 |
| US-018 | Register a vehicle | E02 | S3 | BE + FE | 24 (19–31) | REQ-FR-017, -018; BR-004 | AC-018, AC-019, AC-146, AC-147, AC-148 |
| US-019 | Register drivers and flag expired licences | E02 | S3 | BE + FE | 20 (16–26) | REQ-FR-019, -020; BR-004 | AC-020, AC-021, AC-149, AC-150 |
| US-020 | Record vehicle and driver documents with expiry | E02 | S3 | BE + FE | 24 (19–31) | REQ-FR-021 | AC-022, AC-151, AC-152 |
| US-021 | Assign a driver and a depot to a vehicle | E02 | S3 | BE + FE | 16 (13–21) | REQ-FR-022 | AC-023, AC-153, AC-154 |
| US-022 | Block and unblock an unsafe vehicle | E02 | S3 | BE + FE | 16 (13–21) | REQ-FR-023 | AC-024, AC-155, AC-156, AC-157 |
| US-023 | Deactivate, delete and reactivate master records | E02 | S3 | BE + FE | 16 (13–21) | REQ-FR-017, -019, -021, -047; BR-003 | AC-158, AC-159, AC-160 |
| US-024 | Register a GPS device | E03 | S3 | BE + FE | 20 (16–26) | REQ-FR-024; BR-005 | AC-025, AC-161, AC-162 |
| US-025 | Bind a device to a tenant vehicle | E03 | S3 | BE + FE | 22 (18–29) | REQ-FR-025, -026; BR-005 | AC-026, AC-027, AC-163, AC-164, AC-165 |
| US-026 | Verify the device heartbeat | E03 | S4 | BE + FE | 18 (14–23) | REQ-FR-027 | AC-028, AC-166 |
| US-027 | Unbind and retire a device | E03 | S4 | BE + FE | 12 (10–16) | REQ-FR-028; BR-005 | AC-029, AC-167, AC-168 |
| US-028 | Quarantine data from unknown devices | E03 | S4 | BE + FE | 16 (13–21) | REQ-FR-029; REQ-NFR-002 | AC-030, AC-169 |
| US-029 | Ingest positions from devices and vendor APIs | E04 | S4 | BE + OPS | 48 (38–62) | REQ-FR-030; REQ-NFR-017 | AC-031, AC-170, AC-171 |
| US-030 | Attribute each position to the right tenant and vehicle | E04 | S4 | BE | 16 (13–21) | REQ-FR-031; REQ-NFR-002 | AC-032 |
| US-031 | Reject malformed and duplicate positions | E04 | S4 | BE | 14 (11–18) | REQ-FR-032, -033 | AC-033, AC-034, AC-172 |
| US-032 | Keep late events without overwriting newer state | E04 | S4 | BE | 12 (10–16) | REQ-FR-034; REQ-NFR-017 | AC-035, AC-173 |
| US-033 | Live map with depot filter | E04 | S5 | BE + FE + OPS | 52 (42–68) | REQ-FR-035, -036 | AC-036, AC-037, AC-174, AC-175, AC-176 |
| US-034 | Vehicle state and stale location | E04 | S5 | BE + FE | 22 (18–29) | REQ-FR-037, -038; BR-010 | AC-038, AC-039, AC-177, AC-178 |
| US-035 | Create and manage geofences | E05 | S4 | BE + FE | 32 (26–42) | REQ-FR-040; BR-003 | AC-040, AC-179, AC-180, AC-181 |
| US-036 | Create alert rules | E05 | S5 | BE + FE | 24 (19–31) | REQ-FR-041 | AC-041, AC-182, AC-183 |
| US-037 | Detect geofence transitions and raise alerts | E05 | S5 | BE + FE | 28 (22–36) | REQ-FR-042 | AC-042, AC-184, AC-185 |
| US-038 | Notify each alert once, in-app and by email | E05 | S5 | BE + FE | 22 (18–29) | REQ-FR-043; BR-009; Q-11.1 | AC-043, AC-186, AC-187 |
| US-039 | Acknowledge and resolve alerts | E05 | S6 | BE + FE | 18 (14–23) | REQ-FR-044, -045; BR-009 | AC-044, AC-045, AC-188, AC-189 |
| US-040 | Plan a trip | E06 | S6 | BE + FE | 34 (27–44) | REQ-FR-046, -047, -048; BR-006, BR-007; Q-30.1 | AC-046, AC-047, AC-048, AC-190, AC-191, AC-192 |
| US-041 | Dispatch a trip | E06 | S6 | BE + FE | 20 (16–26) | REQ-FR-049, -047, -048 | AC-049, AC-193, AC-194, AC-195 |
| US-042 | Driver updates their own trip status | E06 | S6 | BE + FE | 22 (18–29) | REQ-FR-050, -003 | AC-050, AC-196 |
| US-043 | Record trip stops | E06 | S6 | BE + FE | 22 (18–29) | REQ-FR-051; Q-30.2 | AC-051, AC-197, AC-198, AC-199 |
| US-044 | Confirm arrival and complete a trip | E06 | S6 | BE + FE | 18 (14–23) | REQ-FR-052; BR-006, BR-007 | AC-052, AC-200, AC-201 |
| US-045 | Cancel a trip with a reason | E06 | S6 | BE + FE | 14 (11–18) | REQ-FR-053, -054; Q-2.3 | AC-053, AC-054, AC-202, AC-203 |
| US-046 | Closed trips cannot be reopened | E06 | S6 | BE + FE | 8 (6–10) | REQ-FR-055; BR-006 | AC-055, AC-204 |
| US-047 | Driver submits an expense with evidence | E07 | S7 | BE + FE | 28 (22–36) | REQ-FR-056; BR-008; Q-29.4 | AC-056, AC-205, AC-206, AC-207 |
| US-048 | Record fuel purchases | E07 | S7 | BE + FE | 22 (18–29) | REQ-FR-057, -058; BR-011; Q-4.3 | AC-057, AC-058, AC-208, AC-209 |
| US-049 | Approve or reject expenses | E07 | S7 | BE + FE | 18 (14–23) | REQ-FR-059; BR-008 | AC-059, AC-210, AC-211, AC-212 |
| US-050 | Lock approved expenses; change only by audited reversal | E07 | S7 | BE + FE | 16 (13–21) | REQ-FR-060; BR-008 | AC-060, AC-213, AC-214 |
| US-051 | Correct and resubmit a rejected expense | E07 | S7 | BE + FE | 14 (11–18) | REQ-FR-061; BR-008 | AC-061, AC-215 |
| US-052 | Reconcile approved expenses by trip | E07 | S7 | BE + FE | 22 (18–29) | REQ-FR-062; BR-007 | AC-062, AC-216, AC-217 |
| US-053 | Vehicle mileage | E07 | S7 | BE + FE | 14 (11–18) | REQ-FR-063; BR-012 | AC-063, AC-218, AC-219 |
| US-054 | Schedule a service by date and/or distance | E08 | S6 | BE + FE | 22 (18–29) | REQ-FR-064; Q-31 | AC-064, AC-220, AC-221 |
| US-055 | Calculate when a service is due | E08 | S6 | BE + FE | 18 (14–23) | REQ-FR-065; BR-013 | AC-065, AC-222, AC-223 |
| US-056 | Log a completed service or repair and reset the schedule | E08 | S7 | BE + FE | 24 (19–31) | REQ-FR-066, -067; Q-31 | AC-066, AC-067, AC-224, AC-225, AC-226 |
| US-057 | Reminders for due services and expiring documents | E08 | S7 | BE + FE | 18 (14–23) | REQ-FR-068; Q-2.2; Q-29.4 | AC-068, AC-227, AC-228 |
| US-058 | Fleet-status dashboard | E09 | S8 | BE + FE | 36 (29–47) | REQ-FR-069, -071 | AC-069, AC-071, AC-229, AC-230 |
| US-059 | Export trip, cost and downtime reports | E09 | S8 | BE + FE | 36 (29–47) | REQ-FR-070, -071, -072; Q-29.1 | AC-070, AC-072, AC-231, AC-232, AC-233, AC-234 |
| US-060 | Cost totals only from approved entries | E09 | S8 | BE + FE | 10 (8–13) | REQ-FR-073; Q-29.4 | AC-073, AC-235 |
| US-061 | Assign a subscription plan to a tenant | E10 | S2 | BE + FE | 22 (18–29) | REQ-FR-075, -082; BR-016, BR-017; Q-8.2 | AC-074, AC-081, AC-236, AC-237 |
| US-062 | Tenant views its subscription and requests a change | E10 | S3 | BE + FE | 16 (13–21) | REQ-FR-076; Q-29.4 | AC-075, AC-238, AC-239 |
| US-063 | Enforce the subscribed vehicle limit | E10 | S3 | BE + FE | 14 (11–18) | REQ-FR-077; Q-9.1; Q-29.2 | AC-076, AC-240, AC-241 |
| US-064 | Daily billable vehicle count | E10 | S4 | BE + FE | 16 (13–21) | REQ-FR-078; BR-015; Q-4.4 | AC-077, AC-242, AC-243 |
| US-065 | Monthly billing statement | E10 | S8 | BE + FE | 30 (24–39) | REQ-FR-079; BR-015; Q-8.3 | AC-078, AC-244, AC-245, AC-246 |
| US-066 | No silent deletion of tenant data | E10 | S8 | BE + FE | 16 (13–21) | REQ-FR-080 | AC-079, AC-247 |
| US-067 | Record support cases | E10 | S4 | BE + FE | 20 (16–26) | REQ-FR-081; Q-29.4 | AC-080, AC-248, AC-249 |
| US-068 | Tenant isolation | E11 | S0 | BE | 24 (19–31) | REQ-NFR-001, -002 | AC-082, AC-083, AC-250, AC-251 |
| US-069 | Encryption in transit and at rest | E11 | S1 | BE + OPS | 20 (16–26) | REQ-NFR-004, -005 | AC-085, AC-086 |
| US-070 | Private files through signed, time-limited links | E11 | S2 | BE + FE + OPS | 18 (14–23) | REQ-NFR-006 | AC-087, AC-252 |
| US-071 | Rate limiting | E11 | S1 | BE + FE + OPS | 16 (13–21) | REQ-NFR-007 | AC-088, AC-253, AC-254 |
| US-072 | Mask sensitive identifiers | E11 | S2 | BE + FE | 16 (13–21) | REQ-NFR-009; A-002 | AC-090, AC-255 |
| US-073 | Security testing before release | E11 | S8 | BE + OPS | 16 (13–21) | REQ-NFR-010 | AC-091 |
| US-074 | Audit trail | E11 | S1 | BE + FE | 20 (16–26) | REQ-NFR-011; REQ-FR-004, -045, -060 | AC-092, AC-256, AC-257 |
| US-075 | Telemetry scale | E11 | S5 | BE + OPS | 40 (32–52) | REQ-NFR-016; Q-5.3 | AC-093 |
| US-076 | Backups and restore drills | E11 | S8 | BE + OPS | 24 (19–31) | REQ-NFR-019; Q-16 | AC-094 |
| US-077 | Time zone and units | E11 | S0 | BE + FE | 16 (13–21) | REQ-NFR-020, -021 | AC-095, AC-096, AC-258 |
| US-078 | Telemetry retention | E11 | S5 | BE + OPS | 24 (19–31) | REQ-NFR-022; Q-3.1; Q-16 | AC-097, AC-259 |
| US-079 | Data residency in India | E11 | S0 | BE + OPS | 12 (10–16) | REQ-NFR-025; Q-5.4 | AC-098 |
| US-080 | English UI, supported browsers and accessibility | E11 | S8 | BE + FE | 28 (22–36) | REQ-NFR-026, -027, -028; Q-3.2; Q-3.3 | AC-099, AC-100, AC-101 |
| US-081 | Separate environments | E11 | S0 | OPS | 24 (19–31) | REQ-NFR-029 | AC-102 |
| US-082 | Monitoring | E11 | S2 | BE + FE + OPS | 36 (29–47) | REQ-NFR-030 | AC-103 |

## 3.2 Milestones

| M | Name | Sprint | Target date | Owner role | Entry / exit deliverables | Sign-off |
|---|---|---|---|---|---|---|
| M-001 | Foundations ready | S0 | 2026-12-24 | OPS + SA | Repos and CI green; dev/test/staging in BLR1; migration baseline with RLS; `openapi.yaml` linted (LLD OI-02); R-6 WebSocket check | SA |
| M-002 | Core platform and tenant access complete | S2 | 2027-01-22 | BE + FE | E00 + E01 merged; story TCs passed on test; email adapter live | SA + QA |
| M-003 | Masters and device onboarding complete | S3 | 2027-02-05 | BE + FE | E02 merged; US-024, US-025, US-063 done | QA |
| M-004 | Telemetry pipeline and live tracking on test (critical path) | S5 | 2027-03-05 | BE | Protocol adapters (Q-8.1); live map (Q-14); geofence alerts; scale and retention jobs | SA + QA |
| M-005 | Feature complete, deployed to staging | S8 | 2027-04-16 | BE + FE + OPS | 82/82 stories merged; every story TC executed once; staging from CI; restore drill | SA + QA |
| M-006 | QA and SEC verification complete (no open Critical/High) | S9 | 2027-04-30 | QA + SEC | Regression of 328 TCs; VAPT report; load test (OI-12); G6 evidence | QA + SEC |
| M-007 | UAT sign-off and release readiness | S10 | 2027-05-14 | BA | UAT with client devices; sign-off; runbook; legal and compliance confirmation | CLIENT via BA |
| M-008 | Production release `REL-1.0.0` | Release week | 2027-05-21 | OPS | Production in BLR1; smoke test; monitoring live; hypercare | BA + CLIENT (G7) |

## 4. Critical path and dependencies

Order (SPM-03): foundations, schema and contract (S0) → auth and tenancy (S1–S2) → masters and devices (S3) → **telemetry ingestion (S4) → live map and alerts (S5)** → trips (S6) → expenses and maintenance (S7) → reports and billing (S8) → hardening (S9) → UAT (S10) → release. The telemetry chain is the critical path. It depends on the client naming device protocols and supplying test devices (Q-8.1) by 2027-01-25. If they arrive late, M-004 and everything after it slips by the same amount.

```mermaid
gantt
  title T7 — REL-1.0.0 delivery plan (internal targets)
  dateFormat YYYY-MM-DD
  axisFormat %d %b
  excludes weekends
  section Foundations
  S0 Repos, CI, envs, schema, OpenAPI      :crit, s0, 2026-12-14, 2026-12-25
  M-001 Foundations ready                  :milestone, m1, 2026-12-24, 0d
  section Core & access
  S1 Auth, scope, audit, rate limits       :crit, s1, after s0, 2027-01-08
  S2 Tenant & access, notifications        :crit, s2, after s1, 2027-01-22
  M-002 Core and access complete           :milestone, m2, 2027-01-22, 0d
  section Masters & devices
  S3 Vehicles, drivers, device binding     :crit, s3, after s2, 2027-02-05
  M-003 Masters and devices                :milestone, m3, 2027-02-05, 0d
  section Telemetry (critical)
  S4 Ingestion pipeline, geofences         :crit, s4, after s3, 2027-02-19
  S5 Live map, alerts, scale, retention    :crit, s5, after s4, 2027-03-05
  M-004 Telemetry and live tracking        :milestone, m4, 2027-03-05, 0d
  section Operations modules
  S6 Trips and dispatch, service schedule  :crit, s6, after s5, 2027-03-19
  S7 Fuel and expenses, maintenance        :crit, s7, after s6, 2027-04-02
  S8 Reports, billing, a11y, backups       :crit, s8, after s7, 2027-04-16
  M-005 Feature complete                   :milestone, m5, 2027-04-16, 0d
  section Verification & release
  S9 Regression, VAPT, load test           :crit, s9, after s8, 2027-04-30
  M-006 QA and SEC verified                :milestone, m6, 2027-04-30, 0d
  S10 UAT                                  :crit, s10, after s9, 2027-05-14
  M-007 UAT sign-off                       :milestone, m7, 2027-05-14, 0d
  Release week                             :crit, rel, after s10, 2027-05-21
  M-008 REL-1.0.0 production               :milestone, m8, 2027-05-21, 0d
  section Client inputs (need-by)
  Email provider, A-002                    :milestone, d1, 2027-01-11, 0d
  Q-8.1 protocols and test devices, Q-8.4, Q-7.3 :milestone, d2, 2027-01-25, 0d
  Q-14 map provider, Q-6.3                 :milestone, d3, 2027-02-22, 0d
  Q-7.4                                    :milestone, d4, 2027-03-08, 0d
  Q-6.1                                    :milestone, d5, 2027-03-22, 0d
  Q-9.2, Q-7.1, Q-7.2                      :milestone, d6, 2027-04-05, 0d
  GPS hardware and SIM for UAT             :milestone, d7, 2027-05-03, 0d
```

## 5. Estimation basis

- **Unit.** Each story is estimated in ideal hours per role (BE, FE, OPS), sized from the LLD operations, entities and jobs it touches (LLD §5, §6, §11) and from its number of ACs. The figure includes the story's migration, API, UI, unit tests and contract tests. QA test execution and automation come out of the QA seats and are not inside the story hours.
- **Range.** Each story carries a range of −20 % to +30 %. The upper side is wider because integration work tends to overrun. The whole plan comes to 1,750 h (BE 1,050, FE 564, OPS 136), with a range of 1,400–2,275 h.
- **Productive time.** Each person gives 6 productive hours a day. One day per sprint goes to ceremonies (planning, review, retro, refinement).
- **Buffer.** Sprints are loaded to at most 80 % of net capacity (SPM-01). The peak loads are FE 77 % in S3 and 76 % in S6, BE 71 % in S4 and OPS 67 % in S0. S9 has no feature work: it is kept for regression, VAPT and defect fixing.
- **Bottleneck.** FE sets the pace; BE runs at about 46–71 %. The spare BE hours are kept on purpose for: (a) protocol adapter uncertainty until Q-8.1 is answered, (b) API test automation alongside QA, (c) code review. **Option:** adding a third FE could shorten the build by about one sprint. That decision belongs to the BA and the PM.
- **Higher-uncertainty stories.** US-029 (multi-protocol ingestion, Q-8.1), US-033 (live map, Q-14 provider, R-6 WebSocket), US-075 (telemetry scale, OI-12), US-065 (GST statement, Q-9.2), and US-036 / US-066 / US-067 (rule types and statuses pending Q-6.3, Q-7.1 and Q-7.2). The plan covers only the agreed part of each. Extra scope from an answer goes through change control.
- **Task size.** `sprint-task-generation` splits each story into `TASK-###` items of no more than about 2 days (16 h), each with an owner role and a suggested assignee. The BA approves and assigns them. Task hours must add up to the story estimates here (SPM-04).
- **Date range.** The target date is 2027-05-21. The client accepted the need-by dates and the holidays are confirmed (Q-41). If an input still arrives late, or estimates land at the top of their range, a realistic range runs to 2027-06-04, one extra sprint. Only the BA gives dates to the client.


## 6. Coverage check

Stories, ACs and TCs come from User Stories §15 and the Test Cases traceability matrix (§3). `TASK-###` IDs are created by `sprint-task-generation` from this plan, so the TASK column shows the story that the tasks will be cut from.

| Story (→ TASKs) | REQ | Sprint | TC(s) |
|---|---|---|---|
| US-001 | REQ-FR-083, REQ-FR-001 | S1 | TC-001–010 |
| US-002 | REQ-NFR-003 | S1 | TC-011–018 |
| US-003 | REQ-FR-001, -002; BR-001 | S1 | TC-019–034 |
| US-004 | REQ-FR-003 | S1 | TC-035–037 |
| US-005 | REQ-FR-004; REQ-NFR-011 | S1 | TC-038–041 |
| US-006 | REQ-FR-005 | S0 | TC-042–043 |
| US-007 | REQ-FR-006; REQ-NFR-031 | S0 | TC-044–050 |
| US-008 | REQ-FR-007; REQ-NFR-008; BR-018 | S0 | TC-051–054 |
| US-009 | REQ-FR-008 | S1 | TC-055–057 |
| US-010 | REQ-FR-009 | S2 | TC-058–062 |
| US-011 | REQ-FR-010 | S1 | TC-063–065 |
| US-012 | REQ-FR-043, -068 | S2 | TC-066–068 |
| US-013 | REQ-FR-011, -075 | S2 | TC-069–074 |
| US-014 | REQ-FR-012; BR-002 | S2 | TC-075–080 |
| US-015 | REQ-FR-013; BR-002 | S2 | TC-081–084 |
| US-016 | REQ-FR-014; BR-003 | S2 | TC-085–088 |
| US-017 | REQ-FR-015, -016 | S2 | TC-089–094 |
| US-018 | REQ-FR-017, -018; BR-004 | S3 | TC-095–100 |
| US-019 | REQ-FR-019, -020; BR-004 | S3 | TC-101–105 |
| US-020 | REQ-FR-021 | S3 | TC-106–109 |
| US-021 | REQ-FR-022 | S3 | TC-110–112 |
| US-022 | REQ-FR-023 | S3 | TC-113–117 |
| US-023 | REQ-FR-017, -019, -021, -047; BR-003 | S3 | TC-118–121 |
| US-024 | REQ-FR-024; BR-005 | S3 | TC-122–124 |
| US-025 | REQ-FR-025, -026; BR-005 | S3 | TC-125–130 |
| US-026 | REQ-FR-027 | S4 | TC-131–132 |
| US-027 | REQ-FR-028; BR-005 | S4 | TC-133–136 |
| US-028 | REQ-FR-029; REQ-NFR-002 | S4 | TC-137–138 |
| US-029 | REQ-FR-030; REQ-NFR-017 | S4 | TC-139–142 |
| US-030 | REQ-FR-031; REQ-NFR-002 | S4 | TC-143 |
| US-031 | REQ-FR-032, -033 | S4 | TC-144–146 |
| US-032 | REQ-FR-034; REQ-NFR-017 | S4 | TC-147–148 |
| US-033 | REQ-FR-035, -036 | S5 | TC-149–154 |
| US-034 | REQ-FR-037, -038; BR-010 | S5 | TC-155–158 |
| US-035 | REQ-FR-040; BR-003 | S4 | TC-159–163 |
| US-036 | REQ-FR-041 | S5 | TC-164–167 |
| US-037 | REQ-FR-042 | S5 | TC-168–170 |
| US-038 | REQ-FR-043; BR-009; Q-11.1 | S5 | TC-171–174 |
| US-039 | REQ-FR-044, -045; BR-009 | S6 | TC-175–178 |
| US-040 | REQ-FR-046, -047, -048; BR-006, BR-007; Q-30.1 | S6 | TC-114, TC-179–185 |
| US-041 | REQ-FR-049, -047, -048 | S6 | TC-186–189 |
| US-042 | REQ-FR-050, -003 | S6 | TC-190–193 |
| US-043 | REQ-FR-051; Q-30.2 | S6 | TC-194–197 |
| US-044 | REQ-FR-052; BR-006, BR-007 | S6 | TC-198–202 |
| US-045 | REQ-FR-053, -054; Q-2.3 | S6 | TC-203–207 |
| US-046 | REQ-FR-055; BR-006 | S6 | TC-208 |
| US-047 | REQ-FR-056; BR-008; Q-29.4 | S7 | TC-209–215 |
| US-048 | REQ-FR-057, -058; BR-011; Q-4.3 | S7 | TC-216–220 |
| US-049 | REQ-FR-059; BR-008 | S7 | TC-221–225 |
| US-050 | REQ-FR-060; BR-008 | S7 | TC-226–227 |
| US-051 | REQ-FR-061; BR-008 | S7 | TC-228–230 |
| US-052 | REQ-FR-062; BR-007 | S7 | TC-231–233 |
| US-053 | REQ-FR-063; BR-012 | S7 | TC-234–237 |
| US-054 | REQ-FR-064; Q-31 | S6 | TC-238–241 |
| US-055 | REQ-FR-065; BR-013 | S6 | TC-242–244 |
| US-056 | REQ-FR-066, -067; Q-31 | S7 | TC-245–249 |
| US-057 | REQ-FR-068; Q-2.2; Q-29.4 | S7 | TC-250–252 |
| US-058 | REQ-FR-069, -071 | S8 | TC-253–258 |
| US-059 | REQ-FR-070, -071, -072; Q-29.1 | S8 | TC-259–266 |
| US-060 | REQ-FR-073; Q-29.4 | S8 | TC-267–268 |
| US-061 | REQ-FR-075, -082; BR-016, BR-017; Q-8.2 | S2 | TC-269–273 |
| US-062 | REQ-FR-076; Q-29.4 | S3 | TC-274–277 |
| US-063 | REQ-FR-077; Q-9.1; Q-29.2 | S3 | TC-278–280 |
| US-064 | REQ-FR-078; BR-015; Q-4.4 | S4 | TC-281–284 |
| US-065 | REQ-FR-079; BR-015; Q-8.3 | S8 | TC-285–289 |
| US-066 | REQ-FR-080 | S8 | TC-290–291 |
| US-067 | REQ-FR-081; Q-29.4 | S4 | TC-292–295 |
| US-068 | REQ-NFR-001, -002 | S0 | TC-296–299 |
| US-069 | REQ-NFR-004, -005 | S1 | TC-300–302 |
| US-070 | REQ-NFR-006 | S2 | TC-303–304 |
| US-071 | REQ-NFR-007 | S1 | TC-305–308 |
| US-072 | REQ-NFR-009; A-002 | S2 | TC-309–311 |
| US-073 | REQ-NFR-010 | S8 | TC-312 |
| US-074 | REQ-NFR-011; REQ-FR-004, -045, -060 | S1 | TC-313–315 |
| US-075 | REQ-NFR-016; Q-5.3 | S5 | TC-316 |
| US-076 | REQ-NFR-019; Q-16 | S8 | TC-317 |
| US-077 | REQ-NFR-020, -021 | S0 | TC-318–320 |
| US-078 | REQ-NFR-022; Q-3.1; Q-16 | S5 | TC-321–322 |
| US-079 | REQ-NFR-025; Q-5.4 | S0 | TC-323 |
| US-080 | REQ-NFR-026, -027, -028; Q-3.2; Q-3.3 | S8 | TC-324–326 |
| US-081 | REQ-NFR-029 | S0 | TC-327 |
| US-082 | REQ-NFR-030 | S2 | TC-328 |

**Result:** 82 of 82 stories planned; 81 of 81 in-scope REQ-FR and 23 of 23 in-scope REQ-NFR covered (User Stories §15); 259 ACs allocated; 328 distinct TCs reachable from the planned ACs. ACs with no TC in the matrix: none.

## 7. Risks, dependencies and open questions

### 7.1 Schedule risks (for RAID_LOG)

| R | Summary | Impact | Mitigation | Owner |
|---|---|---|---|---|
| R-SP-01 | Device protocols and test devices (Q-8.1) arrive after 2027-01-25 | M-004 and every later milestone slip one-for-one (critical path) | Build the adapter framework and a simulator in S3–S4; BA chases the client from now on | BA / BE |
| R-SP-02 | Named people not yet recorded in TEAM.md (names supplied in Q-41), or later unplanned leave | Assignment delayed; capacity may drop | BA records the names in TEAM.md before G4 assignment; PM re-plans if capacity changes | BA / PM |
| R-SP-03 | FE is the bottleneck (77 % in S3, 76 % in S6) | Little room for UI rework from UX queries | Freeze UI per sprint at planning; option of a third FE | PM |
| R-SP-04 | App Platform WebSocket limits not verified (HLD/LLD R-6) | Live-map design may change in S5 | OPS checks in S0 (M-001 exit criterion) | OPS / SA |
| R-SP-05 | Telemetry volume vs database capacity (R-3, OI-12) | Rework late in the plan | Partitioning in S4–S5; load test in S9 with an early smoke test at M-004 | BE / QA |
| R-SP-06 | Sprint 0 runs over the year-end holidays, and S1 is short | Lower velocity in S0–S1 | Loads kept at 40–67 % in S0 | PM |
| R-SP-07 | Client legal review (REQ-NFR-023) and compliance (REQ-NFR-024) are not done before release | Go-live blocked at M-007 | Need-by date: before 2027-05-17, tracked by the BA | BA / CLIENT |
| R-SP-08 | Open client answers (Q-6.1, Q-6.3, Q-7.1 – Q-7.4, A-002) add scope | CR and re-plan | Only the agreed part is built; any additions go through change control | BA |

### 7.2 External dependencies (need-by dates)

| D | Dependency | Owner | Need by | Needed for |
|---|---|---|---|---|
| D-SP-01 | Email provider account and sender domain (Q-14) | CLIENT via BA | 2027-01-11 | US-012, US-014 (S2) |
| D-SP-02 | Full list of identifiers to mask (A-002) | CLIENT via BA | 2027-01-11 | US-072 (S2) |
| D-SP-03 | Device protocols/models, vendor APIs, samples; test devices or vendor sandbox (Q-8.1) | CLIENT via BA | 2027-01-25 | US-024 (S3), US-029 (S4) |
| D-SP-04 | Document types and reminder lead time (Q-8.4) | CLIENT via BA | 2027-01-25 | US-020 (S3), US-057 (S7) |
| D-SP-05 | Effect of blocking a vehicle (Q-7.3) | CLIENT via BA | 2027-01-25 | US-022 (S3), US-040 (S6) |
| D-SP-06 | Map tile provider and licence (Q-14) | CLIENT via BA | 2027-02-22 | US-033 (S5) |
| D-SP-07 | Alert rule types (Q-6.3) | CLIENT via BA | 2027-02-22 | US-036 (S5) |
| D-SP-08 | Who starts trips and records stops (Q-7.4) | CLIENT via BA | 2027-03-08 | US-042, US-043 (S6) |
| D-SP-09 | Expense evidence rule (Q-6.1) | CLIENT via BA | 2027-03-22 | US-047 (S7) |
| D-SP-10 | GST rate and statement fields (Q-9.2); capabilities per status (Q-7.1); support-case raisers (Q-7.2) | CLIENT via BA | 2027-04-05 | US-065, US-066 (S8); US-067 (S4, agreed part) |
| D-SP-11 | GPS hardware, installation and SIM for UAT | CLIENT | 2027-05-03 | S10 UAT |
| D-SP-12 | Legal review (privacy, 30/180-day retention) and compliance validation | CLIENT | 2027-05-17 | M-008 |
| D-SP-13 | Definition of "scheduled available time" (Q-11.2) | CLIENT via BA | Before pilot | Utilisation KPI |

### 7.3 Open questions

| Ref | Question | Owner | Status |
|---|---|---|---|
| Q-41 | Named holders of the 4 BE, 2 FE, 2 QA and 1 OPS seats, and their leave; whether the client accepts the need-by dates in §7.2; extra holidays | BA | **Answered:** names supplied (to be recorded in TEAM.md); need-by dates accepted by the client; no holidays beyond the 3 deducted |
| Q-19 / Q-23 | Durations, phase dates and need-by dates for Scope §9 and Proposal §9 | PM | Answered by this plan once approved. The BA carries the figures into Scope and Proposal |
| LLD OI-02 | `openapi.yaml` generation and lint | SA | Planned in S0 (M-001 exit) |

## 8. Review and approval

Approval happens in the portal: SA checks the technical sequence, QA checks the test window, and the BA approves the plan and assigns tasks. After approval, `sprint-task-generation` produces the `TASK-###` board, which is published to the Workspace.

## 9. Revision history

| Version | Date | Author | Change |
|---|---|---|---|
| v0.1 | 2026-12-12 | PM | First draft: 11 sprints (S0–S10) plus release week, 8 milestones, 82 stories allocated |
| v0.2 | 2026-12-12 | PM | Applied the Q-41 answers: client accepted the need-by dates (§7.2), only 3 holidays apply, BA supplied the names. No change to sprints, estimates or milestone dates |

## 10. Structured data (published to OpenProject)


```json
{
  "sprints": [
    {
      "ref": "S0",
      "name": "Sprint 0",
      "start_date": "2026-12-14",
      "end_date": "2026-12-25",
      "goal": "Sprint 0 — foundations: repos, CI/CD, dev/test/staging in BLR1, schema baseline, RLS tenant isolation, error/list/audit frameworks, OpenAPI contract published"
    },
    {
      "ref": "S1",
      "name": "Sprint 1",
      "start_date": "2026-12-28",
      "end_date": "2027-01-08",
      "goal": "Sign-in, MFA, role/depot scope, driver scope, platform support access, audit trail, rate limiting, encryption in transit and at rest"
    },
    {
      "ref": "S2",
      "name": "Sprint 2",
      "start_date": "2027-01-11",
      "end_date": "2027-01-22",
      "goal": "M01 tenant & access, notifications, masking, signed file links, plan assignment, monitoring stack"
    },
    {
      "ref": "S3",
      "name": "Sprint 3",
      "start_date": "2027-01-25",
      "end_date": "2027-02-05",
      "goal": "M02 vehicle & driver masters, device registration and binding, vehicle-limit enforcement"
    },
    {
      "ref": "S4",
      "name": "Sprint 4",
      "start_date": "2027-02-08",
      "end_date": "2027-02-19",
      "goal": "Telemetry ingestion pipeline (adapters, attribution, dedupe, late events), heartbeat, quarantine, geofences, billable snapshot, support cases"
    },
    {
      "ref": "S5",
      "name": "Sprint 5",
      "start_date": "2027-02-22",
      "end_date": "2027-03-05",
      "goal": "Live map and vehicle state, telemetry scale and retention, alert rules, geofence detection, alert notification"
    },
    {
      "ref": "S6",
      "name": "Sprint 6",
      "start_date": "2027-03-08",
      "end_date": "2027-03-19",
      "goal": "M06 trip & dispatch end to end (incl. driver mobile web), alert acknowledgement, service schedules"
    },
    {
      "ref": "S7",
      "name": "Sprint 7",
      "start_date": "2027-03-22",
      "end_date": "2027-04-02",
      "goal": "M07 fuel & expenses, completed services, reminders"
    },
    {
      "ref": "S8",
      "name": "Sprint 8",
      "start_date": "2027-04-05",
      "end_date": "2027-04-16",
      "goal": "M09 dashboard & reports, billing statement, data-retention on status, backups, accessibility, security-test readiness — feature complete"
    },
    {
      "ref": "S9",
      "name": "Sprint 9",
      "start_date": "2027-04-19",
      "end_date": "2027-04-30",
      "goal": "Hardening: full system + regression run of 328 TCs, SEC VAPT, telemetry load test, defect fixing — no new features"
    },
    {
      "ref": "S10",
      "name": "Sprint 10",
      "start_date": "2027-05-03",
      "end_date": "2027-05-14",
      "goal": "UAT on staging with client test devices, UAT defect fixing, release readiness"
    }
  ],
  "items": [
    {
      "ref": "US-001",
      "title": "Sign in with email and password",
      "epic": "E00",
      "sprint": "S1",
      "owner_role": "BE + FE",
      "estimate_hours": 36,
      "estimate_range_hours": "29–47",
      "req": "REQ-FR-083, REQ-FR-001",
      "acceptance_criteria": [
        "AC-011",
        "AC-105",
        "AC-106",
        "AC-107",
        "AC-108",
        "AC-109"
      ]
    },
    {
      "ref": "US-002",
      "title": "Multi-factor authentication for admins",
      "epic": "E00",
      "sprint": "S1",
      "owner_role": "BE + FE",
      "estimate_hours": 24,
      "estimate_range_hours": "19–31",
      "req": "REQ-NFR-003",
      "acceptance_criteria": [
        "AC-084",
        "AC-110",
        "AC-111",
        "AC-112"
      ]
    },
    {
      "ref": "US-003",
      "title": "Role and depot-scoped access",
      "epic": "E00",
      "sprint": "S1",
      "owner_role": "BE + FE",
      "estimate_hours": 30,
      "estimate_range_hours": "24–39",
      "req": "REQ-FR-001, -002; BR-001",
      "acceptance_criteria": [
        "AC-001",
        "AC-002",
        "AC-113",
        "AC-114"
      ]
    },
    {
      "ref": "US-004",
      "title": "Driver sees only their own work",
      "epic": "E00",
      "sprint": "S1",
      "owner_role": "BE + FE",
      "estimate_hours": 12,
      "estimate_range_hours": "10–16",
      "req": "REQ-FR-003",
      "acceptance_criteria": [
        "AC-003",
        "AC-115"
      ]
    },
    {
      "ref": "US-005",
      "title": "Time-limited, audited platform support access",
      "epic": "E00",
      "sprint": "S1",
      "owner_role": "BE + FE",
      "estimate_hours": 24,
      "estimate_range_hours": "19–31",
      "req": "REQ-FR-004; REQ-NFR-011",
      "acceptance_criteria": [
        "AC-004",
        "AC-116",
        "AC-117",
        "AC-118"
      ]
    },
    {
      "ref": "US-006",
      "title": "Actor and time on every change",
      "epic": "E00",
      "sprint": "S0",
      "owner_role": "BE + FE",
      "estimate_hours": 12,
      "estimate_range_hours": "10–16",
      "req": "REQ-FR-005",
      "acceptance_criteria": [
        "AC-005",
        "AC-119"
      ]
    },
    {
      "ref": "US-007",
      "title": "Consistent lists: search, filter, sort, page and states",
      "epic": "E00",
      "sprint": "S0",
      "owner_role": "BE + FE",
      "estimate_hours": 32,
      "estimate_range_hours": "26–42",
      "req": "REQ-FR-006; REQ-NFR-031",
      "acceptance_criteria": [
        "AC-006",
        "AC-104",
        "AC-120"
      ]
    },
    {
      "ref": "US-008",
      "title": "Server-side validation and safe error responses",
      "epic": "E00",
      "sprint": "S0",
      "owner_role": "BE + FE",
      "estimate_hours": 20,
      "estimate_range_hours": "16–26",
      "req": "REQ-FR-007; REQ-NFR-008; BR-018",
      "acceptance_criteria": [
        "AC-007",
        "AC-089",
        "AC-121",
        "AC-122"
      ]
    },
    {
      "ref": "US-009",
      "title": "Conflict on stale edits and duplicates",
      "epic": "E00",
      "sprint": "S1",
      "owner_role": "BE + FE",
      "estimate_hours": 14,
      "estimate_range_hours": "11–18",
      "req": "REQ-FR-008",
      "acceptance_criteria": [
        "AC-008",
        "AC-123"
      ]
    },
    {
      "ref": "US-010",
      "title": "Honest \"unavailable\" when an integration is down",
      "epic": "E00",
      "sprint": "S2",
      "owner_role": "BE + FE",
      "estimate_hours": 18,
      "estimate_range_hours": "14–23",
      "req": "REQ-FR-009",
      "acceptance_criteria": [
        "AC-009",
        "AC-124",
        "AC-125",
        "AC-126",
        "AC-127"
      ]
    },
    {
      "ref": "US-011",
      "title": "Unsaved-change warning",
      "epic": "E00",
      "sprint": "S1",
      "owner_role": "FE",
      "estimate_hours": 6,
      "estimate_range_hours": "5–8",
      "req": "REQ-FR-010",
      "acceptance_criteria": [
        "AC-010",
        "AC-128"
      ]
    },
    {
      "ref": "US-012",
      "title": "In-app notifications",
      "epic": "E00",
      "sprint": "S2",
      "owner_role": "BE + FE",
      "estimate_hours": 28,
      "estimate_range_hours": "22–36",
      "req": "REQ-FR-043, -068",
      "acceptance_criteria": [
        "AC-129",
        "AC-130",
        "AC-131"
      ]
    },
    {
      "ref": "US-013",
      "title": "Onboard a tenant",
      "epic": "E01",
      "sprint": "S2",
      "owner_role": "BE + FE",
      "estimate_hours": 26,
      "estimate_range_hours": "21–34",
      "req": "REQ-FR-011, -075",
      "acceptance_criteria": [
        "AC-012",
        "AC-132",
        "AC-133",
        "AC-134"
      ]
    },
    {
      "ref": "US-014",
      "title": "Invite users",
      "epic": "E01",
      "sprint": "S2",
      "owner_role": "BE + FE",
      "estimate_hours": 22,
      "estimate_range_hours": "18–29",
      "req": "REQ-FR-012; BR-002",
      "acceptance_criteria": [
        "AC-013",
        "AC-135",
        "AC-136",
        "AC-137"
      ]
    },
    {
      "ref": "US-015",
      "title": "Assign role and depot scope",
      "epic": "E01",
      "sprint": "S2",
      "owner_role": "BE + FE",
      "estimate_hours": 20,
      "estimate_range_hours": "16–26",
      "req": "REQ-FR-013; BR-002",
      "acceptance_criteria": [
        "AC-014",
        "AC-138",
        "AC-139",
        "AC-140"
      ]
    },
    {
      "ref": "US-016",
      "title": "Manage depots",
      "epic": "E01",
      "sprint": "S2",
      "owner_role": "BE + FE",
      "estimate_hours": 16,
      "estimate_range_hours": "13–21",
      "req": "REQ-FR-014; BR-003",
      "acceptance_criteria": [
        "AC-015",
        "AC-141",
        "AC-142"
      ]
    },
    {
      "ref": "US-017",
      "title": "Deactivate users and end their sessions",
      "epic": "E01",
      "sprint": "S2",
      "owner_role": "BE + FE",
      "estimate_hours": 14,
      "estimate_range_hours": "11–18",
      "req": "REQ-FR-015, -016",
      "acceptance_criteria": [
        "AC-016",
        "AC-017",
        "AC-143",
        "AC-144",
        "AC-145"
      ]
    },
    {
      "ref": "US-018",
      "title": "Register a vehicle",
      "epic": "E02",
      "sprint": "S3",
      "owner_role": "BE + FE",
      "estimate_hours": 24,
      "estimate_range_hours": "19–31",
      "req": "REQ-FR-017, -018; BR-004",
      "acceptance_criteria": [
        "AC-018",
        "AC-019",
        "AC-146",
        "AC-147",
        "AC-148"
      ]
    },
    {
      "ref": "US-019",
      "title": "Register drivers and flag expired licences",
      "epic": "E02",
      "sprint": "S3",
      "owner_role": "BE + FE",
      "estimate_hours": 20,
      "estimate_range_hours": "16–26",
      "req": "REQ-FR-019, -020; BR-004",
      "acceptance_criteria": [
        "AC-020",
        "AC-021",
        "AC-149",
        "AC-150"
      ]
    },
    {
      "ref": "US-020",
      "title": "Record vehicle and driver documents with expiry",
      "epic": "E02",
      "sprint": "S3",
      "owner_role": "BE + FE",
      "estimate_hours": 24,
      "estimate_range_hours": "19–31",
      "req": "REQ-FR-021",
      "acceptance_criteria": [
        "AC-022",
        "AC-151",
        "AC-152"
      ]
    },
    {
      "ref": "US-021",
      "title": "Assign a driver and a depot to a vehicle",
      "epic": "E02",
      "sprint": "S3",
      "owner_role": "BE + FE",
      "estimate_hours": 16,
      "estimate_range_hours": "13–21",
      "req": "REQ-FR-022",
      "acceptance_criteria": [
        "AC-023",
        "AC-153",
        "AC-154"
      ]
    },
    {
      "ref": "US-022",
      "title": "Block and unblock an unsafe vehicle",
      "epic": "E02",
      "sprint": "S3",
      "owner_role": "BE + FE",
      "estimate_hours": 16,
      "estimate_range_hours": "13–21",
      "req": "REQ-FR-023",
      "acceptance_criteria": [
        "AC-024",
        "AC-155",
        "AC-156",
        "AC-157"
      ]
    },
    {
      "ref": "US-023",
      "title": "Deactivate, delete and reactivate master records",
      "epic": "E02",
      "sprint": "S3",
      "owner_role": "BE + FE",
      "estimate_hours": 16,
      "estimate_range_hours": "13–21",
      "req": "REQ-FR-017, -019, -021, -047; BR-003",
      "acceptance_criteria": [
        "AC-158",
        "AC-159",
        "AC-160"
      ]
    },
    {
      "ref": "US-024",
      "title": "Register a GPS device",
      "epic": "E03",
      "sprint": "S3",
      "owner_role": "BE + FE",
      "estimate_hours": 20,
      "estimate_range_hours": "16–26",
      "req": "REQ-FR-024; BR-005",
      "acceptance_criteria": [
        "AC-025",
        "AC-161",
        "AC-162"
      ]
    },
    {
      "ref": "US-025",
      "title": "Bind a device to a tenant vehicle",
      "epic": "E03",
      "sprint": "S3",
      "owner_role": "BE + FE",
      "estimate_hours": 22,
      "estimate_range_hours": "18–29",
      "req": "REQ-FR-025, -026; BR-005",
      "acceptance_criteria": [
        "AC-026",
        "AC-027",
        "AC-163",
        "AC-164",
        "AC-165"
      ]
    },
    {
      "ref": "US-026",
      "title": "Verify the device heartbeat",
      "epic": "E03",
      "sprint": "S4",
      "owner_role": "BE + FE",
      "estimate_hours": 18,
      "estimate_range_hours": "14–23",
      "req": "REQ-FR-027",
      "acceptance_criteria": [
        "AC-028",
        "AC-166"
      ]
    },
    {
      "ref": "US-027",
      "title": "Unbind and retire a device",
      "epic": "E03",
      "sprint": "S4",
      "owner_role": "BE + FE",
      "estimate_hours": 12,
      "estimate_range_hours": "10–16",
      "req": "REQ-FR-028; BR-005",
      "acceptance_criteria": [
        "AC-029",
        "AC-167",
        "AC-168"
      ]
    },
    {
      "ref": "US-028",
      "title": "Quarantine data from unknown devices",
      "epic": "E03",
      "sprint": "S4",
      "owner_role": "BE + FE",
      "estimate_hours": 16,
      "estimate_range_hours": "13–21",
      "req": "REQ-FR-029; REQ-NFR-002",
      "acceptance_criteria": [
        "AC-030",
        "AC-169"
      ]
    },
    {
      "ref": "US-029",
      "title": "Ingest positions from devices and vendor APIs",
      "epic": "E04",
      "sprint": "S4",
      "owner_role": "BE + OPS",
      "estimate_hours": 48,
      "estimate_range_hours": "38–62",
      "req": "REQ-FR-030; REQ-NFR-017",
      "acceptance_criteria": [
        "AC-031",
        "AC-170",
        "AC-171"
      ]
    },
    {
      "ref": "US-030",
      "title": "Attribute each position to the right tenant and vehicle",
      "epic": "E04",
      "sprint": "S4",
      "owner_role": "BE",
      "estimate_hours": 16,
      "estimate_range_hours": "13–21",
      "req": "REQ-FR-031; REQ-NFR-002",
      "acceptance_criteria": [
        "AC-032"
      ]
    },
    {
      "ref": "US-031",
      "title": "Reject malformed and duplicate positions",
      "epic": "E04",
      "sprint": "S4",
      "owner_role": "BE",
      "estimate_hours": 14,
      "estimate_range_hours": "11–18",
      "req": "REQ-FR-032, -033",
      "acceptance_criteria": [
        "AC-033",
        "AC-034",
        "AC-172"
      ]
    },
    {
      "ref": "US-032",
      "title": "Keep late events without overwriting newer state",
      "epic": "E04",
      "sprint": "S4",
      "owner_role": "BE",
      "estimate_hours": 12,
      "estimate_range_hours": "10–16",
      "req": "REQ-FR-034; REQ-NFR-017",
      "acceptance_criteria": [
        "AC-035",
        "AC-173"
      ]
    },
    {
      "ref": "US-033",
      "title": "Live map with depot filter",
      "epic": "E04",
      "sprint": "S5",
      "owner_role": "BE + FE + OPS",
      "estimate_hours": 52,
      "estimate_range_hours": "42–68",
      "req": "REQ-FR-035, -036",
      "acceptance_criteria": [
        "AC-036",
        "AC-037",
        "AC-174",
        "AC-175",
        "AC-176"
      ]
    },
    {
      "ref": "US-034",
      "title": "Vehicle state and stale location",
      "epic": "E04",
      "sprint": "S5",
      "owner_role": "BE + FE",
      "estimate_hours": 22,
      "estimate_range_hours": "18–29",
      "req": "REQ-FR-037, -038; BR-010",
      "acceptance_criteria": [
        "AC-038",
        "AC-039",
        "AC-177",
        "AC-178"
      ]
    },
    {
      "ref": "US-035",
      "title": "Create and manage geofences",
      "epic": "E05",
      "sprint": "S4",
      "owner_role": "BE + FE",
      "estimate_hours": 32,
      "estimate_range_hours": "26–42",
      "req": "REQ-FR-040; BR-003",
      "acceptance_criteria": [
        "AC-040",
        "AC-179",
        "AC-180",
        "AC-181"
      ]
    },
    {
      "ref": "US-036",
      "title": "Create alert rules",
      "epic": "E05",
      "sprint": "S5",
      "owner_role": "BE + FE",
      "estimate_hours": 24,
      "estimate_range_hours": "19–31",
      "req": "REQ-FR-041",
      "acceptance_criteria": [
        "AC-041",
        "AC-182",
        "AC-183"
      ]
    },
    {
      "ref": "US-037",
      "title": "Detect geofence transitions and raise alerts",
      "epic": "E05",
      "sprint": "S5",
      "owner_role": "BE + FE",
      "estimate_hours": 28,
      "estimate_range_hours": "22–36",
      "req": "REQ-FR-042",
      "acceptance_criteria": [
        "AC-042",
        "AC-184",
        "AC-185"
      ]
    },
    {
      "ref": "US-038",
      "title": "Notify each alert once, in-app and by email",
      "epic": "E05",
      "sprint": "S5",
      "owner_role": "BE + FE",
      "estimate_hours": 22,
      "estimate_range_hours": "18–29",
      "req": "REQ-FR-043; BR-009; Q-11.1",
      "acceptance_criteria": [
        "AC-043",
        "AC-186",
        "AC-187"
      ]
    },
    {
      "ref": "US-039",
      "title": "Acknowledge and resolve alerts",
      "epic": "E05",
      "sprint": "S6",
      "owner_role": "BE + FE",
      "estimate_hours": 18,
      "estimate_range_hours": "14–23",
      "req": "REQ-FR-044, -045; BR-009",
      "acceptance_criteria": [
        "AC-044",
        "AC-045",
        "AC-188",
        "AC-189"
      ]
    },
    {
      "ref": "US-040",
      "title": "Plan a trip",
      "epic": "E06",
      "sprint": "S6",
      "owner_role": "BE + FE",
      "estimate_hours": 34,
      "estimate_range_hours": "27–44",
      "req": "REQ-FR-046, -047, -048; BR-006, BR-007; Q-30.1",
      "acceptance_criteria": [
        "AC-046",
        "AC-047",
        "AC-048",
        "AC-190",
        "AC-191",
        "AC-192"
      ]
    },
    {
      "ref": "US-041",
      "title": "Dispatch a trip",
      "epic": "E06",
      "sprint": "S6",
      "owner_role": "BE + FE",
      "estimate_hours": 20,
      "estimate_range_hours": "16–26",
      "req": "REQ-FR-049, -047, -048",
      "acceptance_criteria": [
        "AC-049",
        "AC-193",
        "AC-194",
        "AC-195"
      ]
    },
    {
      "ref": "US-042",
      "title": "Driver updates their own trip status",
      "epic": "E06",
      "sprint": "S6",
      "owner_role": "BE + FE",
      "estimate_hours": 22,
      "estimate_range_hours": "18–29",
      "req": "REQ-FR-050, -003",
      "acceptance_criteria": [
        "AC-050",
        "AC-196"
      ]
    },
    {
      "ref": "US-043",
      "title": "Record trip stops",
      "epic": "E06",
      "sprint": "S6",
      "owner_role": "BE + FE",
      "estimate_hours": 22,
      "estimate_range_hours": "18–29",
      "req": "REQ-FR-051; Q-30.2",
      "acceptance_criteria": [
        "AC-051",
        "AC-197",
        "AC-198",
        "AC-199"
      ]
    },
    {
      "ref": "US-044",
      "title": "Confirm arrival and complete a trip",
      "epic": "E06",
      "sprint": "S6",
      "owner_role": "BE + FE",
      "estimate_hours": 18,
      "estimate_range_hours": "14–23",
      "req": "REQ-FR-052; BR-006, BR-007",
      "acceptance_criteria": [
        "AC-052",
        "AC-200",
        "AC-201"
      ]
    },
    {
      "ref": "US-045",
      "title": "Cancel a trip with a reason",
      "epic": "E06",
      "sprint": "S6",
      "owner_role": "BE + FE",
      "estimate_hours": 14,
      "estimate_range_hours": "11–18",
      "req": "REQ-FR-053, -054; Q-2.3",
      "acceptance_criteria": [
        "AC-053",
        "AC-054",
        "AC-202",
        "AC-203"
      ]
    },
    {
      "ref": "US-046",
      "title": "Closed trips cannot be reopened",
      "epic": "E06",
      "sprint": "S6",
      "owner_role": "BE + FE",
      "estimate_hours": 8,
      "estimate_range_hours": "6–10",
      "req": "REQ-FR-055; BR-006",
      "acceptance_criteria": [
        "AC-055",
        "AC-204"
      ]
    },
    {
      "ref": "US-047",
      "title": "Driver submits an expense with evidence",
      "epic": "E07",
      "sprint": "S7",
      "owner_role": "BE + FE",
      "estimate_hours": 28,
      "estimate_range_hours": "22–36",
      "req": "REQ-FR-056; BR-008; Q-29.4",
      "acceptance_criteria": [
        "AC-056",
        "AC-205",
        "AC-206",
        "AC-207"
      ]
    },
    {
      "ref": "US-048",
      "title": "Record fuel purchases",
      "epic": "E07",
      "sprint": "S7",
      "owner_role": "BE + FE",
      "estimate_hours": 22,
      "estimate_range_hours": "18–29",
      "req": "REQ-FR-057, -058; BR-011; Q-4.3",
      "acceptance_criteria": [
        "AC-057",
        "AC-058",
        "AC-208",
        "AC-209"
      ]
    },
    {
      "ref": "US-049",
      "title": "Approve or reject expenses",
      "epic": "E07",
      "sprint": "S7",
      "owner_role": "BE + FE",
      "estimate_hours": 18,
      "estimate_range_hours": "14–23",
      "req": "REQ-FR-059; BR-008",
      "acceptance_criteria": [
        "AC-059",
        "AC-210",
        "AC-211",
        "AC-212"
      ]
    },
    {
      "ref": "US-050",
      "title": "Lock approved expenses; change only by audited reversal",
      "epic": "E07",
      "sprint": "S7",
      "owner_role": "BE + FE",
      "estimate_hours": 16,
      "estimate_range_hours": "13–21",
      "req": "REQ-FR-060; BR-008",
      "acceptance_criteria": [
        "AC-060",
        "AC-213",
        "AC-214"
      ]
    },
    {
      "ref": "US-051",
      "title": "Correct and resubmit a rejected expense",
      "epic": "E07",
      "sprint": "S7",
      "owner_role": "BE + FE",
      "estimate_hours": 14,
      "estimate_range_hours": "11–18",
      "req": "REQ-FR-061; BR-008",
      "acceptance_criteria": [
        "AC-061",
        "AC-215"
      ]
    },
    {
      "ref": "US-052",
      "title": "Reconcile approved expenses by trip",
      "epic": "E07",
      "sprint": "S7",
      "owner_role": "BE + FE",
      "estimate_hours": 22,
      "estimate_range_hours": "18–29",
      "req": "REQ-FR-062; BR-007",
      "acceptance_criteria": [
        "AC-062",
        "AC-216",
        "AC-217"
      ]
    },
    {
      "ref": "US-053",
      "title": "Vehicle mileage",
      "epic": "E07",
      "sprint": "S7",
      "owner_role": "BE + FE",
      "estimate_hours": 14,
      "estimate_range_hours": "11–18",
      "req": "REQ-FR-063; BR-012",
      "acceptance_criteria": [
        "AC-063",
        "AC-218",
        "AC-219"
      ]
    },
    {
      "ref": "US-054",
      "title": "Schedule a service by date and/or distance",
      "epic": "E08",
      "sprint": "S6",
      "owner_role": "BE + FE",
      "estimate_hours": 22,
      "estimate_range_hours": "18–29",
      "req": "REQ-FR-064; Q-31",
      "acceptance_criteria": [
        "AC-064",
        "AC-220",
        "AC-221"
      ]
    },
    {
      "ref": "US-055",
      "title": "Calculate when a service is due",
      "epic": "E08",
      "sprint": "S6",
      "owner_role": "BE + FE",
      "estimate_hours": 18,
      "estimate_range_hours": "14–23",
      "req": "REQ-FR-065; BR-013",
      "acceptance_criteria": [
        "AC-065",
        "AC-222",
        "AC-223"
      ]
    },
    {
      "ref": "US-056",
      "title": "Log a completed service or repair and reset the schedule",
      "epic": "E08",
      "sprint": "S7",
      "owner_role": "BE + FE",
      "estimate_hours": 24,
      "estimate_range_hours": "19–31",
      "req": "REQ-FR-066, -067; Q-31",
      "acceptance_criteria": [
        "AC-066",
        "AC-067",
        "AC-224",
        "AC-225",
        "AC-226"
      ]
    },
    {
      "ref": "US-057",
      "title": "Reminders for due services and expiring documents",
      "epic": "E08",
      "sprint": "S7",
      "owner_role": "BE + FE",
      "estimate_hours": 18,
      "estimate_range_hours": "14–23",
      "req": "REQ-FR-068; Q-2.2; Q-29.4",
      "acceptance_criteria": [
        "AC-068",
        "AC-227",
        "AC-228"
      ]
    },
    {
      "ref": "US-058",
      "title": "Fleet-status dashboard",
      "epic": "E09",
      "sprint": "S8",
      "owner_role": "BE + FE",
      "estimate_hours": 36,
      "estimate_range_hours": "29–47",
      "req": "REQ-FR-069, -071",
      "acceptance_criteria": [
        "AC-069",
        "AC-071",
        "AC-229",
        "AC-230"
      ]
    },
    {
      "ref": "US-059",
      "title": "Export trip, cost and downtime reports",
      "epic": "E09",
      "sprint": "S8",
      "owner_role": "BE + FE",
      "estimate_hours": 36,
      "estimate_range_hours": "29–47",
      "req": "REQ-FR-070, -071, -072; Q-29.1",
      "acceptance_criteria": [
        "AC-070",
        "AC-072",
        "AC-231",
        "AC-232",
        "AC-233",
        "AC-234"
      ]
    },
    {
      "ref": "US-060",
      "title": "Cost totals only from approved entries",
      "epic": "E09",
      "sprint": "S8",
      "owner_role": "BE + FE",
      "estimate_hours": 10,
      "estimate_range_hours": "8–13",
      "req": "REQ-FR-073; Q-29.4",
      "acceptance_criteria": [
        "AC-073",
        "AC-235"
      ]
    },
    {
      "ref": "US-061",
      "title": "Assign a subscription plan to a tenant",
      "epic": "E10",
      "sprint": "S2",
      "owner_role": "BE + FE",
      "estimate_hours": 22,
      "estimate_range_hours": "18–29",
      "req": "REQ-FR-075, -082; BR-016, BR-017; Q-8.2",
      "acceptance_criteria": [
        "AC-074",
        "AC-081",
        "AC-236",
        "AC-237"
      ]
    },
    {
      "ref": "US-062",
      "title": "Tenant views its subscription and requests a change",
      "epic": "E10",
      "sprint": "S3",
      "owner_role": "BE + FE",
      "estimate_hours": 16,
      "estimate_range_hours": "13–21",
      "req": "REQ-FR-076; Q-29.4",
      "acceptance_criteria": [
        "AC-075",
        "AC-238",
        "AC-239"
      ]
    },
    {
      "ref": "US-063",
      "title": "Enforce the subscribed vehicle limit",
      "epic": "E10",
      "sprint": "S3",
      "owner_role": "BE + FE",
      "estimate_hours": 14,
      "estimate_range_hours": "11–18",
      "req": "REQ-FR-077; Q-9.1; Q-29.2",
      "acceptance_criteria": [
        "AC-076",
        "AC-240",
        "AC-241"
      ]
    },
    {
      "ref": "US-064",
      "title": "Daily billable vehicle count",
      "epic": "E10",
      "sprint": "S4",
      "owner_role": "BE + FE",
      "estimate_hours": 16,
      "estimate_range_hours": "13–21",
      "req": "REQ-FR-078; BR-015; Q-4.4",
      "acceptance_criteria": [
        "AC-077",
        "AC-242",
        "AC-243"
      ]
    },
    {
      "ref": "US-065",
      "title": "Monthly billing statement",
      "epic": "E10",
      "sprint": "S8",
      "owner_role": "BE + FE",
      "estimate_hours": 30,
      "estimate_range_hours": "24–39",
      "req": "REQ-FR-079; BR-015; Q-8.3",
      "acceptance_criteria": [
        "AC-078",
        "AC-244",
        "AC-245",
        "AC-246"
      ]
    },
    {
      "ref": "US-066",
      "title": "No silent deletion of tenant data",
      "epic": "E10",
      "sprint": "S8",
      "owner_role": "BE + FE",
      "estimate_hours": 16,
      "estimate_range_hours": "13–21",
      "req": "REQ-FR-080",
      "acceptance_criteria": [
        "AC-079",
        "AC-247"
      ]
    },
    {
      "ref": "US-067",
      "title": "Record support cases",
      "epic": "E10",
      "sprint": "S4",
      "owner_role": "BE + FE",
      "estimate_hours": 20,
      "estimate_range_hours": "16–26",
      "req": "REQ-FR-081; Q-29.4",
      "acceptance_criteria": [
        "AC-080",
        "AC-248",
        "AC-249"
      ]
    },
    {
      "ref": "US-068",
      "title": "Tenant isolation",
      "epic": "E11",
      "sprint": "S0",
      "owner_role": "BE",
      "estimate_hours": 24,
      "estimate_range_hours": "19–31",
      "req": "REQ-NFR-001, -002",
      "acceptance_criteria": [
        "AC-082",
        "AC-083",
        "AC-250",
        "AC-251"
      ]
    },
    {
      "ref": "US-069",
      "title": "Encryption in transit and at rest",
      "epic": "E11",
      "sprint": "S1",
      "owner_role": "BE + OPS",
      "estimate_hours": 20,
      "estimate_range_hours": "16–26",
      "req": "REQ-NFR-004, -005",
      "acceptance_criteria": [
        "AC-085",
        "AC-086"
      ]
    },
    {
      "ref": "US-070",
      "title": "Private files through signed, time-limited links",
      "epic": "E11",
      "sprint": "S2",
      "owner_role": "BE + FE + OPS",
      "estimate_hours": 18,
      "estimate_range_hours": "14–23",
      "req": "REQ-NFR-006",
      "acceptance_criteria": [
        "AC-087",
        "AC-252"
      ]
    },
    {
      "ref": "US-071",
      "title": "Rate limiting",
      "epic": "E11",
      "sprint": "S1",
      "owner_role": "BE + FE + OPS",
      "estimate_hours": 16,
      "estimate_range_hours": "13–21",
      "req": "REQ-NFR-007",
      "acceptance_criteria": [
        "AC-088",
        "AC-253",
        "AC-254"
      ]
    },
    {
      "ref": "US-072",
      "title": "Mask sensitive identifiers",
      "epic": "E11",
      "sprint": "S2",
      "owner_role": "BE + FE",
      "estimate_hours": 16,
      "estimate_range_hours": "13–21",
      "req": "REQ-NFR-009; A-002",
      "acceptance_criteria": [
        "AC-090",
        "AC-255"
      ]
    },
    {
      "ref": "US-073",
      "title": "Security testing before release",
      "epic": "E11",
      "sprint": "S8",
      "owner_role": "BE + OPS",
      "estimate_hours": 16,
      "estimate_range_hours": "13–21",
      "req": "REQ-NFR-010",
      "acceptance_criteria": [
        "AC-091"
      ]
    },
    {
      "ref": "US-074",
      "title": "Audit trail",
      "epic": "E11",
      "sprint": "S1",
      "owner_role": "BE + FE",
      "estimate_hours": 20,
      "estimate_range_hours": "16–26",
      "req": "REQ-NFR-011; REQ-FR-004, -045, -060",
      "acceptance_criteria": [
        "AC-092",
        "AC-256",
        "AC-257"
      ]
    },
    {
      "ref": "US-075",
      "title": "Telemetry scale",
      "epic": "E11",
      "sprint": "S5",
      "owner_role": "BE + OPS",
      "estimate_hours": 40,
      "estimate_range_hours": "32–52",
      "req": "REQ-NFR-016; Q-5.3",
      "acceptance_criteria": [
        "AC-093"
      ]
    },
    {
      "ref": "US-076",
      "title": "Backups and restore drills",
      "epic": "E11",
      "sprint": "S8",
      "owner_role": "BE + OPS",
      "estimate_hours": 24,
      "estimate_range_hours": "19–31",
      "req": "REQ-NFR-019; Q-16",
      "acceptance_criteria": [
        "AC-094"
      ]
    },
    {
      "ref": "US-077",
      "title": "Time zone and units",
      "epic": "E11",
      "sprint": "S0",
      "owner_role": "BE + FE",
      "estimate_hours": 16,
      "estimate_range_hours": "13–21",
      "req": "REQ-NFR-020, -021",
      "acceptance_criteria": [
        "AC-095",
        "AC-096",
        "AC-258"
      ]
    },
    {
      "ref": "US-078",
      "title": "Telemetry retention",
      "epic": "E11",
      "sprint": "S5",
      "owner_role": "BE + OPS",
      "estimate_hours": 24,
      "estimate_range_hours": "19–31",
      "req": "REQ-NFR-022; Q-3.1; Q-16",
      "acceptance_criteria": [
        "AC-097",
        "AC-259"
      ]
    },
    {
      "ref": "US-079",
      "title": "Data residency in India",
      "epic": "E11",
      "sprint": "S0",
      "owner_role": "BE + OPS",
      "estimate_hours": 12,
      "estimate_range_hours": "10–16",
      "req": "REQ-NFR-025; Q-5.4",
      "acceptance_criteria": [
        "AC-098"
      ]
    },
    {
      "ref": "US-080",
      "title": "English UI, supported browsers and accessibility",
      "epic": "E11",
      "sprint": "S8",
      "owner_role": "BE + FE",
      "estimate_hours": 28,
      "estimate_range_hours": "22–36",
      "req": "REQ-NFR-026, -027, -028; Q-3.2; Q-3.3",
      "acceptance_criteria": [
        "AC-099",
        "AC-100",
        "AC-101"
      ]
    },
    {
      "ref": "US-081",
      "title": "Separate environments",
      "epic": "E11",
      "sprint": "S0",
      "owner_role": "OPS",
      "estimate_hours": 24,
      "estimate_range_hours": "19–31",
      "req": "REQ-NFR-029",
      "acceptance_criteria": [
        "AC-102"
      ]
    },
    {
      "ref": "US-082",
      "title": "Monitoring",
      "epic": "E11",
      "sprint": "S2",
      "owner_role": "BE + FE + OPS",
      "estimate_hours": 36,
      "estimate_range_hours": "29–47",
      "req": "REQ-NFR-030",
      "acceptance_criteria": [
        "AC-103"
      ]
    }
  ],
  "milestones": [
    {
      "ref": "M-001",
      "name": "Foundations ready: repos, CI/CD, dev/test/staging in BLR1, schema baseline, OpenAPI contract",
      "date": "2026-12-24",
      "sprint": "S0",
      "owner_role": "OPS + SA",
      "approver": "SA",
      "deliverables": [
        "Repos and CI pipeline (build, lint, unit test) green",
        "dev, test and staging environments in DigitalOcean BLR1 (US-081, US-079)",
        "Migration baseline with RLS tenant isolation (US-068)",
        "openapi.yaml generated from LLD and linted (LLD OI-02)",
        "R-6 App Platform WebSocket check result"
      ]
    },
    {
      "ref": "M-002",
      "name": "Core platform and tenant access complete on test environment",
      "date": "2027-01-22",
      "sprint": "S2",
      "owner_role": "BE + FE",
      "approver": "SA + QA",
      "deliverables": [
        "E00 Core and E01 Tenant & access stories merged with unit tests",
        "Story TCs passed by QA on test",
        "Email adapter live (needs Q-14 email provider)"
      ]
    },
    {
      "ref": "M-003",
      "name": "Masters and device onboarding complete",
      "date": "2027-02-05",
      "sprint": "S3",
      "owner_role": "BE + FE",
      "approver": "QA",
      "deliverables": [
        "E02 Vehicle & driver masters merged",
        "Device registration and binding (US-024, US-025)",
        "Vehicle-limit enforcement (US-063)"
      ]
    },
    {
      "ref": "M-004",
      "name": "Telemetry pipeline and live tracking on test environment (critical path)",
      "date": "2027-03-05",
      "sprint": "S5",
      "owner_role": "BE",
      "approver": "SA + QA",
      "deliverables": [
        "Ingestion adapters for the client-named protocols (needs Q-8.1)",
        "Live map with stale-state handling (US-033, US-034; needs Q-14 map provider)",
        "Geofence detection and alert notification (US-037, US-038)",
        "Telemetry scale and retention jobs (US-075, US-078)"
      ]
    },
    {
      "ref": "M-005",
      "name": "Feature complete: code and unit tests complete, deployed to staging",
      "date": "2027-04-16",
      "sprint": "S8",
      "owner_role": "BE + FE + OPS",
      "approver": "SA + QA",
      "deliverables": [
        "All 82 stories merged",
        "All story-level TCs executed at least once",
        "Staging deployed from CI",
        "Backup and restore drill done (US-076)"
      ]
    },
    {
      "ref": "M-006",
      "name": "QA and SEC verification complete: no open Critical/High",
      "date": "2027-04-30",
      "sprint": "S9",
      "owner_role": "QA + SEC",
      "approver": "QA + SEC",
      "deliverables": [
        "Full system and regression run of 328 TCs",
        "SEC VAPT report with no open Critical/High (US-073)",
        "Telemetry load test result (LLD OI-12, R-3)",
        "G6 evidence pack"
      ]
    },
    {
      "ref": "M-007",
      "name": "UAT sign-off and release readiness",
      "date": "2027-05-14",
      "sprint": "S10",
      "owner_role": "BA",
      "approver": "CLIENT (via BA)",
      "deliverables": [
        "UAT executed with client test devices",
        "UAT sign-off",
        "Release notes and runbook",
        "Client legal review and compliance confirmation received"
      ]
    },
    {
      "ref": "M-008",
      "name": "Production release REL-1.0.0",
      "date": "2027-05-21",
      "sprint": "Release week",
      "owner_role": "OPS",
      "approver": "BA + CLIENT (G7)",
      "deliverables": [
        "Production deployed in BLR1",
        "Smoke test passed",
        "Monitoring and alerting live",
        "Hypercare started"
      ]
    }
  ]
}
```
