# Test Cases — Transport Telematics & Fleet Management (Stage 10 — Update & Freeze)

| Field | Value |
|---|---|
| Project | Transport Telematics & Fleet Management (T7) |
| Version | v1.0 (freeze candidate) |
| Status | Approved — v2, 2026-12-12 (onboarding app) |
| Author (role) | QA |
| Reviewers (roles) | QA Lead (technical test review, `test-case-review`); BA (acceptance and freeze) |
| Approval ref | — (recorded by the portal) |
| Frozen | — (set when QA Lead + BA approve in the portal) |
| Supersedes | Test Cases v0.1 (Stage 8) — marked Superseded only when this version is approved |
| Change reason | Stage 10 mode **Update + Freeze**: align the Stage 8 cases with the approved UI Design (Stage 9); add SCR-### links; add new UI cases; freeze candidate |
| Baselines used (approved in the portal) | Requirement Register v0.4; Understanding Document v0.2; HLD v0.2; Scope Document v0.2; Proposal v0.1; LLD v0.2; User Stories & AC v0.1; Test Cases v0.1 (Stage 8); UI Design v0.1 (`design-specification.md`, Figma file with 57 screen frames) |

> Owner: QA · Skills: `ui-test-case-preparation`, `test-case-review` · Stage 10 (G4 baseline once frozen) · Execution results go in `docs/roles/qa/test-cases/execution/`.

## How to read this document

- **Source of expected results.** Every expected result comes from an approved `AC-###` (User Stories v0.1), the LLD v0.2 error catalogue (§9), roles matrix (§7) and operation catalogue (§6), or an answered query (Q-34). Nothing else is assumed.
- **FLOW.** `application-flow.md` still does not exist (LLD OI-01). Each case cites its journey (J1–J8, Understanding v0.2 §3.1) and reads *FLOW: Pending application flow*. FLOW IDs are added by a later clarification version once SA + BA publish the flow.
- **Screens (Stage 10).** Every Web case now ends its `REQ / AC / FLOW` row with the `SCR-###` frames of UI Design v0.1. API cases read *SCR: n/a (API)*. §3.1 maps each of the 57 screens to its cases. Open items are read with the Requirement Register meaning of each Q-id (Q-39): Q-6.3 alert rule types (SCR-012, SCR-013), Q-6.4 route history (SCR-011), Q-8.4 document types and reminder lead time (SCR-024, SCR-027, SCR-028), Q-11.2 utilisation KPI (SCR-010); screen areas labelled TBC are not asserted. Expected results come from AC, LLD and the screen list only; Figma copy, colours and pixel layout are not asserted (QA decision, 2026-12-12), and the palette and "T7 Fleet" name are provisional.
- **Stage 10 change.** Each case has a `Stage 10 change` row: *Trace only* (SCR link added, steps and expected results unchanged), *Unchanged* (API) or *New (UI)*. No case was withdrawn and no ID was renumbered.
- **Viewports.** Driver screens run at 390 × 844 (design spec). Console screens run at 1280 px desktop width and above; 1280 px is the minimum console width without horizontal scrolling (Q-39, answered 2026-12-12). Tablet widths are not in scope for the console.
- **Operations.** `operationId`s are from LLD v0.2 §6. `openapi.yaml` is not generated yet. Error codes and HTTP statuses are from LLD §9.
- **Platform.** There is no native app (HLD ADR-009). The driver workflow is responsive mobile web, so driver cases are **Web** cases run at a mobile viewport. Integration and stream-processor behaviour is checked through the API and ingestion endpoints, so it is **API**.
- **Priority (proposed, S-08).** No project priority criteria exist, so all priorities are proposed: **P1** = authentication, isolation, permissions, money, state rules and data integrity; **P2** = validation, boundaries and secondary flows; **P3** = UI states, display and low-risk checks.
- **Automation.** *Playwright* / *API* mean the case is an automation candidate. No skeleton has been written (deferred by QA decision; `apps/` does not exist yet and QA has no write access there, S-14). *Manual* cases are evidence reviews or audits.
- **Time-dependent cases (Q-34, answered).** Timers and scheduled jobs are tested in dev/UAT through test-only hooks: shortened durations set by config and an authorised job trigger, both disabled in production. The production value of each duration is confirmed by a configuration review step. The hooks are not yet described in LLD v0.2; they are a test-environment dependency on SA and OPS (see §6).
- **Blocked cases.** A case marked **Blocked** in Preconditions waits for the open item named. Its defined steps are written in full; only the undefined result reads `Pending Q-n`.
- **Synthetic data only.** All names, emails (`@example.test`), registration numbers, licence numbers and amounts are synthetic.

## 1. Scope of testing

| In scope (increments / REQ) | Out of scope | Environments | Devices / browsers |
|---|---|---|---|
| Single release (MVP, P0): Core and modules M01–M10. REQ-FR-001 to REQ-FR-083 except REQ-FR-039 and REQ-FR-074 (81 FRs). REQ-NFR-001 to -011, -016, -017, -019 to -022, -025 to -031 (23 NFRs). AC-001 to AC-259 (User Stories v0.1). | M11–M15 (P1/P2); route history REQ-FR-039 (Q-6.4) and trip profitability REQ-FR-074 (Q-6.2), not in baseline; pilot targets REQ-NFR-012 to -015 and -018 (not acceptance criteria, Q-3.4); privacy obligations REQ-NFR-023 (awaits client legal review); regulatory validation REQ-NFR-024 (client specialists); native app and offline-first driver use; SMS / WhatsApp / push; multilingual UI; annual billing; payment gateway; data migration; online query of archived telemetry; SAST / DAST / VAPT execution (SEC). | **UAT**: functional, integration, load (AC-093) and restore-drill evidence (HLD §7); **dev**: early smoke on merged builds only. Production: evidence review only (AC-086, AC-094, AC-098, AC-103), no test data. Test-only time hooks per Q-34 in dev/UAT. | Latest two versions of Chrome, Edge, Safari and Firefox (console); Android and iOS mobile browsers, latest two (driver workflow) — REQ-NFR-027. Each browser is an execution instance of AC-100, not a separate case. Device protocols and vendor APIs per Q-8.1 (awaited). |

## 2. Test cases

<!-- US-001 -->
### TC-001: Sign-in with valid email and password gives access

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-083 / AC-011 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-001 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Active tenant membership with role FM (single context, no MFA required); web console reachable in the test environment |
| Test data (synthetic) | fm.alpha1@example.test / synthetic password `Trk-Valid-Pass-01` |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open the console sign-in page | Sign-in form with email and password fields is shown |
| 2 | Enter the synthetic email and correct password and submit | `login` returns a login ticket and one context; context is chosen automatically |
| 3 | Observe the landing page | User lands in the console signed in as FM; `getMe` shows role `fleet_manager` and the tenant context |

### TC-002: Sign-in with wrong password is refused with INVALID_CREDENTIALS

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-083 / AC-011, AC-105 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Active account fm.alpha1@example.test exists |
| Test data (synthetic) | fm.alpha1@example.test / wrong password `Wrong-Pass-000` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | POST `login` with the email and the wrong password | HTTP 401 `INVALID_CREDENTIALS`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Check that no login ticket or session cookie is returned | Response has no ticket and sets no refresh cookie |

### TC-003: Sign-in with an unknown email gives the same INVALID_CREDENTIALS response

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-083 / AC-105 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | No account exists for the email used |
| Test data (synthetic) | nobody.zz@example.test / `Any-Pass-12345` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | POST `login` with the unknown email | HTTP 401 `INVALID_CREDENTIALS`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Compare status, code and message with the wrong-password response of the previous case | Status, code and message are identical, so the response does not reveal whether the account exists |

### TC-004: Account locks after 10 failed sign-ins within 15 minutes

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-083 / AC-106 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Active account with no recent failures; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | lock.alpha1@example.test; wrong password `Wrong-Pass-000`; correct password `Trk-Valid-Pass-02` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Submit 9 wrong-password sign-ins within the lockout window | Each returns HTTP 401 `INVALID_CREDENTIALS`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Sign in with the correct password (attempt 10 is not yet a failure) | Sign-in succeeds; account is not locked after 9 failures |
| 3 | Sign out, then submit 10 wrong-password sign-ins within the window | Each returns 401 `INVALID_CREDENTIALS` |
| 4 | Sign in with the correct password | HTTP 401 `ACCOUNT_LOCKED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 5 | Wait until the lockout duration has elapsed (test-hook duration) and sign in with the correct password | Sign-in succeeds |
| 6 | Review the configured lockout values in the environment configuration | Production values are 10 failures / 15 min window / 15 min lock |

### TC-005: Multiple contexts: user chooses a context and gets a session for that context only

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-001, REQ-FR-083 / AC-107 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-001, SCR-002 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | One account with active memberships in Tenant-A (role DSP) and Tenant-B (role ACC) |
| Test data (synthetic) | multi.ctx@example.test / `Trk-Valid-Pass-03` |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in with correct credentials | A context chooser lists Tenant-A (dispatcher) and Tenant-B (accounts) |
| 2 | Choose Tenant-A | `selectContext` returns `next = done` and a session |
| 3 | Call `getMe` and open the trip list | Context is Tenant-A, role `dispatcher`; only Tenant-A data is shown |
| 4 | Request a Tenant-B record id with this session | HTTP 404 `NOT_FOUND` |

### TC-006: Single context is selected automatically at sign-in

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-001, REQ-FR-083 / AC-107 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Account with exactly one active membership (Tenant-A, role MM) |
| Test data (synthetic) | mm.alpha1@example.test / `Trk-Valid-Pass-04` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | POST `login` with correct credentials | Exactly one context is returned |
| 2 | Continue the sign-in | No context choice is asked; a session for Tenant-A as maintenance manager is issued |

### TC-007: Password reset request always returns 202 for existing and unknown emails

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-083 / AC-108 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Account fm.alpha1@example.test exists; email capture available in the test environment (email provider dependency Q-14) |
| Test data (synthetic) | fm.alpha1@example.test; nobody.zz@example.test |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | POST `requestPasswordReset` for the existing email | HTTP 202; a reset email is captured for that address |
| 2 | POST `requestPasswordReset` for the unknown email | HTTP 202 with the same body; no email is sent |

### TC-008: Reset link works once and expires after 30 minutes

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-083 / AC-108 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Reset emails captured from the previous case; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | Two reset tokens for fm.alpha1@example.test; new password `Trk-New-Pass-0001` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Confirm the first reset token with a valid new password | Accepted; the password is changed |
| 2 | Confirm the same token again | HTTP 400 `RESET_TOKEN_INVALID`; error envelope holds `status`, `error`, `message` and `requestId` |
| 3 | Request a second token, wait past its validity (30 min in prod; test-hook duration) and confirm it | HTTP 400 `RESET_TOKEN_INVALID`; error envelope holds `status`, `error`, `message` and `requestId` |

### TC-009: Reset rejects a password shorter than 12 characters or on the common-password list

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-083, REQ-FR-016 / AC-109 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Valid unused reset token for fm.alpha1@example.test |
| Test data (synthetic) | Passwords: 11 chars `Abcdefgh1!x`; common-list entry `password1234`; 12 chars `Trk-12-chars`; 128 chars synthetic; 129 chars synthetic |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Confirm reset with the 11-character password | HTTP 400 `WEAK_PASSWORD`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Confirm reset with a password on the common-password list | HTTP 400 `WEAK_PASSWORD`; error envelope holds `status`, `error`, `message` and `requestId` |
| 3 | Confirm reset with the 129-character password | Rejected with HTTP 400 (outside 12–128) |
| 4 | Confirm reset with the 12-character password | Accepted |

### TC-010: Successful password reset revokes every existing session

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-083, REQ-FR-016 / AC-109 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | fm.alpha1@example.test signed in on two sessions (S1, S2); valid reset token |
| Test data (synthetic) | New password `Trk-New-Pass-0002` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Confirm the password reset with a valid password | Accepted |
| 2 | Call `getMe` with S1 and S2 access tokens | HTTP 401 `SESSION_REVOKED`; error envelope holds `status`, `error`, `message` and `requestId` for both |
| 3 | Sign in with the new password | Sign-in succeeds |

<!-- US-002 -->
### TC-011: Tenant admin sign-in requires the MFA step after password

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-003 / AC-084 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-001, SCR-003 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Tenant admin with TOTP already enrolled |
| Test data (synthetic) | ta.alpha1@example.test; TOTP seed from the synthetic enrolment |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in with email and password | No session yet; `selectContext` returns `next = mfa` |
| 2 | Enter a valid current TOTP code | `verifyMfa` issues the session; console opens as tenant admin |

### TC-012: Platform admin sign-in requires the MFA step after password

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-003 / AC-084 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-001, SCR-003 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Platform admin with TOTP enrolled |
| Test data (synthetic) | pa.root1@example.test; synthetic TOTP seed |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in with email and password | `next = mfa`; no session issued |
| 2 | Enter a valid TOTP | Session issued in the platform context |

### TC-013: Login ticket is single use and expires

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-003, REQ-FR-083 / AC-084 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Tenant admin at the MFA step; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | Login ticket from `login` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Complete `verifyMfa` with the ticket | Session issued |
| 2 | Use the same ticket again | HTTP 401 `LOGIN_TICKET_INVALID`; error envelope holds `status`, `error`, `message` and `requestId` |
| 3 | Start a new sign-in and wait past the ticket lifetime (5 min in prod; test-hook value), then verify | HTTP 401 `LOGIN_TICKET_INVALID` |

### TC-014: First admin sign-in forces TOTP enrolment and shows 10 recovery codes once

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-003 / AC-110 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-004 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Newly invited tenant admin who has accepted the invitation and never enrolled MFA |
| Test data (synthetic) | ta.new1@example.test |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in with email and password | `next = mfa_enrolment`; an enrolment screen with the TOTP secret / QR is shown; no session yet |
| 2 | Confirm with a valid TOTP code from the synthetic authenticator | Session issued; exactly 10 recovery codes are shown |
| 3 | Sign out and sign in again | The MFA step (not enrolment) is asked; recovery codes are not shown again |

### TC-015: Wrong code at MFA enrolment confirmation issues no session

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-003 / AC-110, AC-111 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | New tenant admin at enrolment |
| Test data (synthetic) | Code `000000` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `confirmMfaEnrolment` with a wrong code | HTTP 401 `MFA_INVALID`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Check for session or recovery codes | None returned |

### TC-016: Wrong TOTP code is refused with MFA_INVALID and no session

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-003 / AC-111 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Tenant admin with TOTP enrolled, at the MFA step |
| Test data (synthetic) | TOTP `000000` (not current); code from 3 steps earlier |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | POST `verifyMfa` with `000000` | HTTP 401 `MFA_INVALID`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | POST `verifyMfa` with a code 3 steps (90 s) old | HTTP 401 `MFA_INVALID` (outside ±1 step) |
| 3 | Check for a session cookie | No session is issued |

### TC-017: Recovery code works once and is refused on reuse

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-003 / AC-111 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Tenant admin with 10 recovery codes from enrolment |
| Test data (synthetic) | Recovery code #1 of the synthetic set |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | At the MFA step, submit recovery code #1 | Session issued |
| 2 | Sign out, sign in again and submit recovery code #1 | HTTP 401 `MFA_INVALID`; error envelope holds `status`, `error`, `message` and `requestId` |

### TC-018: Non-admin roles are not asked for MFA

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-003 / AC-112 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Active members with roles FM, DSP, ACC, MM, DRV and an installer account |
| Test data (synthetic) | One synthetic account per role |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as each of FM, DSP, ACC, MM, DRV and INS | For each, `selectContext` returns `next = done` and a session; no MFA step |

<!-- US-003 -->
### TC-019: Unauthenticated request to a tenant operation is refused with 401

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-001 / AC-001 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Tenant-A vehicle V-A1 exists |
| Test data (synthetic) | No token; expired token; malformed token |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | GET `getVehicle` for V-A1 with no token | HTTP 401 `UNAUTHENTICATED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | PATCH `updateVehicle` for V-A1 with a malformed token | HTTP 401; vehicle unchanged (re-read as FM shows the same `version`) |

### TC-020: Non-member of the tenant is refused and nothing changes

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-001 / AC-001 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM of Tenant-B signed in; Tenant-A vehicle V-A1 |
| Test data (synthetic) | fm.beta1@example.test |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic fleet manager (FM) of Tenant-B and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | PATCH `updateVehicle` for V-A1 | HTTP 404 `NOT_FOUND` |
| 3 | Re-read V-A1 as Tenant-A FM | No field or `version` changed |

### TC-021: Expired access token is refused and the web app refreshes silently

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-001, REQ-FR-016 / AC-001 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-041 |
| Type | Error path |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | FM signed in in the console; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Call `getMe` with an access token past its lifetime (15 min in prod; test-hook value) | HTTP 401 `TOKEN_EXPIRED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | In the console, open a list after the access token expired | The app refreshes the session silently and the list loads without a sign-in prompt |

### TC-022: Roles matrix: every role succeeds only on operations granted by BR-001 / LLD §7

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002 / AC-002 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | One synthetic account per role (PA, INS, TA, FM, DSP, ACC, MM, DRV, SUP) with all-depot scope; seed data for every entity |
| Test data (synthetic) | Matrix of 114 HTTP operations × 9 roles from LLD §7 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | For each role, call every operation in LLD §6 with valid input | Operations marked Y (or own for own records) succeed |
| 2 | For each role, call every operation marked – in LLD §7 | Each is refused with 403 `FORBIDDEN` (or 404 for an out-of-scope id) and no data changes |
| 3 | Record the full matrix result | Result matrix matches LLD §7 cell for cell; Q-7.2 / Q-7.4 cells are reported separately |

### TC-023: Non-admin roles cannot create, update or delete depots

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002, REQ-FR-014 / AC-002 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM, DSP, ACC, MM signed in |
| Test data (synthetic) | Depot `Test Yard` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Call `createDepot`, `updateDepot`, `deleteDepot` as each role | Each HTTP 403 `FORBIDDEN` |
| 2 | Call `listDepots` as each role | HTTP 200 |

### TC-024: Read-only roles cannot change documents

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002, REQ-FR-021 / AC-002 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DSP, MM, ACC signed in |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `createDocument` as each | HTTP 403 `FORBIDDEN` |
| 2 | `listDocuments` as each | HTTP 200 |

### TC-025: Non-FM roles cannot block or unblock vehicles

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002, REQ-FR-023 / AC-002 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DSP, ACC, MM signed in |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `blockVehicle` as each role | HTTP 403 `FORBIDDEN` |

### TC-026: Fleet manager can read but not change geofences and rules

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002, REQ-FR-040 / AC-002 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM signed in |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `listGeofences`, `listAlertRules` | HTTP 200 |
| 2 | `createGeofence`, `createAlertRule` | HTTP 403 `FORBIDDEN` |

### TC-027: Accounts can read trips but cannot plan, dispatch or complete them

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002 / AC-002 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | ACC with all depots |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `listTrips`, `getTrip` | HTTP 200 |
| 2 | `createTrip`, `dispatchTrip`, `completeTrip` | HTTP 403 `FORBIDDEN` each |

### TC-028: Maintenance manager cannot read expenses or trips

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002 / AC-002 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | MM signed in |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `listExpenses`, `listTrips` | HTTP 403 `FORBIDDEN` each |

### TC-029: Driver cannot list depots, vehicles or drivers

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002 / AC-002 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DRV signed in |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `listDepots`, `listVehicles`, `listDrivers` | HTTP 403 `FORBIDDEN` each |

### TC-030: Installer cannot call tenant operations; platform admin cannot read tenant data without a grant

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002, REQ-FR-004 / AC-002 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | INS and PA signed in |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As INS, `listVehicles` | HTTP 403 |
| 2 | As PA (platform context), `listVehicles` | HTTP 403 |

### TC-031: Out-of-depot record returns 404 like a non-existent record

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-001 / AC-113 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DSP scoped to Depot-North only; Tenant-A has vehicle, trip, alert in Depot-South |
| Test data (synthetic) | dsp.north1@example.test |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic dispatcher (DSP) scoped to Depot-North and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | GET the Depot-South vehicle, trip and alert by id | Each returns HTTP 404 `NOT_FOUND` |
| 3 | GET a random non-existent id | Same HTTP 404 `NOT_FOUND` body shape as above |

### TC-032: Out-of-depot expense, service and document cannot be changed

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-001 / AC-113 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | ACC and MM scoped to Depot-North; Depot-South has a submitted expense, a service schedule and a vehicle document |
| Test data (synthetic) | acc.north1, mm.north1 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As ACC, approve the Depot-South expense | HTTP 404 `NOT_FOUND`; expense remains submitted |
| 2 | As MM, update the Depot-South service schedule | HTTP 404 `NOT_FOUND`; schedule unchanged |
| 3 | As ACC, request the Depot-South document via `listDocuments` | Document is not listed |

### TC-033: Removing a depot from a user's scope makes its records 404 on the next request

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-001, REQ-FR-013 / AC-114, AC-113 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DSP with North and South; Depot-South trip T-S |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As DSP, `getTrip` T-S | HTTP 200 |
| 2 | TA removes Depot-South from the DSP | Saved |
| 3 | As DSP with the same token, `getTrip` T-S | HTTP 404 `NOT_FOUND` |

### TC-034: Role or depot-scope change applies on the user's next request without re-sign-in

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-001, REQ-FR-013 / AC-114 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DSP signed in, scoped to Depot-North; TA signed in |
| Test data (synthetic) | dsp.north1@example.test |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As DSP, list vehicles | Only Depot-North vehicles are returned |
| 2 | As TA, `updateUserAccess` to add Depot-South to the DSP | Saved |
| 3 | As DSP, with the same access token, list vehicles | Depot-North and Depot-South vehicles are returned |
| 4 | As TA, change the DSP role to ACC | Saved |
| 5 | As the same session, call `createGeofence` | HTTP 403 `FORBIDDEN` |

<!-- US-004 -->
### TC-035: Driver lists only their own trips and expenses

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-003 / AC-003 / Journey J4, J5 · FLOW: Pending application flow (OI-01) · SCR-071, SCR-074 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | DRV-1 has 2 trips and 1 expense; DRV-2 has 3 trips and 2 expenses in the same tenant; mobile viewport |
| Test data (synthetic) | drv.one@example.test |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic driver (DRV) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | Open the driver trip list | Exactly the 2 trips of DRV-1 are shown |
| 3 | Open the driver expense list | Exactly the 1 expense of DRV-1 is shown |

### TC-036: Driver sees expenses on their own trips submitted by accounts

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-003 / AC-003 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | ACC submitted a fuel entry on DRV-1's trip T-9 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As DRV-1, `listExpenses` | The ACC-submitted entry on T-9 is listed |
| 2 | `getExpense` for it | HTTP 200 |

### TC-037: Driver requesting another driver's trip, expense or evidence by id gets 404

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-003 / AC-115 / Journey J4, J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DRV-2 trip T-2, expense E-2 with evidence file F-2 |
| Test data (synthetic) | drv.one@example.test |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic driver (DRV) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | GET `getTrip` T-2 | HTTP 404 `NOT_FOUND`; error envelope holds `status`, `error`, `message` and `requestId` |
| 3 | GET `getExpense` E-2 | HTTP 404 `NOT_FOUND` |
| 4 | GET `getFileDownloadUrl` F-2 | HTTP 404 `NOT_FOUND` |
| 5 | GET `listTripStops` for T-2 | HTTP 404 `NOT_FOUND` |

<!-- US-005 -->
### TC-038: Support grant allows read access only during the grant and audits every access

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-004 / AC-004 / Journey Support · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | PA signed in with MFA; Tenant-A has data; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | Reason `Investigating tenant ticket SYN-001` ; grant length = test-hook duration |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic platform admin (PA) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | `createSupportGrant` for Tenant-A with a valid reason | Grant created; a support token (`ctx=support`) is returned |
| 3 | GET `listVehicles` with the support token | HTTP 200 with Tenant-A vehicles |
| 4 | Wait past the grant end and GET `listVehicles` again | HTTP 403 `SUPPORT_GRANT_EXPIRED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 5 | Read the audit trail for Tenant-A | `support_grant.create` and one `support.access` event per request, each with actor and time |

### TC-039: Support grant reason length and maximum duration are validated

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-004 / AC-116 / Journey Support · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | PA signed in |
| Test data (synthetic) | Reasons of 9, 10, 500 and 501 characters; durations 8 h and 8 h + 1 min |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create a grant with a 9-character reason | HTTP 400 `VALIDATION_FAILED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Create a grant with a 501-character reason | HTTP 400 `VALIDATION_FAILED` |
| 3 | Create a grant ending 8 h 1 min after start | HTTP 400 `VALIDATION_FAILED` |
| 4 | Create grants with a 10-character and a 500-character reason, each 8 h long | Both are created |

### TC-040: Any write in the support context is refused with SUPPORT_GRANT_READ_ONLY

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-004 / AC-117 / Journey Support · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Active support grant for Tenant-A |
| Test data (synthetic) | Support token |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | POST `createDepot` with the support token | HTTP 403 `SUPPORT_GRANT_READ_ONLY`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | PATCH `updateVehicle` and POST `approveExpense` with the support token | Each HTTP 403 `SUPPORT_GRANT_READ_ONLY` |
| 3 | Re-read the records as a tenant user | Nothing changed |

### TC-041: Ending a support grant early refuses later requests and audits start and end

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-004, REQ-NFR-011 / AC-118 / Journey Support · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Active support grant for Tenant-A |
| Test data (synthetic) | Support token |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `endSupportGrant` as PA | Grant ended |
| 2 | GET `listVehicles` with the support token | HTTP 403 `SUPPORT_GRANT_EXPIRED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 3 | Read the audit trail | `support_grant.create` and `support_grant.end` events with actor and time |

<!-- US-006 -->
### TC-042: Create and update stamp the acting user and timestamp

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-005 / AC-005 / Journey All · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM-1 and FM-2 of Tenant-A signed in |
| Test data (synthetic) | Depot-North; synthetic vehicle `TN01AA0001` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As FM-1, create the vehicle | Response holds `createdBy` = FM-1 and `createdAt` close to server time (UTC) |
| 2 | As FM-2, update the vehicle capacity | `updatedBy` = FM-2 and `updatedAt` later than `createdAt`; `createdBy` unchanged |

### TC-043: Client-sent created/updated-by and timestamp values are ignored

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-005 / AC-119 / Journey All · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM-1 signed in |
| Test data (synthetic) | Body includes `createdBy`=<other user id>, `createdAt`=`2020-01-01T00:00:00Z` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create a driver with the extra stamping fields in the body | Saved (or 400 if the field is non-whitelisted); stored `createdBy` = FM-1 and `createdAt` ≈ now |
| 2 | Update the driver with `updatedBy`/`updatedAt` in the body | Stored `updatedBy` = FM-1 and `updatedAt` ≈ now; sent values not stored |

<!-- US-007 -->
### TC-044: List search, filter, sort and paging return matching records in order

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-006 / AC-006 / Journey All · FLOW: Pending application flow (OI-01) · SCR-014, SCR-023 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Tenant-A FM; 60 synthetic vehicles across 2 depots |
| Test data (synthetic) | Registration numbers `TN01AA0001`…`TN01AA0060` |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open the vehicle list | First page shows 25 rows and the total 60 |
| 2 | Search `AA005` | Only vehicles whose registration contains `AA005` are listed |
| 3 | Filter by Depot-North | Only Depot-North vehicles are listed |
| 4 | Sort by registration descending | Rows appear in descending registration order |
| 5 | Go to page 2 | The next 25 matching rows in the same order are shown |

### TC-045: Sorting on a field not allowed for the list is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-006, REQ-FR-007 / AC-006 / Journey All · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P3 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM signed in |
| Test data (synthetic) | `sort=internalNotes:asc` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | GET `listVehicles` with a non-allow-listed sort field | HTTP 400 `VALIDATION_FAILED`; error envelope holds `status`, `error`, `message` and `requestId` with the `sort` field listed |

### TC-046: List shows distinct empty, loading and error states

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-031 / AC-104 / Journey All · FLOW: Pending application flow (OI-01) · SCR-040 |
| Type | Positive |
| Priority | P3 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | FM of an empty tenant; network throttling and API fault injection available in the test browser |
| Test data (synthetic) | Tenant-Empty |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. Extended per list screen by TC-337. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open the vehicle list with throttled network | A loading state is shown while the request is pending |
| 2 | Let the request complete with no vehicles | An empty state (not an error) is shown |
| 3 | Force the list request to fail (HTTP 500) | An error state, distinct from empty, is shown |

### TC-047: Driver workflow lists show empty, loading and error states on a phone

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-031 / AC-104 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-040, SCR-071, SCR-074 |
| Type | Positive |
| Priority | P3 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | DRV with no trips; mobile viewport; fault injection |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open trips with throttled network | Loading state |
| 2 | With no trips | Empty state |
| 3 | Force HTTP 500 | Error state |

### TC-048: Default page size is 25 with the total count

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-006 / AC-120 / Journey All · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | 60 vehicles |
| Test data (synthetic) | No `pageSize` parameter |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | GET `listVehicles` without `pageSize` | `items` has 25 entries; `page`=1, `pageSize`=25, `total`=60 |

