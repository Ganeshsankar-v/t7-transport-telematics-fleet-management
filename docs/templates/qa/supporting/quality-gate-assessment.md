# Quality Readiness Assessment — <stage> — <increment> — <build>

> Owner: QA · Skill: `quality-gate` · **Template status: Proposed — not governance-approved (GOV-Q2).** This template existing does not authorize writing assessment files or approve any save path. Until a path and write route are approved, return the assessment in the session.
>
> This assessment evaluates and recommends only. It approves no milestone or release, records no sign-off, changes no result, defect, metric or task status, and does not edit `PROJECT_STATE.md`. The authorized approver decides (BA for verification).
>
> Fill only from cited sources. Never invent results, thresholds, approvals or criteria. Criterion statuses: **Satisfied** · **Not satisfied** · **Insufficient evidence** · **N/A (authorized)**. **Mandatory criteria can never be N/A.** Proposed criteria are listed but not assessed as mandatory (QG-03).

## 1. Header and scope
| Field | Value |
|---|---|
| Project | {{PROJECT_NAME}} ({{PROJECT_CODE}}) |
| Stage | <!-- Verification; Planning (QA contribution only) or Release (input only, on a Q-### request) per QG-02 --> |
| Increment | <!-- as named in PROJECT_STATE.md --> |
| Build / commit assessed | |
| Environment | |
| TC baseline version | |
| Assessment version | v0.1 |
| Status | Draft  <!-- Draft → In review; QA does not approve its own assessment --> |
| Author (role) | QA |
| Assessment date | |
| Authorized recipient (approver) | <!-- BA for verification (Rule 02) --> |
| Request reference | <!-- Q-### for release input; plan confirmation (QG-01) --> |

## 2. Sources and versions
| Source | Path / link | Version | Status (Approved / In review / Draft / Provisional) | Owner | Date read | Usable as gate evidence? (Y / N — reason) |
|---|---|---|---|---|---|---|

<!-- Mandatory evidence only from approved baselines and authorized execution evidence (QG-04). Draft execution reports, PROVISIONAL qa-reporting output, proposed KPIs and Not aggregated results never establish Satisfied; cite the underlying authorized evidence instead. -->

### 2.1 Execution runs considered
| Execution report | Version | Build | Environment | Run scope (whole increment / partial) | Run QA execution verdict | Used? (Y / N — reason, e.g. incompatible build) | Reuse / aggregation policy ref |
|---|---|---|---|---|---|---|---|

<!-- Keep every run listed. Results on another build count only under an approved reuse or aggregation policy with the required regression run on the assessed build (QG-13). -->

## 3. Criteria assessment
| Criterion ID | Criterion | Approved source (doc, version, §) | Class (Mandatory / Conditional / Proposed) | Applicable? (Yes / N/A (authorized) — authorization ref) | Evidence reference(s) | Status | `Q-###` |
|---|---|---|---|---|---|---|---|

<!-- Mandatory: Rule 02 readiness criteria for the milestone and criteria set by approved skills (verification rows in §4). Conditional: approved test-plan exit criteria, approved REQ-NFR-### thresholds, approved CRs, regression or automation criteria where an approved source sets them. Proposed: listed with Status "—" and the note "Proposed — not assessed as mandatory". N/A (authorized) only for conditional criteria with an APPROVALS_LOG row, DEC-###, ADR-### or answered Q-### from the criterion owner (QG-08). -->

## 4. Verification mandatory criteria
| ID | Criterion | Source | Status | Evidence / notes |
|---|---|---|---|---|
| V-M1 | Every approved TC in the increment executed (Pass or Fail) with evidence on the assessed build | Rule 02 / `test-case-execution` | | Blocked / Not run → Not satisfied; missing, conflicting, unaggregated or incompatible-build → Insufficient evidence |
| V-M2 | Every approved P1 case Pass | `test-case-execution` step 8 | | P1 set not approved (S-08) → Insufficient evidence |
| V-M3 | No open Critical or High defects | `test-case-execution`; BRT-18 | | |
| V-M4 | No unresolved Critical or High `DEF-(unassigned)` drafts | `test-case-execution` step 8; BRT-18 | | |
| V-M5 | SEC verdict Go, or Go-with-accepted-risk signed by BA and SEC | Rule 02 | | No-go → Not satisfied; missing, out of scope or unsigned → Insufficient evidence |

<!-- None of V-M1 to V-M5 may be N/A. -->

### 4.1 Execution completeness (V-M1)
| Approved TCs in increment | Pass or Fail with evidence on assessed build | Blocked | Not run | No result | No evidence | Conflicting | Unaggregated | Only on incompatible build |
|---|---|---|---|---|---|---|---|---|

| TC | Problem (Blocked / Not run / no result / no evidence / conflicting / unaggregated / incompatible build) | Run(s) | `Q-###` |
|---|---|---|---|

### 4.2 Approved P1 set (V-M2)
| P1 set approval ref | P1 cases | Pass | Fail | Blocked | Not run | No result |
|---|---|---|---|---|---|---|

### 4.3 Open Critical / High defects and unresolved drafts (V-M3, V-M4)
| DEF or draft reference | Severity | Status (as recorded by `bug-reporting-tracking`) | TC | Build | Source list (BRT-18) version |
|---|---|---|---|---|---|

### 4.4 SEC verdict (V-M5)
| VAPT report (path, version) | Verdict (as issued by SEC) | Scope covers increment and assessed build? (Y/N) | BA `APPROVALS_LOG` row (accepted risk only) | SEC `APPROVALS_LOG` row (accepted risk only) | Status |
|---|---|---|---|---|---|

<!-- Cite SEC's verdict; never reassess findings (QG-16). -->

## 5. Conflicts
| Conflict | Type (Missing / Conflicting / Incompatible build / Out of scope / Provisional or unapproved) | Sources involved | Records affected | Criteria affected | `Q-###` to source owner |
|---|---|---|---|---|---|

<!-- Never choose, merge or correct records (QG-17). A run's QA execution verdict that disagrees with this assessment is recorded here, not overridden. -->

## 6. Risks and blockers
| Item (R-### / Q-### / Blocked TC) | Description | Owner | Since (date) | Criteria affected | Source |
|---|---|---|---|---|---|

<!-- Cited, not re-assessed (QG-18). An open blocking Q-### on a criterion's evidence makes it Insufficient evidence. -->

## 7. Recommendation and handoff
| Check (QG-07) | Result |
|---|---|
| Any mandatory criterion Not satisfied? (IDs) | |
| Any required criterion Insufficient evidence? (IDs) | |
| Every applicable mandatory criterion Satisfied? | |

**Recommendation:** **Not met / Cannot recommend / Criteria met — recommend acceptance to <approver>** — rationale:

| Authorized recipient | Handoff `Q-###` (`Review request` `To: BA`) | Open items listed in handoff |
|---|---|---|

> This recommendation is not an approval. A run's QA execution verdict (`test-case-execution`) covers QA criteria only; the overall verification recommendation requires V-M1 to V-M5. The BA accepts verification results and updates `PROJECT_STATE.md`.

## 8. Re-evaluation history
| Version | Date | Previous assessment ref | Build | Changed evidence | Affected criteria | Dependent criteria | Evidence reused (ref — why still valid, policy ref) | Previous recommendation | Current recommendation |
|---|---|---|---|---|---|---|---|---|---|

<!-- New version per re-evaluation; earlier versions are kept unchanged (QG-19). Dependent criteria example: a retest on a new build re-opens V-M1, V-M2, V-M3, V-M4 and the SEC scope in V-M5. -->
