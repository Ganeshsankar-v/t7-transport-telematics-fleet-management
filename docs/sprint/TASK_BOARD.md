# Task Board

> Built by the onboarding app on 2026-12-12 from the approved Sprint Plan & Milestones v2 (`docs/roles/pm/sprint/sprint-plan.md`). The BA moves tasks to `Assigned`; the assignee moves their own tasks to `In progress` / `In review` / `Blocked`; REV sets `Merged`; QA sets `Verified` or reopens.

Status flow: `Proposed → Approved → Assigned → In progress → In review → Merged → Verified` (or `Blocked` / `On Hold` at any point).

| Task | Title | Increment / sprint | REQ / AC | Inputs (TC) | Owner role | Assignee | Estimate (h) | Depends on | Status | PR | Tracker |
|---|---|---|---|---|---|---|---|---|---|---|---|
| US-001 | Sign in with email and password | Sprint 1 | REQ-FR-083, REQ-FR-001, AC-011, AC-105, AC-106, AC-107, AC-108, AC-109 |  | DEV-API |  | 36 |  | Approved | | #9693 |
| US-002 | Multi-factor authentication for admins | Sprint 1 | REQ-NFR-003, AC-084, AC-110, AC-111, AC-112 |  | DEV-API |  | 24 |  | Approved | | #9694 |
| US-003 | Role and depot-scoped access | Sprint 1 | REQ-FR-001, -002; BR-001, AC-001, AC-002, AC-113, AC-114 |  | DEV-API |  | 30 |  | Approved | | #9695 |
| US-004 | Driver sees only their own work | Sprint 1 | REQ-FR-003, AC-003, AC-115 |  | DEV-API |  | 12 |  | Approved | | #9696 |
| US-005 | Time-limited, audited platform support access | Sprint 1 | REQ-FR-004; REQ-NFR-011, AC-004, AC-116, AC-117, AC-118 |  | DEV-API |  | 24 |  | Approved | | #9697 |
| US-006 | Actor and time on every change | Sprint 0 | REQ-FR-005, AC-005, AC-119 |  | DEV-API |  | 12 |  | Approved | | #9698 |
| US-007 | Consistent lists: search, filter, sort, page and states | Sprint 0 | REQ-FR-006; REQ-NFR-031, AC-006, AC-104, AC-120 |  | DEV-API |  | 32 |  | Approved | | #9699 |
| US-008 | Server-side validation and safe error responses | Sprint 0 | REQ-FR-007; REQ-NFR-008; BR-018, AC-007, AC-089, AC-121, AC-122 |  | DEV-API |  | 20 |  | Approved | | #9700 |
| US-009 | Conflict on stale edits and duplicates | Sprint 1 | REQ-FR-008, AC-008, AC-123 |  | DEV-API |  | 14 |  | Approved | | #9701 |
| US-010 | Honest "unavailable" when an integration is down | Sprint 2 | REQ-FR-009, AC-009, AC-124, AC-125, AC-126, AC-127 |  | DEV-API |  | 18 |  | Approved | | #9702 |
| US-011 | Unsaved-change warning | Sprint 1 | REQ-FR-010, AC-010, AC-128 |  | DEV-WEB |  | 6 |  | Approved | | #9703 |
| US-012 | In-app notifications | Sprint 2 | REQ-FR-043, -068, AC-129, AC-130, AC-131 |  | DEV-API |  | 28 |  | Approved | | #9704 |
| US-013 | Onboard a tenant | Sprint 2 | REQ-FR-011, -075, AC-012, AC-132, AC-133, AC-134 |  | DEV-API |  | 26 |  | Approved | | #9705 |
| US-014 | Invite users | Sprint 2 | REQ-FR-012; BR-002, AC-013, AC-135, AC-136, AC-137 |  | DEV-API |  | 22 |  | Approved | | #9706 |
| US-015 | Assign role and depot scope | Sprint 2 | REQ-FR-013; BR-002, AC-014, AC-138, AC-139, AC-140 |  | DEV-API |  | 20 |  | Approved | | #9707 |
| US-016 | Manage depots | Sprint 2 | REQ-FR-014; BR-003, AC-015, AC-141, AC-142 |  | DEV-API |  | 16 |  | Approved | | #9708 |
| US-017 | Deactivate users and end their sessions | Sprint 2 | REQ-FR-015, -016, AC-016, AC-017, AC-143, AC-144, AC-145 |  | DEV-API |  | 14 |  | Approved | | #9709 |
| US-018 | Register a vehicle | Sprint 3 | REQ-FR-017, -018; BR-004, AC-018, AC-019, AC-146, AC-147, AC-148 |  | DEV-API |  | 24 |  | Approved | | #9710 |
| US-019 | Register drivers and flag expired licences | Sprint 3 | REQ-FR-019, -020; BR-004, AC-020, AC-021, AC-149, AC-150 |  | DEV-API |  | 20 |  | Approved | | #9711 |
| US-020 | Record vehicle and driver documents with expiry | Sprint 3 | REQ-FR-021, AC-022, AC-151, AC-152 |  | DEV-API |  | 24 |  | Approved | | #9712 |
| US-021 | Assign a driver and a depot to a vehicle | Sprint 3 | REQ-FR-022, AC-023, AC-153, AC-154 |  | DEV-API |  | 16 |  | Approved | | #9713 |
| US-022 | Block and unblock an unsafe vehicle | Sprint 3 | REQ-FR-023, AC-024, AC-155, AC-156, AC-157 |  | DEV-API |  | 16 |  | Approved | | #9714 |
| US-023 | Deactivate, delete and reactivate master records | Sprint 3 | REQ-FR-017, -019, -021, -047; BR-003, AC-158, AC-159, AC-160 |  | DEV-API |  | 16 |  | Approved | | #9715 |
| US-024 | Register a GPS device | Sprint 3 | REQ-FR-024; BR-005, AC-025, AC-161, AC-162 |  | DEV-API |  | 20 |  | Approved | | #9716 |
| US-025 | Bind a device to a tenant vehicle | Sprint 3 | REQ-FR-025, -026; BR-005, AC-026, AC-027, AC-163, AC-164, AC-165 |  | DEV-API |  | 22 |  | Approved | | #9717 |
| US-026 | Verify the device heartbeat | Sprint 4 | REQ-FR-027, AC-028, AC-166 |  | DEV-API |  | 18 |  | Approved | | #9718 |
| US-027 | Unbind and retire a device | Sprint 4 | REQ-FR-028; BR-005, AC-029, AC-167, AC-168 |  | DEV-API |  | 12 |  | Approved | | #9719 |
| US-028 | Quarantine data from unknown devices | Sprint 4 | REQ-FR-029; REQ-NFR-002, AC-030, AC-169 |  | DEV-API |  | 16 |  | Approved | | #9720 |
| US-029 | Ingest positions from devices and vendor APIs | Sprint 4 | REQ-FR-030; REQ-NFR-017, AC-031, AC-170, AC-171 |  | DEV-API |  | 48 |  | Approved | | #9721 |
| US-030 | Attribute each position to the right tenant and vehicle | Sprint 4 | REQ-FR-031; REQ-NFR-002, AC-032 |  | DEV-API |  | 16 |  | Approved | | #9722 |
| US-031 | Reject malformed and duplicate positions | Sprint 4 | REQ-FR-032, -033, AC-033, AC-034, AC-172 |  | DEV-API |  | 14 |  | Approved | | #9723 |
| US-032 | Keep late events without overwriting newer state | Sprint 4 | REQ-FR-034; REQ-NFR-017, AC-035, AC-173 |  | DEV-API |  | 12 |  | Approved | | #9724 |
| US-033 | Live map with depot filter | Sprint 5 | REQ-FR-035, -036, AC-036, AC-037, AC-174, AC-175, AC-176 |  | DEV-API |  | 52 |  | Approved | | #9725 |
| US-034 | Vehicle state and stale location | Sprint 5 | REQ-FR-037, -038; BR-010, AC-038, AC-039, AC-177, AC-178 |  | DEV-API |  | 22 |  | Approved | | #9726 |
| US-035 | Create and manage geofences | Sprint 4 | REQ-FR-040; BR-003, AC-040, AC-179, AC-180, AC-181 |  | DEV-API |  | 32 |  | Approved | | #9727 |
| US-036 | Create alert rules | Sprint 5 | REQ-FR-041, AC-041, AC-182, AC-183 |  | DEV-API |  | 24 |  | Approved | | #9728 |
| US-037 | Detect geofence transitions and raise alerts | Sprint 5 | REQ-FR-042, AC-042, AC-184, AC-185 |  | DEV-API |  | 28 |  | Approved | | #9729 |
| US-038 | Notify each alert once, in-app and by email | Sprint 5 | REQ-FR-043; BR-009; Q-11.1, AC-043, AC-186, AC-187 |  | DEV-API |  | 22 |  | Approved | | #9730 |
| US-039 | Acknowledge and resolve alerts | Sprint 6 | REQ-FR-044, -045; BR-009, AC-044, AC-045, AC-188, AC-189 |  | DEV-API |  | 18 |  | Approved | | #9731 |
| US-040 | Plan a trip | Sprint 6 | REQ-FR-046, -047, -048; BR-006, BR-007; Q-30.1, AC-046, AC-047, AC-048, AC-190, AC-191, AC-192 |  | DEV-API |  | 34 |  | Approved | | #9732 |
| US-041 | Dispatch a trip | Sprint 6 | REQ-FR-049, -047, -048, AC-049, AC-193, AC-194, AC-195 |  | DEV-API |  | 20 |  | Approved | | #9733 |
| US-042 | Driver updates their own trip status | Sprint 6 | REQ-FR-050, -003, AC-050, AC-196 |  | DEV-API |  | 22 |  | Approved | | #9734 |
| US-043 | Record trip stops | Sprint 6 | REQ-FR-051; Q-30.2, AC-051, AC-197, AC-198, AC-199 |  | DEV-API |  | 22 |  | Approved | | #9736 |
| US-044 | Confirm arrival and complete a trip | Sprint 6 | REQ-FR-052; BR-006, BR-007, AC-052, AC-200, AC-201 |  | DEV-API |  | 18 |  | Approved | | #9737 |
| US-045 | Cancel a trip with a reason | Sprint 6 | REQ-FR-053, -054; Q-2.3, AC-053, AC-054, AC-202, AC-203 |  | DEV-API |  | 14 |  | Approved | | #9738 |
| US-046 | Closed trips cannot be reopened | Sprint 6 | REQ-FR-055; BR-006, AC-055, AC-204 |  | DEV-API |  | 8 |  | Approved | | #9739 |
| US-047 | Driver submits an expense with evidence | Sprint 7 | REQ-FR-056; BR-008; Q-29.4, AC-056, AC-205, AC-206, AC-207 |  | DEV-API |  | 28 |  | Approved | | #9740 |
| US-048 | Record fuel purchases | Sprint 7 | REQ-FR-057, -058; BR-011; Q-4.3, AC-057, AC-058, AC-208, AC-209 |  | DEV-API |  | 22 |  | Approved | | #9741 |
| US-049 | Approve or reject expenses | Sprint 7 | REQ-FR-059; BR-008, AC-059, AC-210, AC-211, AC-212 |  | DEV-API |  | 18 |  | Approved | | #9742 |
| US-050 | Lock approved expenses; change only by audited reversal | Sprint 7 | REQ-FR-060; BR-008, AC-060, AC-213, AC-214 |  | DEV-API |  | 16 |  | Approved | | #9743 |
| US-051 | Correct and resubmit a rejected expense | Sprint 7 | REQ-FR-061; BR-008, AC-061, AC-215 |  | DEV-API |  | 14 |  | Approved | | #9744 |
| US-052 | Reconcile approved expenses by trip | Sprint 7 | REQ-FR-062; BR-007, AC-062, AC-216, AC-217 |  | DEV-API |  | 22 |  | Approved | | #9745 |
| US-053 | Vehicle mileage | Sprint 7 | REQ-FR-063; BR-012, AC-063, AC-218, AC-219 |  | DEV-API |  | 14 |  | Approved | | #9746 |
| US-054 | Schedule a service by date and/or distance | Sprint 6 | REQ-FR-064; Q-31, AC-064, AC-220, AC-221 |  | DEV-API |  | 22 |  | Approved | | #9747 |
| US-055 | Calculate when a service is due | Sprint 6 | REQ-FR-065; BR-013, AC-065, AC-222, AC-223 |  | DEV-API |  | 18 |  | Approved | | #9748 |
| US-056 | Log a completed service or repair and reset the schedule | Sprint 7 | REQ-FR-066, -067; Q-31, AC-066, AC-067, AC-224, AC-225, AC-226 |  | DEV-API |  | 24 |  | Approved | | #9749 |
| US-057 | Reminders for due services and expiring documents | Sprint 7 | REQ-FR-068; Q-2.2; Q-29.4, AC-068, AC-227, AC-228 |  | DEV-API |  | 18 |  | Approved | | #9750 |
| US-058 | Fleet-status dashboard | Sprint 8 | REQ-FR-069, -071, AC-069, AC-071, AC-229, AC-230 |  | DEV-API |  | 36 |  | Approved | | #9751 |
| US-059 | Export trip, cost and downtime reports | Sprint 8 | REQ-FR-070, -071, -072; Q-29.1, AC-070, AC-072, AC-231, AC-232, AC-233, AC-234 |  | DEV-API |  | 36 |  | Approved | | #9752 |
| US-060 | Cost totals only from approved entries | Sprint 8 | REQ-FR-073; Q-29.4, AC-073, AC-235 |  | DEV-API |  | 10 |  | Approved | | #9753 |
| US-061 | Assign a subscription plan to a tenant | Sprint 2 | REQ-FR-075, -082; BR-016, BR-017; Q-8.2, AC-074, AC-081, AC-236, AC-237 |  | DEV-API |  | 22 |  | Approved | | #9754 |
| US-062 | Tenant views its subscription and requests a change | Sprint 3 | REQ-FR-076; Q-29.4, AC-075, AC-238, AC-239 |  | DEV-API |  | 16 |  | Approved | | #9755 |
| US-063 | Enforce the subscribed vehicle limit | Sprint 3 | REQ-FR-077; Q-9.1; Q-29.2, AC-076, AC-240, AC-241 |  | DEV-API |  | 14 |  | Approved | | #9756 |
| US-064 | Daily billable vehicle count | Sprint 4 | REQ-FR-078; BR-015; Q-4.4, AC-077, AC-242, AC-243 |  | DEV-API |  | 16 |  | Approved | | #9757 |
| US-065 | Monthly billing statement | Sprint 8 | REQ-FR-079; BR-015; Q-8.3, AC-078, AC-244, AC-245, AC-246 |  | DEV-API |  | 30 |  | Approved | | #9758 |
| US-066 | No silent deletion of tenant data | Sprint 8 | REQ-FR-080, AC-079, AC-247 |  | DEV-API |  | 16 |  | Approved | | #9759 |
| US-067 | Record support cases | Sprint 4 | REQ-FR-081; Q-29.4, AC-080, AC-248, AC-249 |  | DEV-API |  | 20 |  | Approved | | #9760 |
| US-068 | Tenant isolation | Sprint 0 | REQ-NFR-001, -002, AC-082, AC-083, AC-250, AC-251 |  | DEV-API |  | 24 |  | Approved | | #9761 |
| US-069 | Encryption in transit and at rest | Sprint 1 | REQ-NFR-004, -005, AC-085, AC-086 |  | DEV-API |  | 20 |  | Approved | | #9762 |
| US-070 | Private files through signed, time-limited links | Sprint 2 | REQ-NFR-006, AC-087, AC-252 |  | DEV-API |  | 18 |  | Approved | | #9763 |
| US-071 | Rate limiting | Sprint 1 | REQ-NFR-007, AC-088, AC-253, AC-254 |  | DEV-API |  | 16 |  | Approved | | #9764 |
| US-072 | Mask sensitive identifiers | Sprint 2 | REQ-NFR-009; A-002, AC-090, AC-255 |  | DEV-API |  | 16 |  | Approved | | #9765 |
| US-073 | Security testing before release | Sprint 8 | REQ-NFR-010, AC-091 |  | DEV-API |  | 16 |  | Approved | | #9766 |
| US-074 | Audit trail | Sprint 1 | REQ-NFR-011; REQ-FR-004, -045, -060, AC-092, AC-256, AC-257 |  | DEV-API |  | 20 |  | Approved | | #9767 |
| US-075 | Telemetry scale | Sprint 5 | REQ-NFR-016; Q-5.3, AC-093 |  | DEV-API |  | 40 |  | Approved | | #9768 |
| US-076 | Backups and restore drills | Sprint 8 | REQ-NFR-019; Q-16, AC-094 |  | DEV-API |  | 24 |  | Approved | | #9769 |
| US-077 | Time zone and units | Sprint 0 | REQ-NFR-020, -021, AC-095, AC-096, AC-258 |  | DEV-API |  | 16 |  | Approved | | #9770 |
| US-078 | Telemetry retention | Sprint 5 | REQ-NFR-022; Q-3.1; Q-16, AC-097, AC-259 |  | DEV-API |  | 24 |  | Approved | | #9771 |
| US-079 | Data residency in India | Sprint 0 | REQ-NFR-025; Q-5.4, AC-098 |  | DEV-API |  | 12 |  | Approved | | #9772 |
| US-080 | English UI, supported browsers and accessibility | Sprint 8 | REQ-NFR-026, -027, -028; Q-3.2; Q-3.3, AC-099, AC-100, AC-101 |  | DEV-API |  | 28 |  | Approved | | #9773 |
| US-081 | Separate environments | Sprint 0 | REQ-NFR-029, AC-102 |  | OPS |  | 24 |  | Approved | | #9774 |
| US-082 | Monitoring | Sprint 2 | REQ-NFR-030, AC-103 |  | DEV-API |  | 36 |  | Approved | | #9775 |
