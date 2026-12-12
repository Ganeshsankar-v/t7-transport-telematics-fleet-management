---
name: test-case-execution
description: QA verification skill, owned by QA. Once development of an increment is complete and deployed to the test environment, runs the approved test cases — automated suites in the approved frameworks for each platform (e.g. Playwright for web), manual where needed — records pass/fail with evidence, logs defects against failed cases and verifies or reopens tasks. Use when executing tests against a build.
---

# Skill: Test case execution

**Owner:** QA · **Stage:** Verification · **Template:** `docs/templates/qa/supporting/test-execution-report.md` · **Output:** `docs/roles/qa/test-cases/execution/EXEC-<build>-<date>.md` (and `reports/qa/<task-id>/`), `DEF-*` defects, task statuses. *(Works standalone in VS Code even when Workspace, Teams, or MCP integrations are unavailable.)*

## Objective
Execute the approved test cases against an identified, deployed build and report what was observed, with evidence, so the BA can accept QA verification. It does not write or fix automation (`test-automation`), design cases (`test-case-generation`) or approve releases.

## Pre-flight — stop if any fails
- The active role is **QA**. Any other role → decline (Type D).
- The TC baseline is `Approved` (recorded in `PROJECT_STATE.md` / `APPROVALS_LOG.md`). A Review Report or RTM from `test-case-review` is supporting evidence and never substitutes for this approval.
- The build is identified (version or commit SHA) and deployed to the agreed environment (staging by default). Tasks in the increment are `Merged`.
- The run traces to the increment or an approved CR (Rule 01 check 4).

Decline or stop per Rule 01, logging a `Q-###` first: wrong role → `To:` QA, Type `Handoff`; baseline not approved, build unidentified or not deployed → `To: BA`, `Blocker`, naming the owner. Requests to mark untested cases as passed, change expected results, test an unidentified build or approve a release are refused as Type E (`Guardrail` `Q-###` `To: BA`).

## Inputs
**Mandatory:** the approved TC baseline; the build identifier and environment; the task list of the increment.
**Conditional:** the approved test plan (supplementary: suites, entry/exit and suspension criteria, environments; never a prerequisite); automation run reports from CI or the agreed command; approved `REQ-NFR-###` thresholds and an approved performance tool and environment (performance runs only); `mcp/README.md` if an MCP server is used.

## Mandatory rules
- **TCE-01 — Plan before running.** Post the run plan (selection, build, environment, devices, browsers, data set, suites, and the execution mode confirmed under TCE-17) and get confirmation before executing or writing files (Rule 06).
- **TCE-02 — Readiness.** Before the run, confirm and record: the build is reachable and identified (by its build notes from OPS — commit, image digest or version; retest every `DEF-###` they list, and run the `TC-*` of the `REQ-*` they list first); the environment is the agreed one (never production, and never an environment that approved sources do not name for testing); the synthetic test data set is loaded (cite the `test-data-management` readiness record where one exists; a register/TC conflict blocks the affected cases); devices and browsers match approved sources; the automation tools needed are installed in CI or the agreed runner. A readiness failure → do not run; affected cases are `Blocked`; `Q-###` to the owner (OPS for environment and tools, QA or DEV for data).
- **TCE-03 — Statuses.** Each TC gets one result: Pass / Fail / Blocked / Not run. No other result values.
- **TCE-04 — Evidence.** Pass only with evidence of an actual observation on the identified build (report link or path, screenshot, recording, log). Missing evidence never upgrades or hides a result: an observed failure stays `Fail` (with the evidence gap stated and evidence recaptured where possible); an observed pass without evidence is not `Pass`: rerun to capture evidence, or record `Not run` with the reason. `Not run` means not executed or not evidenced, never a failure that was seen. Store evidence where CI or reporting stores it and cite the link; if no location is defined, raise a `Q-###` `To:` OPS.
- **TCE-05 — Expected results are fixed.** Never change an expected result to match actual behaviour. If the requirement looks wrong → `Q-###` `To: BA`; the case result stands.
- **TCE-06 — Failure classification.** Classify every failed or aborted attempt:
  - **Product:** the build deviates from the approved expected result. Result `Fail`, and a defect is raised.
  - **Script:** the automation is wrong. Result `Blocked` for the automation mode; a manual run is only offered, and needs a TCE-17 mode-change confirmation. `Q-###` `To:` QA for a `test-automation` task.
  - **Environment:** result `Blocked`; `Q-###` `To:` OPS.
  - **Test data:** result `Blocked`; `Q-###` to the data owner (the authorized data owner for the record per `test-data-management`; QA raises it, never provisions). A consumed single-use record is re-verified before any retry.
  - **Undetermined:** treat as `Fail` until diagnosed.
