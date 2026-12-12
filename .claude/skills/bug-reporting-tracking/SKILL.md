---
name: bug-reporting-tracking
description: QA defect reporting and tracking skill. Turns evidence-backed product failures into standard DEF-### defect reports using the existing GitHub defect template, checks for duplicates, tracks each defect through a proposed lifecycle with append-only history, coordinates retests from test-case-execution results, reports defect aging and the open Critical/High list for QA verification. Does not execute tests, assign work, create fix tasks, close defects without authority or approve releases. Use when reporting or tracking defects.
---

# Skill: Bug reporting and tracking

**Owner:** QA · **Stage:** QA verification (Rule 02). Use at the build/verification boundary (per-task verification) and in retest cycles until release readiness is proposed, not approved (GOV-D3) · **Template:** `.github/ISSUE_TEMPLATE/defect.md` · **Output:** defect records in the approved defect source (GOV-E5), status-history entries, `Q-###` handoffs, the aging summary and the verification open-defect list

## Objective
Document every confirmed product defect once, completely and traceably; track it from report to resolution, recording each status change with evidence. Change no status outside your authority.

## Responsibility boundaries
| Skill / role | Owns | This skill never |
|---|---|---|
| `test-case-execution` (QA) | Running tests, failure classification (TCE-06), evidence capture, retests, `Verified` / `Reopened` on tasks | Runs tests or reclassifies failures itself |
| **`bug-reporting-tracking`** (QA) | Defect reports, duplicate checks, lifecycle tracking, history, aging, defect handoff | — |
| BA (with PM) | Triage, priority decision, deferral, rejection, fix-task approval and assignment | Decides these |
| PM | Proposes fix tasks (`fix/DEF-###`) | Creates tasks |
| DEV / REV | Fix and review; REV sets `Merged` | Fixes code or merges |

## Inputs
**Mandatory:** a failure classified **Product** by `test-case-execution` (TCE-06), with build ID, environment and evidence, or an evidence-backed product failure from QA manual or exploratory testing on an identified build in an agreed test environment; the approved TC baseline (expected results); access to the approved defect source.
**Conditional:** REQ / AC / FLOW references; the fix task on `docs/sprint/TASK_BOARD.md`; retest results from `test-case-execution`; approved priority criteria (S-08); `mcp/README.md` if a tracker MCP is used.

## Pre-flight — stop if any fails
1. The active role is **QA**. Otherwise decline (Type D), `Q-###` `To:` QA, Type `Handoff`.
2. The failure is classified **Product** under TCE-06 (by `test-case-execution`, or by QA applying the same criteria to a manual or exploratory finding), on an identified build, with evidence. Script, environment, data or undetermined failures are **not** defects: return them to `test-case-execution` routing (TCE-06); undetermined stays undetermined until diagnosed.
3. The environment is an agreed test environment. Production incidents follow the BA's expedited-CR path (Rule 02); log a `DEF` only when the BA routes one to QA; never run tests in production.
4. **Stage and task authorization:** `PROJECT_STATE.md` shows the increment in verification, or a QA verification activity recorded as authorized by Rule 02 or the BA. Build/verification-boundary and retest-cycle uses are not assumed (GOV-D3). If governance requires an assigned task for QA defect work (S-01), it is `Assigned` or `In progress`. Otherwise stop: `Q-###` `To: BA`, `Blocker`.
5. The approved defect source, its write route and a conflict-safe allocation mechanism are known (GOV-E5, S-01, BRT-03). If not → **draft mode** (BRT-04).
6. Post the plan (defects to report or update, transitions, files and tracker touched) and get confirmation (Rule 06).

Every decline or stop uses the Rule 01 format and logs a `Q-###` before replying. Requests to lower severity, close without retest evidence, change an expected result, assign work or approve a release are refused as Type E (`Guardrail` `Q-###` `To: BA`).

## Mandatory rules
- **BRT-01 — Eligibility.** Report only evidence-backed product failures (pre-flight 2); never turn an unclassified or non-product failure into a defect. Any TT-catalogue testing type (`test-plan-generation`) can produce a defect, but only against an approved expected behaviour:
  - performance-family failures only against approved thresholds (TCE-09);
  - accessibility, usability, localization and compatibility failures only against approved criteria;
  - cross-browser or cross-device failures cite the instance (browser or device) and build;
  - exploratory findings follow BRT-06.

  Without an approved expected behaviour → `Q-###` `To: BA`, not a defect. Functional security failures found by QA are defects; vulnerabilities from SAST, DAST, scanning or VAPT are SEC findings (`SEC-###`), not `DEF-###`.