### TC-049: Page size boundaries 0, 1, 100 and 101

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-006 / AC-120 / Journey All · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | 120 vehicles |
| Test data (synthetic) | `pageSize` 0, 1, 100, 101; `page` 0 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | GET with `pageSize=0` | HTTP 400 `VALIDATION_FAILED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | GET with `pageSize=101` | HTTP 400 `VALIDATION_FAILED` |
| 3 | GET with `page=0` | HTTP 400 `VALIDATION_FAILED` |
| 4 | GET with `pageSize=1` and with `pageSize=100` | 1 and 100 items returned respectively, with `total`=120 |

### TC-050: Page beyond the last page returns no items with the total

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-006 / AC-120 / Journey All · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P3 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | 60 vehicles |
| Test data (synthetic) | `page=4`, `pageSize=25` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | GET page 4 | `items` empty; `total` = 60 |

<!-- US-008 -->
### TC-051: Invalid input returns 400 with field-level errors and request id

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-007 / AC-007 / Journey All · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM signed in |
| Test data (synthetic) | Driver with name `A` (1 char) and no licence number |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | POST `createDriver` with the invalid body | HTTP 400 `VALIDATION_FAILED` |
| 2 | Inspect the body | `errors[]` lists `name` and `licenceNo` each with a message; `requestId` present |

### TC-052: Error responses contain no secrets or stack traces

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-008 / AC-089 / Journey All · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Signed-in user; a forced server fault available in the test environment |
| Test data (synthetic) | Malformed JSON body; forced 500 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send a malformed JSON body | HTTP 400; body has no stack trace, SQL, file path or secret |
| 2 | Trigger a duplicate key (409) | Body has no SQL or constraint name |
| 3 | Trigger the forced server fault | HTTP 500; body has no stack trace or internal detail |

### TC-053: Request id in the body equals X-Request-Id; 500 is generic

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-007, REQ-NFR-008 / AC-121 / Journey All · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Forced server fault available |
| Test data (synthetic) | Any 400, 404 and forced 500 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Trigger a 400, a 404 and a 500 response | Each body `requestId` equals its `X-Request-Id` header |
| 2 | Read the 500 body | `error` = `INTERNAL_ERROR`, message "Something went wrong. Please try again.", no detail |

### TC-054: Web form highlights each field returned in errors[]

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-007 / AC-122 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR-001b, SCR-039 |
| Type | Negative |
| Priority | P3 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | FM on the register-driver form |
| Test data (synthetic) | Name `A`; licence number `12` |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Submit the form with invalid name and licence number | Server returns 400 with two field errors |
| 2 | Observe the form | Both fields are highlighted, each with its message; other fields are not highlighted |

<!-- US-009 -->
### TC-055: Stale version save is rejected with 409 and the stored record is unchanged

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-008 / AC-008 / Journey All · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM-1 and FM-2 both read vehicle V-A1 at `version`=1 |
| Test data (synthetic) | Capacity 10 (FM-1) and 12 (FM-2) |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | FM-1 updates capacity with `version`=1 | Saved; `version`=2 |
| 2 | FM-2 updates capacity with `version`=1 | HTTP 409 `VERSION_CONFLICT`; error envelope holds `status`, `error`, `message` and `requestId` |
| 3 | Read V-A1 | Capacity is FM-1's value; `version`=2 |

### TC-056: Duplicate-key input is rejected with 409 and nothing is created

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-008 / AC-008 / Journey All · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Depot `North Yard` exists in Tenant-A |
| Test data (synthetic) | Depot name `North Yard` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | TA creates another depot named `North Yard` | HTTP 409 `DUPLICATE_DEPOT`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | List depots | Only one `North Yard` exists |

### TC-057: Web app shows the version-conflict message on 409 VERSION_CONFLICT

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-008 / AC-123 / Journey All · FLOW: Pending application flow (OI-01) · SCR-039 |
| Type | Negative |
| Priority | P3 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Two browser sessions as FM on the same vehicle edit form |
| Test data (synthetic) | Capacity changes |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Save a change in session 1 | Saved |
| 2 | Save a different change in session 2 | Message "This record was changed by someone else. Reload to see the latest version." is shown |

<!-- US-010 -->
### TC-058: Unavailable integration: data shown as unavailable, never fabricated

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-009 / AC-009 / Journey J3, J5, J6 · FLOW: Pending application flow (OI-01) · SCR-039, SCR-011 |
| Type | Error path |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Manual |
| Preconditions | Ability to block each integration in the test environment (map tiles, email, file storage, vendor API) |
| Test data (synthetic) | Tenant-A with live vehicles |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Block each integration in turn and use the feature that needs it | System retries or shows the data as unavailable for each |
| 2 | Inspect displayed values while blocked | No position, file or value is shown that did not come from the source |

### TC-059: Map tiles unavailable: "Map unavailable" shown and list view still works

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-009 / AC-124 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR-011b |
| Type | Error path |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | DSP signed in; map tile requests blocked in the browser; map provider per Q-14 configured in the test environment |
| Test data (synthetic) | Tenant-A with 5 live vehicles |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open the live map | Map panel shows "Map unavailable" |
| 2 | Switch to the list view | The 5 vehicles are listed with their last reported positions and times |
| 3 | Compare positions with the stored live state | No position is interpolated or estimated |

### TC-060: Email provider failure: 5 retries, then failed, in-app notification still delivered

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-009 / AC-125 / Journey J3, J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Error path |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Email provider endpoint forced to fail in the test environment; worker logs/metrics readable |
| Test data (synthetic) | Alert raised for a DSP recipient |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Raise an alert that notifies a dispatcher | In-app notification is created for the DSP |
| 2 | Observe the email job | It is attempted 5 more times with increasing delay |
| 3 | After the last retry, read the notification | `emailStatus` = `failed`; the notification-failure metric increased; in-app notification still visible |

### TC-061: File storage unavailable: 503 DEPENDENCY_UNAVAILABLE and retry offered

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-009 / AC-126 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR-039, SCR-021, SCR-075 |
| Type | Error path |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Object storage blocked in the test environment; DRV on the expense form |
| Test data (synthetic) | Synthetic receipt `receipt.jpg` 200 KB |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Request an upload link via `createUploadUrl` | HTTP 503 `DEPENDENCY_UNAVAILABLE`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Observe the web form | A retry option is shown |
| 3 | Restore storage and retry | Upload link is issued |

### TC-062: GPS vendor API down: vehicles go offline and stale with no synthetic positions

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-009 / AC-127 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Error path |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.1** (Named device protocols / vendor APIs with documents, samples and test devices (CLIENT via BA)). Vehicle V-VND reported via a vendor adapter; vendor stub can be stopped; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | Vendor stub (adapter per Q-8.1) |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Stop the vendor stub | No new events arrive |
| 2 | Wait past the offline threshold (test-hook value) and read `listLiveVehicles` | V-VND is `offline`, stale, at its last known position |
| 3 | Read position history for the period | No new position rows were created |

<!-- US-011 -->
### TC-063: Leaving a form with unsaved changes shows a warning

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-010 / AC-010 / Journey All · FLOW: Pending application flow (OI-01) · SCR-038 |
| Type | Positive |
| Priority | P3 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | FM on the edit-vehicle form |
| Test data (synthetic) | Capacity changed from 10 to 11 |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Change the capacity and click another menu item | A warning about unsaved changes is shown |
| 2 | Choose to leave | Navigation happens and the change is discarded |

### TC-064: Unsaved-change warning on tab close, reload and in-app navigation; Stay keeps values

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-010 / AC-128 / Journey All · FLOW: Pending application flow (OI-01) · SCR-038 |
| Type | Positive |
| Priority | P3 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | DSP on the plan-trip form with values entered |
| Test data (synthetic) | Origin `Chennai Depot`, destination `Madurai Hub` |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Reload the tab | Browser leave-page warning appears |
| 2 | Close the tab | Browser leave-page warning appears |
| 3 | Navigate within the app and choose Stay | Form still holds origin and destination |

### TC-065: Driver expense form warns before losing unsaved changes on a phone

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-010 / AC-128 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR-075, SCR-038 |
| Type | Positive |
| Priority | P3 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | DRV on the expense form, mobile viewport |
| Test data (synthetic) | Amount ₹ 185.00 entered |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Navigate back within the app | Warning shown |
| 2 | Choose Stay | Amount still entered |

<!-- US-012 -->
### TC-066: User sees only notifications addressed to them

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-043, REQ-FR-068 / AC-129 / Journey J3, J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DSP-1 has 3 notifications, MM-1 has 2 in Tenant-A |
| Test data (synthetic) | dsp.north1, mm.north1 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `listNotifications` as DSP-1 | Exactly the 3 DSP-1 notifications |
| 2 | `listNotifications` as MM-1 | Exactly the 2 MM-1 notifications |

### TC-067: Recipient marks a notification read; another user gets 404

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-043 / AC-130 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Unread notification N-1 for DSP-1 |
| Test data (synthetic) | dsp.north1, dsp.north2 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As DSP-2, `markNotificationRead` N-1 | HTTP 404 `NOT_FOUND`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | As DSP-1, `markNotificationRead` N-1 | Success; N-1 shows as read |
| 3 | As DSP-1, list notifications | N-1 is read |

### TC-068: New notification appears without page reload

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-043 / AC-131 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR-032 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | DSP signed in with the console open; ability to raise an alert for a vehicle in scope |
| Test data (synthetic) | Geofence enter alert |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Raise an alert for a vehicle in the DSP's depot | The notification appears in the console notification list without reload (WebSocket `notification.created`) |

<!-- US-013 -->
### TC-069: Platform admin onboards a tenant; its users are created within it only

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-011 / AC-012 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-050, SCR-051 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | PA signed in with MFA; email capture available |
| Test data (synthetic) | Tenant `Gamma Freight Test`; first admin ta.gamma1@example.test; plan Basic, 20 vehicles |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic platform admin (PA) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | Onboard the tenant with name, subscription and first admin | Tenant appears in `listTenants` |
| 3 | First admin accepts the invitation, signs in and invites a user | The invited user belongs to `Gamma Freight Test` only and is not visible in any other tenant |

### TC-070: Onboarded tenant's admin cannot see other tenants

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-011, REQ-NFR-001 / AC-012 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | New tenant Gamma onboarded; Tenant-A exists |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As Gamma TA, `listMembers` and `listDepots` | Only Gamma data |
| 2 | As Gamma TA, `getMember` of a Tenant-A membership | HTTP 404 |

### TC-071: Tenant onboarding creates tenant, subscription, invited first admin and invitation email together

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-011, REQ-FR-075 / AC-132 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | PA signed in |
| Test data (synthetic) | Tenant `Delta Movers Test`; plan Professional, 30 vehicles; admin `Asha Test`, ta.delta1@example.test |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | POST `createTenant` | HTTP 201 |
| 2 | `getTenant` and `getTenantSubscription` | Tenant exists with subscription Professional / 30 |
| 3 | As the new tenant's admin context, check the membership (via invitation) | First admin exists with status invited, role tenant_admin, all depots; one invitation email captured |

### TC-072: Tenant onboarding is atomic: a failing part creates nothing

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-011, REQ-FR-075 / AC-132 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Error path |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | PA signed in |
| Test data (synthetic) | Tenant `Epsilon Test`; subscription with negative vehicle count -1 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | POST `createTenant` with an invalid subscription part | HTTP 400 `VALIDATION_FAILED` |
| 2 | `listTenants` searching `Epsilon Test` | No tenant exists |
| 3 | Check for an invitation email to the first admin | None sent |

### TC-073: Duplicate tenant name and name length 1/2/120/121 are validated

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-011 / AC-133 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Tenant `Gamma Freight Test` exists |
| Test data (synthetic) | Names: same as existing; 1 char; 2 chars; 120 chars; 121 chars |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create with the existing name | HTTP 409 `DUPLICATE_TENANT`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Create with 1 and 121 characters | HTTP 400 `VALIDATION_FAILED` for each |
| 3 | Create with 2 and 120 characters (unique) | Both created |

### TC-074: Tenant roles cannot call tenant-onboarding operations

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002, REQ-FR-011 / AC-134 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | TA, FM, DSP, ACC, MM, DRV accounts |
| Test data (synthetic) | Valid createTenant body |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Call `createTenant`, `listTenants`, `getTenant` as each tenant role | Each returns HTTP 403 `FORBIDDEN`; no tenant created |

<!-- US-014 -->
### TC-075: Tenant admin invites a user; user is created with status invited

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-012 / AC-013 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-033, SCR-034 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | TA of Tenant-A signed in |
| Test data (synthetic) | Name `Ravi Test`, ravi.test@example.test, role DSP, Depot-North |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic tenant admin (TA) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | Invite the user | Saved; the member list shows `Ravi Test` with status invited |
| 3 | Check captured email | One invitation email to ravi.test@example.test |

### TC-076: Invite rejects name outside 2–120 characters and an email already in the tenant

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-012 / AC-013 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | fm.alpha1@example.test is already a member of Tenant-A |
| Test data (synthetic) | Names 1/2/120/121 chars; email fm.alpha1@example.test |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Invite with a 1- and a 121-character name | HTTP 400 `VALIDATION_FAILED` each |
| 2 | Invite with an email already used in the tenant | HTTP 409 `DUPLICATE_EMAIL`; error envelope holds `status`, `error`, `message` and `requestId` |
| 3 | Invite with 2- and 120-character names and new emails | Both invited |

### TC-077: Accepting an invitation within 72 h activates the membership

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-012 / AC-135 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-006 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Fresh invitation for ravi.test@example.test |
| Test data (synthetic) | Password `Trk-Valid-Pass-05` |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open the invitation link | Set-password form is shown |
| 2 | Set a valid password | Membership becomes active |
| 3 | Sign in | Sign-in succeeds as dispatcher in Tenant-A |

### TC-078: Expired, used or revoked invitation gives INVITATION_INVALID

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-012 / AC-135 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Three invitations: one used, one past its validity, one revoked; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | Synthetic invitation tokens |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `acceptInvitation` with the used token | HTTP 400 `INVITATION_INVALID`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | `acceptInvitation` with the expired token (72 h in prod; test-hook duration) | HTTP 400 `INVITATION_INVALID` |
| 3 | `acceptInvitation` with the revoked token | HTTP 400 `INVITATION_INVALID` |

### TC-079: Invitation to an existing account activates the new membership with the existing password

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-012 / AC-136 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | fm.beta1@example.test is a member of Tenant-B; TA of Tenant-A invites the same email as ACC |
| Test data (synthetic) | Existing password `Trk-Valid-Pass-06` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Accept the invitation | Membership in Tenant-A becomes active without a new password |
| 2 | Sign in with the existing password | Context chooser offers Tenant-B (FM) and Tenant-A (ACC) |

### TC-080: Driver invitation without a valid driver link is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-012, REQ-FR-003 / AC-137 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Drivers: D-inactive (inactive), D-linked (already linked to a user), D-free (active, unlinked) |
| Test data (synthetic) | Invite role DRV |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Invite a driver user with no driver chosen | HTTP 400 `VALIDATION_FAILED` |
| 2 | Invite with D-inactive | HTTP 409 `DRIVER_LINK_INVALID`; error envelope holds `status`, `error`, `message` and `requestId` |
| 3 | Invite with D-linked | HTTP 409 `DRIVER_LINK_INVALID` |
| 4 | Invite with D-free | Invited; D-free is linked to the new membership |

<!-- US-015 -->
### TC-081: Tenant admin assigns a role and depot scope to a user

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-013 / AC-014 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | TA with all depots; active user U-1 (DSP, Depot-North) |
| Test data (synthetic) | Change to MM, Depot-North + Depot-South |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `updateUserAccess` U-1 | Saved |
| 2 | `getMember` U-1 | Role maintenance_manager; depots North and South |

### TC-082: Assigning a depot outside the assigner's scope gives SCOPE_EXCEEDS_ASSIGNER

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-013 / AC-014, AC-138 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | TA-2 scoped to Depot-North only; user U-2 |
| Test data (synthetic) | Requested scope: Depot-South; then all depots |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As TA-2, assign Depot-South to U-2 | HTTP 403 `SCOPE_EXCEEDS_ASSIGNER`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | As TA-2, assign all depots to U-2 | HTTP 403 `SCOPE_EXCEEDS_ASSIGNER` |
| 3 | As TA-2, assign Depot-North | Saved |

### TC-083: Scope with no depot selected and not all-depots is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-013 / AC-139 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | TA signed in; user U-1 |
| Test data (synthetic) | `allDepots=false`, `depotIds=[]` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `updateUserAccess` with an empty depot list | HTTP 400 `VALIDATION_FAILED`; error envelope holds `status`, `error`, `message` and `requestId` |

### TC-084: Changing the role of the last active tenant admin is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-013, REQ-FR-015 / AC-140 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Tenant-C has exactly one active TA (TA-C) |
| Test data (synthetic) | Role change to FM |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As TA-C, change own role to FM | HTTP 409 `LAST_TENANT_ADMIN`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | `getMember` TA-C | Still tenant_admin |

<!-- US-016 -->
### TC-085: Tenant admin creates, renames and deactivates a depot

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-014 / AC-015 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-035 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | TA signed in |
| Test data (synthetic) | Depot `East Yard` renamed `East Yard 2` |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create depot `East Yard` | Listed as active |
| 2 | Rename to `East Yard 2` | New name shown |
| 3 | Remove the depot (no linked history) | Depot removed from the list |

### TC-086: Depot with linked history is deactivated, not deleted, and can be reactivated

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-014, BR-003 / AC-015 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Depot-Old has a completed trip and only inactive vehicles |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `deleteDepot` Depot-Old | Success; depot status inactive (still returned by `listDepots` with inactive filter) |
| 2 | Open the completed trip | Depot name still shown on the trip |
| 3 | `updateDepot` to reactivate | Depot active again |

### TC-087: Duplicate depot name and name length are validated

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-014 / AC-141 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Depot `North Yard` exists |
| Test data (synthetic) | Names: `north yard`, 1, 2, 120, 121 chars |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create `North Yard` again | HTTP 409 `DUPLICATE_DEPOT`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Create with 1 and 121 characters | HTTP 400 `VALIDATION_FAILED` |
| 3 | Create with 2 and 120 characters | Created |

### TC-088: Depot with active vehicles cannot be removed or deactivated

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-014 / AC-142 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Depot-North has 3 active vehicles |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `deleteDepot` Depot-North | HTTP 409 `DEPOT_IN_USE`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | `updateDepot` to inactive | HTTP 409 `DEPOT_IN_USE` |
| 3 | `listDepots` | Depot-North still active |

<!-- US-017 -->
### TC-089: Deactivated user is disabled and cannot sign in

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-015 / AC-016 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-033, SCR-041 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Active user ravi.test@example.test |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | As TA, deactivate the user | Status shows disabled |
| 2 | Sign in as the user | No Tenant-A context is offered and no session for Tenant-A can be issued |

### TC-090: Request with a revoked (logged-out) session is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-016 / AC-017 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | User signed in; access token A and refresh cookie R |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `logout` | Success |
| 2 | Call `getMe` with A | HTTP 401 `SESSION_REVOKED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 3 | `refreshSession` with R | HTTP 401 `SESSION_REVOKED` |

### TC-091: Deactivation revokes every session, open WebSocket and pending invitation, and is audited

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-015, REQ-FR-016, REQ-NFR-011 / AC-143 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DSP signed in on two sessions with a WebSocket open; a pending invitation for the same membership exists |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | TA deactivates the DSP | Saved |
| 2 | Call `getMe` with each session | HTTP 401 `SESSION_REVOKED` for both |
| 3 | Send a message on the open WebSocket | Refused with `SESSION_REVOKED`; no further pushes |
| 4 | `acceptInvitation` with the pending token | HTTP 400 `INVITATION_INVALID` |
| 5 | Read the audit trail | `membership.deactivate` and `session.revoke` events with actor and time |

### TC-092: Tenant admin cannot deactivate themselves

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-015 / AC-144 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | TA signed in (tenant has 2 TAs) |
| Test data (synthetic) | Own membership id |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `deactivateUser` on own membership | Refused (HTTP 4xx); membership still active |

### TC-093: Refresh-token reuse revokes the whole session family

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-016 / AC-145 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | User signed in; refresh token R1 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `refreshSession` with R1 | New access token and refresh token R2 |
| 2 | `refreshSession` with R1 again | HTTP 401 `SESSION_REVOKED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 3 | `refreshSession` with R2 | HTTP 401 `SESSION_REVOKED` (family revoked) |

### TC-094: Session idle 12 h or older than 7 days is refused

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-016 / AC-145 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Two sessions; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | Idle and absolute limits (12 h / 7 days in prod; test-hook values) |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Leave session S1 idle past the idle limit and refresh | HTTP 401 `SESSION_REVOKED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Keep session S2 active (refresh before idle) until past the absolute limit, then refresh | HTTP 401 `SESSION_REVOKED` |
| 3 | Review configured production values | Idle 12 h, absolute 7 days |

<!-- US-018 -->
### TC-095: Fleet manager registers a vehicle; registration stored in upper case

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-017 / AC-018 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR-025, SCR-023 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | FM with Depot-North in scope; tenant below vehicle limit |
| Test data (synthetic) | Reg `tn01ab1234`, type Truck, capacity 12, odometer 45000, Depot-North |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic fleet manager (FM) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | Register the vehicle | Saved |
| 3 | Open the vehicle | Registration shows `TN01AB1234`; type, capacity, odometer and depot as entered |

### TC-096: Vehicle without depot or with negative capacity/odometer is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-017 / AC-018 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM signed in |
| Test data (synthetic) | Capacity -1; odometer -1; depot missing; capacity 0 and odometer 0 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create with no depot | HTTP 400 `VALIDATION_FAILED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Create with capacity -1 | HTTP 400 `VALIDATION_FAILED` |
| 3 | Create with odometer -1 | HTTP 400 `VALIDATION_FAILED` |
| 4 | Create with capacity 0 and odometer 0 | Created |

### TC-097: Duplicate registration in any letter case is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-018 / AC-019 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vehicle `TN01AB1234` exists in Tenant-A |
| Test data (synthetic) | `Tn01aB1234` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create a vehicle with `Tn01aB1234` | HTTP 409 `DUPLICATE_REGISTRATION`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Create `TN01AB1234` in Tenant-B | Created (uniqueness is per tenant) |

### TC-098: Registration is trimmed, inner spaces collapsed and upper-cased before the duplicate check

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-017, REQ-FR-018 / AC-146 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vehicle `TN 01 AB 9999` does not exist |
| Test data (synthetic) | `  tn 01  ab   9999 `; 20-char and 21-char values |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create with `  tn 01  ab   9999 ` | Stored as `TN 01 AB 9999` |
| 2 | Create with `TN 01 AB 9999` | HTTP 409 `DUPLICATE_REGISTRATION` |
| 3 | Create with a 21-character registration | HTTP 400 `VALIDATION_FAILED` |
| 4 | Create with a 20-character registration | Created |

### TC-099: Vehicle in an inactive or out-of-scope depot is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-017 / AC-147 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM scoped to Depot-North; Depot-Closed inactive; Depot-South out of scope |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create in Depot-Closed | HTTP 409 `DEPOT_INACTIVE`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Create in Depot-South | HTTP 404 |

### TC-100: Dispatcher, accounts and maintenance manager cannot register or edit vehicles but can view them

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002 / AC-148 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DSP, ACC, MM scoped to Depot-North |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `createVehicle` and `updateVehicle` as each role | HTTP 403 `FORBIDDEN` each |
| 2 | `listVehicles` and `getVehicle` as each role | HTTP 200 with Depot-North vehicles only |

<!-- US-019 -->
### TC-101: Fleet manager registers a driver with name, licence number and expiry

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-019 / AC-020 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR-026, SCR-027 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | FM signed in |
| Test data (synthetic) | Name `Kumar Test`, licence `TN0120250000123`, expiry 2028-05-31 |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. The create/edit driver form is drawn inside SCR-026/SCR-027 (Q-39). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Register the driver | Saved and listed |
| 2 | Open the driver | Name, full licence number (FM view) and expiry shown |

### TC-102: Driver missing name, licence number or expiry is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-019 / AC-020 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM signed in |
| Test data (synthetic) | Bodies each missing one required field |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create without name / licence number / expiry | Each HTTP 400 `VALIDATION_FAILED` naming the missing field |

### TC-103: Driver with licence expiry in the past is flagged expired

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-020 / AC-021 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR-026, SCR-027 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Driver with expiry yesterday (IST date) |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | View the driver | Expired-licence flag shown |

### TC-104: Duplicate licence and name/licence length limits are validated

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-019 / AC-149 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Licence `TN0120250000123` exists |
| Test data (synthetic) | Names 1/2/120/121; licence 3/4/30/31 chars |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create with the existing licence | HTTP 409 `DUPLICATE_LICENCE`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Create with name 1 or 121 chars, licence 3 or 31 chars | HTTP 400 `VALIDATION_FAILED` each |
| 3 | Create with name 2 and 120, licence 4 and 30 chars | Created |

### TC-105: Licence expiring today (IST) is not flagged; expired flag does not block trip assignment

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-020 / AC-150 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Driver D-today expiry = today IST; driver D-exp expired yesterday, active |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `getDriver` D-today | Not flagged expired |
| 2 | As DSP, plan a trip with D-exp | Trip created (the flag is informational) |

<!-- US-020 -->
### TC-106: Fleet manager records a vehicle document and a driver document with expiry

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-021 / AC-022 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.4** (Document types and reminder lead time (CLIENT via BA)). FM signed in; document types list configured (client list pending Q-8.4) |
| Test data (synthetic) | Type = first entry of the configured list; expiry 2027-03-31 |
| Stage 10 change | Unchanged (API). Add-document form is inside SCR-024/SCR-027 (Q-39); UI run follows once Q-8.4 is answered. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create a document for vehicle V-A1 | Saved with type and expiry |
| 2 | Create a document for driver D-1 | Saved with type and expiry |
| 3 | Confirm the client's document-types list is configured | Pending Q-8.4 |

### TC-107: Document expiry date in the past is still recorded

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-021 / AC-022 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P3 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.4** (Document types and reminder lead time (CLIENT via BA)). FM signed in; configured types |
| Test data (synthetic) | Expiry yesterday |
| Stage 10 change | Unchanged (API). Add-document form is inside SCR-024/SCR-027 (Q-39); UI run follows once Q-8.4 is answered. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create the document | Saved; appears as expired in `listDocuments` |
| 2 | Client types list | Pending Q-8.4 |

### TC-108: Document with unknown type or no expiry is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-021 / AC-151 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM signed in |
| Test data (synthetic) | Type `NOT_A_TYPE`; missing expiry |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create with type `NOT_A_TYPE` | HTTP 400 `UNKNOWN_DOCUMENT_TYPE`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Create without expiry | HTTP 400 `VALIDATION_FAILED` |

### TC-109: Document must belong to exactly one owner

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-021 / AC-152 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vehicle V-A1 and driver D-1 |
| Test data (synthetic) | Body with both owners; body with none |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create with both vehicle and driver owner | HTTP 400 `VALIDATION_FAILED` |
| 2 | Create with no owner | HTTP 400 `VALIDATION_FAILED` |

<!-- US-021 -->
### TC-110: Fleet manager assigns a driver and a depot to a vehicle

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-022 / AC-023 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR-024 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Vehicle V-A1; active driver D-1; Depot-South in FM scope |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Edit V-A1 and set driver D-1 and Depot-South | Saved |
| 2 | Open V-A1 | Shows driver D-1 and Depot-South |

### TC-111: Assigning an inactive driver or inactive / out-of-scope depot is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-022 / AC-153 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Inactive driver D-x; inactive Depot-Closed; Depot-West out of scope |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Assign D-x | HTTP 409 `DRIVER_NOT_ACTIVE`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Assign Depot-Closed | HTTP 409 `DEPOT_INACTIVE` |
| 3 | Assign Depot-West | HTTP 404 |

### TC-112: Vehicle moved to another depot appears under it on the live map

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-022, REQ-FR-036 / AC-154 / Journey J2, J3 · FLOW: Pending application flow (OI-01) · SCR-024, SCR-011 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Bound vehicle V-A1 in Depot-North with live state; DSP with all depots |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | FM moves V-A1 to Depot-South | Saved |
| 2 | DSP filters the live map by Depot-South | V-A1 is listed |
| 3 | Filter by Depot-North | V-A1 is not listed |

<!-- US-022 -->
### TC-113: Fleet manager blocks then unblocks a vehicle

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-023 / AC-024 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR-024 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Active vehicle V-A1 not blocked |
| Test data (synthetic) | Reason `Brake failure reported` |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Block V-A1 with the reason | Vehicle shows blocked with the reason |
| 2 | Unblock V-A1 | Vehicle shows not blocked |

### TC-114: Effect of a blocked vehicle on trip planning and dispatch

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-023, REQ-FR-047 / AC-024, AC-047 / Journey J2, J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-7.3** (Effect of blocking an unsafe vehicle on planning and dispatch (CLIENT via BA)). Blocked vehicle V-B; active driver |
| Test data (synthetic) | Trip for V-B |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As DSP, plan a trip with V-B | Pending Q-7.3 |
| 2 | Dispatch a planned trip on V-B | Pending Q-7.3 |

### TC-115: Block without a reason or with reason outside 3–500 characters is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-023 / AC-155 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Active vehicle |
| Test data (synthetic) | Reasons: missing, 2, 3, 500, 501 chars |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Block with no reason | HTTP 400 `REASON_REQUIRED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Block with 2 or 501 characters | HTTP 400 `VALIDATION_FAILED` |
| 3 | Block with 3 characters; unblock; block with 500 characters | Both blocks accepted |

### TC-116: Blocking a blocked vehicle or unblocking an unblocked one gives INVALID_STATE_TRANSITION

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-023 / AC-156 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | V-1 blocked; V-2 not blocked |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Block V-1 | HTTP 409 `INVALID_STATE_TRANSITION`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Unblock V-2 | HTTP 409 `INVALID_STATE_TRANSITION` |

### TC-117: Block and unblock are audited and the period stored for downtime

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-023, REQ-NFR-011 / AC-157 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Active vehicle V-3 |
| Test data (synthetic) | Reason `Tyre damage` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Block then unblock V-3 | Both succeed |
| 2 | Read the audit trail | `vehicle.block` and `vehicle.unblock` events with actor and time |
| 3 | Export the downtime report covering the period | One blocked period from block time to unblock time with the reason |

<!-- US-023 -->
### TC-118: Vehicle, driver and document with no linked history are deleted

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-017, REQ-FR-019, REQ-FR-021; BR-003 / AC-158 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Unused vehicle, driver and document |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Delete each | Success |
| 2 | Get each by id | HTTP 404 `NOT_FOUND` |

### TC-119: Records with linked history become inactive and history stays visible

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-017, REQ-FR-019, REQ-FR-021; BR-003 / AC-159 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vehicle and driver used on a completed trip; document with expiry history |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Delete the vehicle and driver | Success; each now inactive |
| 2 | Open the completed trip and export the trip report | Vehicle and driver still shown on the trip and in the report |

### TC-120: Reactivating an inactive driver or vehicle allows new trips

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-047, REQ-FR-077 / AC-160 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Inactive driver D-x and vehicle V-x; tenant below its vehicle limit |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `activateDriver` D-x and `activateVehicle` V-x | Both active |
| 2 | Plan a trip with D-x and V-x | Created |