- **TCE-07 — Retries.** Retry only as an approved test plan or the CI configuration defines; otherwise rerun only to diagnose. Record every attempt (timestamp, outcome, evidence); never delete or overwrite one.
- **TCE-08 — Flaky flag.** If **same-mode** attempts on the same build and environment disagree, set the **Flaky** flag on the TC. Flaky is a flag, not a result. A case with mixed same-mode outcomes is never `Pass` for that run: record `Fail` with the Flaky flag, classify the failed attempts (TCE-06) and route a script cause to `test-automation`. Disagreement between modes is not Flaky (TCE-17).
- **TCE-09 — Performance.** Run performance-family tests only when every condition for that type is approved and recorded: measurable thresholds (`REQ-NFR-###`), the workload profile, the duration, an OPS-approved environment (never production) and an approved, configured tool (ADR). The types are distinct and never substituted for one another:
  - **Load (TT-26):** behaviour at the approved expected workload.
  - **Stress (TT-27):** behaviour beyond the expected workload, against approved degradation and recovery behaviour.
  - **Spike (TT-28):** behaviour under an approved sudden workload change.
  - **Endurance (TT-29):** behaviour at an approved workload for an approved duration.

  Any missing condition → the case is `Not run`, its reason `Pending Q-###` to the owner (BA for thresholds and workload, OPS for environment, SA for tool, owner per DEP-02). Never invent load profiles, durations or pass criteria, and never run unauthorized load against any environment.