- **BRT-02 — Single source.** One authoritative defect source exists: the location the BA approves under GOV-E5 (a register file or the tracker per DECISIONS_LOG). Never create a register, folder or artefact path yourself. Execution report §4 lists defects by ID only and is not the source.
- **BRT-03 — ID allocation.** Allocate a final `DEF-###` only from the authoritative source **and** only through an approved conflict-safe mechanism: the tracker's atomic numbering, a serialized write (a single authorized writer, or a locked write that rejects concurrent changes), or a reservation recorded in the source before use. Re-reading the source is not enough. No approved mechanism → draft mode (BRT-04). If a conflict is detected after allocation, the later record yields and is renumbered before publication, never after. Never reuse or renumber published IDs; withdrawn IDs stay recorded (Rule 03).
- **BRT-04 — Draft mode.** If the source is unavailable, its write route is not authorized, or uniqueness cannot be ensured, allocate no final ID: return a draft with ID field `DEF-(unassigned)` and raise a `Q-###` `To: BA` (GOV-E5 / S-01). Drafts are not defects yet: excluded from unique DEF counts, no applied lifecycle history (draft notes only). List them separately, with severity, as **unresolved product-failure drafts**; they count against the QA verification verdict (BRT-18).
- **BRT-05 — Duplicate check.** Before reporting, compare with existing defects on symptom, module, affected behaviour, build line, TC and evidence. A likely match is a **suspected duplicate**: propose Duplicate of the existing ID to the BA (BRT-10). Add new evidence to the existing record only with write authorization; otherwise attach it to the proposal. If uncertain, report a new defect and note the possible duplicate. **Confirmed** only when the BA's decision is recorded; until then both records count as open for verification.
- **BRT-06 — Report content.** Use `.github/ISSUE_TEMPLATE/defect.md` exactly. Fill in: DEF, severity, TC, REQ, build / commit, environment, device / browser, numbered steps to reproduce, **expected result quoted from the approved TC or AC**, actual result, evidence. An exploratory finding with no TC writes `TC: none (exploratory)` and must still quote an approved expected behaviour (AC, FLOW or LLD); if no approved source defines the expected behaviour, it is not a defect: raise a `Q-###` `To: BA` instead. Fields the template lacks (AC, FLOW, priority, status, fix task, history) go in the body under a `Traceability and status` heading until the template changes (GOV-D1).
- **BRT-07 — Severity.** Use the `test-case-execution` step 5 definitions: Critical, High, Medium, Low. Never lower severity under pressure; record a disagreement and send it `To: BA` with the evidence.
- **BRT-08 — Priority.** Priority comes only from approved criteria and the BA's triage; QA does not set it. Without approved criteria (S-08) it reads `Pending Q-###`.
- **BRT-09 — Traceability.** Each defect cites the TC, REQ/AC/FLOW where they exist, the build and environment, and the fix task and PR once they exist; validate that each resolves. Trace DEF → TC → AC → REQ only through the TC's mapping in the approved baseline (template 10 §3) or a cited `test-case-review` RTM version. Where no mapping exists (exploratory finding, unmapped TC), write `Unavailable — no approved mapping` and raise a `Q-###`. Never infer AC or REQ links.
- **BRT-10 — Lifecycle (proposed).** Statuses: New, Triaged, In fix, Ready for retest, Closed, Reopened, Duplicate, Rejected, Deferred, Cannot reproduce. Governance has not approved this lifecycle; record it as proposed. Transitions and actors: **Lifecycle and permissions** table. A transition QA is not authorized to apply is **proposed** in a `Q-###` `To: BA`, never applied.
- **BRT-11 — History.** Status history is append-only: date, actor (role), previous status, new status, reason, evidence or `Q-###` reference. Never edit or delete an entry; corrections are new entries.
- **BRT-12 — Evidence safety.** Evidence comes from authorized execution on an identified build. Redact secrets, tokens and personal data before attaching; test data is synthetic. Store evidence only where approved (GOV-E2); otherwise cite the CI or report link and raise a `Q-###` `To:` OPS.
- **BRT-13 — Handoff.** Notify the BA (and PM) by `Q-###` for triage and fix-task routing. Never assign developers, create tasks or set task statuses other than QA's own (`Verified` / `Reopened` through `test-case-execution`).
- **BRT-14 — Retest and closure.** Retest results come from `test-case-execution` on an identified fixed build. Pass with evidence → recommend **Closed**; fail → recommend **Reopened** with the new evidence. Both are proposed to the BA, not applied, until GOV-D2 assigns authority. Keep the retest evidence with the defect either way. Defect and task statuses are separate: QA's `Verified` / `Reopened` on the **task** is set through `test-case-execution` (step 6) and gives no authority over the defect status.
- **BRT-15 — Special outcomes.** Duplicate: QA proposes it with the original ID; BA confirms. Rejected (not a defect): BA decides (SA advises on technical points); expected results change only through a CR, never here. Deferred: BA only; a deferred Critical or High stays **open** for verification. Cannot reproduce: QA records the documented attempts on the current build; the defect is not closed automatically, and BA confirms any closure.
- **BRT-16 — Aging.** Age = days from the recorded report date to today, or to the recorded closure date, plus days in the current status, from history dates only. Report ageing without SLA thresholds unless approved ones exist.
- **BRT-17 — Tracker and MCP.** Use a tracker only if it is the approved source (BRT-02), through its approved native interface (UI or CLI) with your authorized access, or an MCP server only if listed `Active` in `mcp/README.md` (MCP is optional). With two copies (e.g. register plus tracker key), the approved source wins: sync by copying from it and record the tracker key, never the reverse. If they diverge, stop and raise a `Q-###` `To: BA`.
- **BRT-18 — Verification open-defect summary.** Provide the open Critical and High list for the QA verification verdict. Open = every status except Closed, Duplicate and Rejected, each counted closed only when an authorized actor has recorded it. Proposed closures, suspected duplicates, Deferred and Cannot reproduce all count as open. Report unresolved Critical/High product-failure drafts (BRT-04) alongside: while any exists, the QA verification verdict cannot be positive. Per-status counts sum to the number of unique published defect IDs; drafts are counted separately.

