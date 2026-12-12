# Test Plan

| Field | Value |
|---|---|
| Project | {{PROJECT_NAME}} ({{PROJECT_CODE}}) |
| Version | v0.1 |
| Status | Draft  <!-- Draft → In review → Approved → Superseded --> |
| Author (role) | |
| Reviewers (roles) | <!-- Only a reviewer workflow recorded in governance; otherwise "Pending — governance" --> |
| Approval ref | <!-- APPROVALS_LOG row; empty until an approval is recorded --> |
| Change reason | <!-- Q-### / CR-### for any version after v1.0 --> |
| Increment / CRs | <!-- Increment name(s) from PROJECT_STATE.md; approved CR-### covered --> |

> Owner: QA · Skill: `test-plan-generation` · Save as `docs/roles/qa/test-cases/test-plan.md`. Test cases go in `docs/roles/qa/test-cases/test-cases.md` (template 10); execution results go in `docs/roles/qa/test-cases/execution/`.

**Labels** — use exactly one in every `Label` column. Every row cites its evidence in the `Source / rationale / Q-###` column.

| Label | Meaning | Evidence required |
|---|---|---|
| Confirmed | Stated in an approved source | Source ID and version (e.g. `SCOPE v1.0 §3`, `REQ-NFR-###`, Rule 02) |
| Proposed | QA recommendation, not yet approved | Rationale |
| Pending | Needed but not available or not decided | `Q-###` and owning role |
| N/A | Not applicable to this increment | Justification |

