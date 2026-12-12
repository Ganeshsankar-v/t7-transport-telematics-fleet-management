# AI POD — Role Skills and Execution Workflows

> **Audit alignment notice (SDLC audit, 2026-12-09).** This copy of `AI_POD_Role_Skills_v2.md` (SHA-256 `87ecdbc4…5840`, QA-corrected version) is **insert-only**: no original line is changed or removed. Blocks headed "Audit alignment" were added for traceability. Every skill named there as *proposed* is **not installed**. Every decision referenced (D1–D6, DR-01–DR-11) is **Open**; nothing here is approved policy. See `SDLC_Document_Changes.diff`.


## 1. Operating model

Management Base (Streamlit): BA through approved design, test planning, sprint planning and governance. POD Base (VS Code / Claude Code): development through deployment. Workspace is the execution task/status authority; the web workflow service is the planning-stage authority; GitHub stores approved document versions, code and reports. MCP provides authorized integration; Microsoft Teams provides notifications and approval requests. Approval decisions must be recorded in the authoritative workflow service.

## Execution boundaries

Management roles are document-driven, not Workspace-task-driven. The web application may read the project roadmap, but BA, RA, SA, UX and QA Lead must not fetch daily tasks or require Workspace task IDs. The web workflow service owns document stages, clarifications, versions and approvals. Only after the complete planning baseline is approved does PM split requirements into modules, epics, stories, goals, tasks and subtasks and publish them to Workspace. Execution roles then fetch assigned eligible tasks through MCP.

### Management execution contract

- Select project and load the approved upstream documents from the web application.
- Validate role, execution mode, document versions and stage prerequisites.
- Record missing information as a web clarification linked to the project and requirement; hold the affected stage until resolved.
- Generate versioned documents, record time and available token usage against the document stage, and request human approval.
- On rejection, revise and resubmit. No approval, no next stage.
- Do not create implementation tasks before the planning baseline is approved.

### Execution contract (VS Code)

- Fetch today's assigned eligible Workspace tasks using MCP; validate role, scope, dependencies and approved baseline.
- Set In Progress only after prerequisites pass. For ambiguity, create a linked clarification subtask assigned to BA or dependency owner, set parent On Hold, comment and notify Teams. BA resolves the query through the web application; this does not make BA's planning workflow task-driven.
- Store evidence, update Workspace, record actual time and available token usage, and request human review.
- In Team mode, authors cannot approve their own work. In Solo mode, explicit owner approval and mandatory automated checks apply. External client and production approvals remain required where applicable.

## 2. Business Analyst (BA) — Web

**Skill:** `business-analyst`
**Trigger:** Project selected in web application. No Workspace task required.

1. Collect client requirements, business rules, constraints and stakeholder expectations; assign stable requirement IDs.
2. Prepare CRD and resolve gaps through web clarification records.
3. Generate scope with in-scope/out-of-scope items, assumptions, dependencies and acceptance outcomes.
4. Obtain authorized scope approval and freeze the baseline.
5. Generate BRD from approved scope, request approval, and revise if rejected.
6. Store versioned documents in management storage; record stage time and available token usage.
7. Handover approved documents to RA. During execution, resolve incoming developer queries through the web interface; new scope requires change control.

**Outputs:** CRD, approved Scope, BRD, clarification log. **Next:** RA document stage.


**Audit alignment — Business Analyst (added; not an approved change)**

- Installed skills (flat, `.claude/skills/`): role-business-analyst; scope-document-generation; application-flow-generation (co-owner); bulk-workpackage-import (shared); workspace-task (shared)
- Gap or proposal: Proposal/Understanding Document, Grooming records, KT record, consolidated customer approval, Figma/BA sync (policy §4, §5, §6.3, §6.5)
- Requirement IDs: SDLC-A-04, B-01, B-02, B-03, D-01, D-03, D-04, D-06
- Open decisions: DR-01, DR-02, DR-03, DR-07

## 3. Requirement Analyst (RA) — Web

**Skill:** `requirement-analyst`
**Trigger:** Approved Scope and BRD. No Workspace task required.

1. Read approved business documents and validate completeness.
2. Generate FRD with functional requirements, rules, edge cases and acceptance criteria; obtain approval.
3. Generate SRS with functional and non-functional requirements; obtain approval.
4. Generate RTM linking stable requirement IDs to scope and future tests.
5. Route gaps to BA through web clarification records; hold affected stage until resolved.
6. Publish approved versions and stage metrics in the web application.

**Outputs:** FRD, SRS, RTM. **Next:** SA document stage.


**Audit alignment — Requirement Analyzer (added; not an approved change)**

- Installed skills (flat, `.claude/skills/`): role-requirement-analyzer; requirement-analysis
- Gap or proposal: Contribution to Understanding Document (RA contributes, DR-07 recommended)
- Requirement IDs: SDLC-B-01 (contributor)
- Open decisions: DR-07

## 4. Solution Architect (SA) — Web

**Skill:** `solution-architect`
**Trigger:** Approved Scope, FRD, SRS and RTM. No Workspace task required.

1. Validate feasibility and technology constraints using approved documents.
2. Generate HLD covering boundaries, components, integrations, deployment topology, security and scalability; obtain approval.
3. Generate LLD covering modules, interfaces, data flows, error handling and implementation specifications; obtain approval.
4. Prepare database design, OpenAPI contracts and ADRs; obtain applicable approvals.
5. Raise missing requirements or architectural decisions in the web clarification log, not daily Workspace tasks.
6. Publish versioned architecture documents and stage metrics in the web application.

**Outputs:** HLD, LLD, ADRs, API contracts, DB design. **Next:** UX and QA planning.


**Audit alignment — Solution Architect (added; not an approved change)**

- Installed skills (flat, `.claude/skills/`): role-solution-architect; hld-generation; lld-generation; application-flow-generation (co-owner)
- Gap or proposal: Technical-flow outputs named in the flow skill; DoD register input
- Requirement IDs: SDLC-A-04, C-05
- Open decisions: DR-09

## 5. UI/UX Designer — Web

**Skill:** `ui-ux-designer`
**Trigger:** Approved requirements and architecture. No Workspace task required.

1. Read approved requirements and architecture constraints.
2. Prepare user journeys, wireframes, design system and responsive high-fidelity screens.
3. Include loading, empty, error, validation, permission and accessibility states.
4. Resolve gaps with BA/SA through web clarifications.
5. Obtain design approval and publish versioned design links, assets, specifications and stage metrics.

**Outputs:** Approved UI/UX and design specifications. **Next:** QA detailed planning (Phase B, §6); early testability and scenarios (Phase A) do not wait for design.


**Audit alignment — UI/UX Designer (added; not an approved change)**

- Installed skills (flat, `.claude/skills/`): role-ui-ux-designer; figma-design-review; impeccable
- Gap or proposal: Post-release Figma sync; IA / design-approach output
- Requirement IDs: SDLC-A-03, A-06, D-06
- Open decisions: none

## 6. QA Lead — Web

**Skill:** `qa-lead-orchestration` *(proposed role-level orchestration skill; not installed; the name is used identically in §15C. In the repository the same work is done today by the single `role-qa-engineer` role through `test-plan-generation`, `test-case-generation` and `test-case-review` — see Decision D5.)*
**Policy basis:** Software Development Policy V3.0 §6.4.3, §8.2–8.4, §13.6.1, §14.4, §14.6.
**Trigger:** Phase A: approved requirements (and scope draft). Phase B: approved architecture, UI and API contracts. No Workspace task required.

**Phase A — early grooming and requirement testability** *(before architecture and UI are approved; no QA artefact in this phase needs design inputs)*
1. Review requirements and acceptance criteria for testability; raise untestable or ambiguous items as clarifications through the BA. *(Repository home: the existing G2 "QA testability" sign-off; no skill automates it.)*
2. Produce **high-level scenarios** (functional, integration, negative, boundary) from approved requirements and acceptance criteria (§6.4.3). **This step is independent:** it needs only the approved requirement and AC baseline; it never waits for the detailed test plan (Phase B step 3), the application flow, UI designs or API contracts, and it is not a G3 or G4 activity. Scenarios that need a design input are listed as *pending design* and refined in Phase B, not delayed. *(Confirmed gap: `test-case-generation` is a G4 skill whose inputs are approved scope, AC **and application flows**, and it has no scenario-only mode; no template or skill step exists — §15H T-03; development requirement QA-REQ-03.09.)*

