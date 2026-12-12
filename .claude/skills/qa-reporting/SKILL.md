---
name: qa-reporting
description: QA skill that builds read-only QA reports from existing authoritative artefacts — test plan, test cases, execution reports, defect records, task board, RAID and queries — using a catalogue of 45 report types and one reusable 12-section structure. Supports individual, module, platform, build, environment, daily, weekly, sprint, date-range, comparative, release and consolidated reports with defined KPIs and count reconciliation. Never executes tests, creates defects, changes results, baselines or statuses, or approves gates. Use when a QA report or QA metrics are needed.
---

# Skill: QA reporting

**Owner:** QA · **Gate:** any gate at which the source artefacts exist and the current gate in `PROJECT_STATE.md` permits the reporting activity (not assumed; QAR-02) · **Template:** `docs/templates/qa/supporting/qa-report.md`, proposed and not governance-approved (GOV-R1); its 12 sections are the structure below. The template existing does not authorize report-file writes · **Output:** a QA report returned in the session, or written to an approved path when one exists (GOV-R1)

## Objective
Give accurate, reproducible QA reports and metrics from approved sources: every number traced to its source, every gap stated, no invented data.

## Responsibility boundaries
| Owns the source / decision | Skill or role | This skill only |
|---|---|---|
| Test plan | `test-plan-generation` | Reads it |
| Test cases, coverage summary | `test-case-generation`, `test-case-review` | Reads them |
| Execution results, failure classes, evidence | `test-case-execution` | Reads the execution reports |
| Individual defects, statuses, aging data | `bug-reporting-tracking` | Reads the defect source; never authors a bug report |
| Automation scripts | `test-automation` | Reads the TC-to-script mapping |
| Weekly organizational status | BA (`status-report.md`) | Supplies QA input |
| Release document | OPS (`12-deployment-and-release.md`) | Supplies QA input |
| Security verdict | SEC (`11-vapt-report.md`) | Cites it |
| Gate decisions | Quality Gate / BA | Supplies evidence and metrics; never decides |

## Pre-flight — stop if any fails
1. The active role is **QA**. Otherwise decline (Type D), `Q-###` `To:` QA, Type `Handoff`; other roles ask QA through `QUERIES.md`.
2. **Gate authorization:** the current gate and increment in `PROJECT_STATE.md` permit the reporting activity, and the report covers only artefacts that exist for it.
3. **Scope:** report type (catalogue ID), period or build, filters and audience are stated. The report type exists in the catalogue; otherwise ask, do not improvise one.
4. **Sources:** each source the report needs is located, with its version and status. Official reports use **approved** sources only (QAR-04).
5. **Write authorization:** writing a report file needs an approved path (GOV-R1) and a write route (S-01). Without both, return the report in the session.
6. **Plan (Rule 06):** before writing a file or producing an export, post the plan (report ID, scope, filters, sources, output) and get confirmation. A session-only report states its scope and sources at the top.

Decline or stop per Rule 01. Requests to change a result, defect status, expected result or baseline, to approve a gate, or to "adjust" numbers are Type E (`Guardrail` `Q-###` `To: BA`).

