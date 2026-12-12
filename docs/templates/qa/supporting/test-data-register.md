# Test Data Register — <increment> — Register <version>

> Owner: QA · Skill: `test-data-management` (Modules: Generation, Validation, Mapping, Versioning) · Stage context: supports Planning; adds no readiness criterion · **Template status: Proposed — not governance-approved.** This template existing does not authorize writing register files, approve any save path or the `TD-###` ID format, or approve any register. Until a path and write route are approved, return the register in the session.
>
> Fill only from cited sources. Never invent rules, values tied to real people, or links. Synthetic data only; credentials by reference (`env:NAME`) — never a literal secret. Do not use `### TC-` headings in this file.

## 1. Header
| Field | Value |
|---|---|
| Project | {{PROJECT_NAME}} ({{PROJECT_CODE}}) |
| Increment | |
| Register version | v0.1 |
| Status | Draft <!-- Draft → In review → Approved → Superseded. Highest label until governance confirms the route: "In review — approval route pending" --> |
| Author (role) | QA |
| Reviewer (independent; not the author in team mode) | |
| Approval reference | <!-- APPROVALS_LOG row, or "None — approval route pending" --> |
| Authorization for In review use (TDM-20) | <!-- cited authorization, or "None" --> |
| Scope baseline / AC / flow / LLD versions | |
| TC document version used for mapping | |
| Previous register version | |
| Date | |

## 2. Sources
| Source | Path / link | Version | Status | Usable? (Y / N — reason, Q-###) |
|---|---|---|---|---|

## 3. Records
| Dataset ID | Record ID | Rev | Platform (Web / Mobile / API) | REQ | AC | Intent (Valid / Boundary-valid / Boundary-invalid / Intentional-invalid) | Class (Stateless / Stateful) | Reuse (Reusable / Single-use) | Synthetic values (or `env:NAME`) | Rule exercised and source | Negative-test purpose and rejection source | Rule outcome (computed, static) | Baseline status (Included / Excluded Blocked-by Q-### / Withdrawn / Superseded-by ID) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|

## 4. Mapping (authoritative; never overrides an approved TC)
| Record ID | TC(s) | Script(s) (TA-12) | Pinned register version | Matches TC's own data statement? (Y / Conflict — Q-###) |
|---|---|---|---|---|

## 5. Findings
| TDF | Severity | Record | Type (generation defect / orphan / ID conflict / mapping conflict / other) | Source | Proposed fix | Q-### | Status |
|---|---|---|---|---|---|---|---|

## 6. Impact list
| Trigger (record change / TC revision / CR-###) | Affected TC | Affected script | Old revision | New revision |
|---|---|---|---|---|

## 7. Version and withdrawal history
| Register version | Date | Reason (Q-### / CR-###) | Records added / revised / withdrawn / superseded | Previous version | Status |
|---|---|---|---|---|---|

<!-- Earlier versions are kept unchanged. Withdrawn and Blocked records stay listed. IDs are never reused, including IDs seen only in history or on other branches. -->