**Phase B — detailed QA planning** *(only after the architecture, application flow, UI and API contracts are approved; repository gate G3 → G4)*
3. Generate the test strategy and test plan: strategy, devices and environments, UI validation, concurrent users, performance criteria (§8.2), automation approach, entry/exit/suspension criteria and test-data approach.
4. Generate positive/negative/boundary test cases with scenario, steps and expected results, "based on the earlier scenarios" (§8.3); map each to requirement IDs and acceptance criteria and, once the scenario artefact exists, to its scenario.
5. Review the cases: the QA Team Lead **and** a Peer QA member must both review (§8.4). Record both reviewers. The Peer is not the case author and not the Lead acting as author (independence rules: §15J).
6. Update the RTM. Resolve untestable requirements through web clarifications.
7. Prepare the test-data approach (see §15K) and the UAT plan. Obtain approval and publish versioned documents. An approved baseline is preserved: later changes follow the lifecycle in §15E.

**Outputs:** High-level scenarios (Phase A); test strategy and plan, approved test cases, review record (Lead + Peer), RTM, test-data register/approach and UAT plan (Phase B). **Entry to execution (policy §13.6.1):** QA Ready build (§11 sequence), test plan prepared, test cases drafted. **Next:** PM planning and task splitting (handover checklist in §7 step 1).
*Repository status:* a test plan is currently optional in `test-case-generation` and is not a Rule 02 gate item — see D1.


**Audit alignment — QA Lead (planning, G4) (added; not an approved change)**

- Installed skills (flat, `.claude/skills/`): role-qa-engineer (single installed QA role); test-plan-generation; test-case-generation; test-case-review; qa-reporting; quality-gate (installed, marked proposed)
- Gap or proposal: Lead orchestration skill (proposed, not installed); test-plan-before-execution rule; see QA package
- Requirement IDs: QA-REQ-01.xx–10.xx (QA package); SDLC-B-05 (wrapper only)
- Open decisions: D1, D2, D5

## 7. Project Manager (PM) — Web

**Skill:** `project-manager`
**Trigger:** All applicable planning documents approved. Initial project selection and role allocation may occur earlier; execution task generation must wait.

1. Validate the complete approved baseline: Scope, BRD, FRD, SRS, HLD, LLD, UI, API/DB designs and the QA baseline. QA handover checklist (each item approved and versioned, or its absence recorded as a gap): high-level scenarios (§6.4.3); test strategy and test plan; test cases with the Lead + Peer review record; RTM; test-data register and readiness approach (§15K); automation approach; regression suite definition and retest/regression mode plan (§15F); environment-readiness requirements; UAT plan; open QA decisions (D1–D6) and Q-### items.
2. Split approved requirements into modules, epics, stories, goals, tasks and subtasks. Map each task to requirement IDs, document versions, acceptance criteria and test cases.
3. Estimate effort, identify dependencies, define sprint goals, milestones and delivery dates.
4. Select Solo or Team mode and assign execution roles, GitHub identities, capacity and approval authorities.
5. Obtain approval of the split and sprint plan; provision the repository with approved documents and configuration.
6. Publish approved goals, tasks and subtasks to Workspace using MCP with stable IDs and duplicate prevention. Keep tasks in Backlog until prerequisites are satisfied; then mark Ready for Dev.
7. Monitor execution and replan affected tasks only after approved change requests. Preserve completed task history.

**Outputs:** Approved task breakdown, sprint plan, role matrix, milestones, repository and Workspace tasks. **Next:** VS Code execution.


**Audit alignment — Project Manager (added; not an approved change)**

- Installed skills (flat, `.claude/skills/`): role-project-manager; project-initialization; sprint-task-generation; workspace-task (shared)
- Gap or proposal: Grooming participation, hypercare/closure records, tracker authority
- Requirement IDs: SDLC-B-02, B-04, G-01, D-05, D-07
- Open decisions: DR-02, DR-04, DR-08

## 8. AI Governance Admin — Web

**Skill:** `ai-governance-admin`  
**Inputs:** Approved project configuration, role matrix, skill registry. **Trigger:** Approved provisioning or configuration request in the web application.

1. Validate project ID and check whether its repository already exists; provision once using authorized GitHub integration.
2. Package approved documents, role skills, rules, hooks, MCP configuration and CI policies into the repository.
3. Configure branch protection, CODEOWNERS, required checks and least-privilege access; keep secrets outside Git.
4. For developer requests to add/change MCPs or skills, review the linked Workspace ticket, security and compatibility; obtain management approval.
5. Create a configuration PR in the existing repository, validate and merge through approved controls; publish configuration version and notify developers to pull.
6. Record configuration evidence, approvals and metrics in the web application; update linked Workspace tickets when applicable. Do not let local hooks substitute for server-side authorization.

**Outputs:** Repository, approved configuration version, audit trail. **Next:** Provisioned / Configuration Published.


**Audit alignment — AI Governance Admin (added; not an approved change)**

- Installed skills (flat, `.claude/skills/`): No installed role skill. Closest installed: role-base-admin (BADM, maintains base, not a delivery role)
- Gap or proposal: Role is defined in v2 only; mapping to BADM or TEAM.md attribute is a decision
- Requirement IDs: SDLC-B-05, C-02, I-01
- Open decisions: DR-05, DR-11

## 9. Developer — VS Code (Web / Mobile / Backend)

**Skills:** `web-developer`, `mobile-developer`, `backend-developer`  
**Inputs:** Approved Scope, FRD/SRS, HLD/LLD, applicable UI, API/DB contracts, test cases and task details. **Eligible task:** Ready for Dev.