## Mandatory rules
- **QAR-01 — Read only.** Never execute tests, create or edit defects, change results, statuses, expected results or baselines, or approve or advance a gate. Report what the sources say.
- **QAR-02 — Authorization.** Validate role, gate, scope and write authorization in every run (pre-flight).
- **QAR-03 — No invention.** Every figure comes from a cited source. Missing data → a **partial report** (affected sections marked `Unavailable — <reason, dependency>`) or an **unavailable notice** for the whole report. Never estimate or fill gaps.
- **QAR-04 — Official vs provisional.** Official reports use approved sources only. A provisional report from draft or in-review sources is allowed only when the requester asks for it and the person running the session confirms it. It carries `PROVISIONAL — not for gate decisions` in the header and next to every KPI, and is never used as gate evidence.
- **QAR-05 — Source versions.** Record every source with path, version, status and date read (§3). Mixed versions of one source in a single report are a conflict (QAR-06).
- **QAR-06 — Conflicts.** When two sources disagree (e.g. defect register vs tracker key, a TC in a result but not in the baseline, a duplicated ID), do not choose, merge or silently deduplicate. Report the conflict in §4, exclude the affected figures from KPIs, and raise a `Q-###` to the source owner.
- **QAR-07 — Unique counting.** Count unique IDs. Execution instances (retries, browser/device combinations, repeated runs, historical runs) are counted separately as instances and never inflate unique counts.
- **QAR-08 — Result aggregation.** One TC with several instances in scope needs a single result only under an **approved aggregation policy** (GOV-R5). Without one, report the per-instance results separately and classify that TC as `Not aggregated`. This is a reporting classification, not an execution status: never assign it Pass, Fail, Blocked or Not run. It stays in the unique active total (KPI-01) and in Total-based denominators. It is excluded from Pass, Executed and Attempted counts, and therefore from KPI-02, KPI-03 and KPI-10 entirely. Flag the missing policy. Within one execution report, its recorded result per TC is authoritative.
- **QAR-09 — Exclusions.** Withdrawn TCs and `DEF-(unassigned)` drafts are excluded from official unique counts and listed separately. Unresolved Critical/High drafts and open defects follow BRT-18: they count against the QA verification verdict and appear in the defect summary.
- **QAR-10 — Breakdowns.** Only mutually exclusive breakdowns must sum to their total: result classification (Pass, Fail, Blocked, Not run, Not aggregated), primary platform, primary type, severity and defect status. A module breakdown is mutually exclusive only when an approved primary-module mapping exists; otherwise (a TC citing several FLOWs or REQs) it is overlapping. Non-exclusive tags (Smoke, Sanity, Regression, coverage tags) may overlap, and the report says so.
- **QAR-11 — KPIs.** Use the KPI table below. Each KPI shows its value type (Count, Percentage or Duration), numerator, denominator where it has one, and value. A zero denominator gives `N/A`. Only Percentage KPIs are shown as percentages. The definitions are **proposed** until GOV-R2 is resolved, and every report says so.
- **QAR-12 — Comparisons.** Compare builds, periods or sprints only with the same KPI definitions and a comparable scope. Report scope changes (added or withdrawn TCs, new CRs, different filters) separately; never present a scope change as a trend.
- **QAR-13 — Filters.** Apply filters only on fields the sources actually hold: build and environment (execution report §1), platform and primary type (test case fields), module (FLOW or REQ references), severity and status (defect records), date (report or history dates), sprint (task board). Testing type: primary Type, primary Platform or a TT coverage tag from the test-case coverage summary (TT catalogue, `test-plan-generation`). Types without a dedicated catalogue entry (functional, integration, end-to-end, data integrity, usability, localization, functional security) are reported through RPT-02, RPT-07 or RPT-08 filtered by tag; tags overlap and never sum to the total (QAR-10). A filter on a field that does not exist is unavailable: state it, do not approximate.
- **QAR-14 — Evidence and traceability.** Cite evidence by its existing link or path from the source; do not copy or move evidence. Trace REQ → AC → TC → result → DEF where the sources support it. Use the cited `test-case-review` RTM and Review Report as sources when they exist; otherwise fall back to template 10 §3 and §4, execution reports and the defect source. Never reconstruct missing links.
- **QAR-15 — Charts and exports.** Markdown is native; charts use actual source values only (tables, or Mermaid where supported). HTML, PDF, Excel and dashboards are optional, only with tools already approved and available; never install a tool. An export counts as done only after the file was created and opened or checked.
- **QAR-16 — Tools and MCP.** MCP is optional. Read trackers only through an approved, configured route (an `Active` server in `mcp/README.md` or an authorized native interface); otherwise use repository files or mark the data unavailable.
- **QAR-17 — Owner outputs stay with owners.** Weekly status (BA), release documentation (OPS), security verdict (SEC) and gate decisions (Quality Gate / BA) are not produced here. QA reports for them are labelled "QA input to …".
- **QAR-18 — Capability vs readiness.** Report availability depends on the data existing, not on automation. Manual execution evidence supports platform reports without an automation framework. The actual execution mode is read only from the execution report's recorded mode (TCE-17), never inferred from the TC Automation field; rows with no recorded mode (`—`, `Unrecorded (pre-mode report)`) are unavailable for mode reports. Each mode's result, evidence, failure class and status come from the attempt log's required rows for that mode, never from the consolidated TC result. Mode counts overlap for both-required TCs; attempts (required and diagnostic) are reported apart from unique TC counts, and diagnostic attempts are never shown as a mode's result.
- **QAR-18 — Capability vs readiness.** Availability depends on the data existing, not on automation; manual execution evidence supports platform reports.

