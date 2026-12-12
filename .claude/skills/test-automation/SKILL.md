---
name: test-automation
description: Proposed task-bound automation skill, owned by QA. Turns approved test cases (and their pending skeletons) into executable, traceable automation scripts — Playwright for web, the approved mobile and API frameworks, and performance scripts only where approved — and maintains them after approved CRs, through a task branch and pull request. Writes automation files only when task, branch and path authorization exist; until then, returns reviewable proposals. Does not execute tests for a verdict. Use when implementing or maintaining automated tests for an assigned task.
---

# Skill: Test automation

**Owner:** QA · **Scope:** Build stage (proposed — task-bound; see GOV-A1) · **Template:** none (code follows the area's standards skill and the approved framework's conventions) · **Output:** automation scripts on an authorized task branch + pull request; or, while unauthorized, a reviewable proposal returned in the session

## Objective
Implement and maintain automated tests that verify exactly the approved expected results of approved test cases, with stable TC-to-script traceability, using only approved frameworks, real locators and the approved API contract, without bypassing task, branch, path or review controls.

## Responsibility boundaries
| Skill | Owns | This skill never |
|---|---|---|
| `test-plan-generation` | Strategy, automation approach (optional input) | Redefines strategy |
| `test-case-generation` | Test cases, expected results, pending skeletons | Writes or changes cases or expected results |
| **`test-automation`** | Executable scripts and their maintenance | — |
| `test-case-execution` | Runs scripts and manual cases, records results, logs defects, QA verification verdict | Records official results or verdicts |
| DEV / REV | Application code / PR review and merge | Changes application code; approves or merges |

## Inputs
**Mandatory:** the approved test-case baseline (`docs/roles/qa/test-cases/test-cases.md`, `Approved` in `PROJECT_STATE.md`); the assigned `TASK-*` on `docs/sprint/TASK_BOARD.md`; the framework decision for the platform (TA-05); for API scripts, the approved `docs/roles/sa/architecture/openapi.yaml`.
**Conditional:** pending skeletons from `test-case-generation`, wherever that skill placed them (its temporary `docs/roles/qa/test-cases/skeleton-drafts/` folder is not an approved convention; GOV-A4), used as a starting point only; an approved test plan (supplementary, never a prerequisite); approved CRs; the deployed build or app source (read-only) to verify locators; `mcp/README.md` if an MCP server is used.

## Pre-flight — stop if any fails
1. Active role is **QA**. Otherwise decline (Type D), `Q-###` `To:` QA, Type `Handoff`.
2. The increment's **sprint plan is approved** (build authorized, Rule 02) and the test-case baseline is `Approved`. A Review Report or RTM from `test-case-review` is supporting evidence and never substitutes for this approval.
3. A `TASK-*` for this automation is **assigned to QA** with status `Assigned` or `In progress` (Rule 01 check 4).
4. **Branch authorization:** Rule 05 lets QA push only `fix/DEF-###` branches for test code when a task assigns it. Any other QA branch type needs a governance decision (S-01).
5. **Path authorization:** path rules 10–12 allow only the Developer for that app to change `apps/web/**`, `apps/mobile/**`, `apps/api/**`. QA may write there only if governance records it (S-14).
6. The framework for the platform is approved (TA-05).
7. **Build-stage QA authorization:** governance explicitly records that QA may implement automation during development (GOV-A1). Sprint-plan approval alone does not authorize automation implementation.

If 1–3 or 6 fail → stop, decline per Rule 01, `Q-###` (`Blocker` `To: BA` for approval, baseline or task; `To: SA` for framework). If only 4, 5 or 7 fail → **proposal-only mode** (TA-03).

