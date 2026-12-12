# User Stories & Acceptance Criteria — Transport Telematics & Fleet Management

| Field | Value |
|---|---|
| Project | Transport Telematics & Fleet Management (T7) |
| Client | Mohan |
| Document | User Stories & Acceptance Criteria (`US-###`, `AC-###`) |
| Version | v0.1 |
| Status | Approved — v1, 2026-12-12 (onboarding app) |
| Author (role) | BA |
| Reviewers (roles) | RA, SA, UX, QA, PM (consulted); approver: BA |
| Approval ref | — (recorded by the portal) |
| Change reason | v0.1: first draft for Stage 7 |
| Sources (approved in the portal) | Requirement Register v0.4 (`docs/roles/ra/requirements/requirement-register.md`); Understanding Document v0.2 (`docs/roles/ba/understanding/understanding-document.md`); HLD v0.2 (`docs/roles/sa/architecture/hld.md`); Scope Document v0.2 (`docs/roles/ba/scope/scope-document.md`); Proposal v0.1 (`docs/roles/ba/proposal/proposal.md`); LLD v0.2 (`docs/roles/sa/architecture/lld.md`) |

> Owner: BA · Skill: `user-story-and-acceptance-criteria` · Stage 7 · Feeds Stage 8 (QA test cases), Stage 9 (UI design) and Stage 11 (sprint plan)

---

## 1. How to read this document

- **Scope.** The MVP (P0) only: Core plus modules M01–M10, delivered as a **single release** (Scope v0.2 §3, Q-18). This document adds no requirement. Each story traces to a `REQ-FR-###` / `REQ-NFR-###` in Register v0.4, to its business rules (`BR-###`), to the journey (J1–J8, Understanding v0.2 §3.1) and to the LLD v0.2 operations (`operationId`) that implement it.
- **Acceptance criteria IDs.** `AC-001` to `AC-104` are the approved Scope v0.2 criteria. They are **reused unchanged** under the story that delivers them. `AC-105` onwards are new criteria that make the approved LLD v0.2 behaviour testable: validation limits, error codes, role denials and edge cases. Each AC is listed under exactly one story; other stories reference it.
- **Error codes** (`VALIDATION_FAILED`, `ASSIGNMENT_OVERLAP`, …) and HTTP statuses are from LLD §9. The user messages there are proposals that UX may reword at Stage 9 without changing the code.
- **FLOW and SCR.** `application-flow.md` (`FLOW-###`) and the screens (`SCR-###`) do not exist yet. Stories trace to journeys J1–J8, as the LLD does (LLD OI-01). The `FLOW` and `SCR` columns read **Pending application flow** and **Pending design (Stage 9)**. They are filled in a later version once those artefacts are approved.
- **Priority.** All items are **P0**, as stated in the register. The client gave no MoSCoW ranking within the MVP.
- **Pending items.** A criterion tagged **Pending Q-n** covers only the agreed behaviour. The open part is not baselined until the client answers (§14). Nothing has been invented to fill it.
- **Answers recorded after Register v0.4.** The LLD v0.2 applied BA answers Q-29, Q-30 and Q-31 (downtime, billable = active, no drafts, reminder recipients, expense categories, cost report, close lifecycles, planned trip end, stop fields, recurring service intervals). Alert recipients come from Q-11.1 (Scope §4.6). Stories cite these answers where they use them. The RA is due to carry them into Register v0.5 (Q-12).

**Role keys** (LLD §6): PA platform admin · INS installer · TA tenant admin · FM fleet manager · DSP dispatcher · ACC accounts · MM maintenance manager · DRV driver · SUP platform support context (read-only).
**Platform keys:** Web = web console · Drv = responsive mobile-web driver workflow · API = server · Int = device or vendor integration.

## 2. Story map

| Epic | Module | Stories | Journey | REQ range |
|---|---|---|---|---|
| E00 | Core (cross-cutting) | US-001 – US-012 | J1 | REQ-FR-001 to -010, -083 |
| E01 | M01 Tenant & access | US-013 – US-017 | J1 | REQ-FR-011 to -016 |
| E02 | M02 Vehicle & driver masters | US-018 – US-023 | J2 | REQ-FR-017 to -023 |
| E03 | M03 Device onboarding | US-024 – US-028 | J2 | REQ-FR-024 to -029 |
| E04 | M04 Live tracking | US-029 – US-034 | J3 | REQ-FR-030 to -038 |
| E05 | M05 Geofences & alerts | US-035 – US-039 | J3 | REQ-FR-040 to -045 |
| E06 | M06 Trip & dispatch | US-040 – US-046 | J4 | REQ-FR-046 to -055 |
| E07 | M07 Fuel & expenses | US-047 – US-053 | J5 | REQ-FR-056 to -063 |
| E08 | M08 Maintenance & documents | US-054 – US-057 | J6 | REQ-FR-064 to -068 |
| E09 | M09 Reports & dashboard | US-058 – US-060 | J8 | REQ-FR-069 to -073 |
| E10 | M10 Subscription & support | US-061 – US-067 | J7 | REQ-FR-075 to -082 |
| E11 | Non-functional (enablers) | US-068 – US-082 | All | REQ-NFR-001 to -031 (in scope) |

```mermaid
flowchart LR
    E00["E00 Core: sign-in, scope, lists, errors"] --> E01["E01 Tenant & access"]
    E01 --> E02["E02 Vehicle & driver masters"]
    E02 --> E03["E03 Device onboarding"]
    E03 --> E04["E04 Live tracking"]
    E04 --> E05["E05 Geofences & alerts"]
    E02 --> E06["E06 Trip & dispatch"]
    E06 --> E07["E07 Fuel & expenses"]
    E02 --> E08["E08 Maintenance & documents"]
    E06 --> E09["E09 Reports & dashboard"]
    E07 --> E09
    E08 --> E09
    E01 --> E10["E10 Subscription & support"]
    E11["E11 Non-functional enablers"] -.-> E00
```

---

## 3. E00 — Core (cross-cutting)

### US-001 — Sign in with email and password

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| Core | P0 | REQ-FR-083, REQ-FR-001 | J1 · Pending application flow · Pending design (Stage 9) | Web, Drv, API | `login`, `selectContext`, `refreshSession`, `logout`, `requestPasswordReset`, `confirmPasswordReset` | Every user (console users and drivers) |

**Story.** As a console user or a driver, I want to sign in with my email and password and pick my working context, so that I reach only the tenant (or platform) work I am a member of.

**Rules.** Password 12–128 characters, not on the common-password list. After 10 failures in 15 minutes the account is locked for 15 minutes. Every sign-in error is the generic `INVALID_CREDENTIALS`. Access token 15 min; refresh token rotates, 12 h idle / 7 days absolute (LLD §2.2, ADR-013).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-011 | A console user or driver with an account | They sign in with their email and password | Correct credentials give access; wrong credentials are refused | REQ-FR-083 |
| AC-105 | A user who enters a wrong password, or an email with no account | They submit the sign-in form | The response is 401 `INVALID_CREDENTIALS` in both cases, so it does not reveal whether the account exists | REQ-FR-083 |
| AC-106 | An account with 10 failed sign-ins within 15 minutes | It signs in again, even with the correct password | The response is 401 `ACCOUNT_LOCKED` until 15 minutes have passed | REQ-FR-083 |
| AC-107 | An account with more than one active context (for example memberships in two tenants) | It signs in with correct credentials | It is asked to choose a context and gets a session only for the chosen one. With exactly one context, the context is chosen automatically | REQ-FR-001, -083 |
| AC-108 | A user who requests a password reset | The request is sent, for an existing or a non-existing email | The response is always 202. The reset link is valid for 30 minutes and works once only; a used or expired link gives 400 `RESET_TOKEN_INVALID` | REQ-FR-083 |
| AC-109 | A user who sets a new password through a reset link | The password has fewer than 12 characters or is on the common-password list | It is rejected with 400 `WEAK_PASSWORD`. When it is accepted, every existing session of the account is revoked | REQ-FR-083, -016 |

---

### US-002 — Multi-factor authentication for admins

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| Core | P0 | REQ-NFR-003 | J1 · Pending application flow · Pending design (Stage 9) | Web, API | `startMfaEnrolment`, `confirmMfaEnrolment`, `verifyMfa` | PA, TA (required); other roles not asked |

**Story.** As a platform admin or tenant admin, I want a second sign-in factor after my password, so that a stolen password alone cannot open admin powers.

**Rules.** TOTP (6 digits, 30 s step, ±1 step); 10 one-time recovery codes, shown once (LLD §2.2).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-084 | A platform admin or tenant admin | They sign in | Access needs the MFA step after email and password | REQ-NFR-003 |
| AC-110 | A platform admin or tenant admin signing in for the first time | They pass email and password | They must enrol a TOTP authenticator and confirm a code before a session is issued; 10 recovery codes are shown once at confirmation | REQ-NFR-003 |
| AC-111 | An admin at the MFA step | They enter a wrong TOTP or recovery code | The response is 401 `MFA_INVALID` and no session is issued. A recovery code that has been used once is refused afterwards | REQ-NFR-003 |
| AC-112 | A user whose chosen context is fleet manager, dispatcher, accounts, maintenance manager, driver or installer | They sign in | No MFA step is asked | REQ-NFR-003 |

---

### US-003 — Role and depot-scoped access

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| Core | P0 | REQ-FR-001, -002; BR-001 | J1 · Pending application flow · Pending design (Stage 9) | Web, Drv, API | Every operation (LLD §7 roles matrix) | All roles |

**Story.** As a tenant admin, I want every user limited to the actions of their role and to the depots in their scope, so that people see and change only the work they are responsible for.

**Rules.** Deny by default. The roles matrix is LLD §7 (BR-001 with Q-2.3, Q-4.2, Q-4.3). These read additions in LLD §7 are approved with the LLD: TA reads drivers, FM reads the live map, geofences and alerts, and ACC reads trips.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-001 | A request from a user who is not authenticated, not a member of the tenant, or whose role or depot scope does not permit the action | The action is attempted | It is refused (401 or 403 per BR-018) and no data changes | REQ-FR-001 |
| AC-002 | The BR-001 permission matrix | Each role attempts each write and read in it | Only the operations BR-001 grants to that role succeed; every other one is refused | REQ-FR-002 |
| AC-113 | A user with a limited depot scope | They open or change a vehicle, trip, alert, expense, service or document that belongs to a depot outside their scope | The response is 404 `NOT_FOUND`, the same as for a record that does not exist | REQ-FR-001 |
| AC-114 | A tenant admin changes a user's role or depot scope | That user makes their next request | The new role and scope apply to that request without the user signing in again | REQ-FR-001, -013 |

---

### US-004 — Driver sees only their own work

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| Core | P0 | REQ-FR-003 | J4, J5 · Pending application flow · Pending design (Stage 9) | Drv, API | `listTrips`, `getTrip`, `listTripStops`, `listExpenses`, `getExpense`, `getFileDownloadUrl` | DRV |

**Story.** As a driver, I want to see only the trips and expenses assigned to or submitted by me, so that my workflow is simple and other drivers' work stays private.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-003 | A driver with assigned trips and expenses, and other drivers' work in the same tenant | The driver lists or opens trips and expenses | Only work assigned to that driver is returned | REQ-FR-003 |
| AC-115 | A driver who knows the id of another driver's trip, expense or evidence file | They request it directly | The response is 404 `NOT_FOUND` | REQ-FR-003 |

---

### US-005 — Time-limited, audited platform support access

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| Core / M01 | P0 | REQ-FR-004; REQ-NFR-011 | — (support) · Pending application flow · Pending design (Stage 9) | Web, API | `createSupportGrant`, `endSupportGrant`; then tenant `GET` operations in the support context | PA (grant); SUP (read-only) |

**Story.** As a platform admin, I want a time-limited, read-only grant to look into one tenant, so that I can support them without permanent or unaudited access to their data.

**Rules.** A grant needs a reason of 10–500 characters and lasts at most 8 hours. Support access is read-only (ADR-014).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-004 | A platform admin with a time-limited support grant for a tenant | The admin accesses the tenant during and after the grant period | Access works only during the grant; access after expiry is refused; every access is in the audit trail with actor and time | REQ-FR-004 |
| AC-116 | A platform admin creating a support grant | The reason is shorter than 10 or longer than 500 characters, or the end is more than 8 hours after the start | The grant is rejected with 400 `VALIDATION_FAILED` | REQ-FR-004 |
| AC-117 | An active support grant | The admin attempts any create, update or state change in the tenant | It is refused with 403 `SUPPORT_GRANT_READ_ONLY` and nothing changes | REQ-FR-004 |
| AC-118 | An active support grant | The admin ends it early with `endSupportGrant` | Any later request under it is refused with 403 `SUPPORT_GRANT_EXPIRED`, and the start and end of the grant are audited | REQ-FR-004; REQ-NFR-011 |