## Report generation workflow
0. Pre-flight; plan confirmed where a file or export is produced.
1. Select the catalogue entry and the **profile**: individual (one artefact or ID) · module · platform · build · environment · daily · weekly · sprint · date range · historical comparison · release · consolidated.
2. Locate the sources and record their versions; check availability against the entry's conditions. Missing → partial report or unavailable notice (QAR-03).
3. Apply the filters (QAR-13). Collect records; detect conflicts (QAR-06).
4. Count unique IDs and instances; apply exclusions and aggregation (QAR-07 to QAR-09).
5. Compute KPIs (QAR-11); build breakdowns and reconcile (QAR-10).
6. For comparisons, check comparability first (QAR-12).
7. Assemble only the applicable sections of the 12-section structure; run the quality checklist.
8. Deliver in the session, or write to the approved path (pre-flight 5). Optional export per QAR-15.

## Reusable 12-section structure
| § | Section | Content |
|---|---|---|
| 1 | Header | Project, report type (catalogue ID and name), profile, `OFFICIAL` or `PROVISIONAL`, version, status (`Draft → In review`), author (QA), reviewers, report date, KPI-definition status (GOV-R2), approval ref, change reason, audience |
| 2 | Scope and filters | Profile, period or build, environment, platforms, modules, sprint, filters applied and filters unavailable |
| 3 | Sources and versions | Path, version, status and date read for each source |
| 4 | Data gaps and conflicts | Missing data with dependency; conflicts with `Q-###`; excluded figures |
| 5 | KPI summary | KPI, numerator, denominator, value (`N/A` if denominator 0); "definitions proposed (GOV-R2)" |
| 6 | Detailed breakdown | Mutually exclusive tables that reconcile; overlapping tag tables marked as overlapping |
| 7 | Historical comparison | Comparable KPIs per build, period or sprint; scope changes listed separately |
| 8 | Traceability | REQ → AC → TC → result → DEF, as far as sources support |
| 9 | Defect summary | Counts by severity and status, open Critical/High (BRT-18), unresolved drafts, aging |
| 10 | Risks and blockers | From the RAID log, open `Q-###` and Blocked cases; cited, not re-assessed |
| 11 | Count reconciliation | Unique totals vs breakdown sums; instances; exclusions (withdrawn, drafts, not aggregated) |
| 12 | Evidence references | Links or paths to execution reports, CI reports and defect records |

Use applicable sections only and state which are omitted. Existing templates stay authoritative for their own artefacts: `13-test-plan.md`, `10-test-case.md`, `supporting/test-execution-report.md` and `.github/ISSUE_TEMPLATE/defect.md`.

## Report catalogue
**Filter codes:** B build · E environment · P platform · M module (FLOW / REQ) · D date range · S sprint · R release · T test-set tag · V severity · St status · I increment.
**Section codes:** §1–§12 as above; every report includes §1–§4 and §11.
**Availability:** **A** available from existing artefacts · **C** conditional (stated condition) · **U** unavailable until the dependency is resolved; produces an unavailable notice (the mandatory sections only: §1–§4, and §11 with counts marked N/A).
Every report is generated by QA through this skill; "Sources (owner)" names who owns the data.

### Test Design & Coverage (6)
| ID | Report | Purpose | Sources (owner) | Required data | Filters | Metrics | Sections | Availability |
|---|---|---|---|---|---|---|---|---|
| RPT-01 | Test Plan Report | Summarize the plan's scope, strategy and open items | test-plan.md (QA) | §3 counts, §5–§6, §12–§13, §17 | I | In/out-of-scope REQ counts, Pending count | 5, 6, 10 | A; official only if the plan is Approved (no approver yet, GOV-03) |
| RPT-02 | Test Case Report | Inventory of test cases | test-cases.md (QA) | Cases, type, platform, priority, blocked | I, P, M | Total active, by type, by platform, blocked | 5, 6, 8 | A |
| RPT-03 | Test Case Review Report | Review findings and status | `test-case-review` Review Report (QA), cited by version; fallback test-cases.md §4 (authoritative review record) | `RF-###` rows, category, severity, status, readiness, re-review history | I | Findings by severity and status | 6 | A where review records exist; Review Report template proposed (GOV-T4) |
| RPT-04 | Test Coverage Report | Designed coverage of ACs | TCG coverage summary (QA) | AC statuses | I, M, P | KPI-07 | 5, 6, 8 | A (designed coverage only) |
| RPT-05 | Requirement Coverage Report | Designed and executed REQ coverage | test-cases §3, execution reports | REQ → TC → result | I, M, B | KPI-07, KPI-08, KPI-15 | 5, 6, 8 | A for designed; C for executed (execution report exists) |
| RPT-06 | RTM Report | End-to-end traceability matrix | `test-case-review` RTM (QA), cited by version; fallback test-cases §3, execution reports, defect source | REQ → AC → TC → result → DEF → REL | I, R | Trace completeness counts (RTM §10); coverage layers as the RTM states them (proposed, GOV-T8) | 8 | C: RTM or existing matrices; RTM template proposed (GOV-T4); DEF links need GOV-E5; REL links need GOV-T7 |

