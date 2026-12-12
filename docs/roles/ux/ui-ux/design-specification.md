# UI Design — Transport Telematics & Fleet Management (T7)

| Field | Value |
|---|---|
| Document | UI Design (Stage 9) — cover page |
| Version | 0.1 |
| Status | Approved — v1, 2026-12-12 (onboarding app) |
| Owner | UX |
| Date | 2026-12-12 |
| Inputs (approved) | requirement-register.md, understanding-document.md, hld.md, lld.md, scope-document.md, proposal.md, user-stories.md |

Figma file: https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=0-1

The Figma file has three pages:
- **Cover & Foundations:** colour primitives and semantic variables, spacing, radius and size tokens, text styles, effect styles.
- **Components:** 39 icons and the reusable components, with their variants and states.
- **Screens:** five sections. Each screen sits next to a yellow "Design notes" card that gives its stories, requirements, operations and open questions.

All data in the file is synthetic.

## Screens

Base URL for the frame links: `https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=`

### 1 · Authentication (web console and driver)

| SCR-ID | Screen | Stories | Frame |
|---|---|---|---|
| SCR-001 | Sign in | US-001 | [10-3](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=10-3) |
| SCR-001b | Sign in — error states | US-001, US-008 | [10-72](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=10-72) |
| SCR-002 | Choose context | US-003, US-005 | [10-177](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=10-177) |
| SCR-003 | MFA verify | US-002 | [10-241](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=10-241) |
| SCR-004 | MFA enrolment | US-002 | [10-295](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=10-295) |
| SCR-005 | Reset password | US-001 | [10-344](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=10-344) |
| SCR-006 | Accept invitation | US-014 | [10-419](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=10-419) |

### 2 · Tenant console

| SCR-ID | Screen | Stories | Frame |
|---|---|---|---|
| SCR-010 | Fleet dashboard | US-058, US-060 | [11-168](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=11-168) |
| SCR-011 | Live map | US-033, US-034 | [11-679](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=11-679) |
| SCR-011b | Live map — map unavailable | US-010, US-033 | [11-1130](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=11-1130) |
| SCR-012 | Alerts | US-038, US-039 | [11-1440](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=11-1440) |
| SCR-013 | Geofences & alert rules | US-035, US-036 | [13-1224](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=13-1224) |
| SCR-014 | Trips | US-040, US-007 | [13-1598](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=13-1598) |
| SCR-015 | Plan trip | US-040, US-041 | [13-1955](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=13-1955) |
| SCR-016 | Trip detail | US-041, US-043, US-046 | [13-2251](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=13-2251) |
| SCR-017 | Confirm arrival (modal) | US-044 | [13-2537](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=13-2537) |
| SCR-018 | Cancel trip (modal) | US-045 | [13-2748](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=13-2748) |
| SCR-019 | Fuel & expenses | US-048, US-049 | [14-2373](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=14-2373) |
| SCR-020 | Expense review | US-049, US-050 | [14-2792](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=14-2792) |
| SCR-021 | Record fuel / expense | US-047, US-048 | [14-3062](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=14-3062) |
| SCR-022 | Trip reconciliation | US-052 | [14-3360](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=14-3360) |
| SCR-023 | Vehicles | US-018, US-022, US-023 | [14-3660](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=14-3660) |
| SCR-024 | Vehicle detail | US-020, US-021, US-022, US-053 | [14-4035](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=14-4035) |
| SCR-025 | Register vehicle | US-018, US-063 | [14-4328](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=14-4328) |
| SCR-026 | Drivers | US-019, US-023 | [17-3809](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=17-3809) |
| SCR-027 | Driver detail | US-019, US-020, US-072 | [17-4153](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=17-4153) |
| SCR-028 | Maintenance | US-055, US-057 | [17-4369](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=17-4369) |
| SCR-029 | New service schedule | US-054 | [17-4701](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=17-4701) |
| SCR-030 | Log service | US-056 | [17-4970](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=17-4970) |
| SCR-031 | Reports & exports | US-059, US-060 | [17-5210](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=17-5210) |
| SCR-032 | Notifications panel | US-012, US-057 | [17-5547](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=17-5547) |
| SCR-033 | Users | US-014, US-017 | [18-5135](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=18-5135) |
| SCR-034 | Invite user / edit access | US-014, US-015 | [18-5523](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=18-5523) |
| SCR-035 | Depots | US-016 | [18-5806](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=18-5806) |
| SCR-036 | Subscription | US-062, US-063 | [18-6107](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=18-6107) |
| SCR-037 | Support access (read-only view) | US-005, US-074 | [18-6338](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=18-6338) |

### 3 · Platform console (platform admin, installer)

| SCR-ID | Screen | Stories | Frame |
|---|---|---|---|
| SCR-050 | Tenants | US-013, US-061 | [19-6763](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=19-6763) |
| SCR-051 | Onboard tenant | US-013, US-061 | [19-7189](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=19-7189) |
| SCR-052 | Tenant detail | US-005, US-061, US-062, US-064 | [19-7503](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=19-7503) |
| SCR-053 | Statement | US-064, US-065 | [19-7826](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=19-7826) |
| SCR-054 | Support cases | US-067 | [19-8179](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=19-8179) |
| SCR-055 | Change requests | US-062 | [19-8496](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=19-8496) |
| SCR-056 | Devices | US-024 to US-027 | [19-8787](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=19-8787) |
| SCR-057 | Register device | US-024 | [19-9183](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=19-9183) |
| SCR-058 | Device binding | US-025, US-026, US-027 | [19-9456](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=19-9456) |