<!-- Do not enter thresholds, priority mappings, environments, devices, dates, effort, reviewers or approvers unless an approved source states them. Otherwise label the row Proposed (with rationale) or Pending (with Q-###). -->

## 1. Sources and baselines
| Artefact | ID / path | Version | Status | Notes / Q-### |
|---|---|---|---|---|
| Project state | `docs/governance/PROJECT_STATE.md` | | | |
| Scope document | | | | |
| Application flow | | | | |
| HLD | | | | |
| LLD / OpenAPI | | | | |
| UI/UX screens | | | | |
| Approved CRs | | | | |

<!-- Mandatory inputs: project state, scope, application flow. Others are conditional: mark N/A or Pending with a reason. -->

## 2. Objectives
| # | Objective | Traces to (REQ / increment goal) | Label | Source / rationale / Q-### |
|---|---|---|---|---|

## 3. Scope
### 3.1 In scope
| REQ (`REQ-FR-###` / `REQ-NFR-###`) | AC | FLOW | Platform(s) (Web / Mobile / API) | Label | Source / rationale / Q-### |
|---|---|---|---|---|---|

### 3.2 Out of scope
| Item / REQ | Scope document reference | Label | Source / rationale / Q-### |
|---|---|---|---|

### 3.3 Count check (unique REQ IDs)
| Measure | REQ-FR | REQ-NFR | Total |
|---|---|---|---|
| A. Source total (unique REQ IDs in the scope document) | | | |
| B. In scope (§3.1) | | | |
| C. Out of scope (§3.2) | | | |
| D. Pending — subset of B, not added to the total | | | |
| Count check: B + C = A, and D ≤ B (Y / N) | | | |

<!-- Count each REQ ID once. Any mismatch is fixed before handoff. -->

## 4. Risk assessment and priorities
| REQ / FLOW | Risk | Probability (L/M/H) | Impact (L/M/H) | Rationale | Priority (P1 / P2 / P3) | Label | Source / rationale / Q-### | RAID ref |
|---|---|---|---|---|---|---|---|---|

<!-- Probability and Impact use the RAID_LOG scale. Priority follows approved project criteria; if none exist, label the priority Proposed. Do not add scoring thresholds. New risks are logged in RAID_LOG.md by the PM. -->

## 5. Test strategy
### 5.1 Test levels
| Level | Platform(s) | Purpose / when run | Label | Source / rationale / Q-### |
|---|---|---|---|---|
| Smoke | | | | |
| Sanity | | | | |
| Integration | | | | |
| System | | | | |
| End-to-end | | | | |
| Regression | | | | |

### 5.2 Platforms
| Platform | Focus areas | Tooling (see §7) | Label | Source / rationale / Q-### |
|---|---|---|---|---|
| Web | | | | |
| Mobile | | | | |
| API | | | | |

### 5.3 Test approach
| Approach | How applied | Label | Source / rationale / Q-### |
|---|---|---|---|
| Positive | | | |
| Negative | | | |
| Boundary | | | |
| Permission | | | |
| Error path | | | |

### 5.4 Non-functional testing and functional security checks
| Type | REQ (`REQ-FR-###` / `REQ-NFR-###`) | Target (from source only) | Platform(s) | Label | Source / rationale / Q-### |
|---|---|---|---|---|---|
| Performance | | | | | |
| Functional security | | | | | |
| Accessibility | | | | | |
| Usability | | | | | |
| Compatibility | | | | | |

<!-- Functional security checks (authentication, authorization, input validation, session expiry, error disclosure) must trace to approved requirements. Specialized security assessment (SAST, DAST, dependency/container scanning, mobile VAPT, penetration testing) is SEC-owned via `security-review`: reference it in §17, do not plan it here. -->

## 6. Excluded testing types
| Type / level / platform | Reason | Label (N/A / Pending) | Source / rationale / Q-### |
|---|---|---|---|

## 7. Automation strategy
| Platform | Framework / path | Coverage (manual / automation candidate) | Selection criteria | Label | Source / rationale / Q-### | Dependency |
|---|---|---|---|---|---|---|
| Web | Playwright — `apps/web/e2e/` | | | | | |
| Mobile | Maestro — `apps/mobile/maestro/` | | | | | |
| API | Existing repository framework — `apps/api/test/` | | | | | |

<!-- Planned automation only. Do not claim automation exists. If the API framework is not established, record it as a dependency. -->

## 8. Test environments
| Environment | Purpose | Owner | How the build is identified | Readiness | Label | Source / rationale / Q-### |
|---|---|---|---|---|---|---|

### 8.1 Devices / browsers
| Platform | Device / OS / browser | Label | Source / rationale / Q-### |
|---|---|---|---|

## 9. Test data
| Data category | Synthetic generation method | Constraints (privacy; volume only where a source states it) | Provisioning / reset | Owner | Label | Source / rationale / Q-### |
|---|---|---|---|---|---|---|

<!-- Synthetic data only. No real personal data, credentials, tokens or secrets. -->

## 10. Roles and responsibilities
| Pod role | Test responsibility | Person (from `TEAM.md` only) | Label | Source / rationale / Q-### |
|---|---|---|---|---|

## 11. Schedule and effort
### 11.1 From the approved PM plan
| Milestone / activity | Date / effort | PM source (plan / task ref) | Label | Source / rationale / Q-### |
|---|---|---|---|---|

<!-- If no approved PM plan exists, enter "Pending PM" with the Q-### raised To: PM. Do not estimate dates or effort. -->

### 11.2 Proposed sequencing of test activities
| Order | Activity | Depends on | Label | Source / rationale / Q-### |
|---|---|---|---|---|

<!-- Sequence only; no dates or hours. -->

## 12. Entry and exit criteria
| Phase / level | Entry / Exit | Observable criterion | Label | Source / rationale / Q-### |
|---|---|---|---|---|

<!-- Each criterion is a verifiable state, artefact or count. -->

## 13. Suspension and resumption
| # | Suspend when (observable) | Resume when (observable) | Label | Source / rationale / Q-### |
|---|---|---|---|---|

## 14. Defect management
### 14.1 Severity scale
| Severity | Definition | Source |
|---|---|---|
| Critical | | QA role skill |
| High | | QA role skill |
| Medium | | QA role skill |
| Low | | QA role skill |

### 14.2 Lifecycle and triage
| Stage / rule | Owner | Description | Label | Source / rationale / Q-### |
|---|---|---|---|---|
| Logging (`DEF-###`) | | | | |
| Triage | | | | |
| Retest / verify / reopen | | | | |
| Release condition | | No open Critical or High defects before release | Confirmed | Rule 02 |

## 15. Deliverables and reporting
| Deliverable | Path | Template | Owner | Cadence / audience | Label | Source / rationale / Q-### |
|---|---|---|---|---|---|---|

## 16. Traceability summary
| REQ (`REQ-FR-###` / `REQ-NFR-###`) | AC | FLOW | Planned level(s) | Type(s) | Platform(s) | Status (Planned / Pending / Excluded) | Source / rationale / Q-### |
|---|---|---|---|---|---|---|---|

<!-- No TC column: TC-### mapping belongs to test-cases.md §3. Every in-scope REQ in §3.1 appears here exactly once. -->

## 17. Dependencies, assumptions, risks
### 17.1 Dependencies
| ID | Dependency | On whom (role) | Needed by | Label | Source / rationale / Q-### | RAID ref |
|---|---|---|---|---|---|---|

### 17.2 Assumptions
| # | Assumption | Basis | Confirmed by (ref) | Label | Source / rationale / Q-### |
|---|---|---|---|---|---|

### 17.3 Risks
| # | Risk | Mitigation | Owner (role) | Label | Source / rationale / Q-### | RAID ref |
|---|---|---|---|---|---|---|

## 18. CR impact
| CR | Change type (Added / Modified / Withdrawn) | Affected REQ / AC / FLOW | Plan sections changed | Regression scope | Label | Source / rationale / Q-### |
|---|---|---|---|---|---|---|

<!-- One row per change. If no approved CR applies, write "N/A — no approved CRs for this increment". -->

## 19. Review record
| Finding | Section | Issue | Severity | Status |
|---|---|---|---|---|
