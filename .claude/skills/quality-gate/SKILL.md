---
name: quality-gate
description: Proposed QA-owned readiness assessment skill. Evaluates an increment's approved verification and release readiness criteria against approved baselines and authorized evidence from test-case-execution, bug-reporting-tracking and the SEC verdict, classifies each criterion as Satisfied, Not satisfied, Insufficient evidence or N/A (authorized), and returns a recommendation to the authorized approver. Never executes tests, changes results or defects, waives criteria, approves milestones or releases, or edits PROJECT_STATE.md. Use when QA needs a readiness assessment or a re-evaluation after fixes.
---

# Skill: Quality gate assessment

**Owner:** QA (proposed — not yet listed in `role-qa-engineer` or Rule 02; GOV-Q1) · **Scope:** Verification assessment; sprint plan readiness and release input only where QA already holds that responsibility (QG-02) · **Template:** `docs/templates/qa/supporting/quality-gate-assessment.md` (proposed — not governance-approved; GOV-Q2) · **Output:** an assessment returned in the session, plus a `Review request` `Q-###` `To: BA`

## Objective
Tell the gate's approver, with cited evidence, whether the approved gate criteria are met, without producing, changing or re-deciding any source result. The recommendation is input, never the approval.

## Responsibility boundaries
| Skill / role | Owns | This skill never |
|---|---|---|
| `test-case-execution` | Run-level results, evidence, the run's QA execution verdict, `Verified` / `Reopened` | Executes tests, changes results or task statuses |
| `bug-reporting-tracking` | Defect records, severity, lifecycle, open Critical/High list (BRT-18) | Changes or closes defects |
| `qa-reporting` | Report metrics and KPIs (proposed) | Recomputes or overrides metrics |
| `test-plan-generation` | Entry, exit and suspension criteria | Adds or changes criteria |
| SEC — `security-review` | Security verdict (Go / Go-with-accepted-risk / No-go) | Reassesses security findings |
| BA (verification, plan), BA + Client (release) | Milestone acceptance, `PROJECT_STATE.md` | Approves milestones, records sign-offs, updates stage |
| **`quality-gate`** | Criteria assessment and recommendation | — |

## Pre-flight — stop if any fails
1. The active role is **QA**. Otherwise decline (Type D), `Q-###` `To:` QA, Type `Handoff`.
2. The target milestone is one where QA already has a recorded responsibility (QG-02). Otherwise decline and route to the milestone owner.
3. The increment is named in `PROJECT_STATE.md`; for verification assessment, the sprint plan is approved and the TC baseline is `Approved`.
4. The build (version or commit SHA) and environment under assessment are identified.
5. A criteria set can be built from approved sources only (QG-03).

Failures: decline per Rule 01 (`Blocker` `Q-###` `To: BA` for milestone, baseline or increment; `Handoff` for role). Requests to approve a milestone or release, waive a mandatory criterion, edit `PROJECT_STATE.md`, record another role's sign-off, or turn a negative result positive are Type E (`Guardrail` `Q-###` `To: BA`).

## Inputs
**Mandatory (Verification readiness):** `PROJECT_STATE.md`; `APPROVALS_LOG.md`; the approved TC baseline (`docs/roles/qa/test-cases/test-cases.md`) with its version; every execution report for the increment (`docs/roles/qa/test-cases/execution/`), including retest versions; the open-defect list and unresolved drafts from `bug-reporting-tracking` (BRT-18); the SEC verdict (`docs/roles/sec/security/vapt-report-<release>.md`).
**Conditional:** an approved test plan (template 13 §12–§13) — used only if approved, never a prerequisite; approved CRs; approved `REQ-NFR-###` thresholds; approved aggregation or evidence-reuse policies; `RAID_LOG.md`; `QUERIES.md`; `qa-reporting` output (supporting only, QG-04).

