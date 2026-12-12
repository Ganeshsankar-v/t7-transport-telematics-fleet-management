# QA Report — <report type> — <scope>

> Owner: QA · Skill: `qa-reporting` · Gate: as permitted by `PROJECT_STATE.md` (not assumed) · **Template status: Proposed — not governance-approved (GOV-R1).** This template existing does not authorize writing report files or approve any save path. Until a path and write route are approved, return the report in the session.
>
> Fill only from cited sources. Never invent results, counts or thresholds. Use **N/A** where a denominator is 0 or an item does not apply, **Pending** where a source item awaits an open `Q-###`, and **Unavailable** where the source or field does not exist (state the dependency). Sections 1, 2, 3, 4 and 11 are mandatory; include the others that the catalogue entry lists, and record omitted sections in §2.
>
> This report supplies evidence and metrics only. It approves no quality gate or release and changes no source artefact. Source templates stay authoritative for their own artefacts: `13-test-plan.md`, `10-test-case.md`, `supporting/test-execution-report.md`, `.github/ISSUE_TEMPLATE/defect.md`.

## 1. Header
| Field | Value |
|---|---|
| Project | {{PROJECT_NAME}} ({{PROJECT_CODE}}) |
| Report type | <!-- catalogue ID and name, e.g. RPT-07 Test Execution Report --> |
| Profile | <!-- Individual / Module / Platform / Build / Environment / Daily / Weekly / Sprint / Date range / Historical comparison / Release / Consolidated --> |
| Classification | <!-- OFFICIAL (approved sources only) / PROVISIONAL — not for gate decisions --> |
| Version | v0.1 |
| Status | Draft  <!-- Draft → In review; QA does not approve its own report --> |
| Author (role) | QA |
| Reviewers (roles) | |
| Report date | |
| KPI definitions | Proposed — not approved (GOV-R2) |
| Approval ref | <!-- APPROVALS_LOG row, only if a review/approval is recorded --> |
| Change reason | <!-- Q-### / CR-### for any version after v1.0 --> |
| Audience | <!-- e.g. QA; "QA input to BA status report"; "QA input to OPS release document" --> |

## 2. Scope and filters
| Item | Value | Available? (Yes / Unavailable — reason) |
|---|---|---|
| Increment(s) | | |
| Reporting period / date range | | |
| Build(s) / commit(s) | | |
| Environment(s) | | |
| Platform(s) (Web / Mobile / API) | | |
| Module(s) (FLOW / REQ) | | |
| Sprint | | |
| Release | | |
| Test-set and coverage tags (Smoke / Sanity / Regression / TT tags) | | |
| Severity / status filters (defects) | | |
| Other filters | | |

**Sections included:** <!-- list § numbers --> · **Sections omitted and why:** <!-- e.g. §7 — no comparable earlier build -->

<!-- Filters apply only to fields the sources hold (QAR-13). A filter on a missing field is "Unavailable", never approximated. -->

## 3. Sources and versions
| Source | Path / link | Version | Status (Approved / In review / Draft) | Owner | Date read | Notes |
|---|---|---|---|---|---|---|

<!-- OFFICIAL reports use Approved sources only (QAR-04). Mixed versions of one source are a conflict: record it in §4. -->

## 4. Data gaps and conflicts
### 4.1 Data limitations and gaps
| Item / section affected | Missing data | Status (Pending / Unavailable) | Dependency or `Q-###` | Effect on report |
|---|---|---|---|---|

### 4.2 Conflicts
| Conflict | Sources involved | Records affected | Excluded from KPIs? (Y/N) | `Q-###` to owner |
|---|---|---|---|---|

<!-- Do not choose, merge or silently deduplicate conflicting records (QAR-06). -->