### 4 · Driver (mobile web, 390 × 844)

| SCR-ID | Screen | Stories | Frame |
|---|---|---|---|
| SCR-070 | Driver sign-in | US-001, US-004 | [21-7925](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=21-7925) |
| SCR-071 | My trips | US-004, US-042 | [21-7987](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=21-7987) |
| SCR-072 | Trip detail (driver) | US-042, US-043 | [21-8099](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=21-8099) |
| SCR-073 | Add stop | US-043 | [21-8187](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=21-8187) |
| SCR-074 | My expenses | US-047, US-048, US-051 | [21-8277](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=21-8277) |
| SCR-075 | Submit expense / fuel | US-047, US-048 | [21-8384](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=21-8384) |
| SCR-076 | Rejected expense — correct and resubmit | US-051 | [21-8465](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=21-8465) |
| SCR-077 | Account | US-001, US-072 | [21-8572](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=21-8572) |

### 5 · System states (cross-cutting)

| SCR-ID | Screen | Stories | Frame |
|---|---|---|---|
| SCR-038 | Unsaved changes (modal) | US-011 | [18-6631](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=18-6631) |
| SCR-039 | Conflict & error banners | US-008, US-009, US-010 | [18-6827](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=18-6827) |
| SCR-040 | List states (empty, loading, error) | US-007 | [18-7039](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=18-7039) |
| SCR-041 | Access & session states | US-003, US-017, US-071 | [18-7265](https://www.figma.com/design/W3EAtebVKtlUR5u4WSmzJ8/Untitled?node-id=18-7265) |

Stories with no screen of their own are server-side or non-functional. These are US-028 to US-032, US-037, US-066, US-068 to US-070, US-073, US-075, US-076, US-078, US-079, US-081 and US-082. US-080 (English UI, browsers, accessibility) applies to every screen.

## Version notes

- **v0.1 (2026-12-12), Draft.** First full pass: foundation plus 57 screen frames.
  - **Foundation.** Built in Figma and token-bound: colour primitive → semantic variables, spacing, radius and size tokens, 18 text styles, 3 effect styles, 39 icon components, and components with variants and states. Screens are assembled from instances bound to those tokens.
  - **Identity is provisional.** The "T7 Fleet" name and the blue/slate palette are proposals, not an approved brand.
  - **Reference benchmark is Blocked.** Pinterest and Dribbble could not be inspected in this environment. The user chose to proceed without a benchmark; see `references/pinterest-shortlist.md`. The visual direction follows the domain conventions recorded there.
  - **Rules carried into the design.** Vehicle states use a label plus colour (BR-010). Status flows follow BR-006, BR-008 and BR-009. Licence numbers are masked per A-002. Role visibility follows LLD §7. Error codes follow LLD §9. Units are IST, INR, km, km/h and litres.
  - **Open items in the design.** Where a query is still open, screens show only the agreed part and label the rest "TBC (Q-…)".
  - **Checks:**

    | Check | Result | Reason |
    |---|---|---|
    | Requirement coverage (design) | Partial | Every user-facing story is mapped to a screen. Items depending on open queries are drawn as proposals. |
    | Domain fit | Pass (self-review) | Scope vocabulary, entities and state semantics are used. |
    | Design-system compliance | Partial | Instances and variables are used throughout. No per-node audit of every text and spacing value was run. |
    | Visual quality | Not Run vs benchmark | The benchmark is Blocked. Self-review screenshots were taken and a fix pass was applied. |
    | Usability testing | Not Run | No participants. |
    | Accessibility runtime checks | Not Run | Static Figma only. |

  - **Version snapshot.** A Figma named version could not be saved: the tool is unavailable in this session.

## Open questions

No new UX queries were raised. The design depends on these existing open items:

| ID | Affects |
|---|---|
| Q-6.1 | Evidence rules for expenses and fuel (SCR-021, SCR-075, SCR-076) |
| Q-6.2, Q-6.3, Q-6.4 | Expense and fuel details shown as the agreed part only (SCR-019 to SCR-022) |
| Q-7.1 | Tenant status values (SCR-050) |
| Q-7.2 | Whether tenant admins can raise support cases (SCR-054) |
| Q-7.3 | Trip and dispatch details still to be confirmed (SCR-014 to SCR-016) |
| Q-7.4 | Which trip status changes a driver may make (SCR-072) |
| Q-8.1 | Device protocol list (SCR-056 to SCR-058) |
| Q-8.4 | Device and telemetry details shown as TBC |
| Q-9.2 | GST rate and statement fields; statements are blocked until answered (SCR-053) |
| Q-11.2 | Reporting detail (SCR-031) |
| Q-14 | Base-map provider and licence (SCR-011, SCR-011b) |
| Q-30.2 | Trip stop fields (SCR-073) |
| A-002 | Masking of licence and identifiers (SCR-027, SCR-077) |
| Provisional brand | Name, logo and palette need client brand input before approval |
| SCR-057 "Notes" field | UX proposal; confirm with SA that the device record has such a field |