---

### US-006 — Actor and time on every change

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| Core | P0 | REQ-FR-005 | All · Pending application flow · Pending design (Stage 9) | API | Every create / update operation | All roles |

**Story.** As a fleet manager, I want every record to show who created or last changed it and when, so that I can trace any change to a person.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-005 | Any create or update | The record is saved | The record holds the acting user and the timestamp | REQ-FR-005 |
| AC-119 | A create or update request whose body contains values for the created-by, updated-by or timestamp fields | It is saved | Those values are ignored, and the stored actor and time come from the authenticated request | REQ-FR-005 |

---

### US-007 — Consistent lists: search, filter, sort, page and states

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| Core | P0 | REQ-FR-006; REQ-NFR-031 | All · Pending application flow · Pending design (Stage 9) | Web, Drv, API | Every `list*` operation | All roles |

**Story.** As any user, I want every list to support search, filters, sorting and pages, and to show clear empty, loading and error states, so that I can find records quickly and always know what the list is doing.

**Rules.** `page` ≥ 1; `pageSize` 1–100, default 25; sorting only on each list's allowed fields (LLD §2.1).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-006 | Any list | The user searches, filters, sorts or changes page | The list shows only matching records, in the chosen order, one page at a time | REQ-FR-006 |
| AC-104 | Any list | It is empty, loading or fails | A distinct empty, loading or error state is shown | REQ-NFR-031 |
| AC-120 | Any list request | No page size is given; or a page size outside 1–100 is given | 25 items per page are returned with the total count; a page size outside 1–100 is rejected with 400 `VALIDATION_FAILED` | REQ-FR-006 |

---

### US-008 — Server-side validation and safe error responses

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| Core | P0 | REQ-FR-007; REQ-NFR-008; BR-018 | All · Pending application flow · Pending design (Stage 9) | Web, Drv, API | Every operation | All roles |

**Story.** As any user, I want invalid input rejected with a clear message on each wrong field, so that I can correct my entry without guessing.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-007 | Input that breaks a validation rule | It is submitted | The server rejects it with 400 and field-level errors, and the body carries code, message, field errors and request id (BR-018) | REQ-FR-007 |
| AC-089 | Any error | The response is returned | It contains no secret and no internal stack trace | REQ-NFR-008 |
| AC-121 | Any error response | It is returned | The request id in the body is also in the `X-Request-Id` header. An unexpected server fault returns 500 `INTERNAL_ERROR` with the generic message "Something went wrong. Please try again." and no detail | REQ-FR-007; REQ-NFR-008 |
| AC-122 | A web form | The server returns field errors | Each listed field is highlighted with its message | REQ-FR-007 |

---

### US-009 — Conflict on stale edits and duplicates

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| Core | P0 | REQ-FR-008 | All · Pending application flow · Pending design (Stage 9) | Web, Drv, API | Every update and state-change operation (`version` in the body) | All roles |

**Story.** As any user, I want my save refused if someone else changed the record first, or if it would create a duplicate, so that I never overwrite newer data or create the same record twice.

**Rules.** Duplicate keys are listed in LLD §4.9 and each has its own 409 code.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-008 | A record changed by someone else since the user loaded it, or input that would create a duplicate record | The user saves | The save is rejected with 409 and the stored record is unchanged | REQ-FR-008 |
| AC-123 | A save rejected with 409 `VERSION_CONFLICT` in the web app | The response arrives | The user sees "This record was changed by someone else. Reload to see the latest version." | REQ-FR-008 |

---

### US-010 — Honest "unavailable" when an integration is down

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| Core | P0 | REQ-FR-009 | J3, J5, J6 · Pending application flow · Pending design (Stage 9) | Web, API | Map panel, email sending, vendor pollers, file upload/download | All roles |

**Story.** As a dispatcher, I want the system to retry or tell me plainly that data is unavailable when a provider is down, so that I never act on made-up positions or values.

**Dependency.** Map tile and email providers are still to be named by the client (Q-14).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-009 | An integration that is unavailable | Data from it is needed | The system retries or shows the data as unavailable, and no fabricated value is displayed | REQ-FR-009 |
| AC-124 | The map tile provider is unavailable | A user opens the live map | The map panel shows "Map unavailable", the vehicle list view stays usable, and no position is interpolated | REQ-FR-009 |
| AC-125 | The email provider fails | An alert or reminder email is sent | It is retried 5 times with increasing delay. After that the email is marked failed, and the in-app notification is still delivered | REQ-FR-009 |
| AC-126 | File storage is unavailable | A user requests an upload or download link | The response is 503 `DEPENDENCY_UNAVAILABLE` and the web app offers a retry | REQ-FR-009 |
| AC-127 | A GPS vendor API is down | No events arrive from it | Its vehicles become offline and stale under BR-010; no position is synthesised | REQ-FR-009 |

---

### US-011 — Unsaved-change warning

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| Core | P0 | REQ-FR-010 | All · Pending application flow · Pending design (Stage 9) | Web, Drv | Every form | All roles |

**Story.** As any user, I want a warning before I leave a form with unsaved changes, so that I do not lose work by mistake.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-010 | A form with unsaved changes | The user leaves the form | A warning is shown before the changes are lost | REQ-FR-010 |
| AC-128 | A form with unsaved changes | The user closes or reloads the browser tab, or navigates within the app | The warning appears in each case. Choosing to stay keeps the entered values | REQ-FR-010 |

---

### US-012 — In-app notifications

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| Core | P0 | REQ-FR-043, -068 | J3, J6 · Pending application flow · Pending design (Stage 9) | Web, API | `listNotifications`, `markNotificationRead`; WebSocket `notification.created` | All tenant roles |

**Story.** As a dispatcher, maintenance manager or fleet manager, I want my alerts and reminders in an in-app notification list, so that I can see and clear what needs my attention.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-129 | Notifications for several users in a tenant | A user opens their notification list | Only notifications addressed to that user are shown | REQ-FR-043, -068 |
| AC-130 | An unread notification | Its recipient marks it read | It shows as read; another user cannot mark it (404 `NOT_FOUND`) | REQ-FR-043 |
| AC-131 | A signed-in user with the console open | A new notification is created for them | It appears without a page reload | REQ-FR-043 |

---

## 4. E01 — M01 Tenant & access

### US-013 — Onboard a tenant

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M01 | P0 | REQ-FR-011, -075 | J1 · Pending application flow · Pending design (Stage 9) | Web, API | `createTenant`, `listTenants`, `getTenant` | PA |

**Story.** As a platform admin, I want to onboard a new tenant with its subscription and first tenant admin in one step, so that the operator can start setting up their own users straight away.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-012 | A platform admin | They onboard a new tenant | The tenant exists and its users can be set up within it only | REQ-FR-011 |
| AC-132 | A platform admin onboarding a tenant | They submit the tenant name, the subscription details and the first admin's name and email | The tenant, its subscription, a first tenant admin (status invited, all depots) and the invitation email are created together; if any part fails, none of them is created | REQ-FR-011, -075 |
| AC-133 | A tenant name that already exists, or a name outside 2–120 characters | The platform admin submits it | It is rejected (409 `DUPLICATE_TENANT`, or 400 `VALIDATION_FAILED`) | REQ-FR-011 |
| AC-134 | A user with any tenant role | They call a tenant-onboarding operation | It is refused with 403 | REQ-FR-002, -011 |

---

### US-014 — Invite users

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M01 | P0 | REQ-FR-012; BR-002 | J1 · Pending application flow · Pending design (Stage 9) | Web, API | `inviteUser`, `listMembers`, `getMember`, `acceptInvitation` | TA (invite); invited user (accept) |

**Story.** As a tenant admin, I want to invite people by name and email with their role, so that each person joins with the right access.

**Rules.** Name 2–120 characters; email unique within the tenant; invitation valid 72 h; a driver invitation is linked to an existing driver record (D-04).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-013 | A tenant admin | They invite a user with name and email | The user is created with status invited; a name outside 2–120 characters or an email already used in the tenant is rejected | REQ-FR-012 |
| AC-135 | An invitation sent to a new person | They open the link within 72 hours and set a valid password | Their membership becomes active and they can sign in. A link that is expired, used or revoked gives 400 `INVITATION_INVALID` | REQ-FR-012 |
| AC-136 | An invitation sent to an email that already has an account (for example a member of another tenant) | The person accepts it | The new membership becomes active with their existing password, and they can choose this tenant at sign-in | REQ-FR-012 |
| AC-137 | A tenant admin inviting a user with the driver role | No driver record is chosen, or the chosen driver is inactive or already linked to a user | The invitation is rejected (409 `DRIVER_LINK_INVALID`, or 400 when missing) | REQ-FR-012, -003 |

---

### US-015 — Assign role and depot scope

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M01 | P0 | REQ-FR-013; BR-002 | J1 · Pending application flow · Pending design (Stage 9) | Web, API | `inviteUser`, `updateUserAccess` | TA |

**Story.** As a tenant admin, I want to give each user one role and a set of depots (or all depots), so that their access matches their job and location.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-014 | A tenant admin | They assign a role and depot scope to a user | The role and scope are saved; a depot scope outside the assigner's own scope is rejected | REQ-FR-013 |
| AC-138 | A tenant admin whose scope does not cover a depot | They assign that depot to a user | It is rejected with 403 `SCOPE_EXCEEDS_ASSIGNER` | REQ-FR-013 |
| AC-139 | A user who is not set to all depots | Their scope is saved with no depot selected | It is rejected with 400 `VALIDATION_FAILED` | REQ-FR-013 |
| AC-140 | A tenant with one active tenant admin | That admin's role is changed, or that admin is deactivated | It is rejected with 409 `LAST_TENANT_ADMIN` | REQ-FR-013, -015 |

---

### US-016 — Manage depots

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M01 | P0 | REQ-FR-014; BR-003 | J1 · Pending application flow · Pending design (Stage 9) | Web, API | `listDepots`, `createDepot`, `updateDepot`, `deleteDepot` | TA (write); FM, DSP, ACC, MM (read) |

**Story.** As a tenant admin, I want to create, rename, deactivate and reactivate depots, so that the tenant's locations match how we operate.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-015 | A tenant admin | They create, edit or remove a depot | The change is saved; a depot with linked history is deactivated, not deleted | REQ-FR-014 |
| AC-141 | A depot name already used in the tenant, or a name outside 2–120 characters | A tenant admin saves it | It is rejected (409 `DUPLICATE_DEPOT`, or 400 `VALIDATION_FAILED`) | REQ-FR-014 |
| AC-142 | A depot that still has active vehicles | A tenant admin removes or deactivates it | It is rejected with 409 `DEPOT_IN_USE` | REQ-FR-014 |

---

### US-017 — Deactivate users and end their sessions

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M01 | P0 | REQ-FR-015, -016 | J1 · Pending application flow · Pending design (Stage 9) | Web, API | `deactivateUser`, `refreshSession`, `logout` | TA |

**Story.** As a tenant admin, I want to deactivate someone who leaves and have their sessions cut off immediately, so that former staff lose access at once.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-016 | An active user | The tenant admin deactivates them | The user's status is disabled and they can no longer sign in | REQ-FR-015 |
| AC-017 | A session that has been revoked, including any session of a deactivated user | Any further request is made with it | The request is rejected | REQ-FR-016 |
| AC-143 | A user deactivated while signed in, with a pending invitation elsewhere in the tenant | The deactivation is saved | Every session of that membership is revoked, so the next request (including over an open live connection) gets 401 `SESSION_REVOKED`; the pending invitation is revoked; the deactivation is audited | REQ-FR-015, -016; REQ-NFR-011 |
| AC-144 | A tenant admin | They try to deactivate themselves | It is refused | REQ-FR-015 |
| AC-145 | A refresh token that has already been used once | It is presented again | The whole session family is revoked and the request gets 401 `SESSION_REVOKED`. A session idle for 12 hours, or 7 days old, is also refused | REQ-FR-016 |

---

## 5. E02 — M02 Vehicle & driver masters

### US-018 — Register a vehicle

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M02 | P0 | REQ-FR-017, -018; BR-004 | J2 · Pending application flow · Pending design (Stage 9) | Web, API | `createVehicle`, `listVehicles`, `getVehicle` | FM (write); DSP, MM, ACC (read) |

**Story.** As a fleet manager, I want to register each vehicle with its registration number, type, capacity, odometer and depot, so that it can be tracked, assigned and billed.