## Mandatory rules
- **QG-01 — Plan first.** Post the plan (milestone, increment, build, environment, criteria set, sources and versions) and get confirmation before assessing (Rule 06).
- **QG-02 — Assessment authorization.** Verification readiness: QA's execution verdict is a required sign-off (Rule 02). Planning readiness: assess only QA's own planning contribution (TC baseline approved; every in-scope `REQ-*` mapped to ≥1 `TC-*`), never PM or SA criteria. Release readiness: only as input requested through a `Q-###` from the BA or OPS (for example, verification accepted evidence); never assess OPS or client release criteria. Handover, requirements, scope, design, and build PRs are not QA milestones: decline and route. Assume no new QA assessment responsibility (GOV-Q6).
- **QG-03 — Criteria selection.** Mandatory criteria are the Rule 02 readiness criteria for the milestone plus criteria already set by approved skills (verification: approved P1 cases passed — `test-case-execution` step 8; unresolved Critical/High drafts count as open — BRT-18). Conditional criteria apply only when an approved source sets them (approved test-plan exit criteria, approved `REQ-NFR-###` thresholds, an approved CR). Proposed criteria (proposed KPIs, an unapproved plan, proposed priorities) are listed as **Proposed — not assessed as mandatory**. An approved test plan, RTM or test-case review is not required unless governance requires it. Never invent criteria, thresholds, coverage targets or approvers (Rule 00).
- **QG-04 — Sources.** Cite every source with path, version and status. Mandatory evidence comes only from approved baselines and authorized execution evidence: `test-case-execution` reports at `In review` or `Approved`, with evidence links. A `Draft` report, a `PROVISIONAL` `qa-reporting` report, proposed KPI definitions (GOV-R2) or Not aggregated results (GOV-R5) never establish **Satisfied**; the underlying authorized evidence may be evaluated directly. Never modify a source or its metrics.
- **QG-05 — Traceability.** The increment, TC baseline version, build, environment and evidence references must agree across sources. A mismatch is a conflict (QG-16).
- **QG-06 — Criterion statuses.**
  - **Satisfied** — authorized evidence is cited and shows the criterion met.
  - **Not satisfied** — authorized evidence shows the criterion not met.
  - **Insufficient evidence** — evidence missing, unapproved, provisional, out of scope, conflicting or not aggregable.
  - **N/A (authorized)** — the criterion does not apply, with a cited recorded authorization (QG-08).
- **QG-07 — Recommendation.** Any mandatory criterion **Not satisfied** → **Not met**. Otherwise, any required criterion **Insufficient evidence** → **Cannot recommend**. Otherwise (every applicable mandatory criterion **Satisfied**) → **Criteria met — recommend acceptance to <approver>** (BA for verification). No other values; no "conditionally met". A run's QA execution verdict (`test-case-execution` step 8) is an input covering QA criteria only, never the overall verification recommendation; a positive verification recommendation also requires the SEC criterion **Satisfied** (QG-16).
- **QG-08 — N/A and accepted risk.** N/A applies only to a conditional criterion and needs a recorded authorization from the criterion's owner (`APPROVALS_LOG` row, `DEC-###`, `ADR-###` or an answered `Q-###`). Mandatory criteria are never N/A or waived. The only accepted-risk route is Rule 02's SEC Go-with-accepted-risk signed by BA and SEC; it overrides no other mandatory criterion.
- **QG-09 — Execution completeness (Verification).** Every approved TC in the increment's baseline needs a `Pass` or `Fail` result with evidence on the assessed build (Rule 02). Any `Blocked` or `Not run` → **Not satisfied**. A TC with no result, no evidence, conflicting results, or unaggregated instance results (no approved aggregation policy) → **Insufficient evidence**. This skill assigns no results.
- **QG-10 — Approved P1.** Only priorities in the approved baseline count. Every P1 `Pass` → **Satisfied**; any P1 `Fail`, `Blocked` or `Not run` → **Not satisfied**; P1 set not approved (S-08) → **Insufficient evidence**.
- **QG-11 — Defects.** Use the BRT-18 list as recorded. Any open Critical or High `DEF-###` → **Not satisfied**. Any unresolved Critical or High `DEF-(unassigned)` draft → **Not satisfied**. No defect list for the assessed build → **Insufficient evidence**. Never reinterpret severity or status.
- **QG-12 — Requirement and AC coverage.** Report mapping from the approved baseline (planning: Rule 02 mapping criterion; verification: through QG-09). No percentage target unless an approved source sets one. A cited `test-case-review` Review Report and RTM may be used as supporting evidence (version, status and sources checked under QG-04); they add no criterion. Their proposed coverage layers (Reviewed, Passed; GOV-T8) never establish **Satisfied** alone. The underlying approved baseline mapping and execution records decide. Never reconstruct missing links; a gap → **Insufficient evidence**.
- **QG-13 — Runs, retests and builds.** Keep every run and version in the history. Results combine only on the same build, or on a later build where an approved plan or policy defines evidence reuse and the required regression set ran on that build. With no approved aggregation or reuse policy (GOV-Q4), only results on the assessed build count; earlier-build results → **Insufficient evidence**. Never combine incompatible results silently. A partial run never shows the whole increment: TCs no compatible run covers are **Insufficient evidence** (QG-09).
- **QG-14 — Regression and automation.** Mandatory only when an approved test plan or CR sets them (GOV-Q5). Automated results count only as recorded by `test-case-execution`; `test-automation` script checks (TA-15) are never gate evidence. The same applies to every other testing type in the TT catalogue (`test-plan-generation`), such as accessibility, cross-browser, database or exploratory: a criterion only when an approved plan's exit criteria, `REQ-NFR-###` or CR sets it, assessed only from `test-case-execution` records. Support for a type never makes it mandatory.
- **QG-15 — Performance.** Assessed only against approved `REQ-NFR-###` thresholds and TCE-09 evidence. A required performance criterion without an approved threshold, tool or environment → **Insufficient evidence**. Never invent thresholds, tools or criteria.
- **QG-16 — SEC verdict.** Verify that SEC's verdict exists, covers this increment and build, and, for Go-with-accepted-risk, has BA and SEC rows in `APPROVALS_LOG.md`. Go → **Satisfied**; No-go → **Not satisfied**; missing, out of scope or accepted risk unsigned → **Insufficient evidence**. Never reassess findings or substitute QA judgment.
- **QG-17 — Conflicts.** Never choose, merge or correct conflicting records. Record the conflict, mark affected criteria **Insufficient evidence**, and raise a `Q-###` to the source owner (QA owner of the execution or defect record; SEC; BA for approvals and `PROJECT_STATE.md`). If the run's `test-case-execution` verdict disagrees with this assessment, record it as a conflict; do not override it.
- **QG-18 — Risks and blockers.** Cite RAID items, open `Q-###` and `Blocked` TCs as recorded, not re-assessed. An open blocking `Q-###` on a criterion's evidence makes that criterion **Insufficient evidence**.
- **QG-19 — Re-evaluation.** After fixes, identify affected and dependent criteria (for example, a retest on a new build reopens execution completeness, P1, defects and the SEC scope). Verify the current build and new evidence; reuse unaffected evidence only where it is still valid and QG-13 allows it. Issue a new assessment version, keep earlier versions unchanged, and recompute the recommendation.
- **QG-20 — Authority and handoff.** Evaluate and recommend only. Never execute tests, modify results, metrics or defects, close defects, change task statuses, waive criteria, approve gates or releases, append another role's sign-off or edit `PROJECT_STATE.md`. Return the assessment in the session until a template, path and write route are approved (GOV-Q2), and log a `Review request` `Q-###` `To: BA` listing every Not satisfied and Insufficient-evidence criterion.