### TC-121: Vehicle reactivation at the subscription limit is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-077 / AC-160 / Journey J2, J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Tenant at its subscribed vehicle count; inactive vehicle V-x |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `activateVehicle` V-x | HTTP 409 `VEHICLE_LIMIT_REACHED`; error envelope holds `status`, `error`, `message` and `requestId` |

<!-- US-024 -->
### TC-122: Installer registers a device with a supported protocol; status pending

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-024 / AC-025 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR-057, SCR-056 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | INS signed in; `listProtocols` returns at least one key (client protocol list pending Q-8.1) |
| Test data (synthetic) | UID `SYN-IMEI-000000000001`; protocol = first key from `listProtocols` |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. The SCR-057 "Notes" field is a UX proposal not in the LLD and is not tested. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Register the device | Saved with status pending |
| 2 | Register the same UID again | HTTP 409 `DUPLICATE_DEVICE_UID` |

### TC-123: Protocol choice offers only supported protocols; unsupported protocol rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-024 / AC-161 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.1** (Named device protocols / vendor APIs with documents, samples and test devices (CLIENT via BA)). INS signed in |
| Test data (synthetic) | Protocol `fake-proto` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open the register-device form | Only keys from `listProtocols` are offered |
| 2 | POST `registerDevice` with `fake-proto` | HTTP 400 `UNSUPPORTED_PROTOCOL`; error envelope holds `status`, `error`, `message` and `requestId` |
| 3 | Confirm the named client protocols and vendor adapters are present in the list | Pending Q-8.1 |

### TC-124: Tenant roles cannot call device or binding operations

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002 / AC-162 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Each tenant role signed in |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Call `registerDevice`, `bindDevice`, `listDevices`, `listTenantVehiclesForBinding` as each tenant role | Each HTTP 403 `FORBIDDEN` |

<!-- US-025 -->
### TC-125: Installer binds a device to a tenant vehicle with installation time

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-025 / AC-026 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Pending device DV-1; active vehicle V-A1 with no binding |
| Test data (synthetic) | Installed at = now − 10 min |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `bindDevice` DV-1 → V-A1 | Active binding with that installation time |

### TC-126: Binding without installation time is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-025 / AC-026 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Pending device DV-2; vehicle V-A2 |
| Test data (synthetic) | No installedAt |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `bindDevice` without installation time | HTTP 400 `VALIDATION_FAILED` |

### TC-127: Second active binding for a device or a vehicle is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-026 / AC-027, AC-164 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DV-1 bound to V-A1; DV-3 unbound; V-A3 unbound |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Bind DV-1 to V-A3 | HTTP 409 `DEVICE_ALREADY_BOUND`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Bind DV-3 to V-A1 | HTTP 409 `VEHICLE_ALREADY_BOUND` |

### TC-128: Vehicles-for-binding list exposes only id, registration and depot name

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-025, REQ-NFR-001 / AC-163 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | INS signed in; Tenant-A vehicles with drivers and trips |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `listTenantVehiclesForBinding` for Tenant-A | Each item has only vehicle id, registration number and depot name; no driver, odometer or other fields |

### TC-129: Bind with future or overlapping installation time, inactive vehicle or retired device is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-025, REQ-FR-026 / AC-164 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DV-4 unbound at T0; inactive vehicle V-x; retired device DV-R |
| Test data (synthetic) | Installed at now+1 h; installed at T0 − 1 min |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Bind with installation time in the future | HTTP 400 `INVALID_INSTALLED_AT`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Bind DV-4 with installation time before its last unbinding | HTTP 400 `INVALID_INSTALLED_AT` |
| 3 | Bind to V-x | HTTP 409 `VEHICLE_NOT_ACTIVE` |
| 4 | Bind DV-R | HTTP 409 `DEVICE_RETIRED` |

### TC-130: First binding activates a pending device and is audited

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-025, BR-005, REQ-NFR-011 / AC-165 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Pending device DV-5 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Bind DV-5 | Device status becomes active |
| 2 | Read the audit trail | `device.bind` with actor and time |

<!-- US-026 -->
### TC-131: Installer sees whether a heartbeat has been received for a bound device

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-027 / AC-028 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR-058 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.1** (Named device protocols / vendor APIs with documents, samples and test devices (CLIENT via BA)). DV-1 bound; device simulator able to send a heartbeat (protocol per Q-8.1) |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. Still Blocked (Q-8.1). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open DV-1 before any heartbeat | Shows no heartbeat received |
| 2 | Send a heartbeat and refresh | Shows heartbeat received and its time |

### TC-132: Heartbeat before the installation time does not count as received since binding

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-027 / AC-166 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.1** (Named device protocols / vendor APIs with documents, samples and test devices (CLIENT via BA)). Device with last heartbeat at T−5 min, then bound at T; simulator per Q-8.1 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `getDevice` after binding | Last heartbeat time shown; "received since binding" is false |
| 2 | Send a heartbeat at T+1 min | "Received since binding" becomes true |

<!-- US-027 -->
### TC-133: Unbinding ends the binding so device and vehicle can be bound again

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-028 / AC-029 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DV-1 bound to V-A1 |
| Test data (synthetic) | Unbound at now |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `unbindDevice` | Binding ended |
| 2 | Bind DV-1 to V-A3 and another device to V-A1 | Both bindings created |

### TC-134: Unbound vehicle reappears for binding and old device data stops after unbind

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-028, REQ-FR-029 / AC-029 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.1** (Named device protocols / vendor APIs with documents, samples and test devices (CLIENT via BA)). DV-1 unbound from V-A1 at U; simulator per Q-8.1 |
| Test data (synthetic) | Event at U+1 min |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send event from DV-1 | Quarantined; V-A1 position unchanged |

### TC-135: Unbind time before installation or in the future is rejected; valid unbind audited

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-028, REQ-NFR-011 / AC-167 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DV-2 bound at T |
| Test data (synthetic) | Unbound at T−1 min; now+1 h; now |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Unbind at T−1 min | HTTP 400 `VALIDATION_FAILED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Unbind at now+1 h | HTTP 400 `VALIDATION_FAILED` |
| 3 | Unbind at now | Success; audit `device.unbind` with actor and time |

### TC-136: Retiring a bound device is rejected; unbound device retires and later data is quarantined

| Field | Value |
|---|---|
| REQ / AC / FLOW | BR-005, REQ-FR-029 / AC-168 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.1** (Named device protocols / vendor APIs with documents, samples and test devices (CLIENT via BA)). DV-1 bound; DV-6 active and unbound; simulator per Q-8.1 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `retireDevice` DV-1 | HTTP 409 `DEVICE_HAS_ACTIVE_BINDING`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | `retireDevice` DV-6 | Status retired |
| 3 | Send a position from DV-6 | Event appears only in quarantine; in no tenant data |

<!-- US-028 -->
### TC-137: Data from unregistered or unbound devices is quarantined

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-029 / AC-030 / Journey J2, J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.1** (Named device protocols / vendor APIs with documents, samples and test devices (CLIENT via BA)). Simulator per Q-8.1; unregistered UID; registered unbound DV-7 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send positions from the unregistered UID and from DV-7 | Both stored in quarantine |
| 2 | As FM/DSP of every tenant, list live vehicles | Neither position appears |

### TC-138: Event timed outside a valid binding is quarantined, platform-only and purged after 30 days

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-029 / AC-169 / Journey J2, J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.1** (Named device protocols / vendor APIs with documents, samples and test devices (CLIENT via BA)). DV-1 bound at T; simulator per Q-8.1; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | Event time T−1 h |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send an event with event time before the binding | Quarantined |
| 2 | Query quarantine as a tenant role | Not visible (403/404) |
| 3 | Trigger the retention job after the retention period (test-hook) | Quarantined rows older than 30 days are deleted, not archived |

<!-- US-029 -->
### TC-139: Positions from a direct device and a vendor API are accepted for the right vehicles

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-030 / AC-031 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.1** (Named device protocols / vendor APIs with documents, samples and test devices (CLIENT via BA)). Vehicle V-D bound to a direct device; vehicle V-V bound to a vendor device id; device / vendor simulator for the client-named protocols (Q-8.1) |
| Test data (synthetic) | Valid positions with current event times |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send one valid position from each source | Both accepted |
| 2 | `listLiveVehicles` as DSP | V-D and V-V each show their own new position and update time |

### TC-140: Vendor webhook with a bad signature is rejected and nothing is stored

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-030, REQ-NFR-002 / AC-170 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vendor key configured with a synthetic test secret in the test environment |
| Test data (synthetic) | Valid payload signed with a wrong secret |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | POST `ingestVendorEvents` with the wrong signature | Rejected (HTTP 4xx) |
| 2 | Check position history and live state for the vehicles in the payload | No event stored |

### TC-141: Vendor webhook timestamp more than 5 minutes from server time is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-030, REQ-NFR-002 / AC-170 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vendor key configured |
| Test data (synthetic) | Correctly signed payloads with timestamps now−5 min+5 s, now−5 min−5 s, now+5 min+5 s |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send with timestamp just within 5 minutes | Accepted |
| 2 | Send with timestamp 5 min 5 s in the past | Rejected; nothing stored |
| 3 | Send with timestamp 5 min 5 s in the future | Rejected; nothing stored |

### TC-142: Pipeline down: device not acknowledged, vendor gets 503, data accepted after recovery

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-017 / AC-171 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Error path |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.1** (Named device protocols / vendor APIs with documents, samples and test devices (CLIENT via BA)). Ability to stop the event pipeline (Kafka) in the test environment; device / vendor simulator for the client-named protocols (Q-8.1) |
| Test data (synthetic) | Buffered positions P1–P5 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Stop the pipeline and send P1–P5 from the device simulator | Simulator receives no acknowledgement and keeps its buffer |
| 2 | POST vendor events | HTTP 503 |
| 3 | Restore the pipeline and let the simulator resend | P1–P5 stored once each and acknowledged only after durable write |

<!-- US-030 -->
### TC-143: Events before and after a rebinding are attributed to the correct vehicle

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-031 / AC-032 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.1** (Named device protocols / vendor APIs with documents, samples and test devices (CLIENT via BA)). Device DV-1 bound to V-A (Tenant-A) until T, then to V-B (Tenant-B) from T; device / vendor simulator for the client-named protocols (Q-8.1) |
| Test data (synthetic) | Events at T−10 min and T+10 min |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send both events | Both accepted |
| 2 | Read history of V-A and V-B | T−10 min event under V-A in Tenant-A; T+10 min event under V-B in Tenant-B |
| 3 | As Tenant-A user, look for the T+10 min event | Not visible |

<!-- US-031 -->
### TC-144: Positions with latitude or longitude out of range are rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-032 / AC-033 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vendor key configured; bound vendor vehicle |
| Test data (synthetic) | lat 90, −90, 90.0001, −90.0001; lon 180, −180, 180.0001, −180.0001 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send positions at lat ±90 and lon ±180 | Accepted |
| 2 | Send lat 90.0001 / −90.0001 | Rejected; not stored |
| 3 | Send lon 180.0001 / −180.0001 | Rejected; not stored |

### TC-145: Duplicate event from the same device is stored once

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-033 / AC-034 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Bound vendor vehicle |
| Test data (synthetic) | Same event (device, event time, payload) sent twice |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send the event twice | Both calls accepted |
| 2 | Read history | Exactly one row for that event |

### TC-146: Rejected malformed position is counted in monitoring and never shown

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-032, REQ-NFR-030 / AC-172 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Access to the rejected-events metric in the test environment |
| Test data (synthetic) | Position with lat 95 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Read the rejected-events metric | Baseline value noted |
| 2 | Send the malformed position | Rejected |
| 3 | Read the metric again and the live map | Metric increased by 1; position not stored or shown |

<!-- US-032 -->
### TC-147: Late event is kept in history and does not move the current position

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-034, REQ-NFR-017 / AC-035 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Bound vendor vehicle with current position at t2 |
| Test data (synthetic) | Event at t1 = t2 − 10 min |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send the late event | Accepted |
| 2 | Read history | t1 event present |
| 3 | `listLiveVehicles` | Current position and state still those of t2 |

### TC-148: Late event neither raises nor clears a geofence alert

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-034, REQ-FR-042 / AC-173 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vehicle currently outside geofence G with an active enter rule; current event at t2 |
| Test data (synthetic) | Late event at t1 inside G |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send the late event inside G | Stored in history |
| 2 | `listAlerts` | No new alert |
| 3 | Read the vehicle's rule state | Still outside |

<!-- US-033 -->
### TC-149: Live map shows each in-scope vehicle with last update, speed (km/h) and ignition

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-035 / AC-036 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR-011 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | DSP scoped to Depot-North; 4 bound vehicles with live state (2 North, 2 South); map provider per Q-14 configured |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic dispatcher (DSP) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | Open the live map | Only the 2 Depot-North vehicles are shown |
| 3 | Open a vehicle's details | Last update time (IST), speed in km/h and ignition status shown |

### TC-150: Fleet manager can open the live map read-only

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-035, REQ-FR-002 / AC-036 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR-011 |
| Type | Permission |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | FM scoped to Depot-North |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open the live map | Depot-North vehicles shown |
| 2 | Look for geofence-edit or alert actions | Not offered |

### TC-151: Depot filter on the live map shows only that depot's vehicles

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-036 / AC-037 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR-011 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | DSP with all depots; vehicles in North and South |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Filter by Depot-South | Only Depot-South vehicles shown |
| 2 | Clear the filter | All vehicles in scope shown |

### TC-152: Newer position updates the map without reload; out-of-scope vehicles never pushed

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-035, REQ-NFR-001 / AC-174 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR-011 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | DSP scoped to Depot-North with the live map open; WebSocket traffic observable |
| Test data (synthetic) | New positions for a North and a South vehicle |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send a newer position for the North vehicle | Marker and details update without reload |
| 2 | Send a newer position for the South vehicle | No `vehicle.updated` message for it reaches the DSP's socket |

### TC-153: List view shows the required columns for the same vehicles

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-035, REQ-NFR-028 / AC-175 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR-011 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | DSP on the live map |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Switch to the list view | Same vehicles listed with registration, depot, state, speed, ignition, stale flag and last update time |

### TC-154: Accounts, maintenance manager, tenant admin and driver cannot open the live map

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002 / AC-176 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | ACC, MM, TA, DRV signed in |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | GET `listLiveVehicles` as each role | HTTP 403 `FORBIDDEN` each |
| 2 | Open a WebSocket subscription to tracking as each | Refused |

<!-- US-034 -->
### TC-155: Vehicle silent beyond the offline threshold shows offline and stale at last location

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-037 / AC-038 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Bound vehicle reporting; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | Offline threshold (120 s in prod; test-hook value) |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Stop reporting and read state just before the threshold | Not offline |
| 2 | Read state after the threshold (offline sweep run) | State `offline`, stale = true, at the last known position |
| 3 | Confirm the production threshold value in config | `OFFLINE_THRESHOLD_SECONDS` = 120 |

### TC-156: State derivation: moving above 5 km/h, idle with ignition on, otherwise stopped

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-038 / AC-039 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Bound vendor vehicle |
| Test data (synthetic) | Positions: speed 6 ign off; speed 5 ign on; speed 0 ign on; speed 5 ign off; speed 0 ign off |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send speed 6, ignition off | State `moving` |
| 2 | Send speed 5, ignition on | State `idle` |
| 3 | Send speed 0, ignition on | State `idle` |
| 4 | Send speed 5, ignition off | State `stopped` |
| 5 | Send speed 0, ignition off | State `stopped` |

### TC-157: New data from an offline vehicle clears offline and stale

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-037, REQ-FR-038 / AC-177 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vehicle shown offline and stale |
| Test data (synthetic) | Position speed 30 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send a new position | State becomes `moving`; stale cleared |

### TC-158: Missing speed, or low speed without ignition value, gives unknown

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-038 / AC-178 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Bound vendor vehicle |
| Test data (synthetic) | Position without speed; position speed 3 without ignition |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send position without speed | State `unknown` |
| 2 | Send speed 3 with no ignition | State `unknown` |

<!-- US-035 -->
### TC-159: Dispatcher creates a named polygon and a named circle geofence

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-040 / AC-040 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR-013 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | DSP signed in; map provider per Q-14 |
| Test data (synthetic) | Polygon `Chennai Port` (4 vertices); circle `Madurai Hub` radius 500 m |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Draw and save the polygon | Saved and listed |
| 2 | Create the circle | Saved and listed |

### TC-160: Polygon vertex count and self-intersection limits

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-040 / AC-040, AC-179 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DSP signed in |
| Test data (synthetic) | Polygons with 2, 3, 500, 501 distinct vertices; bow-tie polygon |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Save 2-vertex and 501-vertex polygons | HTTP 400 `INVALID_GEOMETRY`; error envelope holds `status`, `error`, `message` and `requestId` each |
| 2 | Save the self-intersecting polygon | HTTP 400 `INVALID_GEOMETRY` |
| 3 | Save 3-vertex and 500-vertex valid polygons | Both saved |

### TC-161: Circle radius limits 50 m – 100 km

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-040 / AC-179 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DSP signed in |
| Test data (synthetic) | Radii 49, 50, 100000, 100001 m |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Save radius 49 and 100001 | HTTP 400 `INVALID_GEOMETRY` each |
| 2 | Save radius 50 and 100000 | Both saved |

### TC-162: Geofence name length and duplicate name are validated

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-040 / AC-180 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Geofence `Chennai Port` exists |
| Test data (synthetic) | Same name; 1-char and 121-char names |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Save another `Chennai Port` | HTTP 409 `DUPLICATE_NAME`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Save names of 1 and 121 characters | HTTP 400 `VALIDATION_FAILED` |

### TC-163: Geofence in use by an active rule cannot be deleted; unused one is deactivated

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-040, BR-003 / AC-181 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | G-1 used by an active rule; G-2 unused |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Delete G-1 | HTTP 409 `GEOFENCE_IN_USE`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Delete G-2 | Success; G-2 inactive |

<!-- US-036 -->
### TC-164: Dispatcher creates geofence enter and exit rules with cooldown

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-041 / AC-041 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Geofence G-1 exists |
| Test data (synthetic) | Enter rule cooldown 300 s; exit rule cooldown 0 s |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create the enter rule | Saved |
| 2 | Create the exit rule | Saved |

### TC-165: Rule types beyond geofence enter/exit and their thresholds

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-041 / AC-041, AC-182 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-6.3** (Alert rule types beyond geofence enter/exit and their thresholds (CLIENT via BA)). DSP signed in |
| Test data (synthetic) | Further rule types per client answer |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create a rule of each additional MVP type with its threshold | Pending Q-6.3 |

### TC-166: Rule with disabled type, missing geofence, cooldown out of range or duplicate name is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-041 / AC-182 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Rule `Port entry` exists |
| Test data (synthetic) | Type `speeding`; no geofence; cooldown −1, 0, 86400, 86401 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create a `speeding` rule (not enabled) | HTTP 400 `UNSUPPORTED_RULE_TYPE`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Create an enter rule without geofence | HTTP 400 `GEOFENCE_REQUIRED` |
| 3 | Cooldown −1 and 86401 | HTTP 400 `VALIDATION_FAILED` |
| 4 | Name `Port entry` again | HTTP 409 `DUPLICATE_NAME` |
| 5 | Cooldown 0 and 86400 with new names | Both saved |

### TC-167: Deactivated rule raises no new alerts

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-041 / AC-183 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Active enter rule on G-1; vehicle outside |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Deactivate the rule | Saved |
| 2 | Move the vehicle inside G-1 | No alert raised |

<!-- US-037 -->
### TC-168: Crossing a geofence boundary raises an open alert

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-042 / AC-042 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Enter rule on G-1; vehicle with prior position outside |
| Test data (synthetic) | Position inside G-1 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send the inside position | Alert created with status `open`, rule, vehicle and time |

### TC-169: First evaluated position sets the baseline and raises no alert

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-042 / AC-184 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | New rule; vehicle with no prior rule state |
| Test data (synthetic) | First position inside G-1 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send the first position | Rule state recorded as inside |
| 2 | `listAlerts` | No alert |

### TC-170: Enter and exit rules each raise one alert on their transition

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-042 / AC-185 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Enter and exit rules on G-1 (cooldown 0); vehicle outside |
| Test data (synthetic) | Positions outside → inside → outside |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Move inside | Exactly one alert from the enter rule |
| 2 | Move outside | Exactly one alert from the exit rule |

<!-- US-038 -->
### TC-171: Alert sends one in-app notification and one email to each covering dispatcher

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-043 / AC-043 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vehicle in Depot-North; DSP-N1, DSP-N2 cover North; email capture (provider per Q-14) |
| Test data (synthetic) | Enter alert |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Raise the alert | Alert open |
| 2 | Check DSP-N1 and DSP-N2 notifications and captured email | Each has exactly one notification and one email |

### TC-172: Repeat transition within cooldown or duplicate event sends no further notification

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-043, BR-009 / AC-043 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Enter rule cooldown 600 s; one alert already raised |
| Test data (synthetic) | Exit then re-enter within 600 s; duplicate event resend |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Re-enter within cooldown | No new alert or notification |
| 2 | Resend the original event | No new alert or notification |

### TC-173: Recipients: covering active dispatchers only

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-043 / AC-186 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vehicle in Depot-D; DSP-all (all depots), DSP-D, DSP-other (other depot), DSP-disabled (covers D), FM covering D |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Raise an alert | DSP-all and DSP-D notified |
| 2 | Check DSP-other, DSP-disabled and FM | None of them notified |

### TC-174: Transition within cooldown raises no alert but updates the inside/outside value

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-043, BR-009 / AC-187 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Enter rule cooldown 600 s; alert at T0 |
| Test data (synthetic) | Exit at T0+60 s; re-enter at T0+120 s |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Re-enter at T0+120 s | No alert |
| 2 | Read rule state | Inside |

<!-- US-039 -->
### TC-175: Dispatcher acknowledges then resolves an alert

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-044 / AC-044 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR-012 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Open alert A-1 in DSP scope |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Acknowledge A-1 | Status acknowledged |
| 2 | Resolve A-1 | Status resolved |

### TC-176: Acknowledgement is audited with who and when

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-045 / AC-045 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Open alert A-2 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Acknowledge A-2 as DSP-N1 | Success |
| 2 | Read the audit trail | `alert.acknowledge` with DSP-N1 and time |

### TC-177: Invalid alert transitions give INVALID_STATE_TRANSITION

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-044 / AC-188 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Open A-3; acknowledged A-4; resolved A-5 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Resolve A-3 | HTTP 409 `INVALID_STATE_TRANSITION`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Acknowledge A-4 | HTTP 409 `INVALID_STATE_TRANSITION` |
| 3 | Acknowledge or resolve A-5 | HTTP 409 `INVALID_STATE_TRANSITION` |

### TC-178: Fleet manager cannot acknowledge or resolve; resolution is audited

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002, REQ-FR-044, REQ-NFR-011 / AC-189 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Open alert A-6; acknowledged alert A-7 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As FM, acknowledge A-6 and resolve A-7 | HTTP 403 `FORBIDDEN` each |
| 2 | As DSP, resolve A-7 | Success |
| 3 | Read the audit trail | `alert.resolve` with actor and time |

<!-- US-040 -->
### TC-179: Dispatcher plans a trip; saved as planned with a unique trip number

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-046 / AC-046 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-015, SCR-014 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Active vehicle V-1 and driver D-1 free |
| Test data (synthetic) | Origin `Chennai Depot`, destination `Madurai Hub`, start tomorrow 06:00 IST, end 14:00 IST |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic dispatcher (DSP) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | Plan the trip | Saved with status planned and a trip number |
| 3 | Plan another trip with other resources | Different trip number |

### TC-180: Driver sees a newly planned trip assigned to them

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-046, REQ-FR-003 / AC-046 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-071 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | DSP plans trip for DRV-1 |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | As DRV-1 on a phone, open trips | The planned trip with origin, destination and planned times is listed |

### TC-181: Planning with an inactive vehicle or driver is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-047 / AC-047 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Inactive vehicle V-x; inactive driver D-x |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Plan with V-x | HTTP 409 `VEHICLE_NOT_ACTIVE`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Plan with D-x | HTTP 409 `DRIVER_NOT_ACTIVE` |

### TC-182: Overlapping planned trip for the same vehicle or driver is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-048 / AC-048, AC-192 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Planned trip T-1 for V-1 / D-1 10:00–14:00 |
| Test data (synthetic) | New trips 13:00–15:00 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Plan with V-1 and another driver | HTTP 409 `ASSIGNMENT_OVERLAP`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Plan with D-1 and another vehicle | HTTP 409 `ASSIGNMENT_OVERLAP` |
| 3 | Read T-1 and list trips | No new trip was created; T-1 unchanged |

### TC-183: Planned end not after start, or origin/destination length out of range, is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-046 / AC-190 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DSP signed in |
| Test data (synthetic) | End = start; end < start; origin 1/2/200/201 chars |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Plan with end = start | HTTP 400 `PLANNED_END_BEFORE_START`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Plan with end before start | HTTP 400 `PLANNED_END_BEFORE_START` |
| 3 | Origin 1 or 201 characters | HTTP 400 `VALIDATION_FAILED` |
| 4 | Origin 2 and 200 characters | Saved |

### TC-184: Trip number format TRP-<year>-<6 digits> from a per-tenant sequence

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-046 / AC-191 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P3 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Two tenants |
| Test data (synthetic) | Two trips in Tenant-A, one in Tenant-B |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create the trips | Each number matches `^TRP-\d{4}-\d{6}$` with the current year |
| 2 | Compare Tenant-A numbers | Sequential within Tenant-A; Tenant-B sequence independent |

### TC-185: Completed or cancelled trips do not block a new overlapping trip

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-048 / AC-192 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | V-2 has one completed and one cancelled trip at 10:00–14:00 |
| Test data (synthetic) | New trip V-2 10:00–14:00 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Plan the new trip | Created |

<!-- US-041 -->
### TC-186: Dispatching a planned trip sets dispatched and records actual start

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-049 / AC-049 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-016 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Planned trip T-1 |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Dispatch T-1 | Status dispatched; actual start recorded |

### TC-187: Start odometer is set to the vehicle's latest valid odometer at dispatch

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-049, REQ-FR-052 / AC-193 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vehicle V-1 latest valid odometer 45,320 km (fuel entry) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Dispatch a planned trip on V-1 | Trip start odometer = 45,320 |

### TC-188: Dispatch blocked by another dispatched/in-progress trip or newly inactive resource

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-047, REQ-FR-048 / AC-194 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | V-1 on an in-progress trip (non-overlapping planned times); planned trip T-2 on V-1; trip T-3 whose driver was deactivated after planning |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Dispatch T-2 | HTTP 409 `ASSIGNMENT_OVERLAP`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Dispatch T-3 | HTTP 409 `DRIVER_NOT_ACTIVE` |

### TC-189: Dispatching a trip that is not planned is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-049, BR-006 / AC-195 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Dispatched T-4; completed T-5 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Dispatch T-4 | HTTP 409 `INVALID_STATE_TRANSITION`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Dispatch T-5 | HTTP 409 `TRIP_CLOSED` |

<!-- US-042 -->
### TC-190: Driver starts their own dispatched trip from the phone

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-050 / AC-050, AC-196 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-072 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | DRV-1 with dispatched trip T-6; mobile viewport |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic driver (DRV) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | Open T-6 and start it | Status in progress |

### TC-191: Driver cannot update another driver's trip

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-050, REQ-FR-003 / AC-050 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DRV-2's dispatched trip T-7 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As DRV-1, `startTrip` T-7 | HTTP 404 `NOT_FOUND`; T-7 unchanged |

### TC-192: Which trip transitions the driver may make, and whether the dispatcher can start trips

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-050 / AC-050, AC-196 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-7.4** (Who starts and completes trips; who records stops (CLIENT via BA)). DSP and DRV accounts; dispatched trip |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As DSP, `startTrip` | Pending Q-7.4 |
| 2 | As DRV, attempt other transitions (complete) | Pending Q-7.4 |

### TC-193: Starting a trip that is not dispatched gives INVALID_STATE_TRANSITION

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-050, BR-006 / AC-196 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DRV-1 planned trip T-8 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `startTrip` T-8 | HTTP 409 `INVALID_STATE_TRANSITION`; error envelope holds `status`, `error`, `message` and `requestId` |

<!-- US-043 -->
### TC-194: Stop recorded on an in-progress trip

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-051 / AC-051 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-073, SCR-016 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-7.4** (Who starts and completes trips; who records stops (CLIENT via BA)). In-progress trip T-9 (DRV-1) |
| Test data (synthetic) | Place `Trichy Toll Plaza`, arrival now−5 min |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. Still Blocked (Q-7.4). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Add the stop | Saved on T-9 |
| 2 | Confirm which roles may record stops | Pending Q-7.4 |

### TC-195: Stop time and place validation

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-051 / AC-197 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | In-progress trip actual start S |
| Test data (synthetic) | Arrival S−1 min; arrival in future; departure < arrival; place 1/201 chars |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Arrival before S | HTTP 400 `VALIDATION_FAILED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Arrival in future | HTTP 400 `VALIDATION_FAILED` |
| 3 | Departure before arrival | HTTP 400 `DEPARTED_BEFORE_ARRIVED` |
| 4 | Place 1 or 201 characters | HTTP 400 `VALIDATION_FAILED` |

### TC-196: Stop copies the live position; without one it is saved without position; departure added later

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-051 / AC-198 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | T-9 vehicle has live position; T-10 vehicle has none |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Add a stop on T-9 with a position in the body | Saved with the live position (body value ignored) |
| 2 | Add a stop on T-10 | Saved with no position |
| 3 | `updateTripStop` adding departure | Saved |

### TC-197: Stop on planned, completed or cancelled trip is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-051 / AC-199 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Planned T-11; completed T-12; cancelled T-13 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Add stop on T-11 | HTTP 409 `INVALID_STATE_TRANSITION`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Add stop on T-12 and T-13 | HTTP 409 `TRIP_CLOSED` |

<!-- US-044 -->
### TC-198: Dispatcher completes a trip with end time and end odometer

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-052 / AC-052 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-017, SCR-016 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | In-progress T-14 start odometer 45,320 |
| Test data (synthetic) | End time now; end odometer 45,610 |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Complete T-14 | Status completed with end time and odometer |