**Rules.** The vehicle limit at creation is US-063 (AC-076). The capacity unit is not stated; it is stored as a number (LLD OI-06).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-018 | A fleet manager | They register a vehicle with registration number, type, capacity, odometer and depot | The vehicle is saved with the registration number in upper case; a missing depot or a negative capacity or odometer is rejected | REQ-FR-017 |
| AC-019 | A vehicle with a registration number already in the tenant | Another vehicle is registered with the same number (any letter case) | The registration is rejected | REQ-FR-018 |
| AC-146 | A registration number with leading, trailing or repeated inner spaces | It is saved | It is trimmed, inner spaces are collapsed and it is upper-cased before the duplicate check; a duplicate gives 409 `DUPLICATE_REGISTRATION`; a value longer than 20 characters gives 400 `VALIDATION_FAILED` | REQ-FR-017, -018 |
| AC-147 | A depot that is inactive or outside the fleet manager's scope | A vehicle is registered in it | It is rejected (409 `DEPOT_INACTIVE`, or 404 for out of scope) | REQ-FR-017 |
| AC-148 | A dispatcher, accounts user or maintenance manager | They try to register or edit a vehicle | It is refused with 403; they can list and view vehicles in their scope | REQ-FR-002 |

---

### US-019 — Register drivers and flag expired licences

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M02 | P0 | REQ-FR-019, -020; BR-004 | J2 · Pending application flow · Pending design (Stage 9) | Web, API | `createDriver`, `updateDriver`, `listDrivers`, `getDriver` | FM (write); TA, DSP, MM, ACC (read) |

**Story.** As a fleet manager, I want to register drivers with their licence details and see who has an expired licence, so that I keep compliant drivers on the road.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-020 | A fleet manager | They register a driver | The driver is saved only with name, licence number and licence expiry date | REQ-FR-019 |
| AC-021 | A driver whose licence expiry date is in the past | The driver is viewed | The driver is flagged as having an expired licence | REQ-FR-020 |
| AC-149 | A licence number already used by another driver in the tenant, or a name outside 2–120 characters, or a licence number outside 4–30 characters | The fleet manager saves the driver | It is rejected (409 `DUPLICATE_LICENCE`, or 400 `VALIDATION_FAILED`) | REQ-FR-019 |
| AC-150 | A driver whose licence expiry date is today or later (IST date) | The driver is viewed | No expired flag is shown. An expired flag is informational and does not by itself prevent trip assignment | REQ-FR-020 |

---

### US-020 — Record vehicle and driver documents with expiry

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M02 | P0 | REQ-FR-021 | J2 · Pending application flow · Pending design (Stage 9) | Web, API | `createDocument`, `updateDocument`, `listDocuments` | FM (write); DSP, MM, ACC (read) |

**Story.** As a fleet manager, I want to record each vehicle and driver document with its expiry date, so that renewals can be tracked and reminded.

**Pending Q-8.4.** The document types list is awaited from the client. Until it arrives, only types in the configured list are accepted.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-022 | A vehicle or driver | The fleet manager records a document with an expiry date | The document and its expiry date are saved against it (document types per Q-8.4) | REQ-FR-021 |
| AC-151 | A document with a type not in the configured list, or with no expiry date | The fleet manager saves it | It is rejected (400 `UNKNOWN_DOCUMENT_TYPE`, or 400 `VALIDATION_FAILED`) | REQ-FR-021 |
| AC-152 | A document | It is saved | It belongs to exactly one owner, either a vehicle or a driver | REQ-FR-021 |

---

### US-021 — Assign a driver and a depot to a vehicle

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M02 | P0 | REQ-FR-022 | J2 · Pending application flow · Pending design (Stage 9) | Web, API | `updateVehicle` | FM |

**Story.** As a fleet manager, I want to set each vehicle's driver and depot, so that dispatchers and reports see it in the right place with the right person.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-023 | A vehicle | The fleet manager assigns a driver and a depot | The vehicle shows the assigned driver and depot | REQ-FR-022 |
| AC-153 | An inactive driver, or an inactive or out-of-scope depot | It is assigned to a vehicle | It is rejected (409 `DRIVER_NOT_ACTIVE` / `DEPOT_INACTIVE`, or 404 for out of scope) | REQ-FR-022 |
| AC-154 | A vehicle moved to another depot | The live map is viewed | The vehicle appears under its new depot | REQ-FR-022, -036 |

---

### US-022 — Block and unblock an unsafe vehicle

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M02 | P0 | REQ-FR-023 | J2 · Pending application flow · Pending design (Stage 9) | Web, API | `blockVehicle`, `unblockVehicle` | FM |

**Story.** As a fleet manager, I want to block a vehicle as unsafe with a reason, and unblock it later, so that everyone can see it is out of safe use and the time counts as downtime.

**Pending Q-7.3.** What a block prevents (assignment and dispatch, or a warning only) is not yet decided. Until then, a block is recorded and shown, and it counts as downtime (Q-29.1). It does not stop trips.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-024 | A vehicle | The fleet manager blocks it as unsafe, then unblocks it | The vehicle shows as blocked, then as not blocked (effect on assignment/dispatch per Q-7.3) | REQ-FR-023 |
| AC-155 | A fleet manager blocking a vehicle | The reason is missing or outside 3–500 characters | It is rejected with 400 `REASON_REQUIRED` / `VALIDATION_FAILED` | REQ-FR-023 |
| AC-156 | A vehicle that is already blocked (or not blocked) | It is blocked again (or unblocked) | It is rejected with 409 `INVALID_STATE_TRANSITION` | REQ-FR-023 |
| AC-157 | A block followed by an unblock | Both are saved | Each is audited with actor and time, and the period from block to unblock is stored for the downtime report (US-059) | REQ-FR-023; REQ-NFR-011 |

---

### US-023 — Deactivate, delete and reactivate master records

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M02 | P0 | REQ-FR-017, -019, -021, -047; BR-003 | J2 · Pending application flow · Pending design (Stage 9) | Web, API | `deleteVehicle`, `activateVehicle`, `deleteDriver`, `activateDriver`, `deleteDocument` | FM |

**Story.** As a fleet manager, I want to remove vehicles, drivers and documents I no longer use without losing their history, so that old trips, expenses and reports stay correct.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-158 | A vehicle, driver or document with no linked history (trips, expenses, bindings, documents or services) | The fleet manager deletes it | It is removed | BR-003 |
| AC-159 | A vehicle, driver or document with linked history | The fleet manager deletes it | It becomes inactive instead, and its history stays visible in past records and reports | BR-003 |
| AC-160 | An inactive driver or vehicle | The fleet manager reactivates it | It becomes active and can be used for new trips; a vehicle reactivation is subject to the vehicle limit (AC-076) | REQ-FR-047, -077 |

---

## 6. E03 — M03 Device onboarding

### US-024 — Register a GPS device

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M03 | P0 | REQ-FR-024; BR-005 | J2 · Pending application flow · Pending design (Stage 9) | Web, API, Int | `listProtocols`, `registerDevice`, `listDevices`, `getDevice` | INS |

**Story.** As an installer, I want to register a GPS device with its unique identifier and protocol, so that it can be bound to a vehicle and its data trusted.

**Rules.** A vehicle reported through a GPS vendor API is registered as a device whose protocol is the vendor adapter key and whose identifier is the vendor's device id (D-07).
**Pending Q-8.1.** The named device protocols and vendor APIs are awaited. Only protocols in the supported list are accepted.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-025 | An installer | They register a device with a device identifier and a supported protocol | The device is saved with status pending; an identifier already registered anywhere on the platform, or an unsupported protocol, is rejected | REQ-FR-024 |
| AC-161 | An installer on the register-device form | They open the protocol choice | Only the supported protocols and vendor adapters are offered. A duplicate identifier gives 409 `DUPLICATE_DEVICE_UID`; an unsupported protocol gives 400 `UNSUPPORTED_PROTOCOL` | REQ-FR-024 |
| AC-162 | A tenant user of any role | They call any device or binding operation | It is refused with 403 | REQ-FR-002 |

---

### US-025 — Bind a device to a tenant vehicle

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M03 | P0 | REQ-FR-025, -026; BR-005 | J2 · Pending application flow · Pending design (Stage 9) | Web, API | `listTenantVehiclesForBinding`, `bindDevice` | INS |

**Story.** As an installer, I want to bind a registered device to the right tenant vehicle with the installation time, so that its positions are attributed to that vehicle from that moment.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-026 | A registered device and a tenant vehicle | The installer binds them with an installation time | An active binding exists with that installation time; a binding without installation time is rejected | REQ-FR-025 |
| AC-027 | A device or a vehicle that already has an active binding | A second active binding is attempted for it | The binding is rejected | REQ-FR-026 |
| AC-163 | An installer choosing a vehicle to bind | They list the tenant's vehicles | Only the vehicle id, registration number and depot name are shown, with no other tenant data | REQ-FR-025; REQ-NFR-001 |
| AC-164 | A bind request | The installation time is in the future or before the device's last unbinding; or the vehicle is not active; or the device is retired | It is rejected (400 `INVALID_INSTALLED_AT`, 409 `VEHICLE_NOT_ACTIVE`, 409 `DEVICE_RETIRED`). A second binding gives 409 `DEVICE_ALREADY_BOUND` / `VEHICLE_ALREADY_BOUND` | REQ-FR-025, -026 |
| AC-165 | A pending device | It is bound for the first time | Its status becomes active, and the binding is audited with actor and time | REQ-FR-025; BR-005; REQ-NFR-011 |

---

### US-026 — Verify the device heartbeat

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M03 | P0 | REQ-FR-027 | J2 · Pending application flow · Pending design (Stage 9) | Web, API | `getDevice` | INS |

**Story.** As an installer, I want to see whether a bound device has sent a heartbeat since installation, so that I can confirm the installation works before I leave the vehicle.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-028 | A bound device | The installer views the binding | They see whether a heartbeat from the device has been received | REQ-FR-027 |
| AC-166 | A bound device | The installer views it | They see the last heartbeat time. "Received since binding" is shown only when the last heartbeat is at or after the installation time; a heartbeat from before the installation does not count | REQ-FR-027 |

---

### US-027 — Unbind and retire a device

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M03 | P0 | REQ-FR-028; BR-005 | J2 · Pending application flow · Pending design (Stage 9) | Web, API | `unbindDevice`, `retireDevice` | INS |

**Story.** As an installer, I want to unbind a device when it is replaced and retire a device that is no longer used, so that the vehicle can take a new device and old hardware sends no data into a tenant.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-029 | An active binding | The installer unbinds it | The binding ends, and the device and the vehicle can each be bound again | REQ-FR-028 |
| AC-167 | An unbind request | The unbinding time is before the installation time or in the future | It is rejected with 400 `VALIDATION_FAILED`; a valid unbinding is audited | REQ-FR-028; REQ-NFR-011 |
| AC-168 | A device with an active binding | The installer retires it | It is rejected with 409 `DEVICE_HAS_ACTIVE_BINDING`. An unbound device can be retired (active → retired), and later data from it is quarantined | BR-005; REQ-FR-029 |

---

### US-028 — Quarantine data from unknown devices

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M03 | P0 | REQ-FR-029; REQ-NFR-002 | J2, J3 · Pending application flow · Pending design (Stage 9) | Int, API | Stream processor (no user operation) | System |

**Story.** As a platform admin, I want data from unregistered, unbound or retired devices held aside and never shown to a tenant, so that no tenant ever sees another vehicle's data by mistake.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-030 | Data from a device that is unregistered or has no active binding | The data arrives | It is quarantined and does not appear in any tenant's data | REQ-FR-029 |
| AC-169 | Data from a retired device, or with an event time when the device had no valid binding | It arrives | It is quarantined. Quarantined data is visible only in the platform context and is deleted after 30 days without archiving | REQ-FR-029 |

---

## 7. E04 — M04 Live tracking

### US-029 — Ingest positions from devices and vendor APIs

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M04 | P0 | REQ-FR-030; REQ-NFR-017 | J3 · Pending application flow · Pending design (Stage 9) | Int, API | Device gateway; `ingestVendorEvents`; vendor pollers | System (devices, vendor APIs) |

**Story.** As a dispatcher, I want positions to arrive both from GPS devices directly and from GPS vendor APIs, including data a device buffered while offline, so that every vehicle is tracked whichever source it uses.