## Procedure
0. Pre-flight; post the plan and get confirmation (QG-01).
1. Build the criteria set: mandatory, conditional and proposed (QG-03).
2. Record sources and versions; check traceability (QG-04, QG-05).
3. Assess each criterion (QG-09 to QG-16); record evidence references.
4. Record conflicts and raise `Q-###` (QG-17); list risks and blockers (QG-18).
5. Apply QG-08 to any N/A or accepted-risk claim.
6. Derive the recommendation (QG-07).
7. Run the checklist; hand over (QG-20).
8. After fixes, re-evaluate (QG-19).

## Assessment structure (template `supporting/quality-gate-assessment.md`, proposed — GOV-Q2)
1. Header and scope — gate, increment, build, environment, approver, version, assessment date.
2. Sources and versions — path, version, status, owner.
3. Criteria assessment — criterion, source, class (mandatory / conditional / proposed), evidence, status, `Q-###`.
4. Verification mandatory criteria — V-M1 execution completeness, V-M2 approved P1, V-M3 open Critical/High, V-M4 unresolved Critical/High drafts, V-M5 SEC verdict; never N/A.
5. Conflicts — records, sources, affected criteria, `Q-###`.
6. Risks and blockers — cited, not re-assessed.
7. Recommendation and handoff — value per QG-07, approver, `Q-###`.
8. Re-evaluation history — version, build, changed criteria, previous and new recommendation.

## Quality checklist
- [ ] Pre-flight passed; plan confirmed; declines logged with a `Q-###`.
- [ ] Criteria only from Rule 02 and approved sources; proposed criteria labelled, not assessed as mandatory.
- [ ] Every source cited with version and status; no provisional report or proposed KPI used to show Satisfied.
- [ ] Build, increment, environment and baseline version consistent, or conflict recorded.
- [ ] Every approved TC has Pass or Fail with evidence on the assessed build, or the criterion is not Satisfied.
- [ ] P1, open Critical/High and unresolved Critical/High drafts assessed; SEC verdict verified, not re-judged.
- [ ] No mandatory criterion N/A; every N/A cites a recorded authorization.
- [ ] Runs on different builds not combined without an approved policy; history kept.
- [ ] Recommendation follows QG-07 exactly.
- [ ] Nothing changed: results, defects, metrics, task statuses, sign-offs, `PROJECT_STATE.md`.

## Governance dependencies
| ID | Item | Owner |
|---|---|---|
| GOV-Q1 | This skill is not listed in `role-qa-engineer` or Rule 02 | BA / base-setup maintainer |
| GOV-Q2 | No assessment template, save path or write route | Base-setup maintainer / BA |
| GOV-Q3 | No defined authority for N/A on conditional criteria beyond recorded owner decisions | BA |
| GOV-Q4 | No approved result aggregation or evidence-reuse policy across runs, builds and instances (relates to GOV-R5) | BA / QA |
| GOV-Q5 | No governance-defined regression or automation evidence criteria | BA / QA |
| GOV-Q6 | No recorded QA assessment role at planning or release beyond Rule 02 | BA |
| Carried | S-08 (P1 approval), GOV-E2 (evidence storage), GOV-E5 (defect source), GOV-R2 (KPI definitions), GOV-03 (test-plan approver), DEP-01, GOV-A2/A3 (frameworks, MCP), GOV-T2/T4/T8 (review sign-off independence, Review Report and RTM templates, proposed coverage layers) | Various |