### TC-199: Completion missing end time or end odometer is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-052 / AC-052 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | In-progress T-15 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Complete without end odometer | HTTP 400 `VALIDATION_FAILED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Complete without end time | HTTP 400 `VALIDATION_FAILED` |

### TC-200: End time and odometer boundaries on completion

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-052 / AC-200 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | In-progress T-16 start 45,320 km, actual start S |
| Test data (synthetic) | End odometer 45,319 / 45,320; end time S−1 min / future |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | End odometer 45,319 | HTTP 400 `ODOMETER_BELOW_START`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | End time before S | HTTP 400 `END_BEFORE_START` |
| 3 | End time in the future | HTTP 400 `END_BEFORE_START` |
| 4 | End odometer 45,320 and valid end time | Completed |

### TC-201: Completion errors are shown on the web form

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-052, REQ-FR-007 / AC-200 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-017 |
| Type | Negative |
| Priority | P3 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | In-progress trip, start odometer 45,320 |
| Test data (synthetic) | End odometer 45,000 |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Submit completion in the console | End odometer field highlighted with the below-start message |

### TC-202: Completed trip end odometer is recorded as a vehicle odometer reading

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-052, REQ-FR-065 / AC-201 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | T-14 completed at 45,610 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Read the vehicle's latest valid odometer (e.g. dispatch a new trip) | 45,610 |

<!-- US-045 -->
### TC-203: Dispatcher cancels a planned trip with a reason

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-053 / AC-053 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-018 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Planned T-17 |
| Test data (synthetic) | Reason `Customer postponed` |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Cancel T-17 with the reason | Status cancelled |

### TC-204: Dispatched trip: dispatcher refused, fleet manager cancels with reason

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-054 / AC-054, AC-203 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Dispatched T-18 |
| Test data (synthetic) | Reason `Vehicle breakdown` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As DSP, cancel | HTTP 403 `CANCEL_REQUIRES_FLEET_MANAGER`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | As FM, cancel with reason | Cancelled |

### TC-205: Cancellation reason missing or outside 3–500 characters is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-053 / AC-202 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Planned trips |
| Test data (synthetic) | Reasons missing, 2, 3, 500, 501 chars |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | No reason | HTTP 400 `REASON_REQUIRED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | 2 or 501 characters | HTTP 400 `VALIDATION_FAILED` |
| 3 | 3 and 500 characters (two trips) | Both cancelled |

### TC-206: In-progress trip can be cancelled only by a fleet manager

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-054 / AC-203 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | In-progress T-19 |
| Test data (synthetic) | Reason `Route closed` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As DSP, cancel | HTTP 403 `CANCEL_REQUIRES_FLEET_MANAGER` |
| 2 | As FM, cancel | Cancelled |

### TC-207: Every cancellation is audited with actor, time and reason

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-054, REQ-NFR-011 / AC-203 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | T-17 and T-18 cancelled |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Read the audit trail | Two `trip.cancel` events with actor, time and reason |

<!-- US-046 -->
### TC-208: Completed or cancelled trip cannot be reopened; state operations give TRIP_CLOSED

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-055 / AC-055, AC-204 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Completed T-14; cancelled T-17 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | On each, call dispatch, start, complete, cancel and add stop | Each HTTP 409 `TRIP_CLOSED` |
| 2 | Look for any reopen operation in the API catalogue / UI | None exists |

<!-- US-047 -->
### TC-209: Driver submits an expense with evidence against their vehicle and trip

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-056 / AC-056 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR-075 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | DRV-1 assigned vehicle V-1 with in-progress trip T-9; mobile viewport |
| Test data (synthetic) | Category toll, ₹ 185.00, synthetic `receipt.jpg` 300 KB |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic driver (DRV) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | Upload the receipt and submit the expense against V-1 and T-9 | Expense saved with status submitted and evidence attached |
| 3 | Open the expense | Category, amount (INR), vehicle, trip and evidence shown |

### TC-210: Whether evidence is mandatory for an expense

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-056 / AC-056 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-6.1** (Is expense evidence mandatory? (CLIENT via BA)). DRV-1 signed in |
| Test data (synthetic) | Expense without evidence |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Submit an expense with no evidence | Pending Q-6.1 |

### TC-211: Accounts submits an expense with evidence in the web console

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-056 / AC-056 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR-021 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | ACC with V-1 in scope |
| Test data (synthetic) | Category parking ₹ 60.00; `receipt.pdf` 150 KB |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic accounts user (ACC) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | Upload and submit | Saved as submitted with evidence |

### TC-212: Driver cannot submit against a vehicle not theirs, or a trip on another vehicle

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-056, REQ-FR-003 / AC-205 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DRV-1 assigned V-1; V-9 not assigned and on none of DRV-1's trips; trip T-20 on V-9 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Submit against V-9 | HTTP 404 `VEHICLE_NOT_IN_SCOPE`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Submit against V-1 with trip T-20 | HTTP 400 `VALIDATION_FAILED` |

### TC-213: Accounts submitting against an out-of-scope vehicle gets 404

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-056, REQ-FR-001 / AC-205 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | ACC scoped to Depot-North; V-S in Depot-South |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `createExpense` for V-S | HTTP 404 `VEHICLE_NOT_IN_SCOPE` |

### TC-214: Evidence file type, size and upload checks

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-056, REQ-NFR-006 / AC-206 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DRV-1 signed in |
| Test data (synthetic) | `fake.jpg` (text content, .jpg name); PDF 10 MB exactly; PDF 10 MB + 1 byte; file id never uploaded |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Submit with `fake.jpg` | HTTP 400 `FILE_TYPE_NOT_ALLOWED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Submit with the 10 MB + 1 byte PDF | HTTP 400 `FILE_TOO_LARGE` |
| 3 | Submit with a file id whose upload never happened | HTTP 400 `EVIDENCE_NOT_UPLOADED` |
| 4 | Submit with the 10 MB PDF and with a valid PNG | Both saved |

### TC-215: Unknown category, future spend time or long note is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-056 / AC-207 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DRV-1 signed in |
| Test data (synthetic) | Category `snacks`; spend time now+1 h; notes 500 and 501 chars |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Category `snacks` | HTTP 400 `VALIDATION_FAILED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Spend time in the future | HTTP 400 `VALIDATION_FAILED` |
| 3 | Note 501 characters | HTTP 400 `VALIDATION_FAILED` |
| 4 | Note 500 characters, category `food` | Saved |

<!-- US-048 -->
### TC-216: Driver and accounts record fuel purchases with litres, amount and odometer

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-057 / AC-057 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DRV-1 (V-1); ACC with V-1 in scope |
| Test data (synthetic) | 40.5 L, ₹ 4,050.00, odometer 45,700 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As DRV-1, create a fuel entry | Saved as submitted, category fuel |
| 2 | As ACC, create a fuel entry for V-1 at odometer 45,900 | Saved |

### TC-217: Accounts records a fuel purchase in the web console

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-057 / AC-057 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR-021 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | ACC with V-1 |
| Test data (synthetic) | 35 L, ₹ 3,500.00, odometer 46,200 |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Record the fuel entry | Saved with litres, amount and odometer |

### TC-218: Zero/negative amount or litres and more than 2 decimals are rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-058 / AC-058 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DRV-1 signed in |
| Test data (synthetic) | Amount 0, −1, 0.01, 10.123; litres 0, −1, 0.01 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Amount 0 or −1 | HTTP 400 `VALIDATION_FAILED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Amount 10.123 | HTTP 400 `VALIDATION_FAILED` |
| 3 | Litres 0 or −1 | HTTP 400 `VALIDATION_FAILED` |
| 4 | Amount 0.01 and litres 0.01 | Saved |

### TC-219: Fuel entry without litres or odometer, or negative odometer, is rejected; odometer recorded

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-057, REQ-FR-058 / AC-208 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | DRV-1 signed in |
| Test data (synthetic) | No litres; no odometer; odometer −1; odometer 46,000 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Missing litres / missing odometer / odometer −1 | HTTP 400 `VALIDATION_FAILED` each |
| 2 | Valid entry at 46,000 | Saved; 46,000 recorded as a vehicle odometer reading |

### TC-220: Fleet manager, dispatcher and maintenance manager cannot create expenses

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-057, BR-001 / AC-209 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM, DSP, MM signed in |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `createExpense` as each role | HTTP 403 `FORBIDDEN` each |

<!-- US-049 -->
### TC-221: Accounts approves a submitted expense

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-059 / AC-059 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR-020 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Submitted expense E-1 |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic accounts user (ACC) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | Approve E-1 | Status approved |

### TC-222: Accounts rejects with a reason; rejection without reason refused

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-059 / AC-059, AC-210 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Submitted expense E-2 |
| Test data (synthetic) | Reasons missing, 2, 3, 500, 501 chars |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Reject without reason | HTTP 400 `REASON_REQUIRED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Reject with 2 or 501 characters | HTTP 400 `VALIDATION_FAILED` |
| 3 | Reject with 3 characters | Status rejected |

### TC-223: Approving or rejecting an expense that is not submitted is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-059 / AC-210 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Approved E-1; rejected E-2 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Approve E-1 | HTTP 409 `INVALID_STATE_TRANSITION`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Reject E-2 | HTTP 409 `INVALID_STATE_TRANSITION` |

### TC-224: Approval and rejection are audited and stamped with decider and time

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-059, REQ-NFR-011 / AC-211 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | E-1 approved, E-2 rejected by ACC-1 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `getExpense` E-1 and E-2 | Decider = ACC-1 and decision time present |
| 2 | Read the audit trail | `expense.approve` and `expense.reject` with actor and time |

### TC-225: Accounts opens evidence through a link valid for 5 minutes

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-059, REQ-NFR-006 / AC-212 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Expense with evidence; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `getFileDownloadUrl` | Signed URL returned; opening it downloads the file |
| 2 | Open the same URL after expiry (5 min in prod; test-hook value) | Refused by storage |

<!-- US-050 -->
### TC-226: Approved expense cannot be edited; reversal recorded in audit

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-060 / AC-060, AC-213 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Approved E-1 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Attempt to change E-1 (resubmit/update) | HTTP 409 `EXPENSE_LOCKED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | As ACC, reverse E-1 with reason `Duplicate claim` | Status reversed |
| 3 | Read the audit trail | `expense.reverse` with actor and time |

### TC-227: Reversal leaves approved totals and invalidates the fuel odometer; reason required

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-060, REQ-FR-073 / AC-214 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Approved fuel entry F-1 (₹ 4,050.00, odometer 45,700) on V-1 |
| Test data (synthetic) | Reasons: missing, 3 chars |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Reverse F-1 without reason | HTTP 400 `REASON_REQUIRED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Reverse F-1 with a 3-character reason | Status reversed |
| 3 | Produce a cost report for the period | F-1 not counted in approved totals |
| 4 | Request mileage including F-1's period | 45,700 reading is not used |

<!-- US-051 -->
### TC-228: Submitter corrects and resubmits a rejected expense

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-061 / AC-061 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR-076 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | E-2 rejected; submitted by DRV-1 |
| Test data (synthetic) | Amount changed to ₹ 190.00 |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | As DRV-1, edit and resubmit E-2 | Status submitted with new amount |

### TC-229: Accounts resubmits their own rejected expense

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-061 / AC-061 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Expense submitted by ACC-1 and rejected |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As ACC-1, resubmit | Status submitted |

### TC-230: Other users cannot resubmit; non-rejected expense cannot be resubmitted

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-061 / AC-215 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Rejected E-3 by DRV-1; submitted E-4 by DRV-1 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As DRV-2, resubmit E-3 | HTTP 404 `NOT_FOUND` |
| 2 | As ACC (not submitter), resubmit E-3 | HTTP 403 `FORBIDDEN` |
| 3 | As DRV-1, resubmit E-4 | HTTP 409 `INVALID_STATE_TRANSITION`; error envelope holds `status`, `error`, `message` and `requestId` |

<!-- US-052 -->
### TC-231: Reconciliation counts only approved expenses of the trip

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-062 / AC-062 / Journey J4, J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Completed T-14 with expenses: approved ₹100, ₹200; submitted ₹50; rejected ₹70; reversed ₹30 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `reconcileTrip` T-14 | Reconciliation total ₹ 300.00, count 2 |

### TC-232: Reconciling a trip that is not completed is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-062 / AC-216 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | In-progress T-19; cancelled T-17 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Reconcile T-19 | HTTP 409 `TRIP_NOT_COMPLETED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Reconcile T-17 | HTTP 409 `TRIP_NOT_COMPLETED` |

### TC-233: Re-reconciling after a new approval adds a new record and keeps the old one

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-062 / AC-217 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | T-14 reconciled at ₹ 300.00 / 2 |
| Test data (synthetic) | New approved ₹ 150.00 expense on T-14 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Reconcile T-14 again | New record ₹ 450.00 / 3 |
| 2 | Read reconciliation history | Both records present |

<!-- US-053 -->
### TC-234: Mileage = odometer delta ÷ litres, labelled Estimate

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-063 / AC-063 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | V-2 with approved fuel entries at 2,000 km (20 L) and 2,500 km (50 L) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `getVehicleMileage` for the period | 500 ÷ 50 = 10.00 km/L; `isEstimate` = true |
| 2 | View it in the web app | Shown as 10.00 km/L labelled "Estimate" (2 dp half-up, Q-34) |

### TC-235: Fewer than 2 entries or zero litres gives no value and reason insufficient data

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-063 / AC-063, AC-218 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | V-3 with exactly 1 approved fuel entry in the period; a second period with no entries (litres are always > 0 per AC-058, so the zero-litres branch is reached only through these cases) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Mileage for V-3 | `mileageKmPerL` null; reason `insufficient_data`; UI shows "insufficient data" |
| 2 | Mileage for a period with no entries | Null with reason `insufficient_data`; no division error |

### TC-236: Mileage respects the requested period

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-063 / AC-063 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P3 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | V-5 entries on 1, 10 and 20 of a month |
| Test data (synthetic) | Period 1–15 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Mileage for 1–15 | Uses only the 1st and 10th entries |