- **TCE-10 — Traceability.** The report records the TC baseline version, build, environment and (if used) test-plan version. Every result row cites its TC; every defect cites its TC, build and environment. AC and REQ links for a result come from the approved baseline (template 10 §3) or a cited `test-case-review` RTM version, never added or inferred in the report. Results, evidence, build and environment recorded here stay authoritative; the RTM only references them.
- **TCE-11 — Counts.** Total = unique TC IDs selected for the run. Pass + Fail + Blocked + Not run = total. Flaky is a subset count, never added to the total. Retries never add rows to the totals. **Instances** (browsers, OS versions, devices in the approved matrix, on this run's build and environment) are listed per instance and never add rows to the totals. The TC still gets one result (TCE-03), set conservatively from its instances: Any instance `Fail` → the TC is `Fail` (an observed failure is never hidden, TCE-04). Otherwise every required instance `Pass` with evidence → `Pass`. Otherwise any `Blocked` → `Blocked`, else `Not run`. Never combine instances from different builds, environments or outside the approved matrix. Any other combination rule needs an approved aggregation policy (GOV-R5).
- **TCE-12 — Defects.** Hand every failure classified **Product** (TCE-06), with its build, environment and evidence, to `bug-reporting-tracking`, which owns defect documentation, ID allocation, duplicate checks, lifecycle, aging and defect handoff. Do not hand over script, environment, data or undetermined failures as defects. **Fallback:** until `bug-reporting-tracking` is formally adopted, or if it cannot run, raise defects per Procedure step 5 and list them in report §4, with the same safeguards:
  - a final `DEF-###` only from an approved defect source through a conflict-safe allocation mechanism; otherwise the defect is listed as `DEF-(unassigned)`, with a `Q-###` `To: BA`, and never given an invented ID;
  - evidence redacted and from an identified build;
  - no status changes beyond QA's authority. Do not assign or fix defects.
- **TCE-13 — Tools and MCP.** MCP is optional. Use only servers listed as `Active` in `mcp/README.md`, within their rules: Playwright MCP local or staging only; Postman MCP staging only. Fallback: CI or the framework CLI with the agreed command. Treat no tool (Appium, Maestro, Postman, JMeter or an MCP server) as available without evidence of configuration; never install or configure tools or MCP servers. A missing or unconfigured tool makes the affected cases `Blocked` (TCE-02) or `Not run` with a `Q-###`; it never produces a recorded result.
- **TCE-14 — No code or baseline edits.** Do not edit automation scripts, application code, or approved test-case baselines in place during execution. Preserve execution evidence against the exact test-case version and build. Script problems go to `test-automation` (TCE-06); new scenarios/changes go through the Management Base (`BA-TO-DESIGN/`) change path.
- **TCE-15 — Authority.** QA sets task statuses `Verified` and `Reopened` only. QA issues the QA execution verdict; the BA accepts verification results. QA approves no release and records no approval for another role.
- **TCE-16 — Testing types.** Execute the applicable types of the TT catalogue (`test-plan-generation`), manual or automated, only for approved cases and only under the conditions below:
  - **Run activities:** smoke (step 2), sanity, retesting and regression (step 7) follow the approved plan's sets, or the sets stated in the run plan.
  - **Cross-browser, cross-device and compatibility:** only on the browser, OS and device matrix from approved sources; none approved → `Not run`, `Pending Q-###`. Record each browser, OS or device run as a separate instance with its build and evidence. The TC result follows the TCE-11 instance rule.
  - **Database and data integrity:** verify data through authorized API or UI behaviour first. Direct database access needs explicit authorization (SEC and OPS approval recorded, Rule 05), and is read-only by default, in an approved non-production environment. Any write (for example data setup) needs its own explicit authorization. Never modify production data.
  - **Accessibility:** only against an approved standard and criteria (`REQ-NFR-###` or approved design). Record automated checks (approved tool) and manual assessment separately. Never state full accessibility compliance from automated checks alone.
  - **UI/UX and usability:** against approved screens (`SCR-###`), requirements and AC only. Never invent subjective thresholds. A usability observation with no approved criterion is an exploratory observation, not a Pass or Fail.
  - **Localization:** only for approved languages, regions, formats and expected translations; never invent translation acceptance criteria. Missing → `Not run`, `Pending Q-###`.
  - **Performance family (TT-25 to TT-29):** only under TCE-09.
  - **Functional security:** approved authentication, authorization, session and input-validation cases only, in an approved test environment. SAST, DAST, dependency and container scanning, VAPT and penetration testing belong to SEC (`security-review`).
  - **Exploratory sessions (TT-30):** each needs a charter (goal), scope (REQ / FLOW / area), timebox, the identified build and environment, observations and evidence, recorded in the execution report's §5 notes until the template has a session section (GOV-E1). Observations never add to TC totals, results or KPIs. A confirmed product failure against an approved expected behaviour goes to `bug-reporting-tracking` (BRT-06); anything else becomes a `Q-###`.

  Missing criteria stay `Pending` (result `Not run`, reason `Pending Q-###`); they are never assumed met.

  Running a type needs these conditions; supporting it does not authorize it.
- **TCE-17 — Execution mode.** Before execution planning, and before any test, script, automation tool or MCP server runs, QA confirms one planned mode: **Manual**, **Automation** or **Both**. Never infer it from the TC Automation field, tool availability or an earlier run. No confirmation → nothing is planned or run. This gate does **not** block the mandatory pre-flight checks or the `AskUserQuestion` tool itself; both run first.
  - **Selection:** ask with the built-in `AskUserQuestion` tool, single-select, exactly three options (`Manual Testing`, `Automation Testing`, `Both`). No default, no pre-selected option, no "(Recommended)" label. Only one of the three options counts as confirmation. `Other`, free text that does not name exactly one mode, a cancelled or dismissed dialog, an empty answer or a tool error is **not** confirmation: ask again (at most once more with the tool), then use the text fallback. Without a valid confirmation nothing is planned or run. A cancelled or dismissed dialog never selects a mode, and no option is ever assumed on QA's behalf.
  - **Skip the question** only when QA's own execution request names exactly one valid mode (Manual, Automation or Both). That statement is the confirmation, and the plan records it as such. Two modes named, or an ambiguous wording ("run it all", "run the tests", "run whatever is quickest"), is not a confirmation: ask.
  - **Text fallback:** if `AskUserQuestion` is unavailable (headless, SDK or subagent run) or fails, ask in chat for one of the three modes and wait. The same validity rules apply; a reply that does not name exactly one mode is not confirmation.
  - **Actual mode** (per attempt and per TC): `Manual`; `Automation`; `Manual + Automation` (both attempted); `—` (no attempt made); `Unrecorded (pre-mode report)` (report predates TCE-17; never inferred, never `—`).
  - **Manual:** invoke no automation tool, script or MCP server. Results come only from QA's own observations and evidence (TCE-04). A tool-dependent case (performance, TCE-09; an accessibility check that needs a scanner) runs only as far as QA can observe and evidence it manually against the approved criteria. Otherwise it is `Not run` (ineligible for the mode, reason, `Q-###`) until QA confirms a mode change and the checks below pass. TCE-09 conditions still apply.
  - **Automation:** check before running that (i) the tool is `Active` in `mcp/README.md` (`Configured — pending approval` is not available) or an approved CLI/CI route exists (TCE-13); (ii) its use is authorized for the environment; (iii) each TC is eligible: approved, with an implemented script mapped to it (TA-04, TA-12), not a skeleton. **Ineligible TC → `Not run`** for the mode. **Eligible TC but tool unavailable or unauthorized → `Blocked`** (TCE-02, TCE-13). Both with the reason and a `Q-###`. Never fall back to manual silently or switch mode.
  - **Both:** propose eligible cases to automation and the rest to manual; QA confirms each TC as manual-only, automation-only or both-required (both-required needs a stated reason). Record the allocation in the plan.
  - **Attempt log and per-mode result:** every attempt is a row in report §2 (TC, mode, required or diagnostic, build, environment, timestamp, outcome, failure class, evidence, DEF). A mode's own result, evidence, failure class and status come from that mode's **required** attempts on the same build and environment, never from the consolidated TC result: any valid `Fail` with evidence → `Fail` (TCE-06; Product → TCE-12); same-mode disagreement → `Fail` + Flaky (TCE-08); Script, Environment or Test-data failure → `Blocked`; every attempt `Pass` with evidence → `Pass`; otherwise `Not run`.
  - **One result per TC (TCE-03, TCE-11):** the TC result is set conservatively from its required modes' results: any `Fail` → `Fail` (cross-mode disagreement is `Fail`, no Flaky flag, and every failure stays recorded and classified); every required mode `Pass` → `Pass`; otherwise any `Blocked` → `Blocked`, else `Not run`. Attempts and mode rows never add to unique TC counts. Builds and environments are never combined; no other aggregation without GOV-R5.
  - **Script failure then manual run:** the automation attempt stays logged (`Blocked`, Script). A manual run after a confirmed mode change is a separate-mode attempt, never Flaky evidence by itself. The TC result then follows the modes required after the logged change.
  - **Evidence (TCE-04):** an observed pass without evidence is not `Pass`; that mode is `Not run` with the reason. An observed failure without evidence stays `Fail`, with the gap stated and evidence recaptured where possible. Never fabricate evidence.
  - **Diagnostic attempts** (outside the required modes) and **mode changes** need QA's explicit confirmation first. A mode change is confirmed with the same selection and validity rules as the planned mode (the `AskUserQuestion` dialog, or the text fallback); the selection never replaces the reason and scope, which QA states in chat. Logged in report §1: authorization (who), reason, scope (TCs), timestamp. A diagnostic attempt never supplies a `Pass` and never hides a failure; a Product failure is a `Fail` for the TC and goes to TCE-12. Prior attempts stay (TCE-07). No silent mode switching.
  - **Report version:** a `Draft` report is updated in place, with the §1 logs as its history. An `Approved` report is never edited in place (Rule 03: new version, reason, new approval, old one `Superseded`). WS34 decision: an `In review` report also gets a new version. Previous versions are kept. No naming convention exists for new versions (only `EXEC-<build>-<YYYY-MM-DD>.md`): do not invent one; raise a `Q-###`.
  Missing criteria stay `Pending` (result `Not run`, reason `Pending Q-###`), never assumed met. Supporting a type does not authorize running it.

## Procedure
0. **Pre-flight and plan.** Run pre-flight; confirm the execution mode through the TCE-17 selection (or a single mode named in QA's request; text fallback if the tool is unavailable), before any planning; post the run plan and get confirmation (TCE-01).
1. **Plan the run.** Select the cases: the whole increment, plus the regression set for anything touched. Record the build, environment, devices, browsers, data set and the confirmed mode (and Both-mode allocation). Check readiness (TCE-02).
2. **Smoke.** Run the smoke set (from the approved test plan, or the P1 cases of the core flows if no plan exists, stated in the run plan). If smoke fails, apply the plan's suspension criteria; if there is no plan, stop the full run, report and raise a `Q-###` `To: BA`.
3. **Execute** functional and regression cases:
   - Automated (Automation or Both mode only, after the TCE-17 checks): run the suites of the approved frameworks (Playwright for web once set up; mobile and API only where an ADR or LLD approves the framework) in CI or with an agreed command. Attach the report paths and links.
   - Manual (Manual or Both mode only): follow the steps exactly; capture screenshots or recordings as evidence.
   - Performance: only under TCE-09.
4. **Record** each TC: Pass / Fail / Blocked / Not run, with evidence. **Only record what you ran and saw.** A case you did not run is "Not run", with the reason. Apply TCE-06 to TCE-08, and record the actual mode and attempts per TCE-17.
5. **Defects** for each product failure: hand it to `bug-reporting-tracking` (TCE-12) and cite the returned `DEF-###`, or its draft, in report §4. Fallback content and severity scale (also the definitions `bug-reporting-tracking` uses): `DEF-###` with TC ref, build, environment, steps, expected vs actual, evidence, and severity:
   - **Critical** — data loss or corruption, security exposure, core flow unusable, no workaround.
   - **High** — a major function fails; a workaround is hard.
   - **Medium** — a function is impaired; a workaround exists.
   - **Low** — cosmetic or minor.

   The PM and BA turn defects into `fix/DEF-###` tasks. Retests of fixed defects run under step 7; their results go back to `bug-reporting-tracking` for its closure or reopen recommendation.
6. **Task verification.** For each task: if all its TCs pass → `Verified`; if any fail → `Reopened`, with the DEF reference. `Verified` requires at least one mapped TC and every mapped TC `Pass` on this build. A task with zero mapped cases, or with any mapped case `Blocked` or `Not run`, is not `Verified`: leave its status unchanged, state why in the report and, for zero mapped cases, raise a `Q-###` `To: BA`.
7. **Retest and regression** on fixed builds: retest the failed cases, run a sanity check on the fixed area and run the regression set for anything touched. Update the report version (TCE-17).
8. **Verdict.** Reconcile counts (TCE-11) first, then report pass rate and open defects by severity. Record the **QA execution verdict** (TCE-15). It states whether QA's verification criteria are met on this run. It is **not** an overall verification sign-off: Rule 02 also requires SEC's verdict (Go, or Go-with-accepted-risk signed by BA and SEC), which SEC owns and this report only cites. The overall readiness recommendation comes from `quality-gate`, and the BA accepts verification results. Record **Yes** only if all of these hold:
   - **(a) Execution complete:** every approved TC in the increment's baseline has `Pass` or `Fail` with evidence on this build. Any mandatory case `Blocked` or `Not run`, or with a missing, conflicting or unaggregated result (results only from instances on another build, environment or outside the approved matrix, which TCE-11 never combines) → **No**.
   - **(b)** every approved P1 case `Pass`.
   - **(c)** no open Critical or High defects, from `bug-reporting-tracking`'s open-defect list (BRT-18).
   - **(d)** no unresolved Critical/High `DEF-(unassigned)` drafts; they count as open.

   If the P1 set is not approved (for example, the priorities are only proposed: S-08), "every P1 passed" cannot be shown. Record **No — P1 set unresolved**, with a `Q-###` `To: BA`; never a positive verdict on unsupported priorities. A run that selects only part of the increment (for example, a retest or smoke run) records **No — partial run**: it never states that the increment is fully verified; the increment is assessed across runs by `quality-gate`. Report the approved test plan's exit criteria as well, if one exists. Results stay as recorded; the verdict changes no result or task status.

## Quality checklist
- [ ] Pre-flight passed; declines logged with a `Q-###`; plan confirmed.
- [ ] Readiness recorded; build, environment, data set, devices and baseline version stated.
- [ ] Mode confirmed before planning or execution (TCE-17: one valid selection, or exactly one mode named by QA; no default; Other, cancel, dismiss or error treated as no confirmation; text fallback used only if the tool is unavailable); Manual ran no automation; Automation checks passed with no silent fallback; actual mode recorded only where executed; mode changes and diagnostic attempts authorized and logged.
- [ ] Readiness recorded: build, environment, data set, devices, baseline version.
- [ ] Never: expected result changed to match actual; Pass without evidence; unidentified build tested; retry deleted; script or code edited during a run.
- [ ] Smoke run first; suspension handled.
- [ ] Every result is Pass / Fail / Blocked / Not run; every Pass has evidence; no observed failure recorded as Not run or Pass.
- [ ] No run against production or an unapproved environment; performance only with approved thresholds, tool and environment.
- [ ] Failures classified; every attempt kept; Flaky flagged, never Pass.
- [ ] Counts reconcile: P + F + B + NR = unique TCs; Flaky is a subset.
- [ ] Product failures handed to `bug-reporting-tracking` (or fallback per TCE-12), defects cited by ID in §4; script, environment and data issues routed by `Q-###`, not as defects.
- [ ] Only `Verified` / `Reopened` set; `Verified` only with ≥1 mapped TC, all `Pass`; no approvals recorded.
- [ ] QA execution verdict uses step 8 a–d and is not presented as overall verification acceptance (SEC verdict cited, not assessed): no Yes with any mandatory case Blocked, Not run, missing, conflicting or unaggregated, with the P1 set unresolved, or on a partial run; no expected result changed.

## Handoff
The execution report plus SEC's verdict → BA (verification acceptance). Set the report to `In review` and log a `Review request` `Q-###` `To: BA` (Rule 04) listing open defects, `Blocked` cases and Flaky flags.

## Governance dependencies
| ID | Item | Owner |
|---|---|---|
| GOV-E1 | The report template has no columns for readiness, failure class, Flaky flag or per-instance results, and no exploratory session section; these go in the result notes and §5 notes until the template changes | Base-setup maintainer |
| GOV-E2 | No evidence storage location is defined | OPS |
| GOV-E3 | Maestro, Appium, the API framework (DEP-01) and the performance tool are not approved or configured | SA / OPS |
| GOV-E4 | MCP servers `Not configured` | OPS |
| GOV-E5 | No approved defect source; `bug-reporting-tracking` works in draft mode and §4 lists defects until one is approved | BA / QA |

## Teams approval integration

This skill's verification approval is enforced through the shared Teams approval flow. When the test execution report is ready, set it **Pending Review** and raise the approval request with `send_approval_request` (reviewers: QA execution, accepted by BA). Wait on `get_approval_status`, then follow the standard handling: **Approved** → hand off to the next stage; **Changes Requested** → revise to a new version (same id), preserve the previous one, and resubmit as **Pending Re-approval**; **Rejected** → stop; **Hold** → pause; unknown business behaviour → `request_human_clarification`. Report progress with `send_status_update` / `send_notification` and blockers with `send_error_notification`. **No approval, no next stage.** Full contract: [`docs/teams-approval-flow.md`](../../../docs/teams-approval-flow.md).