## 5. KPI summary
KPI definitions are proposed (GOV-R2). Value types: **Count**; **Percentage** = numerator ÷ denominator shown as a percentage (a zero denominator gives **N/A**); **Duration** in days. Total (KPI-01) includes Not aggregated TCs and excludes withdrawn TCs. Leave a KPI out (and say why in §4) when its source is Unavailable.

| KPI | Name | Type | Formula | Numerator | Denominator | Value | Source | Notes |
|---|---|---|---|---|---|---|---|---|
| KPI-01 | Unique selected active TCs (Total) | Count | unique active TC IDs in scope, incl. Not aggregated | | — | | | Withdrawn listed in §11 |
| KPI-02 | Executed | Count | Pass + Fail | | — | | | Not aggregated excluded |
| KPI-03 | Pass rate | Percentage | Pass ÷ Executed | | | | | |
| KPI-04 | Overall pass percentage | Percentage | Pass ÷ Total | | | | | |
| KPI-05 | Execution completion | Percentage | Executed ÷ Total | | | | | |
| KPI-06 | Attempt progress | Percentage | (Pass + Fail + Blocked) ÷ Total | | | | | |
| KPI-07 | Designed AC coverage | Percentage | in-scope ACs with status Full ÷ in-scope ACs | | | | | |
| KPI-08 | Requirement execution started | Percentage | in-scope REQs with ≥1 mapped active TC executed ÷ in-scope REQs | | | | | Not full coverage |
| KPI-09 | Automation coverage | Percentage | active TCs with implemented automation ÷ Total | | | | | Skeletons and proposals excluded |
| KPI-10 | Flaky rate | Percentage | TCs flagged Flaky ÷ Executed | | | | | |
| KPI-11 | Defect severity / status counts | Count | count per severity or status (see §9) | | — | | | Sums to unique published DEF IDs; drafts separate |
| KPI-12 | Defect aging | Duration | per BRT-16 (see §9.3) | — | — | | | No thresholds unless approved |
| KPI-13 | Defect reopen rate | Percentage | defects with ≥1 Reopened ÷ defects that reached Ready for retest | | | | | |
| KPI-14 | Defect leakage | Percentage | production-phase defects in cohort ÷ all defects in cohort | | | | | Unavailable until GOV-R4 |
| KPI-15 | Requirements fully executed | Percentage | in-scope REQs with every applicable mapped active TC executed ÷ in-scope REQs | | | | | Any mapped TC Blocked, Not run or Not aggregated → not counted |

<!-- Remove rows that do not apply to the report type; keep the KPI IDs unchanged. -->

## 6. Detailed breakdown
### 6.1 Mutually exclusive breakdowns (must reconcile to the total)
| Breakdown (result classification: Pass / Fail / Blocked / Not run / Not aggregated; primary platform; primary type; module only with an approved primary-module mapping; severity; defect status) | Value | Count | % of total |
|---|---|---|---|

### 6.2 Overlapping breakdowns (may overlap; do not sum to the total)
| Tag or grouping (Smoke / Sanity / Regression / TT coverage tag, e.g. database, integration, e2e, accessibility / module without an approved primary-module mapping) | Count | % of total |
|---|---|---|

### 6.3 Instance-level results (browsers, devices, retries, repeated runs)
| TC | Instance (browser / device / run / attempt) | Build | Result | Evidence |
|---|---|---|---|---|

### 6.4 Optional chart
<!-- Only from the verified values in the tables above, e.g. a Mermaid pie of §6.1 result statuses. State the source table. No chart if the data is Unavailable. -->

## 7. Historical comparison
| KPI | Earlier (build / period / sprint) | Value | Current | Value | Change | Comparable? (Y/N) |
|---|---|---|---|---|---|---|

### 7.1 Scope changes between compared items
| Change (TC added / withdrawn, CR, filter change) | Reference | Effect on comparability |
|---|---|---|

<!-- Compare only with the same KPI definitions and comparable scope (QAR-12). Scope changes are not trends. -->