### TC-237: Worked example: 800 km ÷ 90 L shown as 8.89 km/L Estimate

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-063 / AC-219 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | V-5 approved fuel entries: 1,000 km (30 L), 1,400 km (40 L), 1,800 km (50 L) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `getVehicleMileage` for the period | Distance 800, litres 90 (first entry's 30 L excluded), `mileageKmPerL` 8.89 (2 dp half-up, Q-34) |
| 2 | View in the web app | 8.89 km/L labelled "Estimate" |

<!-- US-054 -->
### TC-238: Maintenance manager schedules a service by date, by km and by both

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-064 / AC-064 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR-029 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | MM with V-1 in scope |
| Test data (synthetic) | Titles `Oil change` (date + 180 days), `Tyre rotation` (km + 10,000), `Full service` (both) |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic maintenance manager (MM) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | Create the three schedules | All saved with their due rules |

### TC-239: Schedule with no due rule, or due value without interval, is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-064 / AC-064, AC-220 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | MM signed in |
| Test data (synthetic) | No due date/km; due date without interval days; due km without interval km |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | No due rule | HTTP 400 `DUE_RULE_REQUIRED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Due date without interval | HTTP 400 `INTERVAL_REQUIRED` |
| 3 | Due km without interval | HTTP 400 `INTERVAL_REQUIRED` |

### TC-240: Schedule title and interval boundaries

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-064 / AC-220 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | MM signed in |
| Test data (synthetic) | Title 1/2/120/121; interval days 0/1/3650/3651; interval km 0/1 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Title 1 or 121 | HTTP 400 `VALIDATION_FAILED` |
| 2 | Interval days 0 or 3651 | HTTP 400 `VALIDATION_FAILED` |
| 3 | Interval km 0 | HTTP 400 `VALIDATION_FAILED` |
| 4 | Title 2 and 120, interval days 1 and 3650, interval km 1 | Saved |

### TC-241: Fleet manager and dispatcher can list but not change schedules

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-064, BR-001 / AC-221 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM, DSP signed in |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `createServiceSchedule` / `updateServiceSchedule` as each | HTTP 403 `FORBIDDEN` |
| 2 | `listServiceSchedules` as each | HTTP 200 with due status |

<!-- US-055 -->
### TC-242: Service due by date first when date reached before km

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-065 / AC-065, AC-222 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Schedule both: due date today (IST), due km 60,000; vehicle at 55,000; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Trigger the daily due job | Schedule due; reached limit = date with time |

### TC-243: Service due by km first when odometer reaches it before the date

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-065 / AC-065, AC-222 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Schedule both: due date +30 days, due km 60,000; vehicle at 59,990 |
| Test data (synthetic) | Fuel entry approved at 60,000 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Record the 60,000 km reading | Schedule due immediately; reached limit = km with time |

### TC-244: Lower odometer reading is invalid and not used for the due check

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-065, BR-013 / AC-223 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vehicle latest valid 59,000; due km 60,000 |
| Test data (synthetic) | Reading 58,000 then 60,000 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Record 58,000 | Reading marked invalid; schedule not due |
| 2 | Record 60,000 | Schedule due |

<!-- US-056 -->
### TC-245: Logging a completed service saves time and cost and resets the due rule

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-066, REQ-FR-067 / AC-066, AC-067 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR-030 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Due schedule `Oil change` |
| Test data (synthetic) | Completed now, ₹ 3,500.00, description `Oil and filter changed` |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Log the service | Saved with time and cost |
| 2 | Open the schedule | Due rule reset; status scheduled |

### TC-246: Service log with future time, negative cost or bad description length is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-066 / AC-224 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | MM signed in |
| Test data (synthetic) | Time now+1 h; cost −1 and 0; description 1/2/500/501 chars |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Future time / cost −1 / description 1 or 501 | HTTP 400 `VALIDATION_FAILED` each |
| 2 | Cost 0 with description 2 and 500 chars | Saved |

### TC-247: Worked example: next due 28 August and 60,000 km after completion on 1 March at 50,000 km

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-067 / AC-225 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Schedule 180 days / 10,000 km |
| Test data (synthetic) | Completion 1 March (IST) at logged odometer 50,000 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Log the completion | Next due date 28 August; next due km 60,000; status scheduled |

### TC-248: Completion without logged odometer uses the latest valid odometer

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-067 / AC-225 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Schedule 10,000 km; vehicle latest valid 51,200 |
| Test data (synthetic) | Completion with no odometer |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Log the completion | Next due km 61,200 |

### TC-249: Unscheduled repair counts in cost report and adds no downtime

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-066 / AC-226 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | MM signed in |
| Test data (synthetic) | Repair ₹ 2,000.00 with no schedule |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Log the repair | Saved with kind repair |
| 2 | Cost report for the period | ₹ 2,000.00 in service and repair costs |
| 3 | Downtime report | No period from the repair |

<!-- US-057 -->
### TC-250: Due service and expiring document trigger in-app and email reminders

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-068 / AC-068 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.4** (Document types and reminder lead time (CLIENT via BA)). Due service; vehicle document within lead time; email capture (Q-14); Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Trigger the reminders job | MM gets in-app + email for the service |
| 2 | Check the document reminder lead time and document types | Pending Q-8.4 |

### TC-251: Service reminder goes once to each covering maintenance manager

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-068 / AC-227 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Due service on vehicle in Depot-D; MM-D (covers D), MM-other (other depot), MM-disabled (covers D); Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Trigger the reminders job | MM-D gets one notification and one email; MM-other and MM-disabled none |
| 2 | Trigger the job again | Nothing new sent |

### TC-252: Document reminders: vehicle docs to covering FMs, driver docs to every active FM, once each

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-068 / AC-228 / Journey J6 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-8.4** (Document types and reminder lead time (CLIENT via BA)). Vehicle doc and driver doc within the lead time; FM-D, FM-other, FM-disabled; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Trigger the reminders job | Vehicle doc: FM-D only. Driver doc: FM-D and FM-other. FM-disabled none |
| 2 | Trigger again | Nothing new sent |
| 3 | Confirm the lead time value | Pending Q-8.4 |

<!-- US-058 -->
### TC-253: Dashboard shows fleet status only for vehicles in scope

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-069 / AC-069 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR-010 |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | FM scoped to Depot-North; data in North and South |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. Utilisation KPI (Q-11.2, TBC on SCR-010) is not asserted. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic fleet manager (FM) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | Open the dashboard | Counts include Depot-North vehicles only |

### TC-254: Support context can read the dashboard but not export

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-069, REQ-FR-004 / AC-069 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P3 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Active support grant |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `getFleetDashboard` | HTTP 200 |
| 2 | `createReportExport` | HTTP 403 |

### TC-255: Date range and depot filter limit the dashboard data

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-071 / AC-071 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM with all depots; trips across two months and depots |
| Test data (synthetic) | Range 1–15 of a month; Depot-South |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `getFleetDashboard` with the range and depot | Trip counts only for that range and depot |

### TC-256: Dashboard rejects end before start and out-of-scope depot

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-071, REQ-FR-072 / AC-071, AC-230 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM scoped to Depot-North |
| Test data (synthetic) | to < from; depot South |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | End before start | HTTP 400 `INVALID_DATE_RANGE`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Depot-South | HTTP 404 `DEPOT_NOT_IN_SCOPE` |

### TC-257: Export date range end before start is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-071 / AC-071 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM signed in |
| Test data (synthetic) | `to` before `from` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `createReportExport` | HTTP 400 `INVALID_DATE_RANGE`; error envelope holds `status`, `error`, `message` and `requestId` |

### TC-258: Dashboard shows all required widgets

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-069 / AC-229 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR-010 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Seed data covering every state |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. Utilisation KPI (Q-11.2, TBC on SCR-010) is not asserted. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open the dashboard | Vehicles by state (moving, idle, stopped, offline, unknown) and blocked count; open and acknowledged alerts; trips by status; services due/overdue; documents expiring within lead time; drivers with expired licence |

<!-- US-059 -->
### TC-259: Fleet manager exports trip, cost and downtime reports as CSV and XLSX

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-070 / AC-070 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR-031 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | FM; data in range |
| Test data (synthetic) | Range last month; all depots |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. Unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Request each report in CSV | Three CSV files produced |
| 2 | Request each report in XLSX | Three XLSX files produced and open |

### TC-260: Export contains only data within the user's depot scope

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-072 / AC-072 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM scoped to Depot-North |
| Test data (synthetic) | Trip report |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Export and download | Every row is Depot-North |

### TC-261: Export for all-depot user contains every depot

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-072 / AC-072 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P3 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM with all depots |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Export the trip report | Rows from every depot with data in range |

### TC-262: Export not ready gives EXPORT_NOT_READY; ready link valid 5 min; visible only to requester

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-070, REQ-NFR-006 / AC-231 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM-1 and FM-2; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | Large trip report |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `getReportExport` while queued/running | Status queued or running; download → HTTP 409 `EXPORT_NOT_READY` |
| 2 | When ready, download | Signed URL works |
| 3 | After the link expires | Refused |
| 4 | `listReportExports` as FM-2 | FM-1's export not listed |

### TC-263: Trip report contains all required columns

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-070 / AC-232 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Completed trip with approved expenses |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Export the trip report | Row has trip number, vehicle, driver, depot, origin, destination, planned and actual times, status, start and end odometer, distance, approved expense total |

### TC-264: Worked example: downtime overlap counted once (6 hours)

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-070 / AC-233 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vehicle blocked 10:00–14:00; service due 12:00 completed 16:00 same day (IST) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Export the downtime report for that day | Two periods listed with type, start, end, hours and reason/title; vehicle total 6 hours |

### TC-265: Service due but not yet logged counts as downtime up to now

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-070 / AC-233 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Service due since 09:00 today, not logged |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Export downtime at time N | Period from 09:00 to N |

### TC-266: Export uses the depot scope at request time

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-072 / AC-234 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM with North and South; export queued |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Reduce the FM scope to North before the job runs | Saved |
| 2 | Run the job and download | Contains North and South data |

<!-- US-060 -->
### TC-267: Cost totals count approved entries only

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-073 / AC-073 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Expenses: approved ₹100, submitted ₹50, rejected ₹70, reversed ₹30 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Export the cost report | Approved total ₹ 100.00 |

### TC-268: Cost report separates approved expenses from service costs

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-073 / AC-235 / Journey J8 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Approved fuel ₹ 4,050.00 and toll ₹ 185.00; service ₹ 3,500.00 and repair ₹ 2,000.00 on V-1 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Export the cost report | Section 1 totals ₹ 4,235.00 by vehicle and category; Section 2 totals ₹ 5,500.00 by vehicle; service costs not in section 1 |

<!-- US-061 -->
### TC-269: Platform admin assigns a plan with vehicle count

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-075 / AC-074 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR-052 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | PA; Tenant-A |
| Test data (synthetic) | Plan Advanced, 50 vehicles |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic platform admin (PA) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | Assign the subscription | Subscription shows Advanced / 50 |

### TC-270: Plan catalogue lists Basic, Professional and Advanced

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-075 / AC-074 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P3 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | PA signed in |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `listPlans` | Exactly Basic, Professional and Advanced with list prices |

### TC-271: Every MVP module is available on each plan

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-082 / AC-081 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR-052, SCR-036 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Manual |
| Preconditions | Three tenants on Basic, Professional and Advanced |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Use one operation of each of M01–M10 in each tenant | All succeed on every plan |

### TC-272: Subscription with negative values or period end before start is rejected; default unit price

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-075 / AC-236 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | PA signed in |
| Test data (synthetic) | Count −1; price −1; end < start; no price |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Count −1 / price −1 | HTTP 400 `VALIDATION_FAILED` each |
| 2 | End before start | HTTP 400 `INVALID_PERIOD`; error envelope holds `status`, `error`, `message` and `requestId` |
| 3 | No unit price | Saved with the plan's list price |

### TC-273: Subscription change writes a history row and an audit event

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-075, REQ-NFR-011 / AC-237 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Tenant-A on Advanced / 50 |
| Test data (synthetic) | Change to 60 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Assign the change | Saved |
| 2 | Read history | Row with previous values and effective time |
| 3 | Read audit | `subscription.assign` with actor and time |

<!-- US-062 -->
### TC-274: Tenant admin views subscription and submits a change request

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-076 / AC-075 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR-036 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | TA of Tenant-A |
| Test data (synthetic) | Requested count 70, note `Adding new depot` |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as the synthetic tenant admin (TA) and obtain a session | Session issued; `getMe` returns the expected context and role |
| 2 | Open the subscription | Plan, count and period shown |
| 3 | Submit the request | Recorded; PA sees it in `listSubscriptionChangeRequests` |

### TC-275: Platform admin sees change requests across tenants

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-076 / AC-075 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P3 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Requests from Tenant-A and Tenant-B |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `listSubscriptionChangeRequests` | Both requests listed with tenant names |

### TC-276: Change request without plan or count, or with note over 1,000 chars, is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-076 / AC-238 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | TA signed in |
| Test data (synthetic) | Neither field; note 1,001 / 1,000 chars |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Neither field | HTTP 400 `VALIDATION_FAILED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Note 1,001 | HTTP 400 `VALIDATION_FAILED` |
| 3 | Note 1,000 with count | Saved |

### TC-277: Platform admin closes a change request; second close rejected; subscription unchanged

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-076 / AC-239 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Open request R-1 |
| Test data (synthetic) | Note `Discussed by phone` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Close R-1 | Status closed |
| 2 | Close again | HTTP 409 `INVALID_STATE_TRANSITION`; error envelope holds `status`, `error`, `message` and `requestId` |
| 3 | `getTenantSubscription` | Unchanged |

<!-- US-063 -->
### TC-278: Enabling one more vehicle at the subscribed count is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-077 / AC-076, AC-240 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Tenant at 19 of 20 active vehicles |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create a 20th vehicle | Created |
| 2 | Create a 21st | HTTP 409 `VEHICLE_LIMIT_REACHED`; error envelope holds `status`, `error`, `message` and `requestId` |

### TC-279: Concurrent requests cannot both pass the vehicle limit

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-077 / AC-240 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Tenant at 19 of 20; one inactive vehicle |
| Test data (synthetic) | Two parallel requests |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send `createVehicle` and `activateVehicle` at the same moment | Exactly one succeeds; the other HTTP 409 `VEHICLE_LIMIT_REACHED` |
| 2 | Count active vehicles | 20 |

### TC-280: Lowering the count below active vehicles deactivates nothing and blocks activation

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-077, REQ-FR-080 / AC-241 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Tenant with 20 active vehicles |
| Test data (synthetic) | New count 15 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Assign count 15 | Saved |
| 2 | Count active vehicles | Still 20 |
| 3 | Create a vehicle | HTTP 409 `VEHICLE_LIMIT_REACHED` |

<!-- US-064 -->
### TC-281: Daily snapshot counts distinct billable vehicles reproducibly

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-078 / AC-077 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Tenant with 12 active vehicles at 23:59 IST; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Trigger the snapshot job for today | `listBillableSnapshots` shows 12 |
| 2 | Recompute from the same inputs (verification procedure) | 12 again |

### TC-282: Inactive vehicles are not counted in the snapshot; blocked active vehicles are

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-078 / AC-077 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | 10 active (1 blocked), 2 inactive at 23:59 IST; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Trigger the snapshot | Count 10 (billable = active, Q-29.2) |

### TC-283: Existing snapshot is not changed by a rerun and cannot be edited or deleted

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-078 / AC-242 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Snapshot for a date exists (12); then 1 vehicle added; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Rerun the job for that date | Stored value still 12 |
| 2 | Attempt update or delete (no API exists; DB role check in non-prod, read-only verification) | Not possible |

### TC-284: Missed snapshot day is backfilled from vehicle status history

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-078 / AC-243 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Job did not run on day D; vehicle status changes on D; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Trigger the job on D+1 | Snapshot for D created with the count as at 23:59 IST on D |

<!-- US-065 -->
### TC-285: Monthly statement charge with GST at client-confirmed rate

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-079 / AC-078 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-9.2** (GST rate and statement fields (CLIENT finance via BA)). A month of snapshots; unit price ₹ 300.00 |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Generate the statement | Subtotal = Σ(count × 300 ÷ days in month), rounded once to 2 dp |
| 2 | Check the GST amount and total | Pending Q-9.2 |

### TC-286: Statement shows a line per day, subtotal, GST and total; scheduled run at 02:00 IST

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-079 / AC-244 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-9.2** (GST rate and statement fields (CLIENT finance via BA)). Completed month with snapshots; GST rate configured; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Trigger the monthly job (or `generateStatement`) | Statement with a line per day (date, count, unit price, day charge), subtotal, GST, total |
| 2 | Confirm the GST rate used is the client's | Pending Q-9.2 |

### TC-287: Statement day charge uses days in the month

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-079 / AC-244 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-9.2** (GST rate and statement fields (CLIENT finance via BA)). February (28 days) snapshots of 10 per day; unit ₹ 280.00; GST rate configured |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Generate | Each day charge ₹ 100.00 (10 × 280 ÷ 28); subtotal ₹ 2,800.00 |
| 2 | Confirm the client GST rate | Pending Q-9.2 |

### TC-288: Regenerating a statement gives a new generation number with the same figures

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-079 / AC-245 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Statement gen 1 exists |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Generate again for the same month | Generation 2; identical figures |

### TC-289: Statement refused without GST rate or without snapshots

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-079 / AC-246 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | No GST rate configured in the environment; a month with no snapshots |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Generate with no GST rate | HTTP 409 `GST_RATE_NOT_CONFIGURED`; error envelope holds `status`, `error`, `message` and `requestId` |
| 2 | Configure a test rate and generate for the empty month | HTTP 409 `NO_SNAPSHOTS` |

<!-- US-066 -->
### TC-290: Subscription changes delete no tenant data

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-080 / AC-079 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-7.1** (Tenant capabilities and data handling per subscription status (CLIENT via BA)). Tenant with vehicles, trips and expenses |
| Test data (synthetic) | Count, plan, status and period changes |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Apply each change | Saved |
| 2 | Count records per entity | Unchanged |
| 3 | Check behaviour per subscription status | Pending Q-7.1 |

### TC-291: Past-due, suspended or cancelled tenant keeps access and its records

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-080 / AC-247 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Tenant set to each status in turn; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in and work as FM for each status | Access unchanged |
| 2 | Run all jobs | No records deleted or deactivated |

<!-- US-067 -->
### TC-292: Platform admin records a support case against a tenant

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-081 / AC-080 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR-054 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | PA signed in |
| Test data (synthetic) | Subject `Login issue`, description `User cannot sign in` |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create the case for Tenant-A | Saved against Tenant-A |

### TC-293: Whether a tenant admin can raise a support case

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-081 / AC-080 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Permission |
| Priority | P3 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — Q-7.2** (Who raises support cases (CLIENT via BA)). TA signed in |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As TA, `createSupportCase` | Pending Q-7.2 |

### TC-294: Support case subject and description length limits

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-081 / AC-248 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P3 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | PA signed in |
| Test data (synthetic) | Subject 2/3/150/151; description 2/3/4000/4001 |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Subject 2 or 151; description 2 or 4001 | HTTP 400 `VALIDATION_FAILED` each |
| 2 | Subject 3 and 150; description 3 and 4000 | Saved |

### TC-295: Closing a case records who and when; second close rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-081 / AC-249 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Negative |
| Priority | P3 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Open case C-1 |
| Test data (synthetic) | Note 1,000 chars |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Close C-1 | Closed with closer and time |
| 2 | Close again | HTTP 409 `INVALID_STATE_TRANSITION`; error envelope holds `status`, `error`, `message` and `requestId` |

<!-- US-068 -->
### TC-296: Cross-tenant isolation: tenant-A users cannot read or change tenant-B records

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-001 / AC-082 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Tenants A and B seeded with every entity type; one account per tenant role in A |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | As each Tenant-A role, read each Tenant-B record by id | HTTP 404 for every call |
| 2 | As each Tenant-A role, attempt updates on Tenant-B ids | HTTP 404 (or 403 by role); Tenant-B data unchanged |

### TC-297: Tenant value sent in a request or event is ignored in favour of identity or binding

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-002 / AC-083 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vendor-bound vehicle in Tenant-A |
| Test data (synthetic) | Vendor event with `tenantId` = Tenant-B |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send the event | Stored under Tenant-A (from the binding) |
| 2 | As Tenant-B user, list live vehicles | Event not visible |

### TC-298: Automated isolation suite: tenant-A token on tenant-B ids gives 404, lists have no tenant-B rows, runs in CI

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-001 / AC-250 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | CI pipeline access; isolation suite present in `apps/*/test` |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Inspect the CI configuration | Isolation suite is a required CI job |
| 2 | Review the suite against the LLD §6 operation list | Every tenant operation covered with 404 and no tenant-B rows asserted |
| 3 | Read the latest CI run | Suite executed; result recorded as evidence |

### TC-299: Tenant id in a tenant API body or query is rejected

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-002 / AC-251 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM of Tenant-A |
| Test data (synthetic) | `tenantId` in body of `createVehicle`; `tenantId` in query of `listVehicles` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send each request | HTTP 400 `VALIDATION_FAILED`; error envelope holds `status`, `error`, `message` and `requestId` each |

<!-- US-069 -->
### TC-300: Client and vendor traffic uses TLS

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-004 / AC-085 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | Manual |
| Preconditions | UAT endpoints for web, API, WebSocket and ingest |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Connect to each endpoint over plain HTTP / ws | Refused or redirected to TLS |
| 2 | Inspect the TLS handshake of each | TLS in use with a valid certificate |

### TC-301: Legacy device protocols without encryption use a protocol measure or private APN/VPN

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-004 / AC-085 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | Manual |
| Preconditions | **Blocked — Q-8.1** (Named device protocols / vendor APIs with documents, samples and test devices (CLIENT via BA)). Client device protocol list |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | For each named protocol, check its transport protection | Pending Q-8.1 |

### TC-302: Encryption at rest evidence for data and backups

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-005 / AC-086 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | Manual |
| Preconditions | OPS/SEC evidence pack for UAT and production |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Review evidence for database, object storage and backups | Each shows encryption at rest enabled |

<!-- US-070 -->
### TC-303: Stored files reachable only through signed time-limited URLs

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-006 / AC-087 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Expense evidence file in storage |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Request the object's bare storage URL without signature | Access refused |
| 2 | Request via `getFileDownloadUrl` | Signed URL works |

### TC-304: Upload and download links expire after 5 minutes

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-006 / AC-252 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Issue an upload URL and use it after expiry | Refused |
| 2 | Issue a download URL and use it after expiry | Refused |
| 3 | Check the configured production validity | 5 minutes |

<!-- US-071 -->
### TC-305: Client over the rate limit gets HTTP 429

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-007 / AC-088 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Load tool against UAT |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Exceed the limit on any operation | HTTP 429 |

### TC-306: Vendor ingestion rate limit 2,000/min per vendor key

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-007 / AC-088 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR: n/a (API) |
| Type | Boundary |
| Priority | P3 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Vendor key configured |
| Test data (synthetic) | 2,001 signed calls in one minute |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send 2,000 calls | Accepted |
| 2 | Send the 2,001st | HTTP 429 `RATE_LIMITED` with `Retry-After` |

### TC-307: 6th sign-in, MFA, reset or invitation call within a minute gets 429 with Retry-After

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-007 / AC-253 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Same IP and account |
| Test data (synthetic) | 6 calls each of `login`, `verifyMfa`, `requestPasswordReset`, `acceptInvitation` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send 5 calls within one minute | Not rate limited |
| 2 | Send the 6th | HTTP 429 `RATE_LIMITED`; error envelope holds `status`, `error`, `message` and `requestId` with `Retry-After` |

### TC-308: 301st general API call within a minute gets 429 with Retry-After

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-007 / AC-254 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | FM account |
| Test data (synthetic) | 301 `listVehicles` calls |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Send 300 calls within one minute | All HTTP 200 |
| 2 | Send the 301st | HTTP 429 `RATE_LIMITED` with `Retry-After` |

<!-- US-072 -->
### TC-309: Driver licence number masked for users not authorised to see it

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-009 / AC-090 / FLOW: N/A — NFR / environment check, no flow step applies · SCR-027, SCR-026 |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Driver licence `TN0120250000123`; DSP signed in |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. SCR-077 (driver Account) shows no licence number (Q-39); checked in TC-353. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open the driver as DSP | Licence shown as `••••••0123` |

### TC-310: Masking of further sensitive identifiers

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-009 / AC-090, AC-255 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | **Blocked — A-002** (Full list of sensitive identifiers to mask (CLIENT via BA)). Full identifier list from the client |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Check masking of each additional identifier | Pending A-002 |

### TC-311: Licence masked for TA, DSP, ACC, MM and SUP, full for FM, never logged

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-009 / AC-255 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Accounts for each role; log and audit access in non-prod |
| Test data (synthetic) | Licence `TN0120250000123` |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | `getDriver` as TA, DSP, ACC, MM, SUP | Each sees last 4 characters only |
| 2 | `getDriver` as FM | Full number |
| 3 | Search logs and audit records for the full number | Not found |

<!-- US-073 -->
### TC-312: Dependency scan and penetration test reports on record before production

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-010 / AC-091 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | Manual |
| Preconditions | Release candidate; SEC reports |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Check the release record | Dependency scan and pen-test reports for this release candidate are on record (executed by SEC) |

<!-- US-074 -->
### TC-313: Support access, alert acknowledgement and expense approval/reversal audited

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-011 / AC-092 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Each action performed once |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Read the audit trail | Each action has an event with actor and time |

### TC-314: Every audited action records full context with sensitive fields masked

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-011 / AC-256 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Perform each LLD §2.5 action once |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Read each audit event | Actor, context, tenant, entity, before/after (masked), request id, IP and time present |
| 2 | Check the event list against LLD §2.5 | Every listed action produced an event |

### TC-315: Audit events cannot be changed or deleted

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-011 / AC-257 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | Manual |
| Preconditions | Non-prod read-only DB verification authorised |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Check the API catalogue | No update or delete operation for audit events |
| 2 | Check DB grants for application roles on `audit_event` | INSERT and SELECT only |

<!-- US-075 -->
### TC-316: Load test: 10,000 vehicles every 30 s with 1,000 events/s burst

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-016 / AC-093 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | Manual |
| Preconditions | UAT sized as production; load scripts under `tests/load`; vendor/device simulator |
| Test data (synthetic) | 10,000 synthetic devices |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Run the sustained load | Events accepted with no loss |
| 2 | Inject the 1,000 events/s burst | System sustains it; events accepted |

<!-- US-076 -->
### TC-317: Daily backups, 7-day PITR and quarterly restore drill with RPO/RTO

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-019 / AC-094 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | Manual |
| Preconditions | OPS evidence |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Review backup configuration and drill record | Daily backups, 7-day PITR, latest UAT drill with RPO/RTO recorded |

<!-- US-077 -->
### TC-318: Timestamps stored in UTC and shown in IST

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-020 / AC-095 / FLOW: N/A — NFR / environment check, no flow step applies · SCR-011, SCR-016 |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Trip with actual start |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Read the API value | ISO 8601 with `Z` |
| 2 | View in the console | Same instant in IST |

### TC-319: Money, distance, speed and volume shown in INR, km, km/h and litres

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-021 / AC-096 / FLOW: N/A — NFR / environment check, no flow step applies · SCR-011, SCR-019, SCR-024 |
| Type | NFR |
| Priority | P3 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Expense, trip, live vehicle and fuel entry |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | View each | INR, km, km/h and litres used |

### TC-320: 20:00 UTC on 31 January shows as 01:30 on 1 February IST; daily rules use IST date

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-020 / AC-258 / FLOW: N/A — NFR / environment check, no flow step applies · SCR-016, SCR-027 |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Event at 2027-01-31T20:00:00Z; licence expiring 2027-01-31 |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | View the event | 01:30, 1 February |
| 2 | Check the driver at 2027-01-31T20:00Z | Licence flagged expired (IST date is 1 February) |

<!-- US-078 -->
### TC-321: Telemetry retention: 30 days hot, 31–180 archive, none beyond 180

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-022 / AC-097 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | API (candidate; no skeleton yet) |
| Preconditions | Telemetry of ages 30, 31, 180, 181 days; Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Trigger retention | 30-day data online; 31- and 180-day archived; 181-day removed |

### TC-322: Archive job verifies row counts before removing online data; archive not searchable

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-022 / AC-259 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | Manual |
| Preconditions | Non-prod test-only time hooks enabled (Q-34 answer: shortened durations via config and an authorised job trigger; disabled in prod) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Trigger the archive job | Archive written; row count matches source; then online data removed |
| 2 | Query history for an archived day online | No rows |

<!-- US-079 -->
### TC-323: All data, backups and logs stored and processed in India

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-025 / AC-098 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P1 (proposed) |
| Platform | API |
| Automation | Manual |
| Preconditions | **Blocked — Q-14** (Map tile and email providers (CLIENT via BA)). OPS evidence; email provider (Q-14) |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Review regions of database, storage, Kafka, Valkey, backups and logs | All in India (BLR1) |
| 2 | Review the email provider region | Pending Q-14 |

<!-- US-080 -->
### TC-324: UI is in English

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-026 / AC-099 / FLOW: N/A — NFR / environment check, no flow step applies · All SCR |
| Type | NFR |
| Priority | P3 (proposed) |
| Platform | Web |
| Automation | Manual |
| Preconditions | Console and driver workflow |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Walk through every screen | All text in English |

### TC-325: Console and driver workflow work on latest two versions of supported browsers

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-027 / AC-100 / FLOW: N/A — NFR / environment check, no flow step applies · All SCR |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Manual |
| Preconditions | Browser matrix: Chrome, Edge, Safari, Firefox, Android and iOS mobile browsers (latest two each) |
| Test data (synthetic) | Smoke set of cases |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Run the smoke set on each browser instance | All pass on every browser |

### TC-326: WCAG 2.1 AA conformance audit

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-028 / AC-101 / FLOW: N/A — NFR / environment check, no flow step applies · All SCR |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Manual |
| Preconditions | Screens available after Stage 9 |
| Test data (synthetic) | — |
| Stage 10 change | Trace only: SCR link added; steps and expected results unchanged. Refined by TC-338, TC-339, TC-352, TC-354, TC-355, TC-356. |

| Step | Action | Expected result |
|---|---|---|
| 1 | Automated check with an accessibility scanner on every screen | No AA violations |
| 2 | Manual assessment (keyboard, screen reader, contrast) | Conforms to AA; map list view available as alternative |

<!-- US-081 -->
### TC-327: Separate dev, UAT and production with their own databases

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-029 / AC-102 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | Manual |
| Preconditions | OPS evidence |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Review environments | Three separate environments, each with its own database |

<!-- US-082 -->
### TC-328: Production monitoring covers required metrics

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-030 / AC-103 / FLOW: N/A — NFR / environment check, no flow step applies · SCR: n/a (API) |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | API |
| Automation | Manual |
| Preconditions | OPS dashboards |
| Test data (synthetic) | — |
| Stage 10 change | Unchanged (API). |

| Step | Action | Expected result |
|---|---|---|
| 1 | Review monitoring | Ingestion lag, queue depth, data freshness, API errors, notification failures, DB saturation and cloud cost monitored |

### Stage 10 UI test cases (TC-329 to TC-362)

New cases for screens, UI states and accessibility that the Stage 8 set did not cover. Each cites the AC it verifies and the SCR it runs on.

<!-- Stage 10 — new UI cases (TC-329 onward) -->
### TC-329: Reset password screen: request, weak password, used link

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-083, REQ-FR-016, REQ-FR-007 / AC-108, AC-109, AC-122 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-005 |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Active account reset.alpha1@example.test; UAT test mailbox receives the reset email (email provider per Q-14 configured in UAT); a second browser holds a signed-in session of the same account |
| Test data (synthetic) | reset.alpha1@example.test; unknown nobody.rs@example.test; 11-character `Short-Pass1`; common-list password `password1234`; valid `Trk-Reset-Pass-07` |
| Stage 10 change | New (UI): SCR-005 |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open Reset password (SCR-005), enter reset.alpha1@example.test and submit | The request is accepted (`requestPasswordReset` 202) and the confirmation is shown |
| 2 | Repeat step 1 with nobody.rs@example.test | The same confirmation is shown (202); nothing on screen tells whether the account exists |
| 3 | Open the reset link from the test mailbox and submit `Short-Pass1` | `WEAK_PASSWORD` message is shown on the new-password field; the password is not changed |
| 4 | Submit `password1234` | `WEAK_PASSWORD` message is shown on the new-password field |
| 5 | Submit `Trk-Reset-Pass-07` | The password is accepted |
| 6 | In the second browser, make any request | It is refused: every earlier session of the account was revoked |
| 7 | Open the same reset link again and submit a valid password | `RESET_TOKEN_INVALID` message is shown; the password is not changed |

### TC-330: Sign-in error states show one generic message and the lockout message

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-083, REQ-FR-007 / AC-105, AC-106, AC-122 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-001, SCR-001b |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Active account lock.ui1@example.test with no recent failures; Non-prod test-only time hooks enabled (Q-34) |
| Test data (synthetic) | lock.ui1@example.test; wrong password `Wrong-Pass-000`; correct password `Trk-Valid-Pass-21`; unknown email nobody.ui@example.test |
| Stage 10 change | New (UI): SCR-001b |

| Step | Action | Expected result |
|---|---|---|
| 1 | On Sign in (SCR-001), submit lock.ui1@example.test with the wrong password | The `INVALID_CREDENTIALS` error state (SCR-001b) is shown; the user is not signed in |
| 2 | Submit nobody.ui@example.test with any password | The message text is identical to step 1 |
| 3 | Submit 9 more wrong passwords for lock.ui1@example.test (10 failures in the window) | Each shows the `INVALID_CREDENTIALS` message |
| 4 | Submit the correct password | The `ACCOUNT_LOCKED` error state is shown; the user is not signed in |
| 5 | After the lockout ends (test-hook duration), submit the correct password | Sign-in succeeds |

### TC-331: MFA verify screen refuses a wrong code and a used recovery code

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-003 / AC-111, AC-122 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-003 |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Tenant admin ta.mfa2@example.test enrolled in TOTP; one recovery code already used once |
| Test data (synthetic) | ta.mfa2@example.test / `Trk-Valid-Pass-22`; wrong TOTP `000000`; used recovery code from the enrolment record |
| Stage 10 change | New (UI): SCR-003 |

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in with email and password | MFA verify (SCR-003) is shown |
| 2 | Enter `000000` | `MFA_INVALID` message is shown; no session is issued (`getMe` refused) |
| 3 | Enter the used recovery code | `MFA_INVALID` message is shown; no session is issued |
| 4 | Enter a current valid TOTP | Sign-in completes |

### TC-332: Driver signs in on a phone without an MFA step and sees only own trips

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-083, REQ-NFR-003, REQ-FR-003 / AC-011, AC-112, AC-003 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-070, SCR-071 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Driver drv.alpha5@example.test with 2 assigned trips; another driver in the same tenant with 1 trip; browser viewport 390 × 844 |
| Test data (synthetic) | drv.alpha5@example.test / `Trk-Valid-Pass-23`; trips TRP-SYN-0501, TRP-SYN-0502 (own), TRP-SYN-0601 (other driver) |
| Stage 10 change | New (UI): SCR-070 |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open Driver sign-in (SCR-070) at 390 × 844 and sign in | No MFA step is shown; the driver workflow opens |
| 2 | Open My trips (SCR-071) | TRP-SYN-0501 and TRP-SYN-0502 are listed; TRP-SYN-0601 is not |

### TC-333: Sign-in rate-limit state after the 6th call in one minute

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-007 / AC-253 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-001, SCR-041 |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Active account rate.ui1@example.test with no recent failures; one client IP |
| Test data (synthetic) | rate.ui1@example.test; wrong password `Wrong-Pass-000` |
| Stage 10 change | New (UI): SCR-041 |

| Step | Action | Expected result |
|---|---|---|
| 1 | Submit 5 wrong-password sign-ins within one minute | Each shows the `INVALID_CREDENTIALS` message |
| 2 | Submit a 6th sign-in within the same minute | The rate-limited state (SCR-041) is shown; the response is 429 `RATE_LIMITED` with a `Retry-After` header; no session |
| 3 | After the `Retry-After` time, sign in with the correct password | Sign-in succeeds (5 failures are below the 10-failure lockout) |

### TC-334: Open console shows the session-ended state after the user is deactivated

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-015, REQ-FR-016 / AC-143, AC-017 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-041, SCR-033 |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Dispatcher dsp.leave1@example.test signed in with Live map (SCR-011) open; tenant admin signed in in a second browser |
| Test data (synthetic) | dsp.leave1@example.test; ta.alpha1@example.test |
| Stage 10 change | New (UI): SCR-041 |

| Step | Action | Expected result |
|---|---|---|
| 1 | As the tenant admin, deactivate dsp.leave1@example.test on Users (SCR-033) | The user shows as disabled |
| 2 | In the dispatcher's browser, open Trips or refresh the page | The request gets 401 `SESSION_REVOKED`; the session state (SCR-041) is shown and no tenant data is loaded |
| 3 | Observe the live map tab | No further position updates arrive over the live connection |

### TC-335: Deep links are guarded by sign-in, role and depot scope

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-001, REQ-FR-002 / AC-001, AC-002, AC-113 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-041, SCR-016, SCR-033 |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Trip TRP-SYN-0701 in Depot-B; dispatcher dsp.depa@example.test scoped to Depot-A only |
| Test data (synthetic) | dsp.depa@example.test / `Trk-Valid-Pass-24`; URLs of Trip detail TRP-SYN-0701 and of Users |
| Stage 10 change | New (UI): SCR-041 |

| Step | Action | Expected result |
|---|---|---|
| 1 | Signed out, open the Trip detail URL of TRP-SYN-0701 | No trip data is rendered; the request is 401; the user must sign in |
| 2 | Sign in as dsp.depa@example.test and open the Users URL | The request is 403; the access-denied state (SCR-041) is shown; no user data is rendered |
| 3 | Open the Trip detail URL of TRP-SYN-0701 | The request is 404 `NOT_FOUND`; the not-found state is shown, the same as for an id that does not exist |

### TC-336: Navigation offers no area the role is denied by the roles matrix

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002 / AC-002 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-010 to SCR-037, SCR-050 to SCR-058, SCR-071 to SCR-077 |
| Type | Permission |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | One synthetic user per role: PA, INS, TA, FM, DSP, ACC, MM, DRV, and an active support grant (SUP). Design spec: role visibility follows LLD §7 |
| Test data (synthetic) | pa1, ins1, ta1, fm1, dsp1, acc1, mm1, drv1 @example.test |
| Stage 10 change | New (UI): role-based navigation |

| Step | Action | Expected result |
|---|---|---|
| 1 | For each role, sign in and list every navigation entry | No entry leads to a screen whose read operation LLD §7 denies to that role. For example: DSP has no Users, Subscription, Dashboard, Reports, Tenants or Devices entry; ACC has no Live map, Alerts or Geofences entry; INS has only platform device screens (SCR-056 to SCR-058); DRV has only the driver workflow (SCR-071 to SCR-077) |
| 2 | For each role, open every entry shown | Each screen loads without a 403 |

### TC-337: Every list screen shows distinct empty, loading, error and paged states

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-031, REQ-FR-006 / AC-104, AC-006, AC-120 / Journey All · FLOW: Pending application flow (OI-01) · SCR-040, SCR-012, SCR-014, SCR-019, SCR-023, SCR-026, SCR-028, SCR-033, SCR-035, SCR-050, SCR-054, SCR-055, SCR-056 |
| Type | Positive |
| Priority | P3 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Tenant-Empty with no records; Tenant-A with at least 30 records per list; the test tool can delay or fail the list request (browser network interception) |
| Test data (synthetic) | Synthetic records in Tenant-A; data-driven run over each listed screen with the role that may read it (LLD §7) |
| Stage 10 change | New (UI): state matrix per list screen (extends TC-046) |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open the list in Tenant-Empty | The empty state (SCR-040) is shown, distinct from loading and error |
| 2 | Open the list with the list request delayed | The loading state is shown until data arrives |
| 3 | Open the list with the list request failed | The error state is shown; no stale or invented rows |
| 4 | Open the list in Tenant-A | 25 rows are shown on page 1 with the total count |
| 5 | Search, filter, sort on an allowed field and go to page 2 | Only matching rows are shown, in the chosen order, one page at a time |

### TC-338: Vehicle state is shown as a text label, not by colour alone

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-028 / AC-101 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR-010, SCR-011, SCR-023, SCR-024 |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Manual |
| Preconditions | Vehicles in each BR-010 state, including one stale; design spec: vehicle states use a label plus colour (BR-010) |
| Test data (synthetic) | TN01SY0001 to TN01SY0006 in Tenant-A |
| Stage 10 change | New (UI): WCAG 2.1 SC 1.4.1 |

| Step | Action | Expected result |
|---|---|---|
| 1 | View the vehicles on the dashboard, live map (map and list), vehicle list and vehicle detail | Each state and the stale flag have a visible text label next to the colour |
| 2 | View the same screens in a greyscale rendering | Every state can still be told apart by its label |

### TC-339: Live map list view is reachable and readable by keyboard and screen reader

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-035, REQ-NFR-028 / AC-175, AC-101 / Journey J3 · FLOW: Pending application flow (OI-01) · SCR-011 |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Manual |
| Preconditions | Fleet manager fm.alpha1@example.test with 3 live vehicles in scope; a screen reader (NVDA on Windows or VoiceOver on macOS) |
| Test data (synthetic) | TN01SY0011, TN01SY0012, TN01SY0013 |
| Stage 10 change | New (UI): accessible alternative to the map |

| Step | Action | Expected result |
|---|---|---|
| 1 | Using the keyboard only, move to the list-view control on the Live map and activate it | The list view opens without using a pointer |
| 2 | Read the list with the screen reader | The 3 vehicles are announced with registration number, depot, state, speed, ignition, stale flag and last update time, each with its column header |

### TC-340: Confirm arrival modal shows field errors and works by keyboard

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-052, REQ-FR-007, REQ-NFR-028 / AC-052, AC-200, AC-122, AC-101 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-016, SCR-017 |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Trip TRP-SYN-0801 in progress, actual start 09:00 IST today, start odometer 12,000 km; dispatcher dsp.alpha1@example.test |
| Test data (synthetic) | End odometer 11,999 / 12,150 km; end time 08:59 IST today / 1 hour in the future / now |
| Stage 10 change | New (UI): SCR-017 |

| Step | Action | Expected result |
|---|---|---|
| 1 | From Trip detail (SCR-016), open Confirm arrival (SCR-017) using the keyboard only | Every field and button in the modal can be reached and used by keyboard; focus never gets stuck |
| 2 | Enter end odometer 11,999 and end time now, and confirm | `ODOMETER_BELOW_START` is shown on the end-odometer field; the trip stays in progress |
| 3 | Enter end odometer 12,150 and end time 08:59 IST, and confirm | `END_BEFORE_START` is shown on the end-time field; the trip stays in progress |
| 4 | Enter an end time 1 hour in the future and confirm | `END_BEFORE_START` is shown on the end-time field; the trip stays in progress |
| 5 | Close the modal without confirming | The trip stays in progress |
| 6 | Reopen, enter 12,150 and now, and confirm | The trip is completed |

### TC-341: Cancel trip modal: reason boundaries and fleet-manager rule

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-053, REQ-FR-054, REQ-FR-007 / AC-053, AC-202, AC-203, AC-122 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-016, SCR-018 |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Planned trip TRP-SYN-0901 and dispatched trip TRP-SYN-0902; dispatcher dsp.alpha1@example.test; fleet manager fm.alpha1@example.test |
| Test data (synthetic) | Reasons: empty; `ab` (2); `abc` (3); 500 and 501 characters of `x` |
| Stage 10 change | New (UI): SCR-018 |

| Step | Action | Expected result |
|---|---|---|
| 1 | As dispatcher, open Cancel trip (SCR-018) on TRP-SYN-0901 and confirm with no reason | `REASON_REQUIRED` is shown on the reason field; the trip stays planned |
| 2 | Confirm with `ab`, then with 501 characters | `VALIDATION_FAILED` is shown on the reason field each time; the trip stays planned |
| 3 | Confirm with `abc` | The trip is cancelled |
| 4 | As dispatcher, try to cancel TRP-SYN-0902 with `abc` | `CANCEL_REQUIRES_FLEET_MANAGER` is shown; the trip stays dispatched |
| 5 | As fleet manager, cancel TRP-SYN-0902 with a 500-character reason | The trip is cancelled |

### TC-342: Trip reconciliation screen totals only approved expenses and keeps earlier records

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-062 / AC-062, AC-216, AC-217 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR-022 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Completed trip TRP-SYN-1001 with expenses: approved ₹1,200.00 and ₹800.00, submitted ₹500.00, rejected ₹300.00; trip TRP-SYN-1002 in progress; accounts user acc.alpha1@example.test |
| Test data (synthetic) | Later approved expense ₹250.00 on TRP-SYN-1001 |
| Stage 10 change | New (UI): SCR-022 |

| Step | Action | Expected result |
|---|---|---|
| 1 | Reconcile TRP-SYN-1001 on Trip reconciliation (SCR-022) | The record shows approved total ₹2,000.00 and count 2; submitted and rejected expenses are not included |
| 2 | Try to reconcile TRP-SYN-1002 | `TRIP_NOT_COMPLETED` is shown; nothing is saved |
| 3 | Approve the ₹250.00 expense on TRP-SYN-1001, then reconcile it again | A new record shows ₹2,250.00 and count 3; the earlier record (₹2,000.00, 2) is still kept |

### TC-343: Vehicle detail shows mileage as an estimate, or "insufficient data"

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-063, REQ-NFR-021 / AC-063, AC-218, AC-219, AC-096 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR-024 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Vehicle TN01SY0021 with approved full-fill fuel entries at 1,000, 1,400 and 1,800 km (40 L and 50 L on the second and third); vehicle TN01SY0022 with 1 approved fuel entry in the period; fleet manager fm.alpha1@example.test |
| Test data (synthetic) | Period covering all entries |
| Stage 10 change | New (UI): SCR-024 mileage |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open Vehicle detail (SCR-024) for TN01SY0021 and view mileage for the period | 8.89 km/L is shown (800 km ÷ 90 L, 2 dp half-up per Q-34), labelled "Estimate" |
| 2 | Open TN01SY0022 for the same period | No mileage value is shown; the reason "insufficient data" is shown |

### TC-344: Register vehicle at the subscription limit shows VEHICLE_LIMIT_REACHED

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-077, REQ-FR-007 / AC-076, AC-240, AC-122 / Journey J2 · FLOW: Pending application flow (OI-01) · SCR-025, SCR-023 |
| Type | Negative |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Tenant-A subscribed for 5 vehicles with 5 active; fleet manager fm.alpha1@example.test |
| Test data (synthetic) | New registration TN01SY0099 |
| Stage 10 change | New (UI): SCR-025 |

| Step | Action | Expected result |
|---|---|---|
| 1 | On Register vehicle (SCR-025), submit TN01SY0099 | `VEHICLE_LIMIT_REACHED` is shown; no vehicle is created |
| 2 | Open Vehicles (SCR-023) | TN01SY0099 is not listed; the active count is still 5 |

### TC-345: Onboard tenant form: name length and duplicate name errors

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-011, REQ-FR-007 / AC-133, AC-122 / Journey J1 · FLOW: Pending application flow (OI-01) · SCR-051, SCR-050 |
| Type | Boundary |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Platform admin pa.alpha1@example.test signed in; tenant "Synthetic Freight One" exists |
| Test data (synthetic) | Names: `A` (1); `Ab` (2); 120 and 121 characters; `Synthetic Freight One` |
| Stage 10 change | New (UI): SCR-051 |

| Step | Action | Expected result |
|---|---|---|
| 1 | On Onboard tenant (SCR-051), submit name `A` with valid other fields | `VALIDATION_FAILED` is shown on the name field; nothing is created |
| 2 | Submit a 121-character name | `VALIDATION_FAILED` is shown on the name field |
| 3 | Submit `Synthetic Freight One` | `DUPLICATE_TENANT` is shown on the name field |
| 4 | Submit `Ab`, then a 120-character name (each with a new admin email) | Both tenants are created and appear on Tenants (SCR-050) |

### TC-346: Support grant form: reason length and 8-hour limit

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-004, REQ-FR-007 / AC-116, AC-122 / Journey — (support) · FLOW: Pending application flow (OI-01) · SCR-052 |
| Type | Boundary |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Platform admin pa.alpha1@example.test; Tenant-A detail (SCR-052) open |
| Test data (synthetic) | Reasons of 9, 10, 500, 501 characters; end times start + 8 h and start + 8 h 1 min |
| Stage 10 change | New (UI): SCR-052 support grant |

| Step | Action | Expected result |
|---|---|---|
| 1 | Create a grant with a 9-character reason, then with a 501-character reason | `VALIDATION_FAILED` is shown on the reason field each time; no grant is created |
| 2 | Create a grant with a 10-character reason ending at start + 8 h 1 min | `VALIDATION_FAILED` is shown on the end field; no grant is created |
| 3 | Create a grant with a 500-character reason ending at start + 8 h | The grant is created |

### TC-347: Support access view is read-only, masks the licence and ends with the grant

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-004, REQ-NFR-009, REQ-NFR-011 / AC-004, AC-117, AC-118, AC-255 / Journey — (support) · FLOW: Pending application flow (OI-01) · SCR-037, SCR-052 |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Active support grant for Tenant-A held by pa.alpha1@example.test; driver record with licence `TN0120190001234` in Tenant-A |
| Test data (synthetic) | Vehicle TN01SY0031; licence `TN0120190001234` |
| Stage 10 change | New (UI): SCR-037 |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open the support access view (SCR-037) for Tenant-A | Tenant data is shown read-only |
| 2 | Open the driver record | Only the last 4 characters of the licence are shown (`••••••1234`) |
| 3 | Attempt a change (for example block TN01SY0031) by any route the screen allows, or by a direct request | It is refused with 403 `SUPPORT_GRANT_READ_ONLY`; nothing changes |
| 4 | End the grant early on Tenant detail (SCR-052), then reload the support view | The request is refused with 403 `SUPPORT_GRANT_EXPIRED`; no tenant data is shown |
| 5 | Check the audit trail | The accesses, and the start and end of the grant, are recorded with actor and time |

### TC-348: Subscription change request: submit on Subscription, close on Change requests

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-076, REQ-FR-007 / AC-075, AC-238, AC-239, AC-122 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR-036, SCR-055 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Tenant-A on a plan for 20 vehicles; tenant admin ta.alpha1@example.test; platform admin pa.alpha1@example.test |
| Test data (synthetic) | Requested vehicle count 30; notes of 1,000 and 1,001 characters |
| Stage 10 change | New (UI): SCR-036, SCR-055 |

| Step | Action | Expected result |
|---|---|---|
| 1 | As tenant admin, open Subscription (SCR-036) | The plan and the vehicle count (20) are shown |
| 2 | Submit a change request with no plan and no vehicle count | `VALIDATION_FAILED` is shown; nothing is recorded |
| 3 | Submit count 30 with a 1,001-character note | `VALIDATION_FAILED` is shown on the note field |
| 4 | Submit count 30 with a 1,000-character note | The request is recorded |
| 5 | As platform admin, open Change requests (SCR-055) and close it with a note | Its status becomes closed |
| 6 | Close it again | `INVALID_STATE_TRANSITION` is shown |
| 7 | As tenant admin, reopen Subscription | The vehicle count is still 20 |

### TC-349: Statement screen shows day lines, subtotal, GST and total

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-079 / AC-078, AC-244 / Journey J7 · FLOW: Pending application flow (OI-01) · SCR-053 |
| Type | Positive |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | **Blocked — Pending Q-9.2** (GST rate and statement fields). A completed month of daily snapshots for Tenant-A; monthly unit price set; platform admin pa.alpha1@example.test |
| Test data (synthetic) | Month with 30 days; unit price ₹300.00 per vehicle per month |
| Stage 10 change | New (UI): SCR-053 |

| Step | Action | Expected result |
|---|---|---|
| 1 | Generate the statement on demand and open it (SCR-053) | One line per day with date, count, unit price and day charge |
| 2 | Read the subtotal | The sum of day charges, rounded once to 2 decimals |
| 3 | Read GST, the required statement fields and the total | Pending Q-9.2 |

### TC-350: Notifications panel shows own notifications and marks one read

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-043, REQ-FR-068 / AC-129, AC-130 / Journey J3, J6 · FLOW: Pending application flow (OI-01) · SCR-032 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Dispatcher dsp.alpha1@example.test with 2 unread notifications; dispatcher dsp.alpha2@example.test with 1 notification |
| Test data (synthetic) | Synthetic geofence-exit alert notifications |
| Stage 10 change | New (UI): SCR-032 |

| Step | Action | Expected result |
|---|---|---|
| 1 | As dsp.alpha1, open the Notifications panel (SCR-032) | Only the 2 notifications addressed to dsp.alpha1 are shown |
| 2 | Mark one as read | It shows as read; the other stays unread |

### TC-351: Unexpected server fault shows only the generic message

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-007, REQ-NFR-008 / AC-121, AC-089 / Journey All · FLOW: Pending application flow (OI-01) · SCR-039 |
| Type | Error path |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | The test tool returns a 500 `INTERNAL_ERROR` envelope (as in LLD §9) for one request (browser network interception) |
| Test data (synthetic) | Vehicles list request on SCR-023 |
| Stage 10 change | New (UI): SCR-039 |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open Vehicles with the request returning 500 `INTERNAL_ERROR` | The error banner (SCR-039) shows "Something went wrong. Please try again." |
| 2 | Inspect the visible page | No stack trace, internal detail or secret is shown |

### TC-352: Driver workflow fits a 390 px phone and reflows without loss

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-027, REQ-NFR-028 / AC-100, AC-101 / Journey J4, J5 · FLOW: Pending application flow (OI-01) · SCR-070 to SCR-077 |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Manual |
| Preconditions | Driver drv.alpha5@example.test with one trip in progress, one rejected expense; Android and iOS mobile browsers (latest two) |
| Test data (synthetic) | Long place name of 200 characters on a stop; long category note of 500 characters |
| Stage 10 change | New (UI): driver viewport 390 × 844 from the design spec |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open each driver screen (SCR-070 to SCR-077) at 390 × 844 | No horizontal scrolling; no clipped or overlapping content; long text wraps |
| 2 | Repeat at 320 CSS px width | Content reflows with no loss of information or function (WCAG 2.1 SC 1.4.10) |
| 3 | Increase text size to 200% | Text stays readable with no loss of content or function (SC 1.4.4) |
| 4 | Rotate to landscape | Every screen still works (SC 1.3.4) |

### TC-353: Driver signs out from Account and the session cannot be reused

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-016, REQ-NFR-009 / AC-017, AC-090 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-077, SCR-070 |
| Type | Positive |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Driver drv.alpha5@example.test signed in at 390 × 844; the driver has a licence number on their driver record |
| Test data (synthetic) | — |
| Stage 10 change | New (UI): SCR-077; step 1 added from Q-39 answer (no licence on SCR-077) |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open Account (SCR-077) | No licence number is shown, in full or masked (Q-39) |
| 2 | Sign out | Driver sign-in (SCR-070) is shown |
| 3 | Press the browser Back button | No trip or expense data is shown |
| 4 | Replay the old session's refresh request | It is refused |

### TC-354: Key forms work by keyboard alone with visible focus

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-028 / AC-101 / Journey All · FLOW: Pending application flow (OI-01) · SCR-001, SCR-003, SCR-004, SCR-005, SCR-006, SCR-015, SCR-017, SCR-018, SCR-021, SCR-025, SCR-029, SCR-030, SCR-034, SCR-038, SCR-051, SCR-075 |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Manual |
| Preconditions | A user with the role for each form (LLD §7) |
| Test data (synthetic) | Valid synthetic values for each form |
| Stage 10 change | New (UI): WCAG 2.1 SC 2.1.1, 2.1.2, 2.4.3, 2.4.7 |

| Step | Action | Expected result |
|---|---|---|
| 1 | Complete each form using the keyboard only | Every field, option and button can be reached and used by keyboard (2.1.1); focus never gets stuck (2.1.2) |
| 2 | Tab through each form | Focus moves in a logical order (2.4.3) and is always visible (2.4.7) |
| 3 | Trigger the unsaved-changes modal (SCR-038) and choose each option by keyboard | Both options work by keyboard; Stay keeps the entered values |

### TC-355: Form fields and errors are announced to screen readers

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-028, REQ-FR-007 / AC-101, AC-122 / Journey All · FLOW: Pending application flow (OI-01) · SCR-001b, SCR-015, SCR-021, SCR-025, SCR-034, SCR-075, SCR-039 |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Manual |
| Preconditions | Screen reader (NVDA on Windows, VoiceOver on macOS and iOS, TalkBack on Android) |
| Test data (synthetic) | Invalid values that produce server field errors on each form |
| Stage 10 change | New (UI): WCAG 2.1 SC 1.3.1, 3.3.1, 3.3.2, 4.1.2, 4.1.3 |

| Step | Action | Expected result |
|---|---|---|
| 1 | Move through each form's fields | Each field is announced with its label, role and required state |
| 2 | Submit invalid values | Each error is shown in text next to its field and is announced; the field is identified as in error |
| 3 | Trigger a conflict or error banner (SCR-039) | The banner message is announced without moving focus |

### TC-356: Text and control contrast meets WCAG 2.1 AA

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-028 / AC-101 / Journey All · FLOW: Pending application flow (OI-01) · All SCR |
| Type | NFR |
| Priority | P3 (proposed) |
| Platform | Web |
| Automation | Manual |
| Preconditions | Built screens in UAT. The palette is provisional (design spec v0.1); rerun this case when the brand is confirmed |
| Test data (synthetic) | — |
| Stage 10 change | New (UI): WCAG 2.1 SC 1.4.3, 1.4.11 |

| Step | Action | Expected result |
|---|---|---|
| 1 | Measure text contrast on every screen, including disabled-looking but active text, status labels and banners | At least 4.5:1 for normal text and 3:1 for large text |
| 2 | Measure the contrast of field borders, focus indicators, icons that carry meaning and map markers | At least 3:1 against adjacent colours |

### TC-357: Read-only roles cannot act on screens they can only read

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-002, REQ-FR-057 / AC-002, AC-209 / Journey J3, J4, J5, J6 · FLOW: Pending application flow (OI-01) · SCR-012, SCR-013, SCR-016, SCR-019, SCR-024, SCR-028 |
| Type | Permission |
| Priority | P1 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | fm1, acc1, dsp1, mm1 @example.test in Tenant-A; an open alert, a planned trip, a vehicle and a service schedule in their scope |
| Test data (synthetic) | Data-driven per LLD §7: FM on Alerts (acknowledge, resolve) and Geofences (create); ACC on Trip detail (dispatch, complete); DSP, ACC, MM on Vehicle detail (block, edit); FM, DSP on Maintenance (create schedule); FM, DSP, MM on Fuel & expenses (record fuel or expense) |
| Stage 10 change | New (UI): read-only role behaviour per screen |

| Step | Action | Expected result |
|---|---|---|
| 1 | For each role and screen pair, look for the write action | The action is not offered |
| 2 | Send the same write operation directly with that user's session | It is refused with 403; the record is unchanged |

### TC-358: Closed trip detail offers no state change and no reopen

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-055 / AC-204 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-016, SCR-072 |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Completed trip TRP-SYN-1101 and cancelled trip TRP-SYN-1102; dispatcher dsp.alpha1@example.test; assigned driver drv.alpha5@example.test |
| Test data (synthetic) | — |
| Stage 10 change | New (UI): SCR-016, SCR-072 |

| Step | Action | Expected result |
|---|---|---|
| 1 | As dispatcher, open each trip on Trip detail (SCR-016) | No dispatch, complete, cancel, add-stop or reopen action is offered |
| 2 | As the driver, open each trip on Trip detail (SCR-072) | No start, add-stop or reopen action is offered |
| 3 | Send `cancelTrip` directly for TRP-SYN-1101 | 409 `TRIP_CLOSED`; the trip is unchanged |

### TC-359: Expense evidence upload errors are shown on the evidence field

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-056, REQ-NFR-006, REQ-FR-007 / AC-206, AC-122 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR-075, SCR-076, SCR-021 |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Driver drv.alpha5@example.test (390 × 844) with an in-progress trip and a rejected expense; accounts user acc.alpha1@example.test. Whether evidence is mandatory stays Pending Q-6.1 and is not tested here |
| Test data (synthetic) | `receipt-big.pdf` (10.5 MB); `receipt.jpg` that is a text file inside; valid `receipt-ok.png` (200 KB) |
| Stage 10 change | New (UI): SCR-075, SCR-076, SCR-021 |

| Step | Action | Expected result |
|---|---|---|
| 1 | On Submit expense (SCR-075), attach `receipt-big.pdf` and submit | `FILE_TOO_LARGE` is shown on the evidence field; nothing is saved |
| 2 | Attach `receipt.jpg` and submit | `FILE_TYPE_NOT_ALLOWED` is shown on the evidence field |
| 3 | Repeat steps 1–2 on the rejected expense (SCR-076) and, as accounts, on Record fuel / expense (SCR-021) | The same messages are shown |
| 4 | Attach `receipt-ok.png` and submit | The expense is submitted |

### TC-360: Record fuel form shows missing-litres and negative-odometer errors

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-057, REQ-FR-058, REQ-FR-007 / AC-208, AC-122 / Journey J5 · FLOW: Pending application flow (OI-01) · SCR-021 |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | Accounts user acc.alpha1@example.test; vehicle TN01SY0041 |
| Test data (synthetic) | Litres empty / 42.5; odometer −1 / empty / 15,320 km; amount ₹4,250.00 |
| Stage 10 change | New (UI): SCR-021 |

| Step | Action | Expected result |
|---|---|---|
| 1 | On Record fuel / expense (SCR-021), submit fuel with litres empty | `VALIDATION_FAILED` is shown on the litres field; nothing is saved |
| 2 | Submit with odometer empty, then −1 | `VALIDATION_FAILED` is shown on the odometer field each time |
| 3 | Submit 42.5 L at 15,320 km | The fuel entry is saved |

### TC-361: Add stop form on a phone: validation and automatic position

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-FR-051 / AC-051, AC-197, AC-198 / Journey J4 · FLOW: Pending application flow (OI-01) · SCR-073, SCR-072 |
| Type | Negative |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | **Blocked — Pending Q-7.4** (who records stops). Trip TRP-SYN-1201 in progress, actual start 10:00 IST today, vehicle with a live position; 390 × 844 |
| Test data (synthetic) | Place `A` (1), `Ab` (2), 200 and 201 characters; arrival 09:59 IST / now; departure before arrival |
| Stage 10 change | New (UI): SCR-073 |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open Add stop (SCR-073) | There is no field for typing a position |
| 2 | Submit place `A`, then 201 characters, with arrival now | `VALIDATION_FAILED` is shown on the place field each time |
| 3 | Submit place `Ab` with arrival 09:59 IST | `VALIDATION_FAILED` is shown on the arrival field |
| 4 | Submit a departure before the arrival | `DEPARTED_BEFORE_ARRIVED` is shown on the departure field |
| 5 | Submit a 200-character place with arrival now | The stop is saved with the vehicle's live position |

### TC-362: Console screens fit 1280 px without horizontal scrolling

| Field | Value |
|---|---|
| REQ / AC / FLOW | REQ-NFR-027 / AC-100 / Journey All · FLOW: Pending application flow (OI-01) · SCR-001 to SCR-041, SCR-050 to SCR-058 |
| Type | NFR |
| Priority | P2 (proposed) |
| Platform | Web |
| Automation | Playwright (candidate; no skeleton yet) |
| Preconditions | One user per console role (LLD §7); records with long values in Tenant-A; minimum console width 1280 px (Q-39) |
| Test data (synthetic) | Tenant name of 120 characters; depot name of maximum length; 200-character stop place; 500-character expense note |
| Stage 10 change | New (UI): console breakpoint from Q-39 |

| Step | Action | Expected result |
|---|---|---|
| 1 | Open every console screen and modal at 1280 × 800 | No horizontal page scrolling; no clipped or overlapping content |
| 2 | Open the screens that show the long test values | Long values wrap or are shortened with the full value still available; nothing overlaps |
| 3 | Repeat step 1 at 1920 × 1080 | The layout still works with no overlap |

## 3. Traceability matrix

| REQ | AC | TC(s) |
|---|---|---|
| REQ-FR-083 | AC-011 | TC-001, TC-002, TC-332 |
| REQ-FR-083 | AC-105 | TC-002, TC-003, TC-330 |
| REQ-FR-083 | AC-106 | TC-004, TC-330 |
| REQ-FR-001, -083 | AC-107 | TC-005, TC-006 |
| REQ-FR-083 | AC-108 | TC-007, TC-008, TC-329 |
| REQ-FR-083, -016 | AC-109 | TC-009, TC-010, TC-329 |
| REQ-NFR-003 | AC-084 | TC-011, TC-012, TC-013 |
| REQ-NFR-003 | AC-110 | TC-014, TC-015 |
| REQ-NFR-003 | AC-111 | TC-015, TC-016, TC-017, TC-331 |
| REQ-NFR-003 | AC-112 | TC-018, TC-332 |
| REQ-FR-001 | AC-001 | TC-019, TC-020, TC-021, TC-335 |
| REQ-FR-002 | AC-002 | TC-022, TC-023, TC-024, TC-025, TC-026, TC-027, TC-028, TC-029, TC-030, TC-335, TC-336, TC-357 |
| REQ-FR-001 | AC-113 | TC-031, TC-032, TC-033, TC-335 |
| REQ-FR-001, -013 | AC-114 | TC-033, TC-034 |
| REQ-FR-003 | AC-003 | TC-035, TC-036, TC-332 |
| REQ-FR-003 | AC-115 | TC-037 |
| REQ-FR-004 | AC-004 | TC-038, TC-347 |
| REQ-FR-004 | AC-116 | TC-039, TC-346 |
| REQ-FR-004 | AC-117 | TC-040, TC-347 |
| REQ-FR-004; REQ-NFR-011 | AC-118 | TC-041, TC-347 |
| REQ-FR-005 | AC-005 | TC-042 |
| REQ-FR-005 | AC-119 | TC-043 |
| REQ-FR-006 | AC-006 | TC-044, TC-045, TC-337 |
| REQ-NFR-031 | AC-104 | TC-046, TC-047, TC-337 |
| REQ-FR-006 | AC-120 | TC-048, TC-049, TC-050, TC-337 |
| REQ-FR-007 | AC-007 | TC-051 |
| REQ-NFR-008 | AC-089 | TC-052, TC-351 |
| REQ-FR-007; REQ-NFR-008 | AC-121 | TC-053, TC-351 |
| REQ-FR-007 | AC-122 | TC-054, TC-329, TC-330, TC-331, TC-340, TC-341, TC-344, TC-345, TC-346, TC-348, TC-355, TC-359, TC-360 |
| REQ-FR-008 | AC-008 | TC-055, TC-056 |
| REQ-FR-008 | AC-123 | TC-057 |
| REQ-FR-009 | AC-009 | TC-058 |
| REQ-FR-009 | AC-124 | TC-059 |
| REQ-FR-009 | AC-125 | TC-060 |
| REQ-FR-009 | AC-126 | TC-061 |
| REQ-FR-009 | AC-127 | TC-062 |
| REQ-FR-010 | AC-010 | TC-063 |
| REQ-FR-010 | AC-128 | TC-064, TC-065 |
| REQ-FR-043, -068 | AC-129 | TC-066, TC-350 |
| REQ-FR-043 | AC-130 | TC-067, TC-350 |
| REQ-FR-043 | AC-131 | TC-068 |
| REQ-FR-011 | AC-012 | TC-069, TC-070 |
| REQ-FR-011, -075 | AC-132 | TC-071, TC-072 |
| REQ-FR-011 | AC-133 | TC-073, TC-345 |
| REQ-FR-002, -011 | AC-134 | TC-074 |
| REQ-FR-012 | AC-013 | TC-075, TC-076 |
| REQ-FR-012 | AC-135 | TC-077, TC-078 |
| REQ-FR-012 | AC-136 | TC-079 |
| REQ-FR-012, -003 | AC-137 | TC-080 |
| REQ-FR-013 | AC-014 | TC-081, TC-082 |
| REQ-FR-013 | AC-138 | TC-082 |
| REQ-FR-013 | AC-139 | TC-083 |
| REQ-FR-013, -015 | AC-140 | TC-084 |
| REQ-FR-014 | AC-015 | TC-085, TC-086 |
| REQ-FR-014 | AC-141 | TC-087 |
| REQ-FR-014 | AC-142 | TC-088 |
| REQ-FR-015 | AC-016 | TC-089 |
| REQ-FR-016 | AC-017 | TC-090, TC-334, TC-353 |
| REQ-FR-015, -016; REQ-NFR-011 | AC-143 | TC-091, TC-334 |
| REQ-FR-015 | AC-144 | TC-092 |
| REQ-FR-016 | AC-145 | TC-093, TC-094 |
| REQ-FR-017 | AC-018 | TC-095, TC-096 |
| REQ-FR-018 | AC-019 | TC-097 |
| REQ-FR-017, -018 | AC-146 | TC-098 |
| REQ-FR-017 | AC-147 | TC-099 |
| REQ-FR-002 | AC-148 | TC-100 |
| REQ-FR-019 | AC-020 | TC-101, TC-102 |
| REQ-FR-020 | AC-021 | TC-103 |
| REQ-FR-019 | AC-149 | TC-104 |
| REQ-FR-020 | AC-150 | TC-105 |
| REQ-FR-021 | AC-022 | TC-106, TC-107 |
| REQ-FR-021 | AC-151 | TC-108 |
| REQ-FR-021 | AC-152 | TC-109 |
| REQ-FR-022 | AC-023 | TC-110 |
| REQ-FR-022 | AC-153 | TC-111 |
| REQ-FR-022, -036 | AC-154 | TC-112 |
| REQ-FR-023 | AC-024 | TC-113, TC-114 |
| REQ-FR-023 | AC-155 | TC-115 |
| REQ-FR-023 | AC-156 | TC-116 |
| REQ-FR-023; REQ-NFR-011 | AC-157 | TC-117 |
| BR-003 | AC-158 | TC-118 |
| BR-003 | AC-159 | TC-119 |
| REQ-FR-047, -077 | AC-160 | TC-120, TC-121 |
| REQ-FR-024 | AC-025 | TC-122 |
| REQ-FR-024 | AC-161 | TC-123 |
| REQ-FR-002 | AC-162 | TC-124 |
| REQ-FR-025 | AC-026 | TC-125, TC-126 |
| REQ-FR-026 | AC-027 | TC-127 |
| REQ-FR-025; REQ-NFR-001 | AC-163 | TC-128 |
| REQ-FR-025, -026 | AC-164 | TC-127, TC-129 |
| REQ-FR-025; BR-005; REQ-NFR-011 | AC-165 | TC-130 |
| REQ-FR-027 | AC-028 | TC-131 |
| REQ-FR-027 | AC-166 | TC-132 |
| REQ-FR-028 | AC-029 | TC-133, TC-134 |
| REQ-FR-028; REQ-NFR-011 | AC-167 | TC-135 |
| BR-005; REQ-FR-029 | AC-168 | TC-136 |
| REQ-FR-029 | AC-030 | TC-137 |
| REQ-FR-029 | AC-169 | TC-138 |
| REQ-FR-030 | AC-031 | TC-139 |
| REQ-FR-030; REQ-NFR-002 | AC-170 | TC-140, TC-141 |
| REQ-NFR-017 | AC-171 | TC-142 |
| REQ-FR-031 | AC-032 | TC-143 |
| REQ-FR-032 | AC-033 | TC-144 |
| REQ-FR-033 | AC-034 | TC-145 |
| REQ-FR-032; REQ-NFR-030 | AC-172 | TC-146 |
| REQ-FR-034; REQ-NFR-017 | AC-035 | TC-147 |
| REQ-FR-034, -042 | AC-173 | TC-148 |
| REQ-FR-035 | AC-036 | TC-149, TC-150 |
| REQ-FR-036 | AC-037 | TC-151 |
| REQ-FR-035; REQ-NFR-001 | AC-174 | TC-152 |
| REQ-FR-035; REQ-NFR-028 | AC-175 | TC-153, TC-339 |
| REQ-FR-002 | AC-176 | TC-154 |
| REQ-FR-037 | AC-038 | TC-155 |
| REQ-FR-038 | AC-039 | TC-156 |
| REQ-FR-037, -038 | AC-177 | TC-157 |
| REQ-FR-038 | AC-178 | TC-158 |
| REQ-FR-040 | AC-040 | TC-159, TC-160 |
| REQ-FR-040 | AC-179 | TC-160, TC-161 |
| REQ-FR-040 | AC-180 | TC-162 |
| REQ-FR-040; BR-003 | AC-181 | TC-163 |
| REQ-FR-041 | AC-041 | TC-164, TC-165 |
| REQ-FR-041 | AC-182 | TC-165, TC-166 |
| REQ-FR-041 | AC-183 | TC-167 |
| REQ-FR-042 | AC-042 | TC-168 |
| REQ-FR-042 | AC-184 | TC-169 |
| REQ-FR-042 | AC-185 | TC-170 |
| REQ-FR-043 | AC-043 | TC-171, TC-172 |
| REQ-FR-043 | AC-186 | TC-173 |
| REQ-FR-043; BR-009 | AC-187 | TC-174 |
| REQ-FR-044 | AC-044 | TC-175 |
| REQ-FR-045 | AC-045 | TC-176 |
| REQ-FR-044 | AC-188 | TC-177 |
| REQ-FR-002, -044; REQ-NFR-011 | AC-189 | TC-178 |
| REQ-FR-046 | AC-046 | TC-179, TC-180 |
| REQ-FR-047 | AC-047 | TC-114, TC-181 |
| REQ-FR-048 | AC-048 | TC-182 |
| REQ-FR-046 | AC-190 | TC-183 |
| REQ-FR-046 | AC-191 | TC-184 |
| REQ-FR-048 | AC-192 | TC-182, TC-185 |
| REQ-FR-049 | AC-049 | TC-186 |
| REQ-FR-049, -052 | AC-193 | TC-187 |
| REQ-FR-047, -048 | AC-194 | TC-188 |
| REQ-FR-049; BR-006 | AC-195 | TC-189 |
| REQ-FR-050 | AC-050 | TC-190, TC-191, TC-192 |
| REQ-FR-050; BR-006 | AC-196 | TC-190, TC-192, TC-193 |
| REQ-FR-051 | AC-051 | TC-194, TC-361 |
| REQ-FR-051 | AC-197 | TC-195, TC-361 |
| REQ-FR-051 | AC-198 | TC-196, TC-361 |
| REQ-FR-051 | AC-199 | TC-197 |
| REQ-FR-052 | AC-052 | TC-198, TC-199, TC-340 |
| REQ-FR-052 | AC-200 | TC-200, TC-201, TC-340 |
| REQ-FR-052, -065 | AC-201 | TC-202 |
| REQ-FR-053 | AC-053 | TC-203, TC-341 |
| REQ-FR-054 | AC-054 | TC-204 |
| REQ-FR-053 | AC-202 | TC-205, TC-341 |
| REQ-FR-054; REQ-NFR-011 | AC-203 | TC-204, TC-206, TC-207, TC-341 |
| REQ-FR-055 | AC-055 | TC-208 |
| REQ-FR-055 | AC-204 | TC-208, TC-358 |
| REQ-FR-056 | AC-056 | TC-209, TC-210, TC-211 |
| REQ-FR-056, -003 | AC-205 | TC-212, TC-213 |
| REQ-FR-056; REQ-NFR-006 | AC-206 | TC-214, TC-359 |
| REQ-FR-056 | AC-207 | TC-215 |
| REQ-FR-057 | AC-057 | TC-216, TC-217 |
| REQ-FR-058 | AC-058 | TC-218 |
| REQ-FR-057, -058 | AC-208 | TC-219, TC-360 |
| REQ-FR-057; BR-001 | AC-209 | TC-220, TC-357 |
| REQ-FR-059 | AC-059 | TC-221, TC-222 |
| REQ-FR-059 | AC-210 | TC-222, TC-223 |
| REQ-FR-059; REQ-NFR-011 | AC-211 | TC-224 |
| REQ-FR-059; REQ-NFR-006 | AC-212 | TC-225 |
| REQ-FR-060 | AC-060 | TC-226 |
| REQ-FR-060 | AC-213 | TC-226 |
| REQ-FR-060, -073 | AC-214 | TC-227 |
| REQ-FR-061 | AC-061 | TC-228, TC-229 |
| REQ-FR-061 | AC-215 | TC-230 |
| REQ-FR-062 | AC-062 | TC-231, TC-342 |
| REQ-FR-062 | AC-216 | TC-232, TC-342 |
| REQ-FR-062 | AC-217 | TC-233, TC-342 |
| REQ-FR-063 | AC-063 | TC-234, TC-235, TC-236, TC-343 |
| REQ-FR-063 | AC-218 | TC-235, TC-343 |
| REQ-FR-063 | AC-219 | TC-237, TC-343 |
| REQ-FR-064 | AC-064 | TC-238, TC-239 |
| REQ-FR-064 | AC-220 | TC-239, TC-240 |
| REQ-FR-064; BR-001 | AC-221 | TC-241 |
| REQ-FR-065 | AC-065 | TC-242, TC-243 |
| REQ-FR-065 | AC-222 | TC-242, TC-243 |
| REQ-FR-065; BR-013 | AC-223 | TC-244 |
| REQ-FR-066 | AC-066 | TC-245 |
| REQ-FR-067 | AC-067 | TC-245 |
| REQ-FR-066 | AC-224 | TC-246 |
| REQ-FR-067 | AC-225 | TC-247, TC-248 |
| REQ-FR-066 | AC-226 | TC-249 |
| REQ-FR-068 | AC-068 | TC-250 |
| REQ-FR-068 | AC-227 | TC-251 |
| REQ-FR-068 | AC-228 | TC-252 |
| REQ-FR-069 | AC-069 | TC-253, TC-254 |
| REQ-FR-071 | AC-071 | TC-255, TC-256, TC-257 |
| REQ-FR-069 | AC-229 | TC-258 |
| REQ-FR-071, -072 | AC-230 | TC-256 |
| REQ-FR-070 | AC-070 | TC-259 |
| REQ-FR-072 | AC-072 | TC-260, TC-261 |
| REQ-FR-070; REQ-NFR-006 | AC-231 | TC-262 |
| REQ-FR-070 | AC-232 | TC-263 |
| REQ-FR-070 | AC-233 | TC-264, TC-265 |
| REQ-FR-072 | AC-234 | TC-266 |
| REQ-FR-073 | AC-073 | TC-267 |
| REQ-FR-073 | AC-235 | TC-268 |
| REQ-FR-075 | AC-074 | TC-269, TC-270 |
| REQ-FR-082 | AC-081 | TC-271 |
| REQ-FR-075 | AC-236 | TC-272 |
| REQ-FR-075; REQ-NFR-011 | AC-237 | TC-273 |
| REQ-FR-076 | AC-075 | TC-274, TC-275, TC-348 |
| REQ-FR-076 | AC-238 | TC-276, TC-348 |
| REQ-FR-076 | AC-239 | TC-277, TC-348 |
| REQ-FR-077 | AC-076 | TC-278, TC-344 |
| REQ-FR-077 | AC-240 | TC-278, TC-279, TC-344 |
| REQ-FR-077, -080 | AC-241 | TC-280 |
| REQ-FR-078 | AC-077 | TC-281, TC-282 |
| REQ-FR-078 | AC-242 | TC-283 |
| REQ-FR-078 | AC-243 | TC-284 |
| REQ-FR-079 | AC-078 | TC-285, TC-349 |
| REQ-FR-079 | AC-244 | TC-286, TC-287, TC-349 |
| REQ-FR-079 | AC-245 | TC-288 |
| REQ-FR-079 | AC-246 | TC-289 |
| REQ-FR-080 | AC-079 | TC-290 |
| REQ-FR-080 | AC-247 | TC-291 |
| REQ-FR-081 | AC-080 | TC-292, TC-293 |
| REQ-FR-081 | AC-248 | TC-294 |
| REQ-FR-081 | AC-249 | TC-295 |
| REQ-NFR-001 | AC-082 | TC-296 |
| REQ-NFR-002 | AC-083 | TC-297 |
| REQ-NFR-001 | AC-250 | TC-298 |
| REQ-NFR-002 | AC-251 | TC-299 |
| REQ-NFR-004 | AC-085 | TC-300, TC-301 |
| REQ-NFR-005 | AC-086 | TC-302 |
| REQ-NFR-006 | AC-087 | TC-303 |
| REQ-NFR-006 | AC-252 | TC-304 |
| REQ-NFR-007 | AC-088 | TC-305, TC-306 |
| REQ-NFR-007 | AC-253 | TC-307, TC-333 |
| REQ-NFR-007 | AC-254 | TC-308 |
| REQ-NFR-009 | AC-090 | TC-309, TC-310, TC-353 |
| REQ-NFR-009 | AC-255 | TC-310, TC-311, TC-347 |
| REQ-NFR-010 | AC-091 | TC-312 |
| REQ-NFR-011 | AC-092 | TC-313 |
| REQ-NFR-011 | AC-256 | TC-314 |
| REQ-NFR-011 | AC-257 | TC-315 |
| REQ-NFR-016 | AC-093 | TC-316 |
| REQ-NFR-019 | AC-094 | TC-317 |
| REQ-NFR-020 | AC-095 | TC-318 |
| REQ-NFR-021 | AC-096 | TC-319, TC-343 |
| REQ-NFR-020 | AC-258 | TC-320 |
| REQ-NFR-022 | AC-097 | TC-321 |
| REQ-NFR-022 | AC-259 | TC-322 |
| REQ-NFR-025 | AC-098 | TC-323 |
| REQ-NFR-026 | AC-099 | TC-324 |
| REQ-NFR-027 | AC-100 | TC-325, TC-352, TC-362 |
| REQ-NFR-028 | AC-101 | TC-326, TC-338, TC-339, TC-340, TC-352, TC-354, TC-355, TC-356 |
| REQ-NFR-029 | AC-102 | TC-327 |
| REQ-NFR-030 | AC-103 | TC-328 |

### 3.1 Screen traceability (Stage 10)

Every screen in UI Design v0.1 has at least one case. TC-324, TC-325, TC-326 and TC-356 apply to every screen, and TC-362 to every console screen (SCR-001 to SCR-041, SCR-050 to SCR-058); they are not repeated per row.

| SCR | Screen | Stories (design spec) | TC(s) |
|---|---|---|---|
| SCR-001 | Sign in | US-001 | TC-001, TC-005, TC-011, TC-012, TC-330, TC-333, TC-354 |
| SCR-001b | Sign in — error states | US-001, US-008 | TC-054, TC-330, TC-355 |
| SCR-002 | Choose context | US-003, US-005 | TC-005 |
| SCR-003 | MFA verify | US-002 | TC-011, TC-012, TC-331, TC-354 |
| SCR-004 | MFA enrolment | US-002 | TC-014, TC-354 |
| SCR-005 | Reset password | US-001 | TC-329, TC-354 |
| SCR-006 | Accept invitation | US-014 | TC-077, TC-354 |
| SCR-010 | Fleet dashboard | US-058, US-060 | TC-253, TC-258, TC-336, TC-338 |
| SCR-011 | Live map | US-033, US-034 | TC-058, TC-112, TC-149, TC-150, TC-151, TC-152, TC-153, TC-318, TC-319, TC-336, TC-338, TC-339 |
| SCR-011b | Live map — map unavailable | US-010, US-033 | TC-059, TC-336 |
| SCR-012 | Alerts | US-038, US-039 | TC-175, TC-336, TC-337, TC-357 |
| SCR-013 | Geofences & alert rules | US-035, US-036 | TC-159, TC-336, TC-357 |
| SCR-014 | Trips | US-040, US-007 | TC-044, TC-179, TC-336, TC-337 |
| SCR-015 | Plan trip | US-040, US-041 | TC-179, TC-336, TC-354, TC-355 |
| SCR-016 | Trip detail | US-041, US-043, US-046 | TC-186, TC-194, TC-198, TC-318, TC-320, TC-335, TC-336, TC-340, TC-341, TC-357, TC-358 |
| SCR-017 | Confirm arrival (modal) | US-044 | TC-198, TC-201, TC-336, TC-340, TC-354 |
| SCR-018 | Cancel trip (modal) | US-045 | TC-203, TC-336, TC-341, TC-354 |
| SCR-019 | Fuel & expenses | US-048, US-049 | TC-319, TC-336, TC-337, TC-357 |
| SCR-020 | Expense review | US-049, US-050 | TC-221, TC-336 |
| SCR-021 | Record fuel / expense | US-047, US-048 | TC-061, TC-211, TC-217, TC-336, TC-354, TC-355, TC-359, TC-360 |
| SCR-022 | Trip reconciliation | US-052 | TC-336, TC-342 |
| SCR-023 | Vehicles | US-018, US-022, US-023 | TC-044, TC-095, TC-336, TC-337, TC-338, TC-344 |
| SCR-024 | Vehicle detail | US-020, US-021, US-022, US-053 | TC-110, TC-112, TC-113, TC-319, TC-336, TC-338, TC-343, TC-357 |
| SCR-025 | Register vehicle | US-018, US-063 | TC-095, TC-336, TC-344, TC-354, TC-355 |
| SCR-026 | Drivers | US-019, US-023 | TC-101, TC-103, TC-309, TC-336, TC-337 |
| SCR-027 | Driver detail | US-019, US-020, US-072 | TC-101, TC-103, TC-309, TC-320, TC-336 |
| SCR-028 | Maintenance | US-055, US-057 | TC-336, TC-337, TC-357 |
| SCR-029 | New service schedule | US-054 | TC-238, TC-336, TC-354 |
| SCR-030 | Log service | US-056 | TC-245, TC-336, TC-354 |
| SCR-031 | Reports & exports | US-059, US-060 | TC-259, TC-336 |
| SCR-032 | Notifications panel | US-012, US-057 | TC-068, TC-336, TC-350 |
| SCR-033 | Users | US-014, US-017 | TC-075, TC-089, TC-334, TC-335, TC-336, TC-337 |
| SCR-034 | Invite user / edit access | US-014, US-015 | TC-075, TC-336, TC-354, TC-355 |
| SCR-035 | Depots | US-016 | TC-085, TC-336, TC-337 |
| SCR-036 | Subscription | US-062, US-063 | TC-271, TC-274, TC-336, TC-348 |
| SCR-037 | Support access (read-only view) | US-005, US-074 | TC-336, TC-347 |
| SCR-038 | Unsaved changes (modal) | US-011 | TC-063, TC-064, TC-065, TC-354 |
| SCR-039 | Conflict & error banners | US-008, US-009, US-010 | TC-054, TC-057, TC-058, TC-061, TC-351, TC-355 |
| SCR-040 | List states (empty, loading, error) | US-007 | TC-046, TC-047, TC-337 |
| SCR-041 | Access & session states | US-003, US-017, US-071 | TC-021, TC-089, TC-333, TC-334, TC-335 |
| SCR-050 | Tenants | US-013, US-061 | TC-069, TC-336, TC-337, TC-345 |
| SCR-051 | Onboard tenant | US-013, US-061 | TC-069, TC-336, TC-345, TC-354 |
| SCR-052 | Tenant detail | US-005, US-061, US-062, US-064 | TC-269, TC-271, TC-336, TC-346, TC-347 |
| SCR-053 | Statement | US-064, US-065 | TC-336, TC-349 |
| SCR-054 | Support cases | US-067 | TC-292, TC-336, TC-337 |
| SCR-055 | Change requests | US-062 | TC-336, TC-337, TC-348 |
| SCR-056 | Devices | US-024 to US-027 | TC-122, TC-336, TC-337 |
| SCR-057 | Register device | US-024 | TC-122, TC-336 |
| SCR-058 | Device binding | US-025, US-026, US-027 | TC-131, TC-336 |
| SCR-070 | Driver sign-in | US-001, US-004 | TC-332, TC-352, TC-353 |
| SCR-071 | My trips | US-004, US-042 | TC-035, TC-047, TC-180, TC-332, TC-336, TC-352 |
| SCR-072 | Trip detail (driver) | US-042, US-043 | TC-190, TC-336, TC-352, TC-358, TC-361 |
| SCR-073 | Add stop | US-043 | TC-194, TC-336, TC-352, TC-361 |
| SCR-074 | My expenses | US-047, US-048, US-051 | TC-035, TC-047, TC-336, TC-352 |
| SCR-075 | Submit expense / fuel | US-047, US-048 | TC-061, TC-065, TC-209, TC-336, TC-352, TC-354, TC-355, TC-359 |
| SCR-076 | Rejected expense — correct and resubmit | US-051 | TC-228, TC-336, TC-352, TC-359 |
| SCR-077 | Account | US-001, US-072 | TC-336, TC-352, TC-353 |

Stories with no screen (server-side or NFR, per the design spec): US-028 to US-032, US-037, US-066, US-068 to US-070, US-073, US-075, US-076, US-078, US-079, US-081, US-082; their cases are API or Manual. **US-006** and **US-077** are not listed by the design spec under any screen or as screen-less: US-006 is API-only; US-077 (IST and units) cases TC-318 to TC-320 are mapped to the screens that show times and units.

### 3.2 Stage 10 impact analysis

| Impact | Count | Cases |
|---|---|---|
| Modified — trace only (SCR added; steps and expected results unchanged) | 68 | Every Stage 8 Web case (see §3.1) |
| Unchanged (API; `SCR: n/a`) | 260 | All Stage 8 API cases |
| New (UI) | 34 | TC-329 to TC-362 |
| Withdrawn | 0 | — |

No Stage 8 expected result conflicts with the approved screen list. Points in the design spec that differ from the approved inputs are in the open questions (Q-39).

## Coverage summary

Designed coverage only. No case has been executed (execution starts after the Stage 10 freeze and a deployed build).

### Counts

| Measure | Count |
|---|---|
| Total active test cases | 362 |
| Withdrawn test cases | 0 |
| Blocked / not blocked | 30 / 332 |
| In-scope ACs | 259 |

| Platform | Count |
|---|---|
| Web | 102 |
| API | 260 |
| Mobile | 0 |
| **Total** | **362** |

| Type | Count |
|---|---|
| Positive | 133 |
| Negative | 88 |
| Boundary | 52 |
| Permission | 46 |
| Error path | 9 |
| NFR | 34 |
| **Total** | **362** |

| Priority (proposed) | Count |
|---|---|
| P1 | 179 |
| P2 | 158 |
| P3 | 25 |
| **Total** | **362** |

| Automation | Count |
|---|---|
| Playwright | 91 |
| API | 249 |
| Manual | 22 |
| **Total** | **362** |

| AC coverage status | Count |
|---|---|
| Full | 229 |
| Partial | 0 |
| Blocked | 30 |
| Uncovered | 0 |
| **Total** | **259** |

Mobile = 0: there is no native app (HLD ADR-009); driver cases are Web at a mobile viewport.

| Stage 10 screen coverage | Count |
|---|---|
| Screens in UI Design v0.1 | 57 |
| Screens with at least one case | 57 |
| Screens with no case | 0 |

### Coverage per AC

Tags are coverage labels only and never add to the counts. Test-set tags (smoke, regression) are proposed, since there is no approved test plan.

| AC | Story | Journey / FLOW / SCR | TC(s) | Status | Open item | Tags |
|---|---|---|---|---|---|---|
| AC-011 | US-001 | J1 · FLOW pending · SCR-001, SCR-070, SCR-071 | TC-001, TC-002, TC-332 | Full | — | regression (proposed), security, smoke (proposed), ui |
| AC-105 | US-001 | J1 · FLOW pending · SCR-001, SCR-001b | TC-002, TC-003, TC-330 | Full | — | regression (proposed), security, ui |
| AC-106 | US-001 | J1 · FLOW pending · SCR-001, SCR-001b | TC-004, TC-330 | Full | — | regression (proposed), security, test-hook (Q-34), ui |
| AC-107 | US-001 | J1 · FLOW pending · SCR-001, SCR-002 | TC-005, TC-006 | Full | — | regression (proposed), security, smoke (proposed), ui |
| AC-108 | US-001 | J1 · FLOW pending · SCR-005 | TC-007, TC-008, TC-329 | Full | — | regression (proposed), security, smoke (proposed), test-hook (Q-34), ui |
| AC-109 | US-001 | J1 · FLOW pending · SCR-005 | TC-009, TC-010, TC-329 | Full | — | regression (proposed), security, smoke (proposed), ui |
| AC-084 | US-002 | J1 · FLOW pending · SCR-001, SCR-003 | TC-011, TC-012, TC-013 | Full | — | regression (proposed), security, smoke (proposed), test-hook (Q-34), ui |
| AC-110 | US-002 | J1 · FLOW pending · SCR-004 | TC-014, TC-015 | Full | — | regression (proposed), security, smoke (proposed), ui |
| AC-111 | US-002 | J1 · FLOW pending · SCR-003 | TC-015, TC-016, TC-017, TC-331 | Full | — | regression (proposed), security, ui |
| AC-112 | US-002 | J1 · FLOW pending · SCR-070, SCR-071 | TC-018, TC-332 | Full | — | regression (proposed), security, ui |
| AC-001 | US-003 | J1 · FLOW pending · SCR-016, SCR-033, SCR-041 | TC-019, TC-020, TC-021, TC-335 | Full | — | regression (proposed), security, test-hook (Q-34), ui |
| AC-002 | US-003 | J1, J2, J3, J4, J5 · FLOW pending · SCR-010, SCR-011, SCR-011b, SCR-012, SCR-013, SCR-014, SCR-015, SCR-016, SCR-017, SCR-018, SCR-019, SCR-020, SCR-021, SCR-022, SCR-023, SCR-024, SCR-025, SCR-026, SCR-027, SCR-028, SCR-029, SCR-030, SCR-031, SCR-032, SCR-033, SCR-034, SCR-035, SCR-036, SCR-037, SCR-041, SCR-050, SCR-051, SCR-052, SCR-053, SCR-054, SCR-055, SCR-056, SCR-057, SCR-058, SCR-071, SCR-072, SCR-073, SCR-074, SCR-075, SCR-076, SCR-077 | TC-022, TC-023, TC-024, TC-025, TC-026, TC-027, TC-028, TC-029, TC-030, TC-335, TC-336, TC-357 | Full | — | integration, regression (proposed), security, ui |
| AC-113 | US-003 | J1 · FLOW pending · SCR-016, SCR-033, SCR-041 | TC-031, TC-032, TC-033, TC-335 | Full | — | regression (proposed), security, ui |
| AC-114 | US-003 | J1 · FLOW pending | TC-033, TC-034 | Full | — | regression (proposed), security, smoke (proposed) |
| AC-003 | US-004 | J4, J5, J5 · FLOW pending · SCR-070, SCR-071, SCR-074 | TC-035, TC-036, TC-332 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-115 | US-004 | J4, J5 · FLOW pending | TC-037 | Full | — | regression (proposed), security |
| AC-004 | US-005 | Support · FLOW pending · SCR-037, SCR-052 | TC-038, TC-347 | Full | — | regression (proposed), security, smoke (proposed), test-hook (Q-34), ui |
| AC-116 | US-005 | Support · FLOW pending · SCR-052 | TC-039, TC-346 | Full | — | regression (proposed), security, ui |
| AC-117 | US-005 | Support · FLOW pending · SCR-037, SCR-052 | TC-040, TC-347 | Full | — | regression (proposed), security, ui |
| AC-118 | US-005 | Support · FLOW pending · SCR-037, SCR-052 | TC-041, TC-347 | Full | — | regression (proposed), security, smoke (proposed), ui |
| AC-005 | US-006 | All · FLOW pending | TC-042 | Full | — | regression (proposed), smoke (proposed) |
| AC-119 | US-006 | All · FLOW pending | TC-043 | Full | — | regression (proposed) |
| AC-006 | US-007 | All · FLOW pending · SCR-012, SCR-014, SCR-019, SCR-023, SCR-026, SCR-028, SCR-033, SCR-035, SCR-040, SCR-050, SCR-054, SCR-055, SCR-056 | TC-044, TC-045, TC-337 | Full | — | regression (proposed), ui |
| AC-104 | US-007 | All, J4 · FLOW pending · SCR-012, SCR-014, SCR-019, SCR-023, SCR-026, SCR-028, SCR-033, SCR-035, SCR-040, SCR-050, SCR-054, SCR-055, SCR-056, SCR-071, SCR-074 | TC-046, TC-047, TC-337 | Full | — | ui |
| AC-120 | US-007 | All · FLOW pending · SCR-012, SCR-014, SCR-019, SCR-023, SCR-026, SCR-028, SCR-033, SCR-035, SCR-040, SCR-050, SCR-054, SCR-055, SCR-056 | TC-048, TC-049, TC-050, TC-337 | Full | — | regression (proposed), ui |
| AC-007 | US-008 | All · FLOW pending | TC-051 | Full | — | regression (proposed) |
| AC-089 | US-008 | All · FLOW pending · SCR-039 | TC-052, TC-351 | Full | — | regression (proposed), security, ui |
| AC-121 | US-008 | All · FLOW pending · SCR-039 | TC-053, TC-351 | Full | — | regression (proposed), security, ui |
| AC-122 | US-008 | J2 · FLOW pending · SCR-001, SCR-001b, SCR-003, SCR-005, SCR-015, SCR-016, SCR-017, SCR-018, SCR-021, SCR-023, SCR-025, SCR-034, SCR-036, SCR-039, SCR-050, SCR-051, SCR-052, SCR-055, SCR-075, SCR-076 | TC-054, TC-329, TC-330, TC-331, TC-340, TC-341, TC-344, TC-345, TC-346, TC-348, TC-355, TC-359, TC-360 | Full | — | ui |
| AC-008 | US-009 | All · FLOW pending | TC-055, TC-056 | Full | — | regression (proposed) |
| AC-123 | US-009 | All · FLOW pending · SCR-039 | TC-057 | Full | — | ui |
| AC-009 | US-010 | J3, J5, J6 · FLOW pending · SCR-011, SCR-039 | TC-058 | Full | — | integration, regression (proposed), ui |
| AC-124 | US-010 | J3 · FLOW pending · SCR-011b | TC-059 | Full | — | integration, regression (proposed), ui |
| AC-125 | US-010 | J3, J6 · FLOW pending | TC-060 | Full | — | integration, regression (proposed) |
| AC-126 | US-010 | J5 · FLOW pending · SCR-021, SCR-039, SCR-075 | TC-061 | Full | — | regression (proposed), ui |
| AC-127 | US-010 | J3 · FLOW pending | TC-062 | Blocked | Q-8.1 | integration, regression (proposed), test-hook (Q-34) |
| AC-010 | US-011 | All · FLOW pending · SCR-038 | TC-063 | Full | — | ui |
| AC-128 | US-011 | All, J5 · FLOW pending · SCR-038, SCR-075 | TC-064, TC-065 | Full | — | ui |
| AC-129 | US-012 | J3, J6 · FLOW pending · SCR-032 | TC-066, TC-350 | Full | — | integration, regression (proposed), security, ui |
| AC-130 | US-012 | J3 · FLOW pending · SCR-032 | TC-067, TC-350 | Full | — | integration, regression (proposed), security, ui |
| AC-131 | US-012 | J3 · FLOW pending · SCR-032 | TC-068 | Full | — | integration, regression (proposed), ui |
| AC-012 | US-013 | J1 · FLOW pending · SCR-050, SCR-051 | TC-069, TC-070 | Full | — | regression (proposed), security, smoke (proposed), ui |
| AC-132 | US-013 | J1 · FLOW pending | TC-071, TC-072 | Full | — | regression (proposed), smoke (proposed) |
| AC-133 | US-013 | J1 · FLOW pending · SCR-050, SCR-051 | TC-073, TC-345 | Full | — | regression (proposed), ui |
| AC-134 | US-013 | J1 · FLOW pending | TC-074 | Full | — | regression (proposed), security |
| AC-013 | US-014 | J1 · FLOW pending · SCR-033, SCR-034 | TC-075, TC-076 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-135 | US-014 | J1 · FLOW pending · SCR-006 | TC-077, TC-078 | Full | — | regression (proposed), smoke (proposed), test-hook (Q-34), ui |
| AC-136 | US-014 | J1 · FLOW pending | TC-079 | Full | — | regression (proposed) |
| AC-137 | US-014 | J1 · FLOW pending | TC-080 | Full | — | regression (proposed) |
| AC-014 | US-015 | J1 · FLOW pending | TC-081, TC-082 | Full | — | regression (proposed), security, smoke (proposed) |
| AC-138 | US-015 | J1 · FLOW pending | TC-082 | Full | — | regression (proposed), security |
| AC-139 | US-015 | J1 · FLOW pending | TC-083 | Full | — | regression (proposed) |
| AC-140 | US-015 | J1 · FLOW pending | TC-084 | Full | — | regression (proposed) |
| AC-015 | US-016 | J1 · FLOW pending · SCR-035 | TC-085, TC-086 | Full | — | regression (proposed), ui |
| AC-141 | US-016 | J1 · FLOW pending | TC-087 | Full | — | regression (proposed) |
| AC-142 | US-016 | J1 · FLOW pending | TC-088 | Full | — | regression (proposed) |
| AC-016 | US-017 | J1 · FLOW pending · SCR-033, SCR-041 | TC-089 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-017 | US-017 | J1 · FLOW pending · SCR-033, SCR-041, SCR-070, SCR-077 | TC-090, TC-334, TC-353 | Full | — | regression (proposed), security, ui |
| AC-143 | US-017 | J1 · FLOW pending · SCR-033, SCR-041 | TC-091, TC-334 | Full | — | regression (proposed), security, smoke (proposed), ui |
| AC-144 | US-017 | J1 · FLOW pending | TC-092 | Full | — | regression (proposed) |
| AC-145 | US-017 | J1 · FLOW pending | TC-093, TC-094 | Full | — | regression (proposed), security, test-hook (Q-34) |
| AC-018 | US-018 | J2 · FLOW pending · SCR-023, SCR-025 | TC-095, TC-096 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-019 | US-018 | J2 · FLOW pending | TC-097 | Full | — | regression (proposed) |
| AC-146 | US-018 | J2 · FLOW pending | TC-098 | Full | — | regression (proposed) |
| AC-147 | US-018 | J2 · FLOW pending | TC-099 | Full | — | regression (proposed) |
| AC-148 | US-018 | J2 · FLOW pending | TC-100 | Full | — | regression (proposed), security |
| AC-020 | US-019 | J2 · FLOW pending · SCR-026, SCR-027 | TC-101, TC-102 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-021 | US-019 | J2 · FLOW pending · SCR-026, SCR-027 | TC-103 | Full | — | regression (proposed), ui |
| AC-149 | US-019 | J2 · FLOW pending | TC-104 | Full | — | regression (proposed) |
| AC-150 | US-019 | J2 · FLOW pending | TC-105 | Full | — | regression (proposed) |
| AC-022 | US-020 | J2 · FLOW pending | TC-106, TC-107 | Blocked | Q-8.4 | regression (proposed) |
| AC-151 | US-020 | J2 · FLOW pending | TC-108 | Full | — | regression (proposed) |
| AC-152 | US-020 | J2 · FLOW pending | TC-109 | Full | — | regression (proposed) |
| AC-023 | US-021 | J2 · FLOW pending · SCR-024 | TC-110 | Full | — | regression (proposed), ui |
| AC-153 | US-021 | J2 · FLOW pending | TC-111 | Full | — | regression (proposed) |
| AC-154 | US-021 | J2, J3 · FLOW pending · SCR-011, SCR-024 | TC-112 | Full | — | integration, regression (proposed), ui |
| AC-024 | US-022 | J2, J2, J4 · FLOW pending · SCR-024 | TC-113, TC-114 | Blocked | Q-7.3 | regression (proposed), smoke (proposed), ui |
| AC-155 | US-022 | J2 · FLOW pending | TC-115 | Full | — | regression (proposed) |
| AC-156 | US-022 | J2 · FLOW pending | TC-116 | Full | — | regression (proposed) |
| AC-157 | US-022 | J2 · FLOW pending | TC-117 | Full | — | regression (proposed), security |
| AC-158 | US-023 | J2 · FLOW pending | TC-118 | Full | — | regression (proposed) |
| AC-159 | US-023 | J2 · FLOW pending | TC-119 | Full | — | regression (proposed), smoke (proposed) |
| AC-160 | US-023 | J2, J2, J7 · FLOW pending | TC-120, TC-121 | Full | — | regression (proposed) |
| AC-025 | US-024 | J2 · FLOW pending · SCR-056, SCR-057 | TC-122 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-161 | US-024 | J2 · FLOW pending | TC-123 | Blocked | Q-8.1 | integration, regression (proposed) |
| AC-162 | US-024 | J2 · FLOW pending | TC-124 | Full | — | regression (proposed), security |
| AC-026 | US-025 | J2 · FLOW pending | TC-125, TC-126 | Full | — | regression (proposed), smoke (proposed) |
| AC-027 | US-025 | J2 · FLOW pending | TC-127 | Full | — | regression (proposed) |
| AC-163 | US-025 | J2 · FLOW pending | TC-128 | Full | — | regression (proposed), security |
| AC-164 | US-025 | J2 · FLOW pending | TC-127, TC-129 | Full | — | regression (proposed) |
| AC-165 | US-025 | J2 · FLOW pending | TC-130 | Full | — | regression (proposed), security |
| AC-028 | US-026 | J2 · FLOW pending · SCR-058 | TC-131 | Blocked | Q-8.1 | integration, regression (proposed), ui |
| AC-166 | US-026 | J2 · FLOW pending | TC-132 | Blocked | Q-8.1 | integration, regression (proposed) |
| AC-029 | US-027 | J2 · FLOW pending | TC-133, TC-134 | Blocked | Q-8.1 | integration, regression (proposed), smoke (proposed) |
| AC-167 | US-027 | J2 · FLOW pending | TC-135 | Full | — | regression (proposed), security |
| AC-168 | US-027 | J2 · FLOW pending | TC-136 | Blocked | Q-8.1 | integration, regression (proposed) |
| AC-030 | US-028 | J2, J3 · FLOW pending | TC-137 | Blocked | Q-8.1 | integration, regression (proposed) |
| AC-169 | US-028 | J2, J3 · FLOW pending | TC-138 | Blocked | Q-8.1 | integration, regression (proposed), test-hook (Q-34) |
| AC-031 | US-029 | J3 · FLOW pending | TC-139 | Blocked | Q-8.1 | integration, regression (proposed), smoke (proposed) |
| AC-170 | US-029 | J3 · FLOW pending | TC-140, TC-141 | Full | — | integration, regression (proposed), security |
| AC-171 | US-029 | J3 · FLOW pending | TC-142 | Blocked | Q-8.1 | integration, regression (proposed) |
| AC-032 | US-030 | J3 · FLOW pending | TC-143 | Blocked | Q-8.1 | integration, regression (proposed), smoke (proposed) |
| AC-033 | US-031 | J3 · FLOW pending | TC-144 | Full | — | integration, regression (proposed) |
| AC-034 | US-031 | J3 · FLOW pending | TC-145 | Full | — | integration, regression (proposed) |
| AC-172 | US-031 | J3 · FLOW pending | TC-146 | Full | — | integration, regression (proposed) |
| AC-035 | US-032 | J3 · FLOW pending | TC-147 | Full | — | integration, regression (proposed), smoke (proposed) |
| AC-173 | US-032 | J3 · FLOW pending | TC-148 | Full | — | integration, regression (proposed) |
| AC-036 | US-033 | J3 · FLOW pending · SCR-011 | TC-149, TC-150 | Full | — | integration, regression (proposed), security, smoke (proposed), ui |
| AC-037 | US-033 | J3 · FLOW pending · SCR-011 | TC-151 | Full | — | integration, regression (proposed), ui |
| AC-174 | US-033 | J3 · FLOW pending · SCR-011 | TC-152 | Full | — | integration, regression (proposed), security, smoke (proposed), ui |
| AC-175 | US-033 | J3 · FLOW pending · SCR-011 | TC-153, TC-339 | Full | — | integration, regression (proposed), ui |
| AC-176 | US-033 | J3 · FLOW pending | TC-154 | Full | — | integration, regression (proposed), security |
| AC-038 | US-034 | J3 · FLOW pending | TC-155 | Full | — | integration, regression (proposed), test-hook (Q-34) |
| AC-039 | US-034 | J3 · FLOW pending | TC-156 | Full | — | integration, regression (proposed) |
| AC-177 | US-034 | J3 · FLOW pending | TC-157 | Full | — | integration, regression (proposed) |
| AC-178 | US-034 | J3 · FLOW pending | TC-158 | Full | — | integration, regression (proposed) |
| AC-040 | US-035 | J3 · FLOW pending · SCR-013 | TC-159, TC-160 | Full | — | integration, regression (proposed), smoke (proposed), ui |
| AC-179 | US-035 | J3 · FLOW pending | TC-160, TC-161 | Full | — | integration, regression (proposed) |
| AC-180 | US-035 | J3 · FLOW pending | TC-162 | Full | — | integration, regression (proposed) |
| AC-181 | US-035 | J3 · FLOW pending | TC-163 | Full | — | integration, regression (proposed) |
| AC-041 | US-036 | J3 · FLOW pending | TC-164, TC-165 | Blocked | Q-6.3 | integration, regression (proposed), smoke (proposed) |
| AC-182 | US-036 | J3 · FLOW pending | TC-165, TC-166 | Blocked | Q-6.3 | integration, regression (proposed) |
| AC-183 | US-036 | J3 · FLOW pending | TC-167 | Full | — | integration, regression (proposed) |
| AC-042 | US-037 | J3 · FLOW pending | TC-168 | Full | — | integration, regression (proposed), smoke (proposed) |
| AC-184 | US-037 | J3 · FLOW pending | TC-169 | Full | — | integration, regression (proposed) |
| AC-185 | US-037 | J3 · FLOW pending | TC-170 | Full | — | integration, regression (proposed), smoke (proposed) |
| AC-043 | US-038 | J3 · FLOW pending | TC-171, TC-172 | Full | — | integration, regression (proposed), smoke (proposed) |
| AC-186 | US-038 | J3 · FLOW pending | TC-173 | Full | — | integration, regression (proposed), security |
| AC-187 | US-038 | J3 · FLOW pending | TC-174 | Full | — | integration, regression (proposed) |
| AC-044 | US-039 | J3 · FLOW pending · SCR-012 | TC-175 | Full | — | integration, regression (proposed), smoke (proposed), ui |
| AC-045 | US-039 | J3 · FLOW pending | TC-176 | Full | — | integration, regression (proposed), smoke (proposed) |
| AC-188 | US-039 | J3 · FLOW pending | TC-177 | Full | — | integration, regression (proposed) |
| AC-189 | US-039 | J3 · FLOW pending | TC-178 | Full | — | integration, regression (proposed), security |
| AC-046 | US-040 | J4 · FLOW pending · SCR-014, SCR-015, SCR-071 | TC-179, TC-180 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-047 | US-040 | J2, J4, J4 · FLOW pending | TC-114, TC-181 | Blocked | Q-7.3 | regression (proposed) |
| AC-048 | US-040 | J4 · FLOW pending | TC-182 | Full | — | regression (proposed) |
| AC-190 | US-040 | J4 · FLOW pending | TC-183 | Full | — | regression (proposed) |
| AC-191 | US-040 | J4 · FLOW pending | TC-184 | Full | — |  |
| AC-192 | US-040 | J4 · FLOW pending | TC-182, TC-185 | Full | — | regression (proposed) |
| AC-049 | US-041 | J4 · FLOW pending · SCR-016 | TC-186 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-193 | US-041 | J4 · FLOW pending | TC-187 | Full | — | regression (proposed), smoke (proposed) |
| AC-194 | US-041 | J4 · FLOW pending | TC-188 | Full | — | regression (proposed) |
| AC-195 | US-041 | J4 · FLOW pending | TC-189 | Full | — | regression (proposed) |
| AC-050 | US-042 | J4 · FLOW pending · SCR-072 | TC-190, TC-191, TC-192 | Blocked | Q-7.4 | regression (proposed), security, smoke (proposed), ui |
| AC-196 | US-042 | J4 · FLOW pending · SCR-072 | TC-190, TC-192, TC-193 | Blocked | Q-7.4 | regression (proposed), security, smoke (proposed), ui |
| AC-051 | US-043 | J4 · FLOW pending · SCR-016, SCR-072, SCR-073 | TC-194, TC-361 | Blocked | Q-7.4 | regression (proposed), ui |
| AC-197 | US-043 | J4 · FLOW pending · SCR-072, SCR-073 | TC-195, TC-361 | Full | — | regression (proposed), ui |
| AC-198 | US-043 | J4 · FLOW pending · SCR-072, SCR-073 | TC-196, TC-361 | Full | — | regression (proposed), ui |
| AC-199 | US-043 | J4 · FLOW pending | TC-197 | Full | — | regression (proposed) |
| AC-052 | US-044 | J4 · FLOW pending · SCR-016, SCR-017 | TC-198, TC-199, TC-340 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-200 | US-044 | J4 · FLOW pending · SCR-016, SCR-017 | TC-200, TC-201, TC-340 | Full | — | regression (proposed), ui |
| AC-201 | US-044 | J4 · FLOW pending | TC-202 | Full | — | regression (proposed) |
| AC-053 | US-045 | J4 · FLOW pending · SCR-016, SCR-018 | TC-203, TC-341 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-054 | US-045 | J4 · FLOW pending | TC-204 | Full | — | regression (proposed), security |
| AC-202 | US-045 | J4 · FLOW pending · SCR-016, SCR-018 | TC-205, TC-341 | Full | — | regression (proposed), ui |
| AC-203 | US-045 | J4 · FLOW pending · SCR-016, SCR-018 | TC-204, TC-206, TC-207, TC-341 | Full | — | regression (proposed), security, ui |
| AC-055 | US-046 | J4 · FLOW pending | TC-208 | Full | — | regression (proposed) |
| AC-204 | US-046 | J4 · FLOW pending · SCR-016, SCR-072 | TC-208, TC-358 | Full | — | regression (proposed), ui |
| AC-056 | US-047 | J5 · FLOW pending · SCR-021, SCR-075 | TC-209, TC-210, TC-211 | Blocked | Q-6.1 | regression (proposed), smoke (proposed), ui |
| AC-205 | US-047 | J5 · FLOW pending | TC-212, TC-213 | Full | — | regression (proposed), security |
| AC-206 | US-047 | J5 · FLOW pending · SCR-021, SCR-075, SCR-076 | TC-214, TC-359 | Full | — | regression (proposed), security, ui |
| AC-207 | US-047 | J5 · FLOW pending | TC-215 | Full | — | regression (proposed) |
| AC-057 | US-048 | J5 · FLOW pending · SCR-021 | TC-216, TC-217 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-058 | US-048 | J5 · FLOW pending | TC-218 | Full | — | regression (proposed) |
| AC-208 | US-048 | J5 · FLOW pending · SCR-021 | TC-219, TC-360 | Full | — | regression (proposed), ui |
| AC-209 | US-048 | J5 · FLOW pending · SCR-012, SCR-013, SCR-016, SCR-019, SCR-024, SCR-028 | TC-220, TC-357 | Full | — | regression (proposed), security, ui |
| AC-059 | US-049 | J5 · FLOW pending · SCR-020 | TC-221, TC-222 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-210 | US-049 | J5 · FLOW pending | TC-222, TC-223 | Full | — | regression (proposed) |
| AC-211 | US-049 | J5 · FLOW pending | TC-224 | Full | — | regression (proposed), security, smoke (proposed) |
| AC-212 | US-049 | J5 · FLOW pending | TC-225 | Full | — | regression (proposed), security, test-hook (Q-34) |
| AC-060 | US-050 | J5 · FLOW pending | TC-226 | Full | — | regression (proposed) |
| AC-213 | US-050 | J5 · FLOW pending | TC-226 | Full | — | regression (proposed) |
| AC-214 | US-050 | J5 · FLOW pending | TC-227 | Full | — | regression (proposed), smoke (proposed) |
| AC-061 | US-051 | J5 · FLOW pending · SCR-076 | TC-228, TC-229 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-215 | US-051 | J5 · FLOW pending | TC-230 | Full | — | regression (proposed), security |
| AC-062 | US-052 | J4, J5 · FLOW pending · SCR-022 | TC-231, TC-342 | Full | — | data-integrity, regression (proposed), smoke (proposed), ui |
| AC-216 | US-052 | J5 · FLOW pending · SCR-022 | TC-232, TC-342 | Full | — | regression (proposed), ui |
| AC-217 | US-052 | J5 · FLOW pending · SCR-022 | TC-233, TC-342 | Full | — | data-integrity, regression (proposed), ui |
| AC-063 | US-053 | J5 · FLOW pending · SCR-024 | TC-234, TC-235, TC-236, TC-343 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-218 | US-053 | J5 · FLOW pending · SCR-024 | TC-235, TC-343 | Full | — | regression (proposed), ui |
| AC-219 | US-053 | J5 · FLOW pending · SCR-024 | TC-237, TC-343 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-064 | US-054 | J6 · FLOW pending · SCR-029 | TC-238, TC-239 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-220 | US-054 | J6 · FLOW pending | TC-239, TC-240 | Full | — | regression (proposed) |
| AC-221 | US-054 | J6 · FLOW pending | TC-241 | Full | — | regression (proposed), security |
| AC-065 | US-055 | J6 · FLOW pending | TC-242, TC-243 | Full | — | regression (proposed), smoke (proposed), test-hook (Q-34) |
| AC-222 | US-055 | J6 · FLOW pending | TC-242, TC-243 | Full | — | regression (proposed), smoke (proposed), test-hook (Q-34) |
| AC-223 | US-055 | J6 · FLOW pending | TC-244 | Full | — | regression (proposed) |
| AC-066 | US-056 | J6 · FLOW pending · SCR-030 | TC-245 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-067 | US-056 | J6 · FLOW pending · SCR-030 | TC-245 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-224 | US-056 | J6 · FLOW pending | TC-246 | Full | — | regression (proposed) |
| AC-225 | US-056 | J6 · FLOW pending | TC-247, TC-248 | Full | — | regression (proposed), smoke (proposed) |
| AC-226 | US-056 | J6 · FLOW pending | TC-249 | Full | — | regression (proposed) |
| AC-068 | US-057 | J6 · FLOW pending | TC-250 | Blocked | Q-8.4 | regression (proposed), smoke (proposed), test-hook (Q-34) |
| AC-227 | US-057 | J6 · FLOW pending | TC-251 | Full | — | regression (proposed), smoke (proposed), test-hook (Q-34) |
| AC-228 | US-057 | J6 · FLOW pending | TC-252 | Blocked | Q-8.4 | regression (proposed), smoke (proposed), test-hook (Q-34) |
| AC-069 | US-058 | J8 · FLOW pending · SCR-010 | TC-253, TC-254 | Full | — | regression (proposed), security, ui |
| AC-071 | US-058 | J8 · FLOW pending | TC-255, TC-256, TC-257 | Full | — | regression (proposed) |
| AC-229 | US-058 | J8 · FLOW pending · SCR-010 | TC-258 | Full | — | regression (proposed), ui |
| AC-230 | US-058 | J8 · FLOW pending | TC-256 | Full | — | regression (proposed) |
| AC-070 | US-059 | J8 · FLOW pending · SCR-031 | TC-259 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-072 | US-059 | J8 · FLOW pending | TC-260, TC-261 | Full | — | regression (proposed), security |
| AC-231 | US-059 | J8 · FLOW pending | TC-262 | Full | — | regression (proposed), security, test-hook (Q-34) |
| AC-232 | US-059 | J8 · FLOW pending | TC-263 | Full | — | regression (proposed) |
| AC-233 | US-059 | J8 · FLOW pending | TC-264, TC-265 | Full | — | regression (proposed), smoke (proposed) |
| AC-234 | US-059 | J8 · FLOW pending | TC-266 | Full | — | regression (proposed) |
| AC-073 | US-060 | J8 · FLOW pending | TC-267 | Full | — | data-integrity, regression (proposed), smoke (proposed) |
| AC-235 | US-060 | J8 · FLOW pending | TC-268 | Full | — | regression (proposed), smoke (proposed) |
| AC-074 | US-061 | J7 · FLOW pending · SCR-052 | TC-269, TC-270 | Full | — | regression (proposed), smoke (proposed), ui |
| AC-081 | US-061 | J7 · FLOW pending · SCR-036, SCR-052 | TC-271 | Full | — | regression (proposed), ui |
| AC-236 | US-061 | J7 · FLOW pending | TC-272 | Full | — | regression (proposed) |
| AC-237 | US-061 | J7 · FLOW pending | TC-273 | Full | — | regression (proposed), security |
| AC-075 | US-062 | J7 · FLOW pending · SCR-036, SCR-055 | TC-274, TC-275, TC-348 | Full | — | regression (proposed), ui |
| AC-238 | US-062 | J7 · FLOW pending · SCR-036, SCR-055 | TC-276, TC-348 | Full | — | regression (proposed), ui |
| AC-239 | US-062 | J7 · FLOW pending · SCR-036, SCR-055 | TC-277, TC-348 | Full | — | regression (proposed), ui |
| AC-076 | US-063 | J7 · FLOW pending · SCR-023, SCR-025 | TC-278, TC-344 | Full | — | regression (proposed), ui |
| AC-240 | US-063 | J7 · FLOW pending · SCR-023, SCR-025 | TC-278, TC-279, TC-344 | Full | — | regression (proposed), ui |
| AC-241 | US-063 | J7 · FLOW pending | TC-280 | Full | — | regression (proposed), smoke (proposed) |
| AC-077 | US-064 | J7 · FLOW pending | TC-281, TC-282 | Full | — | data-integrity, regression (proposed), smoke (proposed), test-hook (Q-34) |
| AC-242 | US-064 | J7 · FLOW pending | TC-283 | Full | — | data-integrity, database, regression (proposed), test-hook (Q-34) |
| AC-243 | US-064 | J7 · FLOW pending | TC-284 | Full | — | regression (proposed), test-hook (Q-34) |
| AC-078 | US-065 | J7 · FLOW pending · SCR-053 | TC-285, TC-349 | Blocked | Q-9.2 | data-integrity, regression (proposed), smoke (proposed), ui |
| AC-244 | US-065 | J7 · FLOW pending · SCR-053 | TC-286, TC-287, TC-349 | Blocked | Q-9.2 | regression (proposed), test-hook (Q-34), ui |
| AC-245 | US-065 | J7 · FLOW pending | TC-288 | Full | — | regression (proposed) |
| AC-246 | US-065 | J7 · FLOW pending | TC-289 | Full | — | regression (proposed) |
| AC-079 | US-066 | J7 · FLOW pending | TC-290 | Blocked | Q-7.1 | regression (proposed) |
| AC-247 | US-066 | J7 · FLOW pending | TC-291 | Full | — | regression (proposed), smoke (proposed), test-hook (Q-34) |
| AC-080 | US-067 | J7 · FLOW pending · SCR-054 | TC-292, TC-293 | Blocked | Q-7.2 | regression (proposed), security, ui |
| AC-248 | US-067 | J7 · FLOW pending | TC-294 | Full | — |  |
| AC-249 | US-067 | J7 · FLOW pending | TC-295 | Full | — |  |
| AC-082 | US-068 | N/A · FLOW pending | TC-296 | Full | — | regression (proposed), security |
| AC-083 | US-068 | N/A · FLOW pending | TC-297 | Full | — | regression (proposed), security |
| AC-250 | US-068 | N/A · FLOW pending | TC-298 | Full | — | regression (proposed), security |
| AC-251 | US-068 | N/A · FLOW pending | TC-299 | Full | — | regression (proposed), security |
| AC-085 | US-069 | N/A · FLOW pending | TC-300, TC-301 | Blocked | Q-8.1 | integration, regression (proposed), security |
| AC-086 | US-069 | N/A · FLOW pending | TC-302 | Full | — | regression (proposed), security |
| AC-087 | US-070 | N/A · FLOW pending | TC-303 | Full | — | regression (proposed), security |
| AC-252 | US-070 | N/A · FLOW pending | TC-304 | Full | — | regression (proposed), security, test-hook (Q-34) |
| AC-088 | US-071 | J3, N/A · FLOW pending | TC-305, TC-306 | Full | — | integration, regression (proposed), security |
| AC-253 | US-071 | N/A · FLOW pending · SCR-001, SCR-041 | TC-307, TC-333 | Full | — | regression (proposed), security, ui |
| AC-254 | US-071 | N/A · FLOW pending | TC-308 | Full | — | regression (proposed), security |
| AC-090 | US-072 | N/A · FLOW pending · SCR-026, SCR-027, SCR-077 | TC-309, TC-310, TC-353 | Blocked | A-002 | regression (proposed), security, ui |
| AC-255 | US-072 | N/A · FLOW pending · SCR-037, SCR-052 | TC-310, TC-311, TC-347 | Blocked | A-002 | regression (proposed), security, ui |
| AC-091 | US-073 | N/A · FLOW pending | TC-312 | Full | — | regression (proposed) |
| AC-092 | US-074 | N/A · FLOW pending | TC-313 | Full | — | regression (proposed), security |
| AC-256 | US-074 | N/A · FLOW pending | TC-314 | Full | — | regression (proposed), security |
| AC-257 | US-074 | N/A · FLOW pending | TC-315 | Full | — | data-integrity, database, regression (proposed), security |
| AC-093 | US-075 | N/A · FLOW pending | TC-316 | Full | — | performance, load, regression (proposed) |
| AC-094 | US-076 | N/A · FLOW pending | TC-317 | Full | — | regression (proposed) |
| AC-095 | US-077 | N/A · FLOW pending · SCR-011, SCR-016 | TC-318 | Full | — | regression (proposed), ui |
| AC-096 | US-077 | N/A · FLOW pending · SCR-011, SCR-019, SCR-024 | TC-319, TC-343 | Full | — | ui |
| AC-258 | US-077 | N/A · FLOW pending · SCR-016, SCR-027 | TC-320 | Full | — | regression (proposed), ui |
| AC-097 | US-078 | N/A · FLOW pending | TC-321 | Full | — | regression (proposed), test-hook (Q-34) |
| AC-259 | US-078 | N/A · FLOW pending | TC-322 | Full | — | data-integrity, regression (proposed), test-hook (Q-34) |
| AC-098 | US-079 | N/A · FLOW pending | TC-323 | Blocked | Q-14 | regression (proposed) |
| AC-099 | US-080 | N/A · FLOW pending · all SCR | TC-324 | Full | — | ui |
| AC-100 | US-080 | N/A · FLOW pending · all SCR | TC-325, TC-352, TC-362 | Full | — | cross-browser, cross-device, regression (proposed), ui |
| AC-101 | US-080 | N/A · FLOW pending · all SCR | TC-326, TC-338, TC-339, TC-340, TC-352, TC-354, TC-355, TC-356 | Full | — | accessibility, regression (proposed), ui |
| AC-102 | US-081 | N/A · FLOW pending | TC-327 | Full | — | regression (proposed) |
| AC-103 | US-082 | N/A · FLOW pending | TC-328 | Full | — | regression (proposed) |

### Blocked cases

| Open item | Question | Blocked TCs | ACs with status Blocked |
|---|---|---|---|
| A-002 | Full list of sensitive identifiers to mask (CLIENT via BA) | TC-310 | AC-090, AC-255 |
| Q-14 | Map tile and email providers (CLIENT via BA) | TC-323 | AC-098 |
| Q-6.1 | Is expense evidence mandatory? (CLIENT via BA) | TC-210 | AC-056 |
| Q-6.3 | Alert rule types beyond geofence enter/exit and their thresholds (CLIENT via BA) | TC-165 | AC-041, AC-182 |
| Q-7.1 | Tenant capabilities and data handling per subscription status (CLIENT via BA) | TC-290 | AC-079 |
| Q-7.2 | Who raises support cases (CLIENT via BA) | TC-293 | AC-080 |
| Q-7.3 | Effect of blocking an unsafe vehicle on planning and dispatch (CLIENT via BA) | TC-114 | AC-024, AC-047 |
| Q-7.4 | Who starts and completes trips; who records stops (CLIENT via BA) | TC-192, TC-194 | AC-050, AC-196, AC-051 |
| Q-8.1 | Named device protocols / vendor APIs with documents, samples and test devices (CLIENT via BA) | TC-062, TC-123, TC-131, TC-132, TC-134, TC-136, TC-137, TC-138, TC-139, TC-142, TC-143, TC-301 | AC-127, AC-161, AC-028, AC-166, AC-029, AC-168, AC-030, AC-169, AC-031, AC-171, AC-032, AC-085 |
| Q-8.4 | Document types and reminder lead time (CLIENT via BA) | TC-106, TC-107, TC-250, TC-252 | AC-022, AC-068, AC-228 |
| Q-9.2 | GST rate and statement fields (CLIENT finance via BA) | TC-285, TC-286, TC-287 | AC-078, AC-244 |

### Testing types: applied and excluded

| Type | Decision |
|---|---|
| Functional, permission, boundary, negative, error path | Applied to every AC as applicable |
| Integration (devices, vendor APIs, email, map, storage) | Applied; device/vendor cases Blocked on Q-8.1; email/map depend on Q-14 providers being configured in UAT |
| Security (functional) | Applied: authentication, MFA, isolation, roles matrix, masking, rate limits, signed URLs, audit. SAST, DAST, dependency scan and pen-test are SEC's; QA checks only that the reports are on record (AC-091) |
| Performance / load | Applied to AC-093 only (10,000 vehicles / 30 s, 1,000 events/s burst). Stress, spike and endurance excluded: no approved thresholds. Pilot targets REQ-NFR-012 to -015, -018 excluded (Q-3.4) |
| Accessibility | AC-101: automated scan plus manual WCAG 2.1 AA assessment (TC-326), refined at Stage 10 into keyboard and focus (TC-354), screen reader (TC-339, TC-355), contrast (TC-356), use of colour (TC-338) and reflow (TC-352) |
| Cross-browser / cross-device | AC-100: one case run as execution instances on the REQ-NFR-027 browser list |
| Database / data integrity | Applied via API-level checks; direct DB checks only read-only in non-prod (AC-242, AC-257) |
| Localization | English only (AC-099); no other language in scope |
| Usability | Excluded: no approved, observable criteria beyond AC-104 / AC-122 / AC-123 |
| Retesting, exploratory | Execution activities; no test cases |

## Open questions, dependencies and assumptions

| Ref | Item | Effect on this document | Owner | Status |
|---|---|---|---|---|
| Q-6.1 | Is expense evidence mandatory? (CLIENT via BA) | Blocked: TC-210 | CLIENT via BA | Open |
| Q-6.3 | Alert rule types beyond geofence enter/exit and their thresholds (CLIENT via BA) | Blocked: TC-165 | CLIENT via BA | Open |
| Q-7.1 | Tenant capabilities and data handling per subscription status (CLIENT via BA) | Blocked: TC-290 | CLIENT via BA | Open |
| Q-7.2 | Who raises support cases (CLIENT via BA) | Blocked: TC-293 | CLIENT via BA | Open |
| Q-7.3 | Effect of blocking an unsafe vehicle on planning and dispatch (CLIENT via BA) | Blocked: TC-114 | CLIENT via BA | Open |
| Q-7.4 | Who starts and completes trips; who records stops (CLIENT via BA) | Blocked: TC-192, TC-194, TC-361 | CLIENT via BA | Open |
| Q-8.1 | Named device protocols / vendor APIs with documents, samples and test devices (CLIENT via BA) | Blocked: TC-062, TC-123, TC-131, TC-132, TC-134, TC-136, TC-137, TC-138, TC-139, TC-142, TC-143, TC-301 | CLIENT via BA | Open |
| Q-8.4 | Document types and reminder lead time (CLIENT via BA) | Blocked: TC-106, TC-107, TC-250, TC-252 | CLIENT via BA | Open |
| Q-9.2 | GST rate and statement fields (CLIENT finance via BA) | Blocked: TC-285, TC-286, TC-287, TC-349 | CLIENT via BA | Open |
| Q-14 | Map tile and email providers (CLIENT via BA) | Blocked: TC-323 | CLIENT via BA | Open |
| A-002 | Full list of sensitive identifiers to mask (CLIENT via BA) | Blocked: TC-310 | CLIENT via BA | Open |
| Q-34 | Test clock and job triggers; mileage display precision | Answered (test-only hooks; 2 dp half-up). Applied to every case tagged test-hook (Q-34) and to the AC-219 worked example (8.89 km/L) | SA | Answered |
| D-QA-01 | Test-only time hooks (shortened durations, authorised job trigger) are not yet in LLD v0.2 | Hooks must exist in dev/UAT before execution of the cases tagged test-hook (Q-34) | SA (design), OPS (environments) | Open dependency |
| D-QA-02 | Test devices or vendor-API test accounts in UAT (Scope §11) | Needed to run integration cases once Q-8.1 is answered | CLIENT via BA | Open dependency |
| OI-01 | FLOW-### does not exist yet (SCR-### now added from UI Design v0.1) | Cases cite journeys; FLOW IDs added in a later clarification version | SA / BA | Open (SCR part closed) |
| S-14 | QA write access to `apps/**` for test skeletons | Skeletons deferred | BA (governance) | Open |
| A-QA-01 | Assumption: the AC-002 roles-matrix case (full matrix) is executed as one data-driven API suite | Single case, one execution per role × operation | QA | Assumption |
| Q-39 | To UX (raised 2026-12-12, answered by BA 2026-12-12): (1) Q-id labels — the Requirement Register is right; UX fixes the design spec; (2) SCR-077 shows no licence; (3) driver create/edit and add-document forms are inside SCR-026/SCR-027; (4) minimum console width 1280 px, desktop only | Applied: How to read (viewports, Q-id meanings), TC-101, TC-106, TC-107, TC-309 notes, TC-353 step 1, new TC-362. Design-spec correction is a UX action | UX | Answered |
| UX-N1 | SCR-057 "Notes" field is a UX proposal not in LLD v0.2 | Not tested (TC-122 note) | UX / SA | Open |
| UX-N2 | Brand ("T7 Fleet" name, palette) is provisional | No case asserts name, logo or colours; TC-356 contrast must be rerun when the brand is confirmed | CLIENT via BA | Open |
| A-QA-02 | Assumption: UI states and server errors are forced in UAT by browser network interception (TC-337, TC-351) | No product test hook needed for these two cases | QA | Assumption |

## 4. Review record

| Finding | TC | Issue | Severity | Status |
|---|---|---|---|---|
| — | — | `test-case-review` by QA Lead not yet run on v1.0 (runs in the portal review) | — | Pending |

### 4.1 Stage 10 freeze readiness

| Gate | Result | Evidence |
|---|---|---|
| Every in-scope AC mapped to a case | Pass | 259 / 259 ACs have cases (Coverage per AC) |
| Every SCR in UI Design v0.1 mapped to a case | Pass | 57 / 57 (§3.1) |
| Every case cites REQ/AC in `REQ / AC / FLOW` (`qa/tc-traceability`) | Pass | Checked by script on all 362 cases |
| No duplicate, renumbered or reused IDs; withdrawn cases kept | Pass | TC-001 to TC-362 contiguous; 0 withdrawn |
| FLOW-### mapped | **Not met** | `application-flow.md` not published (OI-01); journeys cited instead. Needs BA acknowledgement as known gap |
| Blocked cases listed with their open item | Pass | 30 blocked cases, listed in the open questions with Q-ids |
| QA Lead review (`test-case-review`) with no open Blocking findings | Pending | Portal review |
| BA freeze approval | Pending | Portal approval |

Freeze is recorded in the portal only. Until QA Lead and BA approve, this file is a Draft freeze candidate and v0.1 stays the current baseline.

## 5. Revision history

| Version | Date | Author (role) | Change |
|---|---|---|---|
| v0.1 | — | QA | Stage 8 test cases (TC-001 to TC-328) |
| v1.0 | 2026-12-12 | QA | Q-39 answers applied: console width 1280 px (new TC-362), SCR-077 shows no licence (TC-353 step 1, AC-090 link), forms inside SCR-026/SCR-027 (TC-101, TC-106, TC-107 notes), Q-id meanings per the Requirement Register |
| v1.0 | 2026-12-12 | QA | Stage 10 Update + Freeze candidate: SCR links on 68 Web cases; 260 API cases unchanged; 33 new UI cases (TC-329 to TC-361); §3.1 screen traceability; §3.2 impact analysis; Q-39 raised to UX |