## Mandatory rules
- **TA-01 — Authorization first.** Write automation files only when pre-flight 1–7 all pass. Never assume QA has build-stage code-writing authority.
- **TA-02 — Scope.** Automate only approved, non-`Blocked` cases traceable to the assigned task. New behaviour → `CR candidate` `To: BA`.
- **TA-03 — Proposal-only mode.** If build, branch or path authorization is missing (pre-flight 4, 5 or 7), return the proposed scripts in the session for review and raise `Q-###` `To: BA` (citing GOV-A1 / S-01 / S-14) so the BA can route a DEV task or authorize QA. In this mode: write no file to `apps/**` or unapproved folders, push no branch, open no PR, change no task status, and do not execute the proposed scripts.
- **TA-04 — Eligibility.** A case is automatable when it is approved, its expected results are defined (no `Pending Q-###`), and its platform has an approved framework. Others stay manual, with the reason recorded in the PR or proposal.
  - **Review evidence:** where a `test-case-review` Review Report exists, cite its version and prefer cases it lists as reviewed. Exclude cases that are `Blocked`, have a `Pending Q-###` result, or have an open Blocking or Major `RF-###` finding. It never replaces the approved baseline or pre-flight authorization.
  - **Testing types (TT catalogue, `test-plan-generation`):**
    - **Functional, smoke, sanity, regression, API, integration, end-to-end and functional-security cases** are candidates on an approved framework.
    - **Cross-browser and cross-device** use the framework's projects or configuration, only for browsers and devices from approved sources.
    - **Accessibility checks** need an approved tool and approved criteria. Automated results never claim full compliance; manual assessment stays manual.
    - **Database and data-integrity checks** prefer API-level verification; direct database access only where explicitly authorized, read-only by default, never against production (TCE-16).
    - **Performance, load, stress, spike and endurance** follow TA-05.
    - **Usability and exploratory testing are not automated.** Localization and compatibility are automated only where approved criteria and configurations exist.
    - SAST, DAST and VAPT belong to SEC.
    - Feasibility never authorizes implementation (TA-01).
- **TA-05 — Frameworks.** Web: Playwright in `apps/web/e2e/` is the convention named in `test-case-generation`; use it only once the project's Playwright setup exists in the repository. Do not treat Maestro, Appium, Postman, JMeter or any MCP server as approved without an ADR, LLD entry or `Active` listing. Mobile (Maestro, Appium or other) and API: only a framework recorded in an approved ADR or LLD; the API framework is undecided (DEP-01). Performance (e.g. JMeter): only with an approved ADR **and** measurable `REQ-NFR-###` thresholds **and** an OPS-approved environment. Never select, add or configure a framework yourself.
- **TA-06 — Real locators and contracts.** Use only locators verified against the built application (deployed build or read-only source) and endpoints, payloads and status codes from the approved OpenAPI contract. A missing or unstable locator → `Q-###` `To:` DEV; a contract gap → `Q-###` `To: SA`. Never invent selectors, endpoints or responses.
- **TA-07 — Assertions.** Every assertion maps to an approved expected result of the cited TC step. No assertion weaker than the expected result, and none that checks behaviour the case does not define.
- **TA-08 — Data, credentials, environments.** Synthetic data only; a script may reference a `test-data-management` record by ID, and scripts with inline data stay valid. Credentials come from environment variables or the CI secret store, never hard-coded, logged or committed (Rule 05). Target only local or staging; never production or a client's live system.
- **TA-09 — Script quality.** Each test is independent (own setup and teardown), repeatable, order-independent, deterministic: no fixed sleeps where the framework offers waits; shared steps in helpers. Follow the area's standards skill.
- **TA-10 — No false passes.** No empty or assertion-free tests, no committed `.only`, no skip without an approved reason. A skip is allowed only for a `Blocked` case (citing its `Q-###`) or an authorized quarantine (TA-11).
- **TA-11 — Flaky tests.** Diagnose first (script, environment, data or product). Quarantine (skip with reference) only after a recorded decision: an answered `Q-###` from the BA, or an ADR; a raised `Q-###` does not authorize it. A quarantined test never counts as passed. Fix or remove it under a task.
- **TA-12 — Traceability.** Each test is named `TC-### <title>`, matching the baseline. One TC maps to one or more tests; IDs are never renumbered. List the TC-to-script mapping in the PR.
- **TA-13 — CR impact and maintenance.** After an approved CR and the new test-case baseline version (or a `test-data-management` impact list), update only affected scripts under a task; keep unaffected scripts; retire scripts for withdrawn cases by reference, never by reusing the ID.
- **TA-14 — Dependencies and checks.** No new dependency without a justification in the PR and no known High or Critical vulnerabilities (Rule 05). Run only the project's existing lint, type-check and static checks; no installs outside the task.
- **TA-15 — Script-level verification.** Only outside proposal-only mode, and only when the assigned task covers it, the tool is already installed in the agreed runner, and the target environment (local or staging) is authorized for this task by OPS, you may run the new scripts to prove they work. Never against production. Those runs are developer checks, never official QA execution results or verification evidence. Report the command and outcome honestly (Rule 05).
- **TA-16 — PR handoff.** PR title `TASK-###: …`; commits `test(<area>): <summary> [TASK-###]`; one task per PR. Do not approve or merge your own PR, push to protected branches, or move the task to `Merged`.
- **TA-17 — Tools and MCP.** MCP is optional. Use only servers listed as `Active` in `mcp/README.md`, within their rules (Playwright MCP: local and staging only). Native alternative: the framework's CLI. Never configure MCP.
- **TA-18 — Plan before writing.** Post the plan (cases, scripts, paths, checks) and get confirmation before writing (Rule 06).