## 8. Traceability
| REQ (`REQ-FR-###` / `REQ-NFR-###`) | AC | TC(s) | Latest result (build) | DEF(s) | Status |
|---|---|---|---|---|---|

<!-- From the cited `test-case-review` RTM version where one exists; otherwise from template 10 §3, execution reports and the defect source. Do not reconstruct missing links: mark them Unavailable. -->

## 9. Defect summary
### 9.1 By severity and status (unique published DEF IDs)
| Severity | New | Triaged | In fix | Ready for retest | Reopened | Deferred | Cannot reproduce | Closed | Duplicate | Rejected | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Critical | | | | | | | | | | | |
| High | | | | | | | | | | | |
| Medium | | | | | | | | | | | |
| Low | | | | | | | | | | | |

### 9.2 Open Critical / High (BRT-18)
| DEF | Severity | Status | TC | Build | Note (e.g. Deferred, suspected duplicate, proposed closure) |
|---|---|---|---|---|---|

### 9.3 Aging (BRT-16)
| DEF | Severity | Status | Reported (date) | Age (days) | Days in current status |
|---|---|---|---|---|---|

### 9.4 Unresolved product-failure drafts (`DEF-(unassigned)`) — not in unique counts
| Draft reference | Severity | TC | Build | `Q-###` |
|---|---|---|---|---|

<!-- Any unresolved Critical/High draft or open Critical/High defect is reported here; this report is QA input only and does not replace formal sign-off. -->

## 10. Risks and blockers
| Item (R-### / Q-### / Blocked TC) | Description | Owner | Since (date) | Source |
|---|---|---|---|---|

<!-- Cited from the RAID log, QUERIES.md and execution results; not re-assessed here. -->

## 11. Count reconciliation
| Check | Expected | Actual | Reconciled? (Y/N) |
|---|---|---|---|
| Unique selected active TCs (KPI-01) | | | |
| Pass + Fail + Blocked + Not run + Not aggregated = Total | | | |
| §6.1 breakdowns each sum to Total | | | |
| Unique published DEF IDs = sum of §9.1 | | | |

| Excluded / separate | Count | IDs |
|---|---|---|
| Withdrawn TCs | | |
| Not aggregated TCs (no approved aggregation policy, GOV-R5; included in Total, no execution status) | | |
| Execution instances (incl. retries) | | |
| Unassigned defect drafts | | |

## 12. Evidence references
| Item | Evidence (link / path) | Source |
|---|---|---|

<!-- Cite evidence where it already lives; do not copy or move it. -->

## Report profiles and section use
Mandatory in every report: §1, §2, §3, §4, §11. Other sections follow the catalogue entry in `qa-reporting` (the RPT-01…RPT-45 "Sections" column); a profile adds the sections below.

| Profile | Adds | Typical catalogue entries |
|---|---|---|
| Individual | §8, §12 | RPT-01, RPT-02, RPT-30 |
| Module | §5, §6, §8 | RPT-04, RPT-05, RPT-20 |
| Platform | §5, §6, §9 | RPT-16 to RPT-18, RPT-21 to RPT-24 |
| Build / Environment | §5, §6, §9, §12 | RPT-07, RPT-09 to RPT-14, RPT-41 |
| Daily / Weekly | §5, §7, §9, §10 | RPT-38, RPT-39 |
| Sprint | §5, §6, §7, §9 | RPT-40 |
| Date range | §5, §6, §7 | RPT-08, RPT-35 |
| Historical comparison | §7 | RPT-35, any KPI comparison |
| Release | §5, §8, §9, §10, §12 | RPT-42, RPT-44 |
| Consolidated | §5–§10, §12 | RPT-45 |

Catalogue entries marked **U** (currently RPT-37, until GOV-R4), and conditional entries whose condition is not met, produce an unavailable notice instead of a report: the mandatory sections only (§1 to §4, and §11 with every count marked N/A), with the dependency stated in §4.