## Lifecycle and permissions (proposed; GOV-D2)
QA's only applied defect transition is `— → New` (Rule 03: QA owns `DEF-###`). "Record" = QA writes down an event that happened elsewhere (task assignment, merge), citing it. Every other QA entry is a recommendation; this lifecycle is not approved authority.

| From → To | Applied by | QA may |
|---|---|---|
| — → New | QA | Apply (final ID only per BRT-03) |
| New → Triaged (priority, fix decision) | BA, with PM | Request |
| Triaged → In fix (fix task Assigned) | BA, through the task board | Record, citing the task |
| In fix → Ready for retest (fix task `Merged` and the fixed build deployed to the test environment) | REV sets `Merged`; QA records | Record, citing the PR and the deployed build ID |
| Ready for retest → Closed | Not yet defined (GOV-D2) | Propose, with retest evidence |
| Ready for retest / Closed → Reopened | Not yet defined (GOV-D2) | Propose, with failing retest evidence |
| Any → Duplicate | BA confirms | Propose, with the original ID |
| Any → Rejected | BA (SA advises) | Request |
| Any → Deferred | BA | Request |
| Any → Cannot reproduce | QA records attempts; BA confirms closure | Propose |

## Procedure
0. Pre-flight; plan confirmed.
1. Receive the classified product failure and its evidence from `test-case-execution`, or the manual or exploratory finding with its evidence.
2. Duplicate check (BRT-05).
3. Write the report (BRT-06 to BRT-09) and redact the evidence (BRT-12).
4. Allocate the ID (BRT-03), or draft mode (BRT-04). Record history entry `— → New`.
5. Hand off for triage (BRT-13).
6. Track: record authorized transitions with history; propose the rest (BRT-10, BRT-11).
7. Retest coordination: request a retest through `test-case-execution` once the fix is `Merged` and deployed; apply BRT-14 to the result.
8. Report aging (BRT-16) and the verification open-defect summary (BRT-18).

## Quality checklist
- [ ] Pre-flight passed; plan confirmed; declines logged.
- [ ] Only classified product failures reported (others routed back); duplicate check done and recorded.
- [ ] Final ID allocated via an approved conflict-safe mechanism (BRT-03), or draft with `DEF-(unassigned)` and a `Q-###`.
- [ ] Template followed; expected result quoted from the TC or AC; steps reproducible; build and environment stated.
- [ ] Severity per definitions, not lowered; priority from approved criteria or Pending.
- [ ] REQ, AC, FLOW, TC and fix-task references resolve; AC and REQ only from approved mappings, otherwise Unavailable.
- [ ] Evidence redacted; synthetic data; stored only where approved.
- [ ] Transitions applied only within authority, others proposed; history appended, never edited.
- [ ] No closure without retest evidence; Deferred Critical/High counted open; Cannot reproduce not auto-closed.
- [ ] Single source respected; tracker synced from it.
- [ ] Verification open-defect list and status counts reconcile to unique defect IDs.

## Governance dependencies
| ID | Item | Owner |
|---|---|---|
| GOV-E5 | No approved defect source (register file or tracker) | BA |
| GOV-D1 | Defect template lacks AC, FLOW, priority, status, fix task and history fields | Base-setup maintainer |
| GOV-D2 | No authority defined to close, reopen, reject or confirm duplicates; lifecycle not approved | BA |
| GOV-D3 | Defect work at the build/verification boundary and in retest cycles until release is not in Rule 02 | BA |
| GOV-D4 | No approved conflict-safe DEF allocation mechanism | BA / OPS |
| GOV-E2 | No evidence storage location | OPS |
| S-01 | QA write route (branch or task) for the register | BA |
| S-08 | No approved priority criteria | BA / QA |
| GOV-A3 | GitHub MCP not configured; Jira decision pending | OPS / BA |
| GOV-T4 | `test-case-review` RTM template and write route are proposed; REQ → DEF links rely on approved TC mappings until then | Base-setup maintainer / BA |