### Test Execution (9)
| ID | Report | Purpose | Sources (owner) | Required data | Filters | Metrics | Sections | Availability |
|---|---|---|---|---|---|---|---|---|
| RPT-07 | Test Execution Report | Results of one run | execution report (QA) | §1–§5 | B, E | KPI-01 to KPI-06, KPI-10 | 5, 6, 9, 12 | A (the execution report itself stays authoritative) |
| RPT-08 | Test Summary Report | Summary across runs in scope | execution reports | Per-run results | B, E, D, I | KPI-01 to KPI-06 | 5, 6, 7, 9 | A; multi-run aggregation per QAR-08 |
| RPT-09 | Smoke Test Report | Smoke-set results | execution report; smoke set in its run plan | Smoke TC list + results | B, E | KPI-03 to KPI-06 on the smoke set | 5, 6 | C: the run records the smoke set, or test cases carry the `smoke` tag (proposed unless an approved plan defines the set) |
| RPT-10 | Sanity Test Report | Sanity check results on a fixed build | execution report (retest run) | Sanity TC list + results | B, E | KPI-03 to KPI-06 | 5, 6 | C: as RPT-09 |
| RPT-11 | Regression Test Report | Regression-set results | execution report, TCG regression tags | Regression TC list + results | B, E, M | KPI-03 to KPI-06 | 5, 6, 7 | C: the regression set is recorded in the run or as a coverage tag |
| RPT-12 | Retest Report | Retests of fixed defects | execution reports, defect history | Retest results per DEF | B, V | Retest pass / fail counts | 6, 9 | C: retest runs recorded; defect source (GOV-E5) |
| RPT-13 | Manual Testing Report | Manual execution results | execution report | Actual mode and Manual attempt rows (execution report) | B, E, P | KPI-01 to KPI-06 on the Manual mode's own results | 5, 6 | C: actual mode recorded in the execution report; unrecorded rows unavailable (QAR-18) |
| RPT-14 | Automation Testing Report | Automated run results and coverage | execution report, CI reports, TC-to-script mapping | Automated run results, mapping, Automation attempt rows (execution report) | B, E, P | KPI-09, KPI-10, KPI-03 | 5, 6, 12 | C: implemented automation exists (frameworks pending approval) and actual mode recorded in the execution report (QAR-18) |
| RPT-15 | Exploratory Testing Report | Exploratory session findings | execution report notes (TCE-16 sessions), defect source | Session charters, duration, findings, DEF / `Q-###` | B, E, D | Sessions, findings, defects raised (never in TC counts) | 6, 9, 12 | C: sessions recorded under TCE-16; no dedicated session template |