1. Before development, verify all applicable approved documents, test cases, UI, task details and dependencies. Record any justified not-applicable items.
2. Fetch today's assigned Ready for Dev tasks through Workspace MCP. Confirm scope and acceptance criteria; sync approved repository baseline and create a new task-specific feature branch before editing.
3. If a doubt or dependency exists, create a linked Workspace subtask assigned to BA or dependency owner, change parent status to On Hold, add a detailed comment and notify Management through Teams. Do not implement unapproved scope.
4. Implement only the assigned requirement using approved role skills and coding standards. Review AI-generated code personally.
5. Read the related scope document and complete the task to match it. *(Questions and dependency blockers follow step 3; the duplicate "On Hold" instruction was removed.)*
6. Generate and execute unit tests, lint, build and applicable security checks. Fix failures and save unit test evidence under `reports/unit-tests/<task-id>/`.
7. Raise a PR from the feature branch with task/requirement IDs, change summary, test report, scope version and risks. Update Workspace with PR link, unit test report, actual time and available token usage; set status to Code Review. Save the unit test report in the project's unit test folder.
8. Address review findings. Merge only after required approvals and CI checks pass with help of user. Don't merge automatically without approval; in Team mode the reviewer must be independent.
9. **Hand over for QA — in this order** (same sequence as §11): (a) record the merged build identity (version/commit/digest); (b) request deployment to the approved test environment through OPS and confirm the build is deployed; (c) run and record **developer build validation** (build starts, health/smoke check, migrations applied, the task's changes present) — this is a developer check, never QA execution evidence; (d) OPS/DEV record **environment readiness** (§11 sequence). Only after (a)–(d) set the Workspace task to **Ready for QA** *(proposed status, D4)*. Never set Ready for QA at merge. If (b)–(d) fails, the task stays at its current status and the failure is raised to OPS or the BA.

### Role-specific implementation

| Role | Responsibilities | Validation |
|---|---|---|
| Web Developer | React/TypeScript/Vite components, pages, state, API integration, responsive UI | Unit/component tests, lint, type check, build, accessibility |
| Mobile Developer | Kotlin/KMP, Jetpack Compose, navigation, shared logic, platform integration | Unit tests, platform builds, device checks as applicable |
| Backend Developer | NestJS, contract-first APIs, database migrations, authorization, integrations | Unit/integration tests, OpenAPI validation, migration and security checks |

**Outputs:** Source code, unit test report, approved PR, build identity and developer build-validation record, execution metrics. **Next:** deployment and environment readiness (§11 sequence); then Ready for QA.


**Audit alignment — Developer (Web, Mobile, Backend) (added; not an approved change)**

- Installed skills (flat, `.claude/skills/`): role-developer; react-coding-standards (web); kmp-coding-standards (mobile); nestjs-coding-standards (backend); workspace-task; bulk-workpackage-import (shared)
- Gap or proposal: Deployed dev-environment validation record
- Requirement IDs: SDLC-A-05, H-02
- Open decisions: D4

## 10. Code Reviewer — VS Code

**Skill:** `code-reviewer`  
**Inputs:** PR, task, approved scope/design/contracts, unit test evidence. **Eligible task:** Code Review.

1. Fetch assigned review tasks and verify reviewer independence in Team mode.
2. Inspect the PR diff, requirement traceability, architecture, coding standards, security, performance and test coverage.
3. Validate CI results and protected configuration changes; do not approve failing or unauthorized changes.
4. Record actionable findings with severity and file references; request changes and return task to developer when needed. Raise BA clarification for scope disputes.
5. After corrections, re-review and record human approval. Merge only if authorized and all required checks pass.
6. Store review evidence in PR/`reports/code-review/`, update Workspace with approval, time and token usage; hand the merged task back for the deployment and readiness sequence (§9 step 9). It is not yet QA-eligible.

**Outputs:** Review findings, approval/rejection, merge evidence. **Next:** return to the Developer for build identification, test-environment deployment, build validation and environment readiness (§9 step 9; §11 sequence). The reviewer never sets Ready for QA; QA eligibility starts only when that sequence is complete.


**Audit alignment — Code Reviewer (added; not an approved change)**

- Installed skills (flat, `.claude/skills/`): role-code-reviewer; pr-review
- Gap or proposal: Exception-scenario check; Dev DoD; TL/PO mapping
- Requirement IDs: SDLC-A-01, C-05
- Open decisions: DR-05

## 11. QA Engineer — VS Code

**Skill:** `qa-engineer-orchestration` *(proposed role-level orchestration skill; not installed; the name is used identically in §15C. Today: `test-case-execution`, `bug-reporting-tracking`, `quality-gate`, `qa-reporting`, `test-automation` under `role-qa-engineer`.)*
**Policy basis:** §7.3.8, §8.5–8.7, §12.2, §13.6, §13.7.1, §14.6.
**Inputs:** Approved test cases and plan, requirements, UI, API contracts, merged build, unit test report. **Eligible task:** "Ready for QA" *(proposed Workspace status; the repository uses Assigned / In review / Verified / Reopened — see D4)*.

**Ready-for-QA sequence** *(proposed; the repository has no QA Ready status or check today)*. A build is eligible for QA execution only after all of: (1) the build is merged and identified (version/commit/digest); (2) it is **deployed to the approved test environment** (OPS); (3) **environment readiness is verified and recorded** — build version matches, configuration and access in place, required test data verified Ready (§15K), dependencies available; (4) only then is the task "Ready for QA" (D4) and eligible. This single sequence governs §9 step 9, §10 and §11; a task marked ready before steps 2–3 is returned to the Developer with the missing step named, not executed. Developer build validation (§9 step 9c) precedes step 3 and does not replace it.

1. Fetch assigned QA tasks. Check entry: QA Ready build (version and environment, per the sequence above), test plan prepared, test cases drafted and approved. Confirm the execution mode with the person (Manual, Automation or Both) before running; a later mode change needs fresh confirmation. If an MCP server or tool fails or is unavailable, apply §15N failure handling: the affected cases are Blocked, and the mode is never switched silently.
2. Execute all planned cases using approved tools, by test type as the project scope and risk require (§15L): functional, integration, API, UI/UX, accessibility, compatibility, mobile, database and performance where applicable. Positive and negative scenarios must both be validated.
3. Record expected/actual results and evidence. Create linked defects (lifecycle and handovers: §15M); mark failed work Reopened (or QA Failed if D4 adopts it).
4. Raise BA clarifications and hold affected testing if expected behaviour is unclear.
5. Retest corrected builds and run regression per the modes in §15F. Regression completion is required by the policy audit checklist (§14.6); the repository currently makes it mandatory only where a plan or CR sets it (D2). **Completing full regression does not by itself satisfy G6**: it is one input to the exit criteria in step 8, and a clean regression run with any other criterion unmet (for example an open Critical defect, an unexecuted or Blocked mandatory case, an unsynchronised new scenario, or a missing SEC verdict) leaves G6 not satisfied. Never mark unexecuted tests as passed.
6. Synchronise the test-case repository (§13.6.2.3, §13.6.2.4) through the versioning lifecycle in §15E; execution evidence for earlier versions is preserved. **New applicable scenarios** found during execution or exploratory testing are mandatory to handle before final QA closure: each is proposed as a new TC (or a documented not-applicable decision), reviewed, added to the repository under the authorised change path (an approved new baseline version, or a CR where scope changes; QA never edits an Approved baseline in place) and, where relevant, to the regression set. A new scenario that is proposed but not yet approved is recorded as open and blocks final closure unless the authorised approver accepts the gap in writing; QA never waives it.
7. Reports per release cycle: execution report, defect report and, where performance is applicable, a performance report. Save under `reports/qa/<task-id>/` *(proposed path, not yet approved)*. Update RTM, Workspace, defect links, time and token usage if available.
8. Exit criteria — **all** must hold; none substitutes for another: (a) every planned case executed with evidence on the identified build, none Blocked or Not run without an authorised disposition; (b) test data was verified Ready before execution (§15K); (c) every Critical defect is Closed (retest evidence, authorised actor — §15M); (d) every Major defect is Closed, or is Deferred/accepted in writing by the authorised approver (policy "Major" is not yet mapped to the repository scale — D6); (e) retest and applicable regression complete per §15F, on one build; (f) newly identified applicable scenarios are included, reviewed and synchronised (step 6); (g) final behaviour aligns with the approved requirements, AC and expected results — any divergence is a defect or a CR, never an edited expectation; (h) reports complete and RTM updated; (i) the SEC verdict is cited, not assessed. A partial run never closes QA. G6 itself is accepted by the BA (D3).
9. Hand over a QA **recommendation** with evidence. Who performs the quality-gate assessment, who reviews the evidence and who gives formal sign-off is set out in the §15C responsibility matrix; the formal sign-off authority is **unresolved (D3)**. In the repository, QA recommends and the BA accepts G6 (Rule 02, `quality-gate` QG-20); the policy RACI shows QA Responsible and Tech Lead Accountable for Testing. Deployment entry requires "QA sign-off completed" (§13.7.1).

**Outputs:** Execution report, defect report, performance report (if applicable), QA quality-gate assessment, QA recommendation. **Next:** G6 acceptance, security and UAT/release per the approved plan.


**Audit alignment — QA Engineer (execution, G5/G6) (added; not an approved change)**

- Installed skills (flat, `.claude/skills/`): role-qa-engineer; test-case-execution; bug-reporting-tracking; test-automation (installed, marked proposed); qa-reporting
- Gap or proposal: Peer orchestration skill (proposed, not installed); see QA package
- Requirement IDs: QA-REQ-01.xx–10.xx (QA package)
- Open decisions: D1–D6

## 12. Security Engineer — VS Code

**Skill:** `security-engineer`  
**Inputs:** Approved security requirements, architecture, build, authorized test environment. **Eligible task:** Ready for Security Review.

1. Fetch assigned security tasks and confirm authorized testing scope.
2. Execute applicable SAST, dependency, secret, configuration and authorized DAST checks; validate OWASP-aligned controls.
3. Record findings, severity, evidence and remediation tasks; block release for unresolved findings that violate policy.
4. Assign fixes to owners, retest and obtain authorized approval for any permitted risk exception.
5. Store sanitized reports in `reports/security/`; update Workspace with results, time and token usage. Do not expose credentials in reports.

**Outputs:** Security report, remediation evidence, security sign-off. **Next:** Security Passed.


**Audit alignment — Security Engineer (added; not an approved change)**

- Installed skills (flat, `.claude/skills/`): role-security-engineer; security-review
- Gap or proposal: Review of openproject and docker MCP servers before Active
- Requirement IDs: SDLC-G-02
- Open decisions: none

## 13. Release Manager / UAT Coordinator — VS Code and Web approvals

**Skill:** `release-manager`  
**Inputs:** Release milestone, approved scope, QA/security results, candidate build. **Eligible task:** Ready for UAT / Release Planning.

1. Fetch release tasks and verify all required review, QA and security evidence. Verify the QA recommendation and its evidence; formal QA sign-off authority is open (D3), so do not treat a recommendation as a sign-off.
2. Coordinate client UAT on the approved staging build; record acceptance or linked defects. Return failed items to development and retest.
3. Prepare release notes, version, deployment window, dependencies, migration and rollback plan with DevOps.
4. Obtain recorded client UAT and authorized production approval for the exact release candidate. Hold release if approvals are missing.
5. Update Workspace with release manifest, approvals, time and token usage; hand over to DevOps.
6. After deployment, verify delivery evidence and close release only when acceptance criteria and post-release checks pass.

**Outputs:** UAT sign-off, release manifest, production approval, closure record. **Next:** Ready for Deployment.


**Audit alignment — Release Manager / UAT (added; not an approved change)**

- Installed skills (flat, `.claude/skills/`): No installed dedicated role; covered by role-devops-engineer and deployment-validation, client UAT via role-business-analyst
- Gap or proposal: Release calendar, notifications, training/hypercare, Dev/Release DoD
- Requirement IDs: SDLC-A-02, B-04, C-05, D-02, D-05, H-01
- Open decisions: DR-06, DR-08

## 14. DevOps Engineer — VS Code

**Skill:** `devops-engineer`  
**Inputs:** Approved architecture, release manifest, QA/security/UAT approvals, rollback plan. **Eligible task:** Ready for Staging / Ready for Deployment.

1. Fetch assigned deployment tasks through Workspace MCP; validate environment, permissions, artifact version and applicable approvals.
2. Implement approved AWS CDK infrastructure and GitHub Actions pipelines through reviewed changes. Use secure secret management and least privilege.
3. Build immutable versioned artifacts, execute mandatory CI checks, deploy to staging and run smoke tests. Provide staging evidence for QA/UAT before production approval.
4. For production, verify exact approved artifact, deployment window, backup/migration readiness and rollback procedure. Stop and raise linked blocker if any gate fails.
5. Deploy through authorized CI/CD; verify health, logs, smoke tests and monitoring. Roll back or escalate according to the approved incident procedure if validation fails.
6. Store build/deployment evidence in `reports/deployment/`; update Workspace with version, environment, outcome, time and available token usage. Notify stakeholders via Teams.
7. Handover to Release Manager for final closure; never report successful deployment without verification.

**Outputs:** Build, deployment report, monitoring and rollback evidence. **Next:** Deployed / Completed after closure.


**Audit alignment — DevOps Engineer (added; not an approved change)**

- Installed skills (flat, `.claude/skills/`): role-devops-engineer; pipeline-setup; deployment-validation; failure-recovery (shared with DEV/QA)
- Gap or proposal: Environment aliases, calendar/QA-sign-off CI checks, MCP Active procedure
- Requirement IDs: SDLC-C-03, C-04, G-02, H-01, H-03
- Open decisions: DR-06

## 15. Scope change and repository synchronization

BA creates a change request in the web application with reason and affected requirements; link existing Workspace tasks when applicable. RA, SA, QA and PM assess impact on documents, tests, tasks, cost and milestones. Obtain authorized approval before changing the baseline. Update versioned documents through a PR in the same repository, revise affected sprint tasks without duplicating completed work, and notify developers to pull the approved revision. Hold affected tasks until synchronization and revalidation complete. Rejected changes remain outside scope.

## 15A. Decision Required — QA (recorded, none chosen)

| ID | Conflict | Options and impact | Owner |
|---|---|---|---|
| D1 | Policy §8.2: "Before testing begins, QA must prepare a Test Plan Document"; §13.6.1 lists the plan as an entry criterion. Repository: `test-case-generation` does not require a plan for generation (consistent with §8.3), but `test-case-execution` says the plan is "never a prerequisite", and Rule 02 G4 does not list it | (a) Require the plan before execution (policy-aligned; adds a check). (b) Keep optional (current; gap against §8.2). Generation needs no change | BA |
| D2 | Policy §14.6 requires regression completed; `quality-gate` QG-14 makes it conditional | (a) Mandatory at G6: stricter, needs a defined regression set. (b) Plan-defined only: current behaviour, not policy-aligned | BA + QA |
| D3 | Policy RACI Testing: QA R, Tech Lead A (BA only C). Repository Rule 02: BA accepts G6. Who gives formal "QA sign-off" (§13.7.1) is not defined | (a) QA recommends, BA accepts (current). (b) Tech Lead accountable per RACI. (c) QA gives sign-off, BA accepts. Each changes who may append the sign-off row and what `deploy-aws` checks. **Open — the §15C matrix keeps the sign-off cell as "per D3"** | Management |
| D4 | Statuses "Ready for QA / QA Passed / QA Failed" are proposed; repository uses Assigned / In review / Verified / Reopened | Adopt the new names (needs Workspace and board mapping) or map them to the existing ones | PM + BA |
| D5 | v2 has QA Lead + QA Engineer; repository has one `role-qa-engineer` | (a) Keep one role. (b) Add two orchestration skills over the existing QA skills; needs TEAM.md, hook registry and Rule changes. **Open — the §15C matrix shows both outcomes; nothing is assumed** | Management |
| D6 | Policy "Major" defect vs repository Critical/High/Medium/Low | Map Major to High, or add a level | BA |

D1–D6 remain unresolved. Nothing in this document approves any of them. Items below that depend on a decision say so.

## 15B. Status of items in this document

Five classes are kept apart throughout §§6, 11 and 15 (the table below lists all five):

| Class | Meaning | Items |
|---|---|---|
| **Existing capability** (installed in the repository on the current branch `chore/WS42-hooks-foundation-engine`; verified by reading the files) | Files exist; several are self-described "Proposed — not governance-approved" in their own front-matter (`quality-gate`, `test-automation`) and are marked so in §15C | Eight QA skills: `test-plan-generation`, `test-case-generation`, `test-case-review`, `test-case-execution`, `bug-reporting-tracking`, `quality-gate`, `qa-reporting`, `test-automation`; role skill `role-qa-engineer`; two QA hooks (TC cites REQ/AC; QA edits test paths only — relaxed in solo mode); five QA templates under `docs/templates/qa/` plus the defect issue template |
| **Pending on an unmerged branch** (exists, not an existing capability) | Present only on `chore/WS35-test-data-management` (also on `origin/`); not in develop, main or the current branch; self-described "Proposed — not governance-approved"; client-project adoption disabled | `test-data-management` skill; templates `test-data-register.md` and `test-data-readiness.md` |
| **Proposed enhancement / missing capability** | Described by this document; not implemented | `qa-lead-orchestration`, `qa-engineer-orchestration`, Workspace statuses, `reports/qa/<task-id>/`, high-level scenario artefact, environment-readiness record, QA sign-off record, Peer QA review as an enforced rule, 13.6.2.3 synchronisation, defined regression suite and named regression modes, all QA validators |
| **Policy requirement** | Stated by Software Development Policy V3.0 with the section cited | §6.4.3, §7.3.8, §8.2–8.4, §13.6.1, §13.6.2.1–.5, §13.7.1, §14.6, RACI |
| **Unresolved governance decision** | D1–D6 (§15A) | — |

Skill instructions and local hooks are not server-side authorisation. The production deploy workflow checks BA and Client approvals only (plus `passed-uat-<sha>`); it has no QA-specific or G6 check.

## 15C. Final QA skill suite, naming and responsibility matrix

**Verified inventory.** Current branch: **8 QA-owned skills** + `role-qa-engineer`. WS35 branch (unmerged): **+1** (`test-data-management`) → a maximum of 9 once merged and approved. Shared skills touching QA, owned elsewhere: `workspace-task`, `bulk-workpackage-import` (BA/DEV/QA), `failure-recovery` (QA verification stage). Proposed orchestration skills: **`qa-lead-orchestration`** and **`qa-engineer-orchestration`** — these two names are used in every section; no other spelling (`qa-lead`, `qa-engineer`) is used.

Principle: keep the specialised skills; add the two orchestration skills (proposed, D5) that sequence them. Shared capabilities (hooks, Rules 01–05, document header block, `APPROVALS_LOG` row format, status mapping) are referenced, never copied into each skill.

| Skill | Status | Responsible role (v2) | Capabilities today | Missing / enhancement (proposed) | Input → output | Approval dependency |
|---|---|---|---|---|---|---|
| `qa-lead-orchestration` | **Proposed** | QA Lead (Web) | none | Phase A testability and high-level scenarios, Phase B strategy/plan, Lead + Peer review sequencing, UAT plan, entry-criteria check, PM handover checklist | approved scope/AC/flow → scenarios, plan, reviewed TC baseline, RTM | BA (G4); Tech Lead per D3 |
| `qa-engineer-orchestration` | **Proposed** | QA Engineer (VS Code) | none | Ready-for-QA sequence, mode confirmation, retest/regression mode selection, TC sync after fixes, QA recommendation | deployed build + TASK + TC baseline → execution report, DEFs, recommendation | BA accepts G6 (D3) |
| `test-plan-generation` | Installed | QA Lead | risk-based plan, 19-section template, testing-type catalogue TT-01–TT-31, entry/exit criteria | add high-level scenario section; plan-before-execution check (D1) | scope/AC/flow → test plan | plan is not a Rule 02 gate item |
| `test-case-generation` | Installed | QA Lead | traceable cases, skeletons, tags | trace to scenarios; version/sync rule (§15E) | scope/AC/flow → TC v0.x | review before use |
| `test-case-review` | Installed | QA Lead + Peer QA | review report, RTM | two-reviewer record (single reviewer field today) | TC + sources → review report, RTM | QA review sign-off row |
| `test-case-execution` | Installed | QA Engineer | manual/automation/both (TCE-17), smoke, sanity, retest, regression steps, partial-run rule | plan-before-execution gate (D1); Ready-for-QA sequence (D4); regression-set definition | build + TC baseline → execution report | none (evidence only) |
| `bug-reporting-tracking` | Installed (lifecycle self-described proposed) | QA Engineer | DEF drafts, duplicate check, aging, G6 open list | Major mapping (D6); template lacks priority/status/reporter/reproducibility | failed TC + evidence → DEF | BA triage |
| `quality-gate` | Installed (self-described **Proposed**) | QA Lead (assessment) | G6 criteria assessment, recommend-only (QG-20) | regression mandatory (D2); sign-off record (D3) | execution + DEF + SEC verdict → recommendation | BA accepts G6 |
| `qa-reporting` | Installed | QA Lead / Engineer | 45 report types incl. retest, regression, performance | dedicated templates only if the profile proves insufficient | artefacts → reports | none |
| `test-automation` | Installed (self-described **Proposed**, task-bound G5) | QA Engineer | scripts via task branch and PR | none identified | approved TC → scripts | REV + CI |
| `test-data-management` | **Pending — unmerged WS35 branch** | QA Lead (register) / QA Engineer (readiness) | none on this branch; on the branch: generation, static validation, mapping, versioning, runtime readiness | merge and governance decisions (TDM-04) | approved scope/AC → register, readiness records | register approval route pending |

**QA Lead / QA Engineer responsibility matrix** *(L = QA Lead, E = QA Engineer; both outcomes of D5 shown; nothing is assumed)*

| Activity | If D5(b) — two roles | If D5(a) — one role (`role-qa-engineer`, today) | Repository skill | Policy / note |
|---|---|---|---|---|
| Requirement testability, high-level scenarios | L | the QA role | none (gap) | §6.4.3 |
| Test strategy and plan | L | the QA role | `test-plan-generation` | §8.2 |
| Test-case generation | L (E may draft) | the QA role | `test-case-generation` | §8.3 |
| Test-case review | L **and** independent Peer QA | the QA role + a second reviewer | `test-case-review` | §8.4; independence §15J |
| RTM, test-data register, UAT plan | L | the QA role | `test-case-review` (RTM); WS35 skill pending | §13.6 |
| Ready-for-QA check, mode confirmation | E | the QA role | `test-case-execution` (mode); readiness gap | §7.3.8, §13.6.1 |
| Execution, evidence capture, retest/regression run | E | the QA role | `test-case-execution` | §8.5, §14.6 |
| Defect reporting and retest | E | the QA role | `bug-reporting-tracking` | §8.6 |
| **Evidence review** (independent check that evidence supports each result) | L (proposed) | no independent reviewer exists; solo exception §15J | none (gap) | proposed control |
| **Quality-gate assessment** (criteria vs evidence) | L (proposed; skill is role-neutral today) | the QA role | `quality-gate` | repository QG-20 |
| **QA recommendation** | L issues; E supplies evidence | the QA role | `quality-gate` | recommend-only |
| **Formal QA sign-off** (§13.7.1) | **per D3** | **per D3** | none; BA accepts G6 today | RACI: QA R, Tech Lead A |
| G6 acceptance | BA | BA | Rule 02 | unchanged |

## 15D. Hooks and rules coverage matrix

Columns separate where each control could live: **Skill** = instruction text only; **Hook** = local Claude Code hook (bypassable, relaxed in solo mode where soft); **CI** = GitHub Actions; **Backend** = workflow/server enforcement; **Human** = recorded approval. "Not verified" means not examined or not accessible; it is not a pass.

| # | Control (policy) | Skill | Hook | CI | Backend | Human | Status |
|---|---|---|---|---|---|---|---|
| 1 | QA edits only test paths | — | `qaTestPathsOnly` (soft; relaxed in solo) | none found | none | — | Partial — hook test passes |
| 2 | Every TC cites REQ/AC (§13.6.2.1) | `test-case-generation` | `qaTcTraceability` (post) | none found | none | REV | Partial |
| 3 | Test plan exists before execution (§8.2) | says plan is "never a prerequisite" | none | none | none | — | **Gap, D1** |
| 4 | TC baseline reviewed by Lead + Peer (§8.4) | single reviewer field | none | none | none | QA review row | **Gap, D1/D5** |
| 5 | QA Ready build before execution (§7.3.8, §13.6.1) | none | none | none | none | — | **Gap, D4** |
| 6 | Execution mode confirmed (TCE-17) | yes | none | — | — | the person | Skill-only |
| 7 | Evidence on every Pass/Fail (QG-09, §8.5) | yes | none | none | none | — | Skill-only; validator proposed |
| 8 | Unexecuted never recorded as Pass | yes | none | none | none | — | Skill-only |
| 9 | Failures become linked DEFs (§8.6) | `bug-reporting-tracking` | none | none | none | BA triage | Skill-only |
| 10 | Retest on fixed build; regression completed (§14.6) | steps 1, 7; QG-13/14 conditional | none | none | none | BA | **Partial, D2** |
| 11 | Traceability chain REQ→AC→TC→DEF | RTM, BRT-09 | partial (#2) | none found | none | REV | Partial |
| 12 | Approved baseline not edited in place (Rule 03; §13.6.2.3) | template header | none | none | none | approval | Gap — no validator |
| 13 | QA sign-off before release (§13.7.1) | recommends (QG-20) | none | `deploy-aws`: uat environment reviewers "QA or BA"; production needs `passed-uat-<sha>` + G7 rows | reviewer configuration **Not verified** | BA, Client (G7) | **Indirect only; no QA-specific or G6 server-side check verified** |
| 14 | Release only after approvals (§13.7) | `deployment-validation` | none | `deploy-aws` | environment reviewers **Not verified** | BA + Client | Partial |
| 15 | Protected branches / merge approval | Rule 05 | — | required checks | branch protection **Not verified** (404/403) | REV + human | Not verified |
| 16 | Solo/Team role separation | Rule 00 | role-dispatch/role-tracker | none | none | — | Hook-level; team-mode independence not server-enforced |
| 17 | Test data Ready before execution (§15K) | `test-case-execution` TCE-02 (Test data → Blocked); `test-data-management` pending on WS35 | none | none | none | data owner | Partial (skill); readiness record **Pending/Gap**; validator proposed |
| 18 | Critical defects Closed before QA closure | `bug-reporting-tracking` BRT-18 counts open Critical/High; `quality-gate` | none | none | none | BA (D3) | Skill-only; validator proposed |
| 19 | Major defects Closed or Deferred with written acceptance | BRT-15 (Deferred: BA only); "Major" unmapped | none | none | none | BA | **Gap, D6** |
| 20 | New scenarios included, reviewed and synchronised before closure | none (`test-case-generation` handles CR deltas only) | none | none | none | BA / approver | **Gap**; validator proposed |
| 21 | Final behaviour aligned with approved requirements/AC | TCE expected results from approved TC; BRT-15 (expected results change only by CR) | none | none | none | BA | Skill-only |
| 22 | Partial run never closes QA | `test-case-execution` step 8 a–d; QG-13 | none | none | none | BA | Skill-only; validator proposed |
| 23 | Unauthorised approval or sign-off blocked | Rule 03 (each role signs its own); skills "never approve" | none for QA | none | none | BA | Skill/rule-only; solo mode relaxes role lanes |
| 24 | Mandatory validator failure handling (fail closed, no silent pass) | none | WS42 engine `ENGINE_VALIDATORS` empty | `validate-repo.mjs` not wired to CI; exits 2 on failure | none | — | **Gap** — no QA validator exists; behaviour of future validators is proposed |

Hook tests (74/74, run as `node --test "tests/*.test.mjs"`) prove the hook code, not policy enforcement. The WS42 engine currently registers no validators (`ENGINE_VALIDATORS` is empty); #3, #4, #5, #7, #12, #17, #18, #20 and #22 would need validators after the owning decision. **Mandatory-validator failure handling (proposed, #24):** a validator that errors, times out or cannot read its inputs must fail closed — exit non-zero, report "not verified", never default to pass, and never be disabled to obtain a green result (Rule 05 "Honesty in verification"). `validate-repo.mjs` already exits 2 on failure but is not wired to CI. A skill instruction or local hook is not server-side authorisation.

## 15E. Test-case versioning lifecycle (Policy §13.6.2.3 / .4)

Proposed for the QA skills (the template header carries version and change reason today; no skill enforces re-sync after fixes — static finding). Mirrors the pattern WS35 proposes for test data (TDM-07, TDM-22–26), without assuming it is approved.

| Stage | Rule |
|---|---|
| Draft revisions | Draft versions (v0.x) may be corrected in place with a history entry |
| Approved baseline | Preserved. Never edited in place (Rule 03). Any behaviour-changing CR or fix produces a new version (v1.1 minor, v2.0 re-baseline) with a reason (`CR-###` / `Q-###`); the old version is marked Superseded |
| Retained ID | Same TC ID when the intent and requirement are unchanged and only steps/expected result are corrected |
| New ID | New TC ID for a new scenario, a different intent, or a split/merge; IDs are never reused |
| Withdrawn | A removed case is marked Withdrawn with reason, version and reference; the ID is never reused; history is kept |
| History | Change history lists version, reason, author, reviewer and affected IDs |
| RTM sync | The RTM is updated in the same change; it cites the TC version it covers |
| Automation impact | Scripts mapped to a changed TC are listed (`test-automation` mapping) and changed only under a task and PR |
| Test-data impact | Register records mapped to a changed TC are listed (§15K) |
| Execution evidence | Evidence recorded against an earlier version is preserved and cites that version; it is never rewritten or inherited by the new version |
| New scenarios found in execution | **Mandatory before final QA closure** (§11 steps 6 and 8f): proposed via the same path (new TC ID, new baseline version or CR), re-reviewed, added to the repository and, where relevant, to regression; or recorded as not applicable with reason. Subject to authorised change control; QA does not self-approve |

## 15F. Retest and regression workflow

Common rules for every mode: the scope is **selected** (by the QA role, from the defect list, the change/fix list and the regression suite), **confirmed** with the person running the session before execution (as TCE-17 does for the mode), run on one **identified, validated build** (deployed and environment readiness verified, §11), and recorded in the execution report with the build ID. A **partial run never closes QA**: it records "No — partial run" and never states that G6 is met (`test-case-execution`; QG-13 combines results only on a single build). A new build invalidates results from the previous build for combination purposes (QG-19).

**Regression suite definition** *(proposed — none exists)*: a named, versioned list of approved TC IDs tagged `regression` (TT-04), defined in the test plan or a CR, covering at least smoke/sanity, critical-path flows and areas touched by fixes; its version is cited by each regression run. Mandatory-ness is D2.

| Mode | Selection | Confirmation | Build validation | Partial-run restriction | Support today |
|---|---|---|---|---|---|
| Retest only | The TCs linked to the fixed DEFs | Person confirms the DEF/TC list | Fix present in the identified build | Never closes QA; defects move only on evidence | Partially covered (step 7, TCE-02, RPT-12) |
| Selective regression only | Suite subset by changed/impacted areas, with the rule used for selection recorded | Person confirms the subset and rationale | Same build for the whole run | Records "No — partial run" | Partially covered (step 1, QG-13) |
| Full regression only | Entire regression suite (or entire approved baseline where no suite exists) | Person confirms | Single build | May support closure only if D2 makes it mandatory and every suite case ran | Partially covered; no defined suite |
| Retest + selective regression | Retest list plus selective subset | Both lists confirmed | Single build | Partial run | Partially covered; no named mode |
| Retest + full regression | Retest list plus full suite | Both lists confirmed | Single build | Closable per D2 | Partially covered; no named mode |

Missing: a defined regression repository, documented selection criteria, mandatory status (QG-14 conditional, D2), named modes in `test-case-execution`. Not enforced by any hook or CI.

## 15G. Approval and status mapping

| Policy | Repository today | Note |
|---|---|---|
| QA Ready (§7.3.8) | no status | D4; sequence in §11 |
| QA sign-off (§13.7.1) | QA recommends (QG-20); BA accepts G6 (Rule 02) | D3. Server-side enforcement of a QA-specific approval is **unverified**; only indirect controls exist (uat reviewers "QA or BA", production `passed-uat-<sha>` + G7 rows). BA alone can satisfy these |
| QA Passed / QA Failed | Verified / Reopened (QA moves) | D4 |
| Defect "Major" | Critical / High / Medium / Low | D6 |
| UAT | `deploy-aws` uat environment reviewers "QA or BA"; production needs `passed-uat-<sha>` plus G7 rows | reviewer configuration not verified (only a `dev` environment visible) |

## 15H. Template and evidence mapping

**Resolution of the template contradiction.** Earlier wording "no new template is recommended" meant *no new template files for artefacts the existing templates can carry*. Three artefacts are missing and several templates are incomplete. Each is addressed below either by **enhancing an existing template** (proposed) or by a **proposed new artefact**; none is implemented and each needs the owning role's approval at implementation.

| ID | Artefact | Existing template (path) | Gap | Proposed resolution | Depends on |
|---|---|---|---|---|---|
| T-01 | Test plan | `docs/templates/qa/13-test-plan.md` | single Reviewers row; no scenarios section; no QA Ready entry criterion | Enhance: Lead + Peer reviewer rows; scenario-reference section; QA Ready entry criterion | D1, D5 |
| T-02 | Test-case review report | `supporting/test-case-review-report.md` | one reviewer field | Enhance: Lead + Peer fields | D5 |
| T-03 | **High-level scenarios** (missing) | none | no artefact for §6.4.3 | Proposed: add a scenarios section to the test-plan template (preferred) or a new supporting template | D1 |
| T-04 | **Environment readiness record** (missing) | `supporting/test-execution-report.md` has none | no readiness block | Enhance: readiness block (build, environment, access, data-readiness reference); for test data, WS35 `test-data-readiness.md` (unmerged, Proposed) | D4 |
| T-05 | **QA sign-off record** (missing) | none; `APPROVALS_LOG` row format only | no QA-specific sign-off | Proposed: use an `APPROVALS_LOG` row (Rule 03 format) citing the quality-gate assessment; a new template only if D3 needs more | D3 |
| T-06 | Test case | `docs/templates/qa/10-test-case.md` | no scenario reference field; version/history lifecycle (§15E) not explicit | Enhance: scenario ID, version-history block | D1 |
| T-07 | Execution report | `supporting/test-execution-report.md` | no retest/regression set or suite-version field | Enhance: mode, set and suite version | D2 |
| T-08 | Defect | `.github/ISSUE_TEMPLATE/defect.md` | fields: DEF, Severity, TC, REQ, Build, Environment, Device only; no priority, status, reporter, reproducibility, fix task/PR | Enhance (OPS/QA, via task) | D6 |
| T-09 | RTM, quality-gate assessment, QA report | `supporting/requirements-traceability-matrix.md`, `quality-gate-assessment.md`, `qa-report.md` | no gap beyond scenario column in RTM | Enhance RTM with scenario column | — |
| T-10 | Test-data register / readiness | none on current branch; `test-data-register.md`, `test-data-readiness.md` on unmerged WS35 | not merged | Pending WS35 merge and TDM-04 decisions | governance |
| T-11 | UAT plan and results | none QA-owned (ops release and scope templates mention UAT only) | missing | Proposed: QA-owned section in the plan, or a supporting template | D1 |
| T-12 | Performance report | covered by `qa-reporting` profile | none identified | None | — |

Evidence rule: quote command, result and path; no PASS is recorded without it. Full field-level matrix of the 20 audited artefacts: see the audit report.

## 15I. Outstanding gaps and unresolved decisions

Gaps are listed in §15B–15N. Decisions D1–D6 (§15A) are unresolved and none is approved. Not Verified: GitHub branch protection and rulesets (404/403 on read), uat/production environment reviewers (only a `dev` environment is visible), workflow-backend approval enforcement (not accessible), and every MCP server's active status (§15N). **Documentation coverage does not imply implementation readiness.**

## 15J. Solo and Team mode: review requirements and independence

| Requirement | Team mode | Solo mode (`PROJECT_CONFIG.md`) |
|---|---|---|
| Test-case review (§8.4) | QA Team Lead **and** Peer QA, both recorded; neither is the author | One operator holds every role. The two-reviewer requirement is a **policy requirement and is not waived by solo mode**. It can be met only by a genuine second reviewer, or recorded as an **exception with a named, recorded approver (who may approve is an open governance question, not decided here)**. Self-review without an approved exception is a recorded gap, not a pass |
| Evidence review / quality-gate assessment | Lead reviews Engineer's evidence (proposed) | Operator may perform it; recorded as self-review with the exception reference |
| Reviewer independence | Reviewer ≠ author; approver ≠ PR author (Rule 05) | Rule 00/05 waive these for the single operator for repository roles only |
| Client approvals G1, G2, G7 | Real client with cited evidence | Unchanged; never self-approved |
| Honesty in verification, secrets rules | Apply | Apply; not relaxed |
| Exception handling | A deviation from a mandatory policy requirement is recorded in `DECISIONS_LOG.md`/`APPROVALS_LOG.md` with reason, scope and approver | Same; the operator cannot approve their own waiver of a policy requirement |

Hooks that enforce lane separation (`soft()` checks such as `qaTestPathsOnly`) are relaxed in solo mode; the rules above are therefore skill and human controls, not hook-enforced. The solo-mode relaxation in Rules 00/05 does not by itself waive Policy V3.0 requirements; any waiver needs recorded approval (open governance question, not decided here).

## 15K. Test-data management coverage

Source: `test-data-management` on the unmerged WS35 branch (Proposed, adoption disabled) plus the two templates; the current branch has none of it. Coverage required for QA and where it is addressed:

| Capability | Addressed by (WS35, Proposed) | Note |
|---|---|---|
| Generation (synthetic, from approved AC/field rules) | TDM-08–12 | synthetic only (Rule 05) |
| Validation (static, rule by rule; intent vs outcome) | TDM-13–17 | static; never "Verified" without runtime evidence |
| Versioning (Draft → In review → Approved → Superseded; history; withdrawal) | TDM-22–25 | register approval route pending (TDM-04) |
| Masking / no real personal data | TDM-03; Rule 05 | any production-derived data requires SEC/OPS approval and is not covered here — **gap** |
| Test-case mapping (record → TC → script, many-to-many) | TDM-18–21 | register never overrides an approved TC |
| Approval | TDM-22 | BA approval authority not assumed; **unresolved** |
| Readiness (per record, environment, build, run) | TDM-27–32 | feeds the Ready-for-QA sequence (§11) |
| Cleanup / reset | TDM-31 (single-use rules); provisioning and reset owned by OPS/data owner | cleanup procedure after a run is **not defined** — gap |
| Impact on TC changes | TDM-26 | linked to §15E |

## 15L. QA core capability coverage by test type

Applicability is decided per project by approved scope and risk, recorded in the test plan (`test-plan-generation` testing-type catalogue TT-01–TT-31). "Mandatory when in scope" means the plan must include it when its precondition holds; nothing here makes a type universally mandatory.

| Type | Catalogue / skill coverage today | Applicability rule | Status |
|---|---|---|---|
| Functional | TT-01, TT-06–TT-10 | Always for in-scope `REQ-FR` | Covered |
| Smoke | TT-02 (tag) | Per plan; defined set | Covered (set undefined unless plan defines it) |
| Sanity | TT-03 (tag) | Per plan | Covered |
| Exploratory | TT-30 (charter, no `TC-###`); BRT-06 | Risk-based; charter traced to REQ | Covered in skills; no evidence template |
| Integration | TT-15, TT-16 | When integrations in HLD/flow | Covered |
| API | TT-13 | When OpenAPI exists | Covered |
| UI/UX | TT-18 | When approved screens exist; visual comparison tooling not configured | Partial |
| Compatibility | TT-19–TT-21 | Approved OS/browser/device matrix | Covered |
| Accessibility | TT-22 | Approved accessibility NFR | Covered |
| Mobile | TT-12; Appium/Maestro | When mobile in scope | Covered in skills; tooling not Active (§15N) |
| Database | TT-14, TT-17 | Approved database design; API-level first | Covered; direct DB access needs SEC/OPS approval |
| Performance | TT-25–TT-29 | Measurable `REQ-NFR` and approved workload | Covered in skills; no performance tool configured (§15N) |
| Security coordination | TT-31; SEC owns `security-review` | QA covers functional security checks; SEC owns VAPT | Covered; QA does not replace SEC |
| Automation | `test-automation` (task-bound) | Per plan's automation approach | Covered (self-described Proposed) |
| UAT | `quality-gate` references; no QA-owned plan/template | Per release; client UAT owned by Release/UAT coordinator (§13) | **Gap** (T-11) |
| Post-release | none in the QA skills | Per release plan; owned by Release/DevOps validation | **Gap** — no QA post-release verification step |

## 15M. Defect lifecycle and cross-role handovers

Lifecycle (`bug-reporting-tracking`, self-described proposed; append-only history): evidence-backed failure classified Product (TCE-06) → duplicate check → DEF drafted from the defect template → BA triage (priority/assignment are not QA's) → fix task and PR by DEV → REV review → merged → QA retest on an identified build → Verified or Reopened → closure only by authorised role. Severity uses Critical/High/Medium/Low (D6 for "Major").

**Complete lifecycle** *(proposed — `bug-reporting-tracking` BRT-10 states the statuses but governance has not approved them; authority is GOV-D2, open)*. "QA" = QA records or proposes; "BA" = decides. Every transition appends a history entry (date, actor, previous and new status, reason, evidence or Q-###; BRT-11).

| Status / transition | Authorised actor | Required evidence |
|---|---|---|
| — → New | QA (the only transition QA applies) | Product-classified failure, steps, expected result quoted from the approved TC/AC, build, environment, evidence; duplicate check recorded |
| New → Triaged | BA (with PM) | Severity/priority decision; Q-### |
| Triaged → In fix | QA records after BA/PM task assignment | Fix task ID |
| In fix → Ready for retest | QA records after merge and a deployed, readiness-verified build | PR/merge reference, build ID, readiness record |
| Ready for retest → **Verified** | QA records the passing retest (`test-case-execution`) | Retest Pass on the fixed build with evidence; the task is Verified only if every mapped TC passes |
| Verified → **Closed** | BA until GOV-D2 assigns authority; QA proposes | Retest evidence; no closure without it |
| Ready for retest / Verified / Closed → **Reopened** | QA records the failing retest; the formal reopen is BA-confirmed until GOV-D2 | New failing evidence on the identified build |
| Any → **Duplicate** | QA proposes; BA confirms | Original DEF ID; matching symptom, module, build, TC and evidence; the original stays open |
| Any → **Rejected** | BA decides (SA advises on technical points) | Reason citing the approved requirement/AC; expected results change only by CR |
| Any → **Deferred** | BA only | Written decision (DEC/Q); a deferred Critical or High stays **open** for G6; Major requires written acceptance (D6) |
| Any → **Cannot reproduce** | QA records attempts; BA confirms closure | Documented attempts on the same build and environment; never auto-closed; counts open until BA confirms |

For G6, Closed, Duplicate and Rejected count as closed only when an authorised actor has recorded them (BRT-18). *(Confirmed: BRT-10 to BRT-15 and BRT-18 exist; Verified as a defect status is not in BRT-10 — it is a retest outcome and a task status, so recording it as a defect status is a proposed addition.)*

| Handover | From → To | Content | Status |
|---|---|---|---|
| Defect raised | QA → BA (triage) → PM (task) → DEV | DEF, TC, REQ, build, environment, evidence | Skill-level; template lacks priority/status/reporter (T-08) |
| Fix ready | DEV → REV → QA | PR, build ID, fix task | Existing board states |
| Retest | QA → BA/DEV | result with evidence; Verified or Reopened | existing |
| Clarification | QA → BA/RA/SA | Q-### | existing |
| Test environment / data | QA → OPS | readiness gaps, data reset | proposed |
| Security findings | QA ↔ SEC | functional-security results; SEC owns VAPT | existing |
| G6 evidence | QA → BA | execution report, open Critical/High list, recommendation | existing |
| UAT / release | QA → Release Manager (§13) | QA recommendation, open defects | recommendation only (D3) |
| Post-release defects | Release/OPS → QA/BA | new DEFs, CR if scope | process not defined |

## 15N. QA MCP and tool mapping

Status key: *Configured* = present in `.mcp.json`; *Active* requires four steps (connected, smoke call, an enforced access rule, OPS sign-off in `APPROVALS_LOG`). **No integration below is Active**: in this audit docker, openproject, postgres and teams failed to connect and github returned 400; others were not smoke-tested and no OPS sign-off was found. Nothing was activated.

**Failure handling and manual fallback** *(confirmed in `test-case-execution` TCE-13 and TCE-17; proposed wording for the orchestration skills)*:
1. If an MCP server is not Active, fails to connect, times out or returns an error, **do not run it**. Record the attempt (server, time, error) in the execution report attempt log.
2. Affected cases become **Blocked** (failure class Environment or Script as applicable) with a Q-###; they are never recorded Pass or Not run silently.
3. **Authorised manual fallback:** a manual run of an Automation-mode case happens only after the person confirms a **mode change** through the same selection used for the planned mode (TCE-17), the run follows the case steps with QA-observed evidence, and the attempt is logged as a separate Manual attempt. Fallback to the framework CLI or CI with the agreed command is permitted for Automation mode (TCE-13) where an approved route exists.
4. **Execution-mode reconfirmation** is required before any fallback, diagnostic attempt or retry in another mode. The mode is **never inferred or switched silently** from tool availability.
5. If the person does not confirm, the cases stay Blocked and the run is partial; a partial run never closes QA.

| Need | Tool (configured) | Intended QA use (`mcp/README.md` where stated) | Status |
|---|---|---|---|
| Web | Playwright MCP | browser e2e, `test-case-generation`, `test-case-execution`; staging and local only | Configured, not Active |
| Mobile | Appium MCP | mobile e2e, `test-case-execution`, `test-automation` | Configured, not Active |
| API | Postman MCP | API checks (QA mapping in `mcp/README.md` not verified); requires authorisation | Configured, not Active |
| Performance | none configured | — | **Missing** |
| UI/UX | Figma (design reference only) | compare against approved screens; no visual-regression tool | Configured, requires authorisation; visual tooling **Missing** |
| Database validation | PostgreSQL MCP | README maps to design/coding skills, not QA; production read-only with SEC + OPS approval | Configured, failed to connect; QA use needs SEC/OPS approval |
| Defect tracking | GitHub issue template via `github` MCP | DEF reports | Configured, returned 400 |
| Workspace | `openproject` MCP | `workspace-task`, `bulk-workpackage-import` | Configured, failed to connect |
| Teams | `teams` MCP | notifications | Configured, failed to connect |

## 15O. Test-automation verification, compatibility and generation enhancements

**Test automation (`test-automation`, self-described Proposed) — verified against the repository, not assumed:**

| Area | Finding | Class |
|---|---|---|
| Script maintenance | TA-13: after an approved CR and new TC baseline version, update only affected scripts under a task; retire scripts for withdrawn cases by reference | Existing (proposed skill) |
| Flaky tests | TA-11: diagnose first; quarantine only after an answered BA Q-### or an ADR; quarantined never counts as passed; TA-10 bans unapproved skips | Existing (proposed skill) |
| Test-case version impact | TA-13 and TA-12 (TC-to-script mapping in the PR); §15E lists automation impact. No automated detection of stale scripts | Existing for process; detection **Missing** |
| Regression selection | TA-04 makes regression-tagged cases automation candidates; **no** rule for selecting which automated tests run for a build (selection is §15F, itself proposed) | **Gap** |
| CI integration | `ci-web.yml` and `ci-api.yml` already run Playwright/e2e in CI with reports (existing, DEV-owned); the skill names CI only for credentials (TA-08) and defers execution to `test-case-execution`; no QA-specific CI step, tag-based suite or report-to-execution-report link | Existing pipeline; QA integration **Proposed**, not required for foundation |

No enhancement to `test-automation` is proposed beyond the regression-selection rule, which depends on D2 and §15F; do not change the skill until then.

**Backward compatibility and standalone operation (mandatory for every QA change):**
- Existing QA skills (`test-plan-generation`, `test-case-generation`, `test-case-review`, `test-case-execution`, `bug-reporting-tracking`, `quality-gate`, `qa-reporting`, `test-automation`) **keep working standalone in VS Code** with no Management Web, Workspace or MCP dependency. Workspace, Teams and MCP integrations are optional layers: when absent, unavailable or failing, the skill behaves exactly as it does today and reports the integration as unavailable.
- No orchestration skill, hook, template or integration may make an existing workflow stop working, change an existing output path or format, or add a prerequisite the skills do not have today. Additions are additive and off by default until the owning decision is approved.
- **Backward-compatibility and regression validation** must be run before any QA change is accepted, and its evidence recorded: (1) each of the eight skills still produces its documented output in a standalone session; (2) Solo and Team modes both behave as before (role lanes, self-review rules); (3) existing templates (`docs/templates/qa/*`) and their headers are unchanged or versioned; (4) the full hook test run still passes (`node --test "tests/*.test.mjs"`, 74 at the time of audit) — which proves hook code only; (5) governance rules 00–06 are unchanged. A failure blocks the change.

**`test-case-generation` enhancements (confirmed gap versus proposed):** the skill today is a G4 skill that needs approved scope, AC and application flows; it has no scenario-only mode (confirmed), no coverage of new scenarios found in execution beyond CR deltas (confirmed; step 6 CR section and TT-30 note that exploratory findings become new cases "in a later version"), and no link from scenarios to cases. Proposed enhancements, each additive and optional: (a) a **high-level scenario mode** usable in early grooming from approved requirements and AC only (§6 Phase A step 2); (b) a scenario-to-case link once cases exist; (c) an intake path for newly identified scenarios (§11 step 6). These are specified as a dedicated functional requirement with tasks and acceptance criteria in the developer handover package (QA-REQ-03.09); they are **not implemented**.


## 15P. Audit change log (added)

15-role assumption: the 13 role sections §2–§14, with Developer (§9) split into Web, Mobile and Backend, give 13 − 1 + 3 = 15 roles. This is an assumption; the source brief did not list the 15 roles.

| Change | Where | Requirement IDs | Decision dependency |
|---|---|---|---|
| Banner added after title | top | — | none |
| Audit alignment block, Business Analyst | end of §2 | SDLC-A-04, B-01, B-02, B-03, D-01, D-03, D-04, D-06 | DR-01, DR-02, DR-03, DR-07 |
| Audit alignment block, Requirement Analyzer | end of §3 | SDLC-B-01 (contributor) | DR-07 |
| Audit alignment block, Solution Architect | end of §4 | SDLC-A-04, C-05 | DR-09 |
| Audit alignment block, UI/UX Designer | end of §5 | SDLC-A-03, A-06, D-06 | none |
| Audit alignment block, QA Lead (planning, G4) | end of §6 | QA-REQ-01.xx–10.xx (QA package); SDLC-B-05 (wrapper only) | D1, D2, D5 |
| Audit alignment block, Project Manager | end of §7 | SDLC-B-02, B-04, G-01, D-05, D-07 | DR-02, DR-04, DR-08 |
| Audit alignment block, AI Governance Admin | end of §8 | SDLC-B-05, C-02, I-01 | DR-05, DR-11 |
| Audit alignment block, Developer (Web, Mobile, Backend) | end of §9 | SDLC-A-05, H-02 | D4 |
| Audit alignment block, Code Reviewer | end of §10 | SDLC-A-01, C-05 | DR-05 |
| Audit alignment block, QA Engineer (execution, G5/G6) | end of §11 | QA-REQ-01.xx–10.xx (QA package) | D1–D6 |
| Audit alignment block, Security Engineer | end of §12 | SDLC-G-02 | none |
| Audit alignment block, Release Manager / UAT | end of §13 | SDLC-A-02, B-04, C-05, D-02, D-05, H-01 | DR-06, DR-08 |
| Audit alignment block, DevOps Engineer | end of §14 | SDLC-C-03, C-04, G-02, H-01, H-03 | DR-06 |
| This change log | before §16 | — | none |

## 16. Implementation notes

These are role-level workflow specifications, not installed Claude Code skills. To implement them, create a separate `.claude/skills/<skill-name>/SKILL.md` with YAML name/description and role workflow for each skill; package only authorized skills into each execution environment. Streamlit needs a controlled Claude execution backend. Enforce approvals, task transitions and protected operations in the workflow backend and CI, not solely in skill text. Workspace status names and MCP operations are proposed contracts and must be mapped to the actual integration. Token attribution may be unavailable or approximate; never fabricate it.