**Pending Q-8.1.** Adapters are built only for the named device protocols and vendor APIs once the client's list arrives.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-031 | A bound device on a supported protocol and a vehicle reported through a supported vendor API (lists per Q-8.1) | Each sends a valid position | Both positions are accepted and shown for the right vehicles | REQ-FR-030 |
| AC-170 | A vendor webhook call | Its signature does not match the vendor secret, or its timestamp is more than 5 minutes from server time | It is rejected and no event from it is stored | REQ-FR-030; REQ-NFR-002 |
| AC-171 | A device sending data while the internal event pipeline is down | The data is sent | The device is not acknowledged, so it keeps its buffer and resends later; vendor ingestion answers 503 so the vendor retries. Data is acknowledged only after it is durably written | REQ-NFR-017 |

---

### US-030 — Attribute each position to the right tenant and vehicle

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M04 | P0 | REQ-FR-031; REQ-NFR-002 | J3 · Pending application flow · Pending design (Stage 9) | API | Stream processor | System |

**Story.** As a fleet manager, I want each position attributed to the vehicle the device was bound to at the event time, so that history stays correct when devices move between vehicles.

Tenant derivation from identity or binding is AC-083 (US-068).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-032 | A device bound to vehicle A, then rebound to vehicle B at time T | Events arrive with event times before and after T | Events before T are attributed to vehicle A's tenant and vehicle; events after T to vehicle B's | REQ-FR-031 |

---

### US-031 — Reject malformed and duplicate positions

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M04 | P0 | REQ-FR-032, -033 | J3 · Pending application flow · Pending design (Stage 9) | Int, API | Device gateway, vendor ingestion, stream processor | System |

**Story.** As a dispatcher, I want impossible coordinates rejected and repeated events stored once, so that the map and history show only clean data.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-033 | A position with latitude outside −90…90 or longitude outside −180…180 | It arrives | It is rejected | REQ-FR-032 |
| AC-034 | A position event already received from a device | The same event arrives again from that device | It is stored once only | REQ-FR-033 |
| AC-172 | A rejected malformed position | It is rejected | It is counted in the monitoring metric for rejected events and is never shown or stored as a position | REQ-FR-032; REQ-NFR-030 |

---

### US-032 — Keep late events without overwriting newer state

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M04 | P0 | REQ-FR-034; REQ-NFR-017 | J3 · Pending application flow · Pending design (Stage 9) | API | Stream processor | System |