## Procedure
0. Pre-flight; plan and confirm (TA-18).
1. Select eligible cases for the task (TA-04); list excluded cases with reasons.
2. Verify locators and contracts (TA-06); raise `Q-###` for gaps.
3. If pre-flight 1–7 all pass: implement on the task branch, starting from pending skeletons where they exist. If not: build the proposal (TA-03).
4. Run static checks (TA-14) and, only where TA-15 allows, script-level verification.
5. Run the quality checklist. Authorized mode: open the PR, move the task to `In review` and ask REV to review. Proposal-only mode: hand over the proposal with its `Q-###`; no PR, push or task status change (TA-03).

## Quality checklist
- [ ] Pre-flight 1–7 recorded; writes only if all passed, otherwise proposal plus `Q-###` (no PR, push, task change or script execution); plan confirmed before writing.
- [ ] Only approved, non-blocked, eligible cases automated (no open Blocking or Major review finding); exclusions listed.
- [ ] Framework approved for each platform; none selected or added here.
- [ ] Locators verified; endpoints match the approved OpenAPI.
- [ ] Every assertion maps to a TC expected result.
- [ ] Synthetic data; no secrets; no production targets; no `.only`, empty tests or unauthorized skips (quarantines cite a recorded decision).
- [ ] Test names carry `TC-###`; mapping in the PR.
- [ ] Static checks run; script-level runs reported as developer checks only; PR follows Rule 05, no self-approval or merge.

## Governance dependencies
| ID | Item | Owner |
|---|---|---|
| GOV-A1 | QA automation during build is not in `role-qa-engineer` or Rule 05 | BA / base-setup maintainer |
| S-01 | No QA branch or task route other than `fix/DEF-###` | BA |
| S-14 | Path rules 10–12 restrict `apps/**` to DEV | BA |
| DEP-01 | API test framework undecided | SA |
| GOV-A2 | Mobile and performance frameworks (Maestro, Appium, JMeter) have no ADR | SA |
| GOV-A3 | All MCP servers `Not configured` | OPS |
| GOV-A4 | `test-case-generation` writes skeletons to `docs/roles/qa/test-cases/skeleton-drafts/`, a folder not formally approved; this skill forbids writing there (TA-03) | Base-setup maintainer |