### Platform Testing (9)
| ID | Report | Purpose | Sources (owner) | Required data | Filters | Metrics | Sections | Availability |
|---|---|---|---|---|---|---|---|---|
| RPT-16 | Web Testing Report | Web results (manual or automated) | test cases (Platform = Web) + execution reports | Results of Web cases | B, E, M | KPI-03 to KPI-06 | 5, 6, 9 | A where Web cases were executed |
| RPT-17 | Mobile Testing Report | Mobile results | as RPT-16 (Platform = Mobile) | Results of Mobile cases | B, E, M | KPI-03 to KPI-06 | 5, 6, 9 | A where executed |
| RPT-18 | API Testing Report | API results | as RPT-16 (Platform = API) | Results of API cases | B, E, M | KPI-03 to KPI-06 | 5, 6, 9 | A where executed |
| RPT-19 | Database Testing Report | Data-layer verification results | test cases (tag `database` / `data-integrity`), execution reports | Results of tagged cases | B, E | KPI-03 to KPI-06 | 5, 6 | C: tagged cases executed through approved interfaces or approved read-only access (TCE-16) |
| RPT-20 | UI/UX Testing Report | Results of cases verifying screens (SCR) | test cases citing SCR, execution reports | Results per SCR | B, P, M | KPI-03 to KPI-06 | 5, 6, 8 | C: cases cite SCR; Figma design review belongs to UX |
| RPT-21 | Cross-Browser Testing Report | Results per browser | execution reports (devices / browsers) | Per-browser instance results | B, E | KPI-03 per browser, instances | 6, 11 | C: per-browser results recorded (no per-browser column yet); aggregation per QAR-08 |
| RPT-22 | Cross-Device Testing Report | Results per device | as RPT-21 | Per-device instance results | B, E | KPI-03 per device | 6, 11 | C: as RPT-21 |
| RPT-23 | Compatibility Testing Report | Results of compatibility-tagged cases | test cases (coverage tag), execution reports | Tagged results | B, P | KPI-03 to KPI-06 | 5, 6 | C: compatibility cases exist (approved REQ-NFR) |
| RPT-24 | Accessibility Testing Report | Results of accessibility cases | test cases (NFR, REQ-NFR), execution reports | Results vs approved criteria | B, P | KPI-03 to KPI-06 | 5, 6, 8 | C: approved accessibility REQ-NFR and executed cases; automated checks and manual assessment shown separately; never states full compliance from automated checks alone |

### Performance Testing (5)
| ID | Report | Purpose | Sources (owner) | Required data | Filters | Metrics | Sections | Availability |
|---|---|---|---|---|---|---|---|---|
| RPT-25 | Performance Test Report | Results against approved performance targets | execution report (TCE-09 runs), REQ-NFR | Measured values vs approved thresholds | B, E | Pass/Fail per approved threshold | 5, 6, 12 | C: TCE-09 conditions met (thresholds, tool, environment) |
| RPT-26 | Load Test Report | Results under approved load | as RPT-25 | As RPT-25 for load | B, E | As RPT-25 | 5, 6, 12 | C: as RPT-25 |
| RPT-27 | Stress Test Report | Behaviour beyond expected load | as RPT-25 | As RPT-25 for stress | B, E | As RPT-25 | 5, 6, 12 | C: as RPT-25, plus approved expected behaviour beyond expected load and an owner (DEP-02) |
| RPT-28 | Spike Test Report | Behaviour under sudden load | as RPT-25 | As RPT-25 for spike | B, E | As RPT-25 | 5, 6, 12 | C: as RPT-27 |
| RPT-29 | Endurance Test Report | Behaviour over sustained load | as RPT-25 | As RPT-25 for endurance | B, E | As RPT-25 | 5, 6, 12 | C: as RPT-25, plus an approved duration (DEP-02) |

### Bug & Defect (8)
| ID | Report | Purpose | Sources (owner) | Required data | Filters | Metrics | Sections | Availability |
|---|---|---|---|---|---|---|---|---|
| RPT-30 | Individual Bug Report | Present one existing defect record | defect source (`bug-reporting-tracking`) | One DEF record and history | — | — | 8, 9, 12 | C: read-only view of an existing record; authoring stays with `bug-reporting-tracking`; GOV-E5 |
| RPT-31 | Defect Summary Report | Overall defect picture | defect source | All DEF records | B, M, V, St, D | KPI-11, open Critical/High, drafts | 5, 6, 9 | C: GOV-E5 (otherwise execution report §4 lists only) |
| RPT-32 | Defect Status Report | Defects by status | defect source | Status per DEF | St, V, M | KPI-11 (status) | 6, 9 | C: GOV-E5 |
| RPT-33 | Defect Severity Report | Defects by severity | defect source | Severity per DEF | V, M, B | KPI-11 (severity) | 6, 9 | C: GOV-E5 |
| RPT-34 | Defect Aging Report | Age of open defects | defect source + history | Report, status and closure dates | V, St | KPI-12 | 6, 9 | C: GOV-E5; dated history (BRT-11) |
| RPT-35 | Defect Trend Report | Defects found and closed over time | defect history across builds or periods | Dated status entries | D, B, S | Found / closed per period | 7, 9 | C: GOV-E5; comparable scope (QAR-12) |
| RPT-36 | Defect Reopen Report | Reopened defects | defect history | Reopen entries | V, M | KPI-13 | 6, 9 | C: GOV-E5; reopen recorded (GOV-D2) |
| RPT-37 | Defect Leakage Report | Defects that escaped to production | defect source with phase found + authorized production defect data | Phase found, cohort | R | KPI-14 | 5, 9 | U: no phase-found field (GOV-R4); production data comes via the BA's expedited-CR path |