**Story.** As a dispatcher, I want delayed or buffered positions kept in history without moving the vehicle back on the map, so that the live position is always the newest one.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-035 | A vehicle whose current position has event time t2 | An event with event time t1 < t2 arrives (late or buffered) | It is kept in history and the current position and state stay at t2 | REQ-FR-034; REQ-NFR-017 |
| AC-173 | A late event (event time older than the vehicle's current position) | It is processed | It neither raises nor clears a geofence alert (D-10) | REQ-FR-034, -042 |

---

### US-033 — Live map with depot filter

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M04 | P0 | REQ-FR-035, -036 | J3 · Pending application flow · Pending design (Stage 9) | Web, API | `listLiveVehicles`; WebSocket `vehicle.updated` | DSP, FM (read); others denied |

**Story.** As a dispatcher, I want a live map of my vehicles with last update time, speed and ignition, filtered by depot, so that I know where my fleet is right now.

**Dependency.** The map tile provider is to be named by the client (Q-14).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-036 | A dispatcher | They open the live map | Each vehicle in their scope is shown with its last update time, speed (km/h) and ignition status | REQ-FR-035 |
| AC-037 | A dispatcher on the live map | They filter by a depot | Only that depot's vehicles are shown | REQ-FR-036 |
| AC-174 | A dispatcher with the live map open | A newer position arrives for a vehicle in their scope | The vehicle's marker and details update without a page reload; vehicles outside their scope are never pushed to them | REQ-FR-035; REQ-NFR-001 |
| AC-175 | A user on the live map | They switch to the list view | The same vehicles are listed with registration number, depot, state, speed, ignition, stale flag and last update time | REQ-FR-035; REQ-NFR-028 |
| AC-176 | An accounts user, maintenance manager, tenant admin or driver | They request the live map | It is refused with 403 | REQ-FR-002 |

---

### US-034 — Vehicle state and stale location

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M04 | P0 | REQ-FR-037, -038; BR-010 | J3 · Pending application flow · Pending design (Stage 9) | Web, API | Stream processor; offline sweep; `listLiveVehicles` | DSP, FM |

**Story.** As a dispatcher, I want each vehicle shown as moving, idle, stopped, offline or unknown, with offline locations labelled stale, so that I never mistake an old position for a current one.

**Rules.** The offline threshold is one platform-wide setting, initially 120 s, changed by OPS. There is no UI for it (D-05).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-038 | A vehicle with no heartbeat for longer than the offline threshold (initially 120 s) | The map is viewed | The vehicle is shown offline at its last known location, labelled stale | REQ-FR-037 |
| AC-039 | A vehicle within the offline threshold | Its state is shown | It is moving if speed > 5 km/h; otherwise idle if ignition is on; otherwise stopped; unknown if the input is insufficient | REQ-FR-038 |
| AC-177 | A vehicle shown offline and stale | A new heartbeat or position arrives from its device | The offline state and stale label are cleared and the state is derived again under BR-010 | REQ-FR-037, -038 |
| AC-178 | A vehicle whose latest position has no speed, or has speed ≤ 5 km/h with no ignition value | Its state is derived | It is unknown | REQ-FR-038 |

---

## 8. E05 — M05 Geofences & alerts

### US-035 — Create and manage geofences

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M05 | P0 | REQ-FR-040; BR-003 | J3 · Pending application flow · Pending design (Stage 9) | Web, API | `createGeofence`, `updateGeofence`, `deleteGeofence`, `listGeofences`, `getGeofence` | DSP (write); FM (read) |

**Story.** As a dispatcher, I want to draw named polygon or circle geofences, so that I can be alerted when vehicles enter or leave important areas.

**Rules.** A polygon has 3–500 distinct vertices, a closed ring and no self-intersection. A circle radius is 50–100,000 m. Names are 2–120 characters and unique in the tenant (LLD ENT-022, OI-03, OI-09).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-040 | A dispatcher | They create a named geofence | A valid polygon or circle is saved; invalid geometry is rejected | REQ-FR-040 |
| AC-179 | A polygon with fewer than 3 or more than 500 vertices or that crosses itself, or a circle with a radius below 50 m or above 100 km | The dispatcher saves it | It is rejected with 400 `INVALID_GEOMETRY` | REQ-FR-040 |
| AC-180 | A geofence name already used in the tenant | A dispatcher saves another geofence with it | It is rejected with 409 `DUPLICATE_NAME` | REQ-FR-040 |
| AC-181 | A geofence used by an active alert rule | A dispatcher deletes it | It is rejected with 409 `GEOFENCE_IN_USE`; an unused geofence is deactivated | REQ-FR-040; BR-003 |

---

### US-036 — Create alert rules

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M05 | P0 | REQ-FR-041 | J3 · Pending application flow · Pending design (Stage 9) | Web, API | `createAlertRule`, `updateAlertRule`, `deleteAlertRule`, `listAlertRules` | DSP (write); FM (read) |

**Story.** As a dispatcher, I want to create alert rules with a type, a threshold where needed and a cooldown, so that I am told about the events that matter without being flooded.

**Pending Q-6.3.** Only `geofence_enter` and `geofence_exit` are agreed. Other rule types (and the thresholds they need) wait for the client's answer. A rule applies to every vehicle of the tenant.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-041 | A dispatcher | They create an alert rule with a rule type, a threshold where the type needs one, and a cooldown | The rule is saved (rule types beyond geofence per Q-6.3) | REQ-FR-041 |
| AC-182 | A dispatcher creating a rule | The type is not an enabled type; or a geofence type has no geofence; or the cooldown is outside 0–86,400 seconds; or the name is already used | It is rejected (400 `UNSUPPORTED_RULE_TYPE`, 400 `GEOFENCE_REQUIRED`, 400 `VALIDATION_FAILED`, 409 `DUPLICATE_NAME`) | REQ-FR-041 |
| AC-183 | An active rule | A dispatcher deactivates it | No new alerts are raised from it | REQ-FR-041 |

---

### US-037 — Detect geofence transitions and raise alerts

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M05 | P0 | REQ-FR-042 | J3 · Pending application flow · Pending design (Stage 9) | API | Stream processor (rule evaluator); `listAlerts`, `getAlert` | System; DSP, FM (read) |

**Story.** As a dispatcher, I want an alert raised automatically when a vehicle crosses a geofence covered by a rule, so that I do not have to watch the map all the time.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-042 | An active geofence and a vehicle reporting positions | The vehicle's positions cross the geofence boundary | An alert is raised with status open | REQ-FR-042 |
| AC-184 | A vehicle's first position evaluated against a rule (no earlier inside/outside value) | It is processed | Its inside/outside value is recorded as the starting point and no alert is raised | REQ-FR-042 |
| AC-185 | An enter rule and an exit rule on the same geofence | A vehicle moves from outside to inside, then back outside | The enter rule raises one alert on the first move and the exit rule raises one on the second | REQ-FR-042 |

---

### US-038 — Notify each alert once, in-app and by email

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M05 | P0 | REQ-FR-043; BR-009; Q-11.1 | J3 · Pending application flow · Pending design (Stage 9) | Web, API | Worker notify and email jobs; `listNotifications` | DSP (recipients) |

**Story.** As a dispatcher, I want exactly one in-app notification and one email per alert for vehicles in my depots, so that I act on every real event without duplicates.

**Rules.** Recipients are active dispatchers whose depot scope covers the vehicle (Q-11.1, client answer; the RA records it in Register v0.5, Q-12). **Dependency:** the email provider is to be named by the client (Q-14).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-043 | An alert raised for a rule transition | Notifications are sent | Each dispatcher whose depot scope covers the vehicle gets one in-app notification and one email; a repeat of the same transition within the cooldown, or a duplicate event, sends no further notification | REQ-FR-043 |
| AC-186 | An alert for a vehicle in depot D | Recipients are chosen | Active dispatchers with all depots or with D in their scope are notified; dispatchers without D, disabled dispatchers and users of other roles are not | REQ-FR-043 |
| AC-187 | A rule transition within the cooldown period after the last alert of that rule for the vehicle | It is detected | No alert is raised; the vehicle's inside/outside value is still updated | REQ-FR-043; BR-009 |

---

### US-039 — Acknowledge and resolve alerts

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M05 | P0 | REQ-FR-044, -045; BR-009 | J3 · Pending application flow · Pending design (Stage 9) | Web, API | `acknowledgeAlert`, `resolveAlert`, `listAlerts`, `getAlert` | DSP (act); FM (read) |

**Story.** As a dispatcher, I want to acknowledge an alert and later resolve it, with my name recorded, so that the team knows who is handling it and when it was closed.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-044 | An open alert | The dispatcher acknowledges it, then resolves it | Its status moves open → acknowledged → resolved | REQ-FR-044 |
| AC-045 | An open alert | A dispatcher acknowledges it | The audit trail records who acknowledged it and when | REQ-FR-045 |
| AC-188 | An alert | It is resolved while still open, or acknowledged again, or changed after it is resolved | It is rejected with 409 `INVALID_STATE_TRANSITION` | REQ-FR-044 |
| AC-189 | A fleet manager viewing alerts | They try to acknowledge or resolve one | It is refused with 403. The resolution is also audited with actor and time | REQ-FR-002, -044; REQ-NFR-011 |

---

## 9. E06 — M06 Trip & dispatch

### US-040 — Plan a trip

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M06 | P0 | REQ-FR-046, -047, -048; BR-006, BR-007; Q-30.1 | J4 · Pending application flow · Pending design (Stage 9) | Web, API | `createTrip`, `listTrips`, `getTrip` | DSP (create); FM, ACC (read) |

**Story.** As a dispatcher, I want to plan a trip with vehicle, driver, origin, destination and planned start and end, so that the right vehicle and driver are booked without double-booking.

**Rules.** Trip number `TRP-<YYYY>-<6 digits>` (LLD OI-05). Origin and destination are 2–200 characters. The overlap check covers open trips only (D-12). There are no draft trips in the MVP (Q-29.3). **Pending Q-7.3:** whether a blocked vehicle can be planned.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-046 | A dispatcher | They plan a trip with vehicle, driver, origin, destination and planned start | The trip is saved as planned with a trip number unique in the tenant | REQ-FR-046 |
| AC-047 | A vehicle or driver that is not active | It is used to plan or dispatch a trip | The trip is rejected (blocked-vehicle effect per Q-7.3) | REQ-FR-047 |
| AC-048 | A vehicle or driver already on a trip with an overlapping time | Another trip using it is planned or dispatched | It is rejected with a conflict | REQ-FR-048 |
| AC-190 | A dispatcher planning a trip | The planned end is not after the planned start; or origin or destination is outside 2–200 characters | It is rejected (400 `PLANNED_END_BEFORE_START`, or 400 `VALIDATION_FAILED`) | REQ-FR-046 |
| AC-191 | A new trip | It is saved | Its number has the form `TRP-<year>-<6 digits>`, from a sequence per tenant | REQ-FR-046 |
| AC-192 | A vehicle whose only other trip is completed or cancelled | A new trip using it is planned for the same time | It is accepted; an overlapping planned, dispatched or in-progress trip gives 409 `ASSIGNMENT_OVERLAP` | REQ-FR-048 |

---

### US-041 — Dispatch a trip

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M06 | P0 | REQ-FR-049, -047, -048 | J4 · Pending application flow · Pending design (Stage 9) | Web, API | `dispatchTrip` | DSP |

**Story.** As a dispatcher, I want to dispatch a planned trip and have its actual start and start odometer recorded, so that the trip's progress and distance can be measured.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-049 | A planned trip | The dispatcher dispatches it | The status becomes dispatched and the actual start is recorded | REQ-FR-049 |
| AC-193 | A planned trip | It is dispatched | The start odometer is set automatically to the vehicle's latest valid odometer (D-09) | REQ-FR-049, -052 |
| AC-194 | A trip whose vehicle or driver is on another dispatched or in-progress trip, whatever its planned times | It is dispatched | It is rejected with 409 `ASSIGNMENT_OVERLAP`. A vehicle or driver that became inactive since planning gives 409 `VEHICLE_NOT_ACTIVE` / `DRIVER_NOT_ACTIVE` | REQ-FR-047, -048 |
| AC-195 | A trip that is not planned | It is dispatched | It is rejected with 409 `INVALID_STATE_TRANSITION` (or `TRIP_CLOSED` when completed or cancelled) | REQ-FR-049; BR-006 |

---

### US-042 — Driver updates their own trip status

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M06 | P0 | REQ-FR-050, -003 | J4 · Pending application flow · Pending design (Stage 9) | Drv, API | `startTrip`, `listTrips`, `getTrip` | DRV (own); DSP — **Pending Q-7.4** |

**Story.** As a driver, I want to update the status of my own trip from my phone, so that the dispatcher knows the trip has started without calling me.

**Pending Q-7.4.** Who starts and completes trips is not yet decided. The agreed part covers the driver updating their own trip only. Which transitions the driver may make, and whether the dispatcher can also start a trip, wait for the answer.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-050 | A driver with an assigned trip | They update its status; or try to update another driver's trip | Their own trip's status is updated; the other trip is refused (allowed transitions per Q-7.4) | REQ-FR-050 |
| AC-196 | A dispatched trip | It is started | Its status becomes in progress; starting a trip in any other status gives 409 `INVALID_STATE_TRANSITION` (Pending Q-7.4 for who may start it) | REQ-FR-050; BR-006 |

---

### US-043 — Record trip stops

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M06 | P0 | REQ-FR-051; Q-30.2 | J4 · Pending application flow · Pending design (Stage 9) | Web, Drv, API | `addTripStop`, `updateTripStop`, `listTripStops` | DSP / DRV (own) — **Pending Q-7.4**; FM, ACC (read) |

**Story.** As a dispatcher or driver, I want to record each stop on a trip with place and times, so that the trip record shows where the vehicle stopped and for how long.

**Rules.** Place 2–200 characters; arrival required; departure and note (≤ 500) optional; the position is copied from the live state, never typed in (Q-30.2). **Pending Q-7.4:** who records stops.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-051 | A trip in progress | A stop is recorded against it | The stop is saved on the trip (actor per Q-7.4) | REQ-FR-051 |
| AC-197 | A stop being saved | The arrival is before the trip's actual start or in the future; or the departure is before the arrival; or the place is outside 2–200 characters | It is rejected (400 `DEPARTED_BEFORE_ARRIVED` for the departure, otherwise 400 `VALIDATION_FAILED`) | REQ-FR-051 |
| AC-198 | A stop recorded while the vehicle has a live position | It is saved | The stop holds that position automatically; with no live position it is saved without one. A departure time can be added later | REQ-FR-051 |
| AC-199 | A trip that is planned, completed or cancelled | A stop is recorded | It is rejected with 409 (`INVALID_STATE_TRANSITION` or `TRIP_CLOSED`) | REQ-FR-051 |

---

### US-044 — Confirm arrival and complete a trip

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M06 | P0 | REQ-FR-052; BR-006, BR-007 | J4 · Pending application flow · Pending design (Stage 9) | Web, API | `completeTrip` | DSP |

**Story.** As a dispatcher, I want to complete a trip only with its end time and end odometer, so that distance and cost reports rest on verified figures.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-052 | A trip in progress | The dispatcher confirms arrival | The trip completes only when an end time and an end odometer not lower than the start odometer are entered; otherwise it is rejected | REQ-FR-052 |
| AC-200 | A trip in progress | The end time is before the actual start or in the future; or the end odometer is below the start odometer | It is rejected (400 `END_BEFORE_START`, or 400 `ODOMETER_BELOW_START`) | REQ-FR-052 |
| AC-201 | A trip that completes | It is saved | The end odometer is recorded as a vehicle odometer reading, used by mileage (US-053) and service due checks (US-055) | REQ-FR-052, -065 |

---

### US-045 — Cancel a trip with a reason

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M06 | P0 | REQ-FR-053, -054; Q-2.3 | J4 · Pending application flow · Pending design (Stage 9) | Web, API | `cancelTrip` | DSP (planned trips); FM (dispatched or in-progress trips) |

**Story.** As a dispatcher, I want to cancel a planned trip with a reason, and as a fleet manager to cancel one already dispatched, so that cancellations are justified and approved at the right level.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-053 | A trip not yet completed | It is cancelled | Cancellation succeeds only with a reason | REQ-FR-053 |
| AC-054 | A dispatched trip | A user other than a fleet manager tries to cancel it; then a fleet manager cancels it with a reason | The first attempt is refused; the fleet manager's cancellation succeeds | REQ-FR-054 |
| AC-202 | A cancellation | The reason is missing or outside 3–500 characters | It is rejected with 400 `REASON_REQUIRED` / `VALIDATION_FAILED` | REQ-FR-053 |
| AC-203 | A dispatched or in-progress trip | A dispatcher cancels it | It is refused with 403 `CANCEL_REQUIRES_FLEET_MANAGER`. Every cancellation is audited with actor, time and reason | REQ-FR-054; REQ-NFR-011 |

---

### US-046 — Closed trips cannot be reopened

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M06 | P0 | REQ-FR-055; BR-006 | J4 · Pending application flow · Pending design (Stage 9) | API | All trip state operations | All roles |

**Story.** As accounts, I want completed and cancelled trips to stay closed, so that reconciled costs and reports never change underneath me.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-055 | A completed or cancelled trip | Anyone tries to reopen it | It is refused | REQ-FR-055 |
| AC-204 | A completed or cancelled trip | Any state operation (dispatch, start, complete, cancel, add stop) is attempted | It is rejected with 409 `TRIP_CLOSED`; no reopen action exists | REQ-FR-055 |

---

## 10. E07 — M07 Fuel & expenses

### US-047 — Driver submits an expense with evidence

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M07 | P0 | REQ-FR-056; BR-008; Q-29.4 | J5 · Pending application flow · Pending design (Stage 9) | Drv, API | `createUploadUrl`, `createExpense`, `listExpenses`, `getExpense` | DRV, ACC (create); FM (read) |

**Story.** As a driver, I want to submit an expense against my vehicle (and optionally my trip) with a photo or PDF of the receipt, so that I am reimbursed and accounts can check it.

**Rules.** Categories: fuel, toll, parking, repair, food, other (Q-29.4). Evidence must be JPEG, PNG or PDF, at most 10 MB (LLD OI-04). The upload link is valid for 5 minutes. There are no drafts (Q-29.3). **Pending Q-6.1:** whether evidence is mandatory.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-056 | A driver | They submit an expense against a vehicle (optionally a trip) with type, amount and evidence | The expense is saved as submitted with its evidence (whether evidence is mandatory per Q-6.1) | REQ-FR-056 |
| AC-205 | A driver submitting an expense | The vehicle is neither assigned to them nor on one of their trips; or the trip is on a different vehicle | It is rejected (404 `VEHICLE_NOT_IN_SCOPE`, or 400 `VALIDATION_FAILED`) | REQ-FR-056, -003 |
| AC-206 | An evidence file | It is not JPEG, PNG or PDF by its content; or it is larger than 10 MB; or it was not actually uploaded | The expense is rejected (400 `FILE_TYPE_NOT_ALLOWED`, `FILE_TOO_LARGE`, `EVIDENCE_NOT_UPLOADED`) | REQ-FR-056; REQ-NFR-006 |
| AC-207 | An expense category not in the fixed list, or a spend time in the future, or a note over 500 characters | It is submitted | It is rejected with 400 `VALIDATION_FAILED` | REQ-FR-056 |

---

### US-048 — Record fuel purchases

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M07 | P0 | REQ-FR-057, -058; BR-011; Q-4.3 | J5 · Pending application flow · Pending design (Stage 9) | Web, Drv, API | `createExpense` (category `fuel`) | DRV, ACC |

**Story.** As a driver or accounts user, I want to record each fuel purchase with litres, amount and odometer, so that fuel cost and mileage can be tracked per vehicle.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-057 | A driver or an accounts user | They record a fuel purchase with litres, amount and odometer | The fuel entry is saved | REQ-FR-057 |
| AC-058 | An expense or fuel entry | The amount is zero or negative, the fuel litres are zero or negative, or the amount has more than 2 decimals | The entry is rejected | REQ-FR-058 |
| AC-208 | A fuel entry | Litres or odometer are missing, or the odometer is negative | It is rejected with 400 `VALIDATION_FAILED`. A saved fuel odometer is recorded as a vehicle odometer reading | REQ-FR-057, -058 |
| AC-209 | A fleet manager, dispatcher or maintenance manager | They try to create a fuel entry or expense | It is refused with 403 | REQ-FR-057; BR-001 |

---

### US-049 — Approve or reject expenses

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M07 | P0 | REQ-FR-059; BR-008 | J5 · Pending application flow · Pending design (Stage 9) | Web, API | `approveExpense`, `rejectExpense`, `getFileDownloadUrl` | ACC |

**Story.** As an accounts user, I want to approve a submitted expense or reject it with a reason, so that only checked costs count and the submitter knows what to fix.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-059 | A submitted expense | Accounts approves it, or rejects it | Approval sets it to approved; rejection succeeds only with a reason | REQ-FR-059 |
| AC-210 | An expense that is not submitted | Accounts approves or rejects it | It is rejected with 409 `INVALID_STATE_TRANSITION`. A rejection reason outside 3–500 characters gives 400 `REASON_REQUIRED` / `VALIDATION_FAILED` | REQ-FR-059 |
| AC-211 | An approval or rejection | It is saved | It is audited with actor and time, and the decider and decision time are on the expense | REQ-FR-059; REQ-NFR-011 |
| AC-212 | An accounts user reviewing an expense with evidence | They open the evidence | It opens through a link valid for 5 minutes | REQ-FR-059; REQ-NFR-006 |

---

### US-050 — Lock approved expenses; change only by audited reversal

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M07 | P0 | REQ-FR-060; BR-008 | J5 · Pending application flow · Pending design (Stage 9) | Web, API | `reverseExpense` | ACC |

**Story.** As an accounts user, I want approved expenses locked and corrected only through a recorded reversal, so that the books always show what was approved and why it changed.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-060 | An approved expense | Anyone tries to edit it; accounts reverses it | Editing is refused; the reversal is recorded with actor and time in the audit trail | REQ-FR-060 |
| AC-213 | An approved expense | Anyone tries to change it | It is rejected with 409 `EXPENSE_LOCKED` | REQ-FR-060 |
| AC-214 | An approved expense | Accounts reverses it with a reason of 3–500 characters | Its status becomes reversed. It leaves approved totals and its fuel odometer reading is no longer valid. A correction is entered as a new expense; reversing without a reason gives 400 `REASON_REQUIRED` | REQ-FR-060, -073 |

---

### US-051 — Correct and resubmit a rejected expense

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M07 | P0 | REQ-FR-061; BR-008 | J5 · Pending application flow · Pending design (Stage 9) | Drv, Web, API | `resubmitExpense` | Original submitter (DRV or ACC) |

**Story.** As a driver, I want to correct a rejected expense and send it again, so that a fixable mistake does not cost me the reimbursement.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-061 | A rejected expense | The submitter corrects and resubmits it | It returns to submitted | REQ-FR-061 |
| AC-215 | A rejected expense | Someone other than the original submitter resubmits it; or an expense that is not rejected is resubmitted | It is refused (404 / 403 for another user, 409 `INVALID_STATE_TRANSITION` for the wrong status) | REQ-FR-061 |

---

### US-052 — Reconcile approved expenses by trip

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M07 | P0 | REQ-FR-062; BR-007 | J4, J5 · Pending application flow · Pending design (Stage 9) | Web, API | `reconcileTrip`, `listTrips`, `getTrip` | ACC |

**Story.** As an accounts user, I want to reconcile each completed trip against its approved expenses, so that I can close the trip's costs.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-062 | A closed trip with expenses in several statuses | Accounts reconciles the trip | Only approved expenses of that trip are reconciled | REQ-FR-062 |
| AC-216 | A trip that is not completed | Accounts reconciles it | It is rejected with 409 `TRIP_NOT_COMPLETED` | REQ-FR-062 |
| AC-217 | A reconciled trip that gets another approved expense later | Accounts reconciles it again | A new reconciliation record is saved with the new approved total and count; the earlier one is kept | REQ-FR-062 |

---

### US-053 — Vehicle mileage

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M07 | P0 | REQ-FR-063; BR-012 | J5 · Pending application flow · Pending design (Stage 9) | Web, API | `getVehicleMileage` | FM, ACC |

**Story.** As a fleet manager, I want each vehicle's mileage (km per litre) for a period, so that I can spot vehicles using too much fuel.

**Rules.** The calculation runs from one full fill to the next, using approved fuel entries with valid odometer readings. There is no fuel sensor in the MVP, so every result is an estimate (LLD §5.7).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-063 | A vehicle with valid odometer readings and fuel litres | Mileage is calculated | Mileage = odometer delta ÷ litres; a purchase-based estimate is labelled as an estimate; with zero litres no value is divided and none is shown | REQ-FR-063 |
| AC-218 | A vehicle with fewer than 2 approved fuel entries in the period | Mileage is requested | No value is shown and the reason "insufficient data" is given | REQ-FR-063 |
| AC-219 | Approved fuel entries at odometer 1,000, 1,400 and 1,800 km with 40 and 50 litres on the second and third | Mileage is calculated for the period | It is 800 km ÷ 90 L, labelled "Estimate"; the first entry's litres are not counted | REQ-FR-063 |

---

## 11. E08 — M08 Maintenance & documents

### US-054 — Schedule a service by date and/or distance

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M08 | P0 | REQ-FR-064; Q-31 | J6 · Pending application flow · Pending design (Stage 9) | Web, API | `createServiceSchedule`, `updateServiceSchedule`, `deleteServiceSchedule`, `listServiceSchedules` | MM (write); FM, DSP (read) |

**Story.** As a maintenance manager, I want to schedule a recurring service for a vehicle by due date, due km or both, so that no service is missed.

**Rules.** Title 2–120 characters. Each due value needs its repeat interval: 1–3,650 days with a due date, more than 0 km with a due km (Q-31).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-064 | A maintenance manager | They schedule a service | It is saved with a due date, a due km or both; with neither it is rejected | REQ-FR-064 |
| AC-220 | A schedule | It has neither a due date nor a due km; or a due date with no interval in days; or a due km with no interval in km | It is rejected (400 `DUE_RULE_REQUIRED`, or 400 `INTERVAL_REQUIRED`) | REQ-FR-064 |
| AC-221 | A fleet manager or dispatcher | They try to create or change a schedule | It is refused with 403; they can list schedules with their due status | REQ-FR-064; BR-001 |

---

### US-055 — Calculate when a service is due

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M08 | P0 | REQ-FR-065; BR-013 | J6 · Pending application flow · Pending design (Stage 9) | API | Daily job; odometer updates; `listServiceSchedules` | System; MM, FM, DSP (read) |

**Story.** As a maintenance manager, I want each service marked due as soon as its date or distance is reached, whichever comes first, so that I can act before the vehicle is overdue.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-065 | A service with both a due date and a due km | Either the date or the vehicle's latest valid odometer reaches its limit first | The service is due at that point | REQ-FR-065 |
| AC-222 | A schedule that becomes due | It is marked due | It records which limit was reached (date or km) and when. The check runs on each new valid odometer reading and in the daily job | REQ-FR-065 |
| AC-223 | An odometer reading lower than an earlier valid reading for the vehicle | It is recorded | It is not valid and is not used for the due check | REQ-FR-065; BR-013 |

---

### US-056 — Log a completed service or repair and reset the schedule

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M08 | P0 | REQ-FR-066, -067; Q-31 | J6 · Pending application flow · Pending design (Stage 9) | Web, API | `createServiceLog`, `listServiceLogs` | MM (write); FM, DSP (read) |

**Story.** As a maintenance manager, I want to log a completed service or repair with its time and cost and have the next due point set automatically, so that the history is complete and the next service is planned.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-066 | A due service | The maintenance manager logs it as completed | The completion time and cost are saved | REQ-FR-066 |
| AC-067 | A service with a due rule | It is completed | The due rule is reset | REQ-FR-067 |
| AC-224 | A service log | The completion time is in the future, the cost is negative, or the description is outside 2–500 characters | It is rejected with 400 `VALIDATION_FAILED` | REQ-FR-066 |
| AC-225 | A schedule with interval 180 days and 10,000 km, completed on 1 March (IST) at a logged odometer of 50,000 km | The log is saved | The next due date is 28 August and the next due km is 60,000; without a logged odometer the latest valid odometer is used. The schedule returns to scheduled | REQ-FR-067 |
| AC-226 | An unscheduled repair | It is logged without a schedule | It is saved with kind repair, its cost counts in the cost report, and it adds no downtime | REQ-FR-066 |

---

### US-057 — Reminders for due services and expiring documents

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M08 | P0 | REQ-FR-068; Q-2.2; Q-29.4 | J6 · Pending application flow · Pending design (Stage 9) | Web, API | Daily reminders job; `listNotifications` | MM, FM (recipients) |

**Story.** As a maintenance manager or fleet manager, I want in-app and email reminders for due services and expiring documents, so that renewals and services happen before they cause downtime.

**Rules.** The job runs daily at 08:00 IST. Service reminders go to active maintenance managers whose scope covers the vehicle. Document reminders go to active fleet managers whose scope covers the vehicle's depot; driver documents go to every active fleet manager of the tenant (Q-29.4; LLD OI-07). **Pending Q-8.4:** document types and reminder lead time. **Dependency:** email provider (Q-14).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-068 | A service that is due, or a document about to expire | The reminder is triggered | An in-app notification and an email are sent (document types and lead time per Q-8.4) | REQ-FR-068 |
| AC-227 | A due service on a vehicle in depot D | Reminders run | Each active maintenance manager covering D gets one notification and one email for that due point; running the job again sends nothing new | REQ-FR-068 |
| AC-228 | A vehicle document within the reminder lead time (Pending Q-8.4), and a driver document within it | Reminders run | Active fleet managers covering the vehicle's depot get one reminder for the vehicle document; every active fleet manager of the tenant gets one for the driver document; each is sent once per document per expiry date | REQ-FR-068 |

---

## 12. E09 — M09 Reports & dashboard

### US-058 — Fleet-status dashboard

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M09 | P0 | REQ-FR-069, -071 | J8 · Pending application flow · Pending design (Stage 9) | Web, API | `getFleetDashboard` | FM; SUP (read) |

**Story.** As a fleet manager, I want a dashboard of my fleet's status for a date range and depot, so that I see what needs attention at a glance.

**Rules.** Dashboard content per LLD §5.9 (OI-10, approved with the LLD).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-069 | A fleet manager | They open the dashboard | The fleet status is shown for the vehicles within their role and depot scope only | REQ-FR-069 |
| AC-071 | A report or the dashboard | A date range and a depot are selected | Only data in that range and depot is shown; an end date before the start date is rejected | REQ-FR-071 |
| AC-229 | A fleet manager on the dashboard | It loads | It shows: vehicles by state (moving, idle, stopped, offline, unknown) and the blocked count; open and acknowledged alerts; trips by status in the date range; services due or overdue; documents expiring within the lead time; drivers with an expired licence | REQ-FR-069 |
| AC-230 | A dashboard request | The end date is before the start date, or the depot is outside the user's scope | It is rejected (400 `INVALID_DATE_RANGE`, or 404 `DEPOT_NOT_IN_SCOPE`) | REQ-FR-071, -072 |

---

### US-059 — Export trip, cost and downtime reports

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M09 | P0 | REQ-FR-070, -071, -072; Q-29.1 | J8 · Pending application flow · Pending design (Stage 9) | Web, API | `createReportExport`, `listReportExports`, `getReportExport` | FM |

**Story.** As a fleet manager, I want to export trip, cost and downtime reports as CSV or XLSX for a date range and depot, so that I can analyse and share them.

**Rules.** An export is prepared in the background. The file is kept for 7 days and downloaded through a link valid for 5 minutes. Downtime = blocked periods + in-service periods (from the due point to the logged completion), with overlaps merged (Q-29.1; D-11).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-070 | A fleet manager | They export the trip, cost or downtime report as CSV or as XLSX | A file in the chosen format is produced | REQ-FR-070 |
| AC-072 | A user with a limited depot scope | They export a report | The file contains only data within their role and depot scope | REQ-FR-072 |
| AC-231 | A requested export | It is still being prepared | Its status shows as queued or running, and a download attempt gives 409 `EXPORT_NOT_READY`. When ready, the download link is valid for 5 minutes and the export is listed only to the user who requested it | REQ-FR-070; REQ-NFR-006 |
| AC-232 | A trip report | It is produced | Each row holds trip number, vehicle, driver, depot, origin, destination, planned and actual times, status, start and end odometer, distance and approved expense total | REQ-FR-070 |
| AC-233 | A vehicle blocked 10:00–14:00 and with a service due from 12:00 and completed at 16:00 on the same day | The downtime report covers that day | It lists both periods with type, start, end, hours and reason or title, and the vehicle total is 6 hours (the overlap is not counted twice). A service due but not yet logged counts up to now | REQ-FR-070 |
| AC-234 | A depot's user scope reduced after an export was requested | The export runs | It uses the depots in scope at the time of the request | REQ-FR-072 |

---

### US-060 — Cost totals only from approved entries

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M09 | P0 | REQ-FR-073; Q-29.4 | J8 · Pending application flow · Pending design (Stage 9) | Web, API | `createReportExport` (cost report) | FM |

**Story.** As a fleet manager, I want cost totals that count only approved expenses, shown apart from service costs, so that the report reconciles with what accounts approved.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-073 | Expenses in submitted, approved, rejected and reversed statuses | A cost report is produced | Totals equal the sum of approved entries only | REQ-FR-073 |
| AC-235 | Approved fuel and expenses, and logged service and repair costs, in the range | The cost report is produced | It has two sections with separate totals: approved fuel and expenses (totals per vehicle and category), and service and repair costs (totals per vehicle). Service costs are never added to the approved-expense total | REQ-FR-073 |

---

## 13. E10 — M10 Subscription & support

### US-061 — Assign a subscription plan to a tenant

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M10 | P0 | REQ-FR-075, -082; BR-016, BR-017; Q-8.2 | J7 · Pending application flow · Pending design (Stage 9) | Web, API | `listPlans`, `assignSubscription`, `getTenantSubscription` | PA |

**Story.** As a platform admin, I want to assign a tenant a plan with a subscribed vehicle count, unit price, status and period, so that the tenant's limit and billing are set correctly.

**Rules.** Plans are Basic, Professional and Advanced. Indicative prices are in BR-017 and are not commercially validated. Every P0 module is on every plan (Q-8.2). Billing is monthly only.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-074 | A platform admin and a tenant | They assign a plan (Basic, Professional or Advanced) with a subscribed vehicle count | The tenant's subscription shows that plan and count | REQ-FR-075 |
| AC-081 | A tenant on any of the three plans | Its users use the system | Every MVP module M01–M10 is available to them | REQ-FR-082 |
| AC-236 | A subscription being assigned | The vehicle count or unit price is negative; or the period end is before the period start | It is rejected (400 `VALIDATION_FAILED`, or 400 `INVALID_PERIOD`). With no unit price given, the plan's list price is used | REQ-FR-075 |
| AC-237 | A subscription change | It is saved | A history row records the previous values and when the change took effect; the change is audited with actor and time | REQ-FR-075; REQ-NFR-011 |

---

### US-062 — Tenant views its subscription and requests a change

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M10 | P0 | REQ-FR-076; Q-29.4 | J7 · Pending application flow · Pending design (Stage 9) | Web, API | `getMySubscription`, `createSubscriptionChangeRequest`, `listSubscriptionChangeRequests`, `closeSubscriptionChangeRequest` | TA (view, request); PA (list, close) |

**Story.** As a tenant admin, I want to see my subscription and ask for a change, so that I can grow or adjust the fleet without emailing the platform team.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-075 | A tenant admin | They view the subscription and submit a change request | The subscription is shown and the request is recorded | REQ-FR-076 |
| AC-238 | A change request | It has neither a requested plan nor a requested vehicle count, or a note over 1,000 characters | It is rejected with 400 `VALIDATION_FAILED` | REQ-FR-076 |
| AC-239 | An open change request | The platform admin closes it with an optional note (up to 1,000 characters) | Its status becomes closed; closing it again gives 409 `INVALID_STATE_TRANSITION`. Closing a request does not itself change the subscription | REQ-FR-076 |

---

### US-063 — Enforce the subscribed vehicle limit

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M10 | P0 | REQ-FR-077; Q-9.1; Q-29.2 | J7 · Pending application flow · Pending design (Stage 9) | Web, API | `createVehicle`, `activateVehicle`, `assignSubscription` | FM (affected); PA |

**Story.** As a platform admin, I want a tenant prevented from enabling more vehicles than it subscribes to, so that billing and usage stay in line with the plan.

**Rules.** Every active vehicle is billable (Q-29.2).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-076 | A tenant at its subscribed vehicle count | One more billable vehicle is enabled | It is rejected | REQ-FR-077 |
| AC-240 | A tenant at its limit | A fleet manager registers a new vehicle or reactivates an inactive one | It is rejected with 409 `VEHICLE_LIMIT_REACHED`; two requests made at the same moment cannot both pass the limit | REQ-FR-077 |
| AC-241 | A tenant with 20 active vehicles | The platform admin lowers the subscribed count to 15 | The change is saved; no vehicle is deactivated or deleted, and no further vehicle can be activated until the active count is below 15 | REQ-FR-077, -080 |

---

### US-064 — Daily billable vehicle count

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M10 | P0 | REQ-FR-078; BR-015; Q-4.4 | J7 · Pending application flow · Pending design (Stage 9) | API | Daily snapshot job; `listBillableSnapshots` | System; PA (read) |

**Story.** As a platform admin, I want each tenant's billable vehicles counted once a day in a reproducible way, so that monthly bills can be explained and re-checked.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-077 | A day's daily snapshot (23:59 IST) | The billable count is computed, and computed again from the same inputs | The count is the distinct enabled billable vehicles at the snapshot, and both computations give the same number | REQ-FR-078 |
| AC-242 | A snapshot already taken for a date | The job runs again for that date | The stored snapshot is not changed. Stored snapshots cannot be edited or deleted | REQ-FR-078 |
| AC-243 | A day on which the snapshot job did not run | The job next starts | The missed date's snapshot is taken from the vehicle status history as at 23:59 IST that day | REQ-FR-078 |

---

### US-065 — Monthly billing statement

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M10 | P0 | REQ-FR-079; BR-015; Q-8.3 | J7 · Pending application flow · Pending design (Stage 9) | Web, API | Monthly statement job; `generateStatement`, `listStatements`, `getStatement` | PA |

**Story.** As a platform admin, I want a monthly statement per tenant with daily pro-rata charges and GST on top, so that I can bill tenants accurately for the vehicles they actually used.

**Pending Q-9.2.** The GST rate and the statement fields (GSTIN, SAC code) are awaited from client finance. Until the rate is set, statements are not generated.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-078 | A month of daily snapshots and a monthly unit price | The monthly statement is generated | Charge = Σ (daily count × monthly unit price ÷ days in month), with GST added on top at the rate confirmed by client finance (Q-9.2) | REQ-FR-079 |
| AC-244 | A completed month | The 1st of the next month reaches 02:00 IST, or the platform admin generates it on demand | A statement is produced showing a line per day (date, count, unit price, day charge), the subtotal rounded once to 2 decimals, the GST and the total | REQ-FR-079 |
| AC-245 | A statement regenerated for the same month with the same snapshots | It is generated | A new generation number is created with the same figures | REQ-FR-079 |
| AC-246 | No GST rate configured (Pending Q-9.2), or a month with no snapshots | A statement is generated | It is refused with 409 `GST_RATE_NOT_CONFIGURED`, or 409 `NO_SNAPSHOTS` | REQ-FR-079 |

---

### US-066 — No silent deletion of tenant data

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M10 | P0 | REQ-FR-080 | J7 · Pending application flow · Pending design (Stage 9) | API | `assignSubscription`; all jobs | System |

**Story.** As a tenant admin, I want my data kept whatever happens to my subscription, so that I never lose records without warning.

**Pending Q-7.1.** What a tenant can do in each subscription status (trial, active, past due, suspended, cancelled) is not decided. Until then, subscription status has no effect on access.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-079 | A tenant with data | Its subscription is changed in any way | No tenant data is deleted (behaviour per status per Q-7.1) | REQ-FR-080 |
| AC-247 | A tenant whose status is set to past due, suspended or cancelled | Its users sign in and work | Their access is unchanged (Pending Q-7.1), and no job deletes or deactivates the tenant's records | REQ-FR-080 |

---

### US-067 — Record support cases

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| M10 | P0 | REQ-FR-081; Q-29.4 | J7 · Pending application flow · Pending design (Stage 9) | Web, API | `createSupportCase`, `listSupportCases`, `getSupportCase`, `closeSupportCase` | PA; TA — **Pending Q-7.2** |

**Story.** As a platform admin, I want to record and close support cases for each tenant, so that every support request is tracked to an outcome.

**Pending Q-7.2.** Who raises cases is not decided. The agreed part is that the platform admin records cases for a tenant. Whether a tenant admin can raise a case in the console waits for the answer.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-080 | A support case for a tenant | It is recorded | The case is saved against the tenant (raiser per Q-7.2) | REQ-FR-081 |
| AC-248 | A platform admin recording a case | The subject is outside 3–150 characters or the description outside 3–4,000 characters | It is rejected with 400 `VALIDATION_FAILED` | REQ-FR-081 |
| AC-249 | An open case | The platform admin closes it with an optional note (up to 1,000 characters) | Its status becomes closed with who closed it and when; closing it again gives 409 `INVALID_STATE_TRANSITION` | REQ-FR-081 |

---

## 14. E11 — Non-functional enabler stories

These stories carry the in-scope NFRs. QA verifies them with tests, scans, reviews or drills as each AC states.

### US-068 — Tenant isolation

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-001, -002 | All · n/a · n/a | API | Every tenant operation; telemetry processing | All roles |

**Story.** As a tenant admin, I want my tenant's data never readable or changeable by another tenant, so that I can trust the platform with my operations.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-082 | Users of tenant A and data of tenant B | The cross-tenant isolation tests run | No tenant-A user can read or change any tenant-B record | REQ-NFR-001 |
| AC-083 | A request or event carrying a tenant value different from the authenticated identity or device binding | It is processed | The sent value is ignored and the tenant comes from the identity or binding | REQ-NFR-002 |
| AC-250 | Every tenant operation in the automated test suite | A tenant-A token is used with a tenant-B record id | The response is 404, and every list returns no tenant-B rows. The suite runs in CI | REQ-NFR-001 |
| AC-251 | A tenant API request with a tenant id in its body or query | It is sent | It is rejected with 400 `VALIDATION_FAILED` | REQ-NFR-002 |

---

### US-069 — Encryption in transit and at rest

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-004, -005 | All · n/a · n/a | All | — | OPS, SEC (verify) |

**Story.** As a tenant admin, I want all traffic and stored data encrypted, so that intercepted or copied data cannot be read.

**Dependency.** Legacy device protocols depend on the Q-8.1 list (HLD R-1).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-085 | Client and vendor-API traffic | A connection is made | It uses TLS; a legacy device protocol without encryption uses a protocol-specific measure or private APN/VPN | REQ-NFR-004 |
| AC-086 | Stored data and backups | OPS/SEC review the environment | Evidence shows encryption at rest for both | REQ-NFR-005 |

---

### US-070 — Private files through signed, time-limited links

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-006 | J5, J8 · n/a · n/a | API | `createUploadUrl`, `getFileDownloadUrl`, `getReportExport` | DRV, ACC, FM |

**Story.** As a driver, I want my receipts stored privately and opened only through short-lived links, so that they cannot be found or shared by guessing a URL.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-087 | A stored file (for example expense evidence) | It is accessed | It is reachable only through a signed, time-limited URL; an expired URL or direct access is refused | REQ-NFR-006 |
| AC-252 | An upload or download link | It is issued | It is valid for 5 minutes; after that it is refused | REQ-NFR-006 |

---

### US-071 — Rate limiting

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-007 | All · n/a · n/a | API, Int | All operations; device gateway | All |

**Story.** As a platform admin, I want too many requests from one source slowed down, so that abuse or a faulty client cannot take the service down for others.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-088 | A client exceeding the request limit | It sends another request | It gets HTTP 429 | REQ-NFR-007 |
| AC-253 | Sign-in, MFA, password-reset and invitation-acceptance calls from one IP and account | A 6th call is made within one minute | It gets 429 `RATE_LIMITED` with a `Retry-After` header | REQ-NFR-007 |
| AC-254 | Any other API operation by one account | A 301st call is made within one minute | It gets 429 `RATE_LIMITED` with a `Retry-After` header | REQ-NFR-007 |

---

### US-072 — Mask sensitive identifiers

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-009; A-002 | J2 · n/a · Pending design (Stage 9) | Web, API | `getDriver`, `listDrivers` | All roles that read drivers |

**Story.** As a driver, I want my licence number hidden from people who do not need it, so that my personal identifiers are protected.

**Pending A-002.** The full list of identifiers to mask is awaited from the client. Until then, the agreed minimum is the driver licence number (LLD OI-08).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-090 | A user not authorised to see a sensitive identifier (at least the driver licence number, A-002) | They view the record | The identifier is masked | REQ-NFR-009 |
| AC-255 | A driver record | It is viewed by a tenant admin, dispatcher, accounts user, maintenance manager or support context, and then by a fleet manager | The others see only the last 4 characters (for example `••••••1234`); the fleet manager sees the full number. The licence number never appears in logs or audit records | REQ-NFR-009 |

---

### US-073 — Security testing before release

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-010 | — · n/a · n/a | All | — | SEC, OPS |

**Story.** As the client, I want the product scanned and penetration-tested before it goes live, so that known vulnerabilities are fixed before real data is at risk.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-091 | A release candidate for production | Before production release | A dependency scan and a penetration test have been run and their reports are on record | REQ-NFR-010 |

---

### US-074 — Audit trail

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-011; REQ-FR-004, -045, -060 | All · n/a · n/a | API | Audited actions in LLD §2.5 | System |

**Story.** As a fleet manager, I want security-relevant and financial actions recorded permanently, so that every sensitive change can be traced and cannot be hidden.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-092 | Support access, alert acknowledgement, expense approval or reversal | It happens | An audit event records the actor and time | REQ-NFR-011 |
| AC-256 | Any audited action (LLD §2.5: sign-in success and failure, MFA, password reset, session revocation, support grants and access, user invite, access change and deactivation, device bind, unbind and retire, alert acknowledge and resolve, expense approve, reject and reverse, trip cancel, subscription assignment, vehicle block, unblock and status changes) | It happens | An audit event records the actor, context, tenant, entity, before and after values (sensitive fields masked), request id, IP address and time | REQ-NFR-011 |
| AC-257 | An existing audit event | Any user or service tries to change or delete it | It cannot be changed or deleted | REQ-NFR-011 |

---

### US-075 — Telemetry scale

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-016; Q-5.3 | J3 · n/a · n/a | Int, API | Device gateway, vendor ingestion, stream processor | QA, OPS (verify) |

**Story.** As a platform admin, I want the platform to keep up with 10,000 vehicles reporting every 30 seconds, so that growth does not delay or lose positions.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-093 | 10,000 vehicles reporting every 30 s, with a burst of 1,000 events/s | The load test runs | The system sustains the load and accepts the events | REQ-NFR-016 |

---

### US-076 — Backups and restore drills

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-019; Q-16 | — · n/a · n/a | All | — | OPS |

**Story.** As a tenant admin, I want the data backed up and restores rehearsed, so that a failure does not lose my records.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-094 | The production environment | Backups and drills are checked | Daily backups with 7-day point-in-time restore exist, and a restore drill is run quarterly in UAT with RPO/RTO recorded | REQ-NFR-019 |

---

### US-077 — Time zone and units

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-020, -021 | All · n/a · Pending design (Stage 9) | Web, Drv, API | All | All roles |

**Story.** As any user, I want times shown in IST and values in INR, km, km/h and litres, so that figures match how we work in India.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-095 | Any timestamp | It is stored and displayed | It is stored in UTC and displayed in IST | REQ-NFR-020 |
| AC-096 | Money, distance, speed and volume | They are shown | They are in INR, km, km/h and litres | REQ-NFR-021 |
| AC-258 | An event at 20:00 UTC on 31 January | It is shown in the console | It is shown as 01:30 on 1 February (IST), and daily rules (licence expiry, service due date, billing day) use the IST date | REQ-NFR-020 |

---

### US-078 — Telemetry retention

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-022; Q-3.1; Q-16 | J3 · n/a · n/a | API | Daily archive job | System; OPS |

**Story.** As the client, I want telemetry kept online for 30 days and archived to 180 days, then removed, so that storage stays under control within the agreed retention.

**Provisional.** The figures wait for the client's legal review (Q-3.1, REQ-NFR-023).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-097 | Telemetry of different ages | Retention runs | Telemetry up to 30 days is in hot storage, days 31–180 in archive, and none is kept beyond 180 days (pending client legal review) | REQ-NFR-022 |
| AC-259 | A day's telemetry older than 30 days | The archive job runs | It is written to the private archive, the archived row count is checked against the source, and only then is it removed from online storage. Archived telemetry is not searchable online | REQ-NFR-022 |

---

### US-079 — Data residency in India

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-025; Q-5.4 | All · n/a · n/a | All | — | OPS, SEC (verify) |

**Story.** As the client, I want all customer and telemetry data stored and processed in India, so that we meet our residency commitment.

**Dependency.** The residency check of the email provider depends on Q-14.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-098 | All customer and telemetry data, backups and logs | Their location is checked | They are stored and processed in India | REQ-NFR-025 |

---

### US-080 — English UI, supported browsers and accessibility

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-026, -027, -028; Q-3.2; Q-3.3 | All · n/a · Pending design (Stage 9) | Web, Drv | All screens | All roles |

**Story.** As any user, including those using assistive technology, I want the console and driver workflow in English, working on current browsers and phones, and accessible, so that everyone on the team can use it.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-099 | The console and the driver workflow | They are used | The UI is in English | REQ-NFR-026 |
| AC-100 | The latest two versions of Chrome, Edge, Safari, Firefox, and Android and iOS mobile browsers | The console and driver workflow are tested on each | They work on all of them | REQ-NFR-027 |
| AC-101 | The console and the driver workflow | They are audited | They conform to WCAG 2.1 level AA | REQ-NFR-028 |

The list view of the live map (AC-175) is the accessible alternative to the map.

---

### US-081 — Separate environments

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-029 | — · n/a · n/a | All | — | OPS |

**Story.** As the client, I want separate development, UAT and production environments, so that testing never touches live data.

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-102 | The project | Environments are checked | Separate dev, UAT and production environments exist, each with its own database | REQ-NFR-029 |

---

### US-082 — Monitoring

| Module | Priority | REQ / BR | Journey · FLOW · SCR | Platform | Operations | Roles |
|---|---|---|---|---|---|---|
| NFR | P0 | REQ-NFR-030 | — · n/a · n/a | All | — | OPS |

**Story.** As a platform admin, I want ingestion, data freshness, errors, notifications, database load and cost monitored, so that problems are seen before tenants report them.

The pilot targets REQ-NFR-012 to -015 and -018 are measured with these metrics but are not acceptance criteria (Q-3.4).

| AC | Given | When | Then | REQ |
|---|---|---|---|---|
| AC-103 | The production environment | Monitoring is checked | Ingestion lag, queue depth, data freshness, API errors, notification failures, database saturation and cloud cost are monitored | REQ-NFR-030 |

---

## 15. Coverage

### 15.1 Functional requirements → stories

| REQ | Story | REQ | Story | REQ | Story |
|---|---|---|---|---|---|
| REQ-FR-001 | US-003, US-001 | REQ-FR-029 | US-028 | REQ-FR-057 | US-048 |
| REQ-FR-002 | US-003 | REQ-FR-030 | US-029 | REQ-FR-058 | US-048 |
| REQ-FR-003 | US-004 | REQ-FR-031 | US-030 | REQ-FR-059 | US-049 |
| REQ-FR-004 | US-005 | REQ-FR-032 | US-031 | REQ-FR-060 | US-050 |
| REQ-FR-005 | US-006 | REQ-FR-033 | US-031 | REQ-FR-061 | US-051 |
| REQ-FR-006 | US-007 | REQ-FR-034 | US-032 | REQ-FR-062 | US-052 |
| REQ-FR-007 | US-008 | REQ-FR-035 | US-033 | REQ-FR-063 | US-053 |
| REQ-FR-008 | US-009 | REQ-FR-036 | US-033 | REQ-FR-064 | US-054 |
| REQ-FR-009 | US-010 | REQ-FR-037 | US-034 | REQ-FR-065 | US-055 |
| REQ-FR-010 | US-011 | REQ-FR-038 | US-034 | REQ-FR-066 | US-056 |
| REQ-FR-011 | US-013 | REQ-FR-039 | — not in baseline (Q-6.4) | REQ-FR-067 | US-056 |
| REQ-FR-012 | US-014 | REQ-FR-040 | US-035 | REQ-FR-068 | US-057, US-012 |
| REQ-FR-013 | US-015 | REQ-FR-041 | US-036 | REQ-FR-069 | US-058 |
| REQ-FR-014 | US-016 | REQ-FR-042 | US-037 | REQ-FR-070 | US-059 |
| REQ-FR-015 | US-017 | REQ-FR-043 | US-038, US-012 | REQ-FR-071 | US-058 |
| REQ-FR-016 | US-017 | REQ-FR-044 | US-039 | REQ-FR-072 | US-059 |
| REQ-FR-017 | US-018 | REQ-FR-045 | US-039 | REQ-FR-073 | US-060 |
| REQ-FR-018 | US-018 | REQ-FR-046 | US-040 | REQ-FR-074 | — not in baseline (Q-6.2) |
| REQ-FR-019 | US-019 | REQ-FR-047 | US-040, US-041 | REQ-FR-075 | US-061, US-013 |
| REQ-FR-020 | US-019 | REQ-FR-048 | US-040, US-041 | REQ-FR-076 | US-062 |
| REQ-FR-021 | US-020 | REQ-FR-049 | US-041 | REQ-FR-077 | US-063 |
| REQ-FR-022 | US-021 | REQ-FR-050 | US-042 | REQ-FR-078 | US-064 |
| REQ-FR-023 | US-022 | REQ-FR-051 | US-043 | REQ-FR-079 | US-065 |
| REQ-FR-024 | US-024 | REQ-FR-052 | US-044 | REQ-FR-080 | US-066 |
| REQ-FR-025 | US-025 | REQ-FR-053 | US-045 | REQ-FR-081 | US-067 |
| REQ-FR-026 | US-025 | REQ-FR-054 | US-045 | REQ-FR-082 | US-061 |
| REQ-FR-027 | US-026 | REQ-FR-055 | US-046 | REQ-FR-083 | US-001 |
| REQ-FR-028 | US-027 | REQ-FR-056 | US-047 | | |

### 15.2 Non-functional requirements → stories

| REQ | Story | REQ | Story |
|---|---|---|---|
| REQ-NFR-001, -002 | US-068 | REQ-NFR-016 | US-075 |
| REQ-NFR-003 | US-002 | REQ-NFR-017 | US-029, US-032 |
| REQ-NFR-004, -005 | US-069 | REQ-NFR-019 | US-076 |
| REQ-NFR-006 | US-070 | REQ-NFR-020, -021 | US-077 |
| REQ-NFR-007 | US-071 | REQ-NFR-022 | US-078 |
| REQ-NFR-008 | US-008 | REQ-NFR-025 | US-079 |
| REQ-NFR-009 | US-072 | REQ-NFR-026, -027, -028 | US-080 |
| REQ-NFR-010 | US-073 | REQ-NFR-029 | US-081 |
| REQ-NFR-011 | US-074 | REQ-NFR-030 | US-082 |
| REQ-NFR-031 | US-007 | | |

**No story (by design):**
- REQ-NFR-012, -013, -014, -015, -018: pilot targets, not acceptance criteria (Q-3.4). They are measured through US-082.
- REQ-NFR-023 (privacy obligations): waits for the client's legal review. A story is added when the obligations arrive.
- REQ-NFR-024 (regulatory validation, AIS-140): handled by the client's specialists, outside the software scope.
- REQ-FR-039 (route history) and REQ-FR-074 (profitability): not in the baseline. They enter only by client answer recorded through change control.

### 15.3 Totals

| Item | Count |
|---|---|
| User stories | 82 (US-001 – US-082): 67 functional, 15 non-functional |
| Acceptance criteria | 259: AC-001 – AC-104 reused unchanged from Scope v0.2; AC-105 – AC-259 (155) new, derived from LLD v0.2 |
| In-scope REQ-FR covered | 81 of 81 |
| In-scope REQ-NFR covered | 23 of 23 |

## 16. Open questions and pending items

No new query was raised for this document. Every gap below is already logged and owned.

| Ref | Item | Stories / ACs affected | Owner | Status |
|---|---|---|---|---|
| Q-6.1 | Is expense evidence mandatory (always / above a limit / optional)? | US-047; AC-056 | CLIENT via BA | Open |
| Q-6.3 | Alert rule types beyond geofence enter/exit, and their thresholds | US-036; AC-041, AC-182 | CLIENT via BA | Open |
| Q-7.1 | Tenant capabilities and data handling per subscription status | US-066; AC-079, AC-247 | CLIENT via BA | Open |
| Q-7.2 | Who raises support cases | US-067; AC-080 | CLIENT via BA | Open |
| Q-7.3 | Effect of blocking an unsafe vehicle on planning and dispatch | US-022, US-040; AC-024, AC-047 | CLIENT via BA | Open |
| Q-7.4 | Who starts and completes trips; who records stops | US-042, US-043; AC-050, AC-051, AC-196 | CLIENT via BA | Open |
| Q-8.1 | Named device protocols/models and vendor APIs, with documents and samples | US-024, US-029, US-069; AC-025, AC-031, AC-085 | CLIENT via BA | Awaiting new SRC item |
| Q-8.4 | Document types and reminder lead time | US-020, US-057; AC-022, AC-068, AC-228 | CLIENT via BA | Awaiting new SRC item |
| Q-9.2 | GST rate and statement fields (GSTIN, SAC code) | US-065; AC-078, AC-246 | CLIENT finance via BA | Awaiting input |
| Q-14 | Map tile and email providers (accounts, sender domain) | US-010, US-033, US-038, US-057, US-079 | CLIENT via BA | Awaiting names |
| A-002 | Full list of sensitive identifiers to mask | US-072; AC-090, AC-255 | CLIENT via BA | Not yet accepted |
| Q-12 | Alert recipients (Q-11.1) and the Q-29 / Q-30 / Q-31 answers to be recorded in Register v0.5 | US-038, US-040, US-043, US-047, US-054, US-057, US-059 | RA | Pending register update |
| OI-01 | `FLOW-###` and `SCR-###` links to be added once the application flow and screens are approved | All stories | SA / UX, then BA | Next version |

When an answer arrives, the affected ACs are updated in a new version of this document (Rule 03). An answer that adds scope goes through change control.

## 17. Hand-off notes

- **QA (Stage 8).** Every `AC-###` is written to be one or more test cases. The error codes are from LLD §9. Worked examples (AC-219, AC-225, AC-233, AC-258) give exact expected values. ACs tagged Pending Q-n should be tested for the agreed part only.
- **UX (Stage 9).** Screens should cover each story's platform (Web console or Drv driver workflow), the role restrictions in the Roles column, and the empty, loading, error and unsaved-change behaviour in US-007 and US-011. User messages in LLD §9 may be reworded.
- **PM (Stage 11).** Stories are sized for task breakdown at module level. Dependencies are the pending client items in §16, the Q-8.1 adapters in particular.

## 18. Sign-off

Approval is recorded in the portal, not in this file.

| Role | Name | Decision | Date | APPROVALS_LOG ref |
|---|---|---|---|---|
| BA (review & AC verification) | | | | |

## 19. Revision history

| Version | Date | Author | Change | Reason |
|---|---|---|---|---|
| v0.1 | 2026-12-12 | BA | First draft: 82 stories; AC-001–AC-104 reused from Scope v0.2; AC-105 onward added from LLD v0.2 | Stage 7 |