### Management & Release (8)
| ID | Report | Purpose | Sources (owner) | Required data | Filters | Metrics | Sections | Availability |
|---|---|---|---|---|---|---|---|---|
| RPT-38 | Daily QA Report | Day's QA activity | execution reports, defect source, `QUERIES.md` | Dated results and entries | D | KPI-03 to KPI-06, new defects, blockers | 5, 6, 9, 10 | C: dated records; GOV-E5 for defects |
| RPT-39 | Weekly QA Report | QA input to the BA's weekly status | as RPT-38 | Week's records | D | As RPT-38, trends | 5, 7, 9, 10 | C: as RPT-38; labelled "QA input to BA status report" |
| RPT-40 | Sprint QA Report | QA outcome of a sprint | task board (sprint), execution reports, defects | Sprint task to TC link | S | KPI-03 to KPI-06, defects | 5, 6, 7, 9 | C: results linkable to sprint tasks (GOV-R3) |
| RPT-41 | Build QA Report | Quality of one build | execution report(s) for the build, defects | Build ID | B, E | KPI-01 to KPI-06, KPI-10, defects | 5, 6, 9, 12 | A |
| RPT-42 | Release QA Report | QA status of a release scope | execution reports, defects, release contents (OPS) | Release items, results, open defects | R | KPIs, open Critical/High | 5, 6, 8, 9, 10 | C: release contents exist (`12-deployment-and-release.md`); labelled "QA input to OPS" |
| RPT-43 | Risk and Blocker Report | QA-relevant risks and blockers | RAID log (PM), `QUERIES.md`, Blocked cases | Risks, blockers, blocked TCs | I, D | Counts by owner and age | 10 | A (cited, not re-assessed) |
| RPT-44 | Release Readiness Report | QA evidence for the release decision | QA execution verdict, execution reports, BRT-18 list, SEC verdict (cited) | Verdict inputs | R | Open Critical/High, P1 status, drafts | 5, 9, 10, 12 | C: verification inputs exist; evidence only, no decision; labelled "QA input" |
| RPT-45 | Consolidated QA Report | All QA views for a scope | the sources of the selected entries | As included entries | any | Union of included KPIs | 1–12 | C: limited to the entries available; unavailable entries listed |

## KPI definitions (proposed — GOV-R2)
Scope = the report's filters. **Total** = unique active (not withdrawn) TC IDs selected by the scope, including `Not aggregated` TCs (QAR-08). Total = Pass + Fail + Blocked + Not run + Not aggregated. Results come from execution reports; defects from the defect source. Value types: **Count**, **Percentage** (numerator ÷ denominator, shown as a percentage; `N/A` if the denominator is 0), **Duration** (days).

| ID | KPI | Type | Numerator | Denominator | Exclusions | Source |
|---|---|---|---|---|---|---|
| KPI-01 | Unique selected active TCs (Total) | Count | Unique active TC IDs in scope, incl. Not aggregated | — | Withdrawn (listed separately) | Execution report §2 / test cases |
| KPI-02 | Executed | Count | Pass + Fail | — | Blocked, Not run, Not aggregated | Execution report |
| KPI-03 | Pass rate | Percentage | Pass | Executed | As KPI-02 | Execution report |
| KPI-04 | Overall pass percentage | Percentage | Pass | Total | — | Execution report |
| KPI-05 | Execution completion | Percentage | Executed | Total | — | Execution report |
| KPI-06 | Attempt progress | Percentage | Attempted (Pass + Fail + Blocked) | Total | Not run, Not aggregated (in denominator only) | Execution report |
| KPI-07 | Designed AC coverage | Percentage | In-scope ACs with status Full | In-scope ACs | — | TCG coverage summary |
| KPI-08 | Requirement execution started | Percentage | In-scope REQs with ≥1 mapped active TC executed (Pass or Fail) | In-scope REQs | REQs with no mapped TC stay in the denominator; not full coverage | Test cases §3 + execution report |
| KPI-09 | Automation coverage | Percentage | Active TCs with implemented automation (not skeletons) | Total | Pending skeletons, proposals | TC-to-script mapping (`test-automation`) |
| KPI-10 | Flaky rate | Percentage | TCs flagged Flaky | Executed | — | Execution report (TCE-08) |
| KPI-11 | Defect severity / status counts | Count | Count per severity or status | — (sums to unique published DEF IDs) | Drafts (listed separately), confirmed duplicates per BRT-18 | Defect source |
| KPI-12 | Defect aging | Duration | Days per BRT-16, per defect; distribution | — | Drafts | Defect history |
| KPI-13 | Defect reopen rate | Percentage | Defects with ≥1 Reopened entry | Defects that reached Ready for retest | Drafts | Defect history |
| KPI-14 | Defect leakage | Percentage | Defects with phase found = production in the cohort | All defects in the cohort (pre-release + production) | Drafts | Defect source + authorized production data (U until GOV-R4) |
| KPI-15 | Requirements fully executed | Percentage | In-scope REQs whose every applicable mapped active TC is executed (Pass or Fail) | In-scope REQs | REQs with no mapped TC, or with any mapped TC Blocked, Not run or Not aggregated, are not counted in the numerator | Test cases §3 + execution report |

KPI-08 shows execution has started for a requirement; only KPI-15 shows that all of its mapped cases were executed. Neither means the requirement passed. Instance counts (retries, browser/device runs, historical runs) are reported separately and never mixed into KPI-01 to KPI-10 or KPI-15.

## Quality checklist
- [ ] Pre-flight passed (role, gate, scope, sources, write route); plan confirmed for files or exports.
- [ ] Catalogue entry used; availability checked; partial or unavailable state labelled.
- [ ] Official uses approved sources only; provisional labelled throughout.
- [ ] Every source listed with version; conflicts reported, not resolved.
- [ ] Unique IDs counted; instances separate; aggregation policy applied or `Not aggregated` flagged.
- [ ] Withdrawn TCs and drafts excluded and listed; BRT-18 rules kept.
- [ ] KPIs show numerator, denominator, value; `N/A` for zero; "proposed" stated.
- [ ] Exclusive breakdowns reconcile (P + F + B + NR + Not aggregated = Total); module breakdown exclusive only with an approved primary-module mapping; overlapping tags marked.
- [ ] Comparisons only on comparable scope; scope changes listed.
- [ ] Filters only on existing fields; unavailable filters stated.
- [ ] Charts from actual values; exports verified or not claimed.
- [ ] No source, result, status or baseline modified; no gate decision made.

## Governance dependencies
| ID | Item | Owner |
|---|---|---|
| GOV-R1 | No approved report save path or write route; template `supporting/qa-report.md` exists but is proposed, not approved | Base-setup maintainer / BA |
| GOV-R2 | KPI definitions not approved (the execution report's "pass rate" has no defined denominator) | BA / QA |
| GOV-R3 | No sprint or module link on results; smoke/sanity/regression sets exist only as coverage-summary tags (proposed unless an approved plan defines them; no template 10 tag field, S-11) | BA / QA |
| GOV-R4 | No defect "phase found" field; production defect data comes via the BA's expedited-CR path | BA |
| GOV-R5 | No approved result-aggregation policy for multiple instances of a TC | BA / QA |
| GOV-E5, GOV-D1, GOV-D2, GOV-D4 | Defect source, template fields, lifecycle authority, ID allocation | BA |
| GOV-03 | No test-plan approver | BA |
| S-01 | QA write route | BA |
| DEP-01, DEP-02, GOV-A2 | Frameworks, performance owner, tools | SA / BA |
| GOV-A3 | MCP servers not configured | OPS |
| GOV-T4, GOV-T7, GOV-T8 | Review Report and RTM templates proposed; release trace source undefined; Reviewed and Passed coverage layers proposed | Base-setup maintainer / BA / OPS |
| — | No dedicated exploratory session template; exploratory sessions are recorded in execution report notes | Base-setup maintainer |
