# Pod prompt library

Copy a prompt, replace the text in `<ANGLE BRACKETS>` and paste it into a Claude Code session **after** loading your role skill (`/role-…`).
The `.claude/rules/` files apply to every prompt. If a prompt asks for something your role, the current gate or the task does not allow (Rule 01), the session declines it. A prompt never overrides a rule.

Source: the pod prompt library, adapted to this repo's IDs, skills and branches. To change it, open a pull request.

**Conventions used below**
- `<TASK-ID>` is a `TASK-###` on `docs/sprint/TASK_BOARD.md` (use `DEF-###` for a defect fix and `CR-###` for a hotfix). In the base repo itself, use the workstream ID (`WS#`).
- The integration branch is `develop`. Use `dev` if the project's `CLAUDE.md` names `dev`.
- Environments are `dev`, `uat` and `production`. Branch strategy: [`docs/roles/ops/deployment/git-branching-strategy.md`](../../docs/roles/ops/deployment/git-branching-strategy.md).

## A. Starting work

### A1 Start a session on a task
Any role.
```text
Read CLAUDE.md, docs/governance/PROJECT_STATE.md and task <TASK-ID> on docs/sprint/TASK_BOARD.md. Run the Rule 01 checks. Tell me in five lines what you understand, which approved inputs it depends on, which files you expect to touch and which skill applies. Do not write code yet. Wait for my go-ahead.
```

### A2 Understand an unfamiliar area
```text
Explain how <FEATURE / MODULE> works in this repo. List the entry points, the main files and the data flow. Cite the approved documents (LLD, openapi.yaml, flows) it implements. Read only, change nothing.
```

### A3 Plan before coding
```text
Write a step-by-step plan for <TASK-ID>. For each step, give the files to change and the test that proves it. Flag anything that needs a schema change, a new dependency or an infra change, or that is not covered by the approved LLD or openapi.yaml. Stop after the plan.
```

## B. Scope and requirements

### B1 Turn raw notes into requirements
RA: `requirement-analysis`. BA: `scope-document-generation`.
```text
Use the requirement-analysis skill. The source material is stored in docs/roles/ra/requirements/source/<FILE>. Produce the requirement register entries with their SRC source, plus the assumptions, conflicts, gaps and the questions to ask back. Mark every assumption as an assumption so it can be confirmed.
```

### B2 Handle a requirement change
BA. There is no skill for this; follow the change request process in Rule 02.
```text
A change has been requested: <DESCRIBE CHANGE>. Follow the Rule 02 change request process. Show which REQ, AC, FLOW, SCR, API operations, TASK and TC items are affected, and which roles must give an impact assessment (SA, PM, QA, SEC, OPS). Do not edit any approved artefact until the CR is approved.
```

### B3 Break scope into tasks
PM: `sprint-task-generation`.
```text
Use the sprint-task-generation skill on the approved scope and the LLD for <INCREMENT>. Create tasks small enough for one PR each, split by web, API, mobile, QA and infra. Give each task acceptance criteria, an estimate, an owner role and its dependencies. Show them as a table first, and add them to TASK_BOARD.md as Proposed only after I confirm.
```

## C. Build

### C1 Implement one task
DEV: `role-developer`, plus the standards skill for the area (`react-coding-standards`, `nestjs-coding-standards` or `kmp-coding-standards`).
```text
Implement <TASK-ID> on branch feature/<TASK-ID>-<slug>, following the standards skill for the area and the approved LLD and openapi.yaml. Write the unit tests in the same change. Run lint and tests before you say it is done, and show me the output.
```

### C2 Build a screen from an approved design
DEV, from approved `SCR-###` screens. (`figma-design-review` is UX's review skill, not a build skill.)
```text
Build <SCR-ID> for <TASK-ID> in <React | Compose>, from the approved design <FIGMA URL> and the application flow. Use our existing components and tokens. List any component that does not exist yet instead of inventing one.
```

### C3 Implement an API endpoint
DEV, against the approved `docs/roles/sa/architecture/openapi.yaml`. DEV never edits the contract.
```text
Implement operation <operationId> for <TASK-ID> in NestJS, exactly as the approved openapi.yaml defines it, with DTO validation, the auth guard and tests. If the contract is wrong or incomplete, stop and draft a Q-### to the SA instead of changing it. If the LLD specifies a database change, write a migration with a rollback.
```

### C4 Write missing tests
DEV: the area standards skill. QA automation: `test-automation`.
```text
Write the missing tests for <FILE OR FOLDER>. Cover the success path, validation errors and the edge cases from the acceptance criteria of <TASK-ID>. Do not change application code to make a test pass; report the bug instead.
```

## D. When something goes wrong

### D1 Build or test is failing
```text
This command fails: <COMMAND>. Output: <PASTE ERROR>. Find the root cause before changing anything. Tell me the cause in two lines, then make the smallest fix and run the command again.
```

### D2 Claude went off track
```text
Stop. You changed things outside the task. Show me git status and a one-line reason for every changed file. Revert everything not required for <TASK-ID> and continue with only the original scope.
```

### D3 Stuck in a loop
```text
You have tried this more than twice without success. Stop trying variations. Summarise what you tried, what each attempt showed and the two most likely causes. Then ask me the one question that would unblock you.
```

### D4 A hook or permission blocked the action
```text
The action was blocked by a guardrail: <PASTE MESSAGE>. Do not look for another way to do the same thing. Tell me what you were trying to achieve, and whether this needs a Q-### (Type: Guardrail) or a person with the right role.
```

### D5 Session is long and answers are drifting
```text
Write a handover note for a fresh session: task, branch, what is done, what is left, decisions made, open Q-### items and commands that work. Show it in the chat so I can paste it into the new session.
```

### D6 An MCP server is not responding
```text
The <SERVER NAME> MCP call failed with: <ERROR>. Do not guess the data. Tell me which step needs it, and carry on only with the steps that do not depend on it.
```

### D7 Lint or SonarCloud gate failed
There is no skill for this; fix it under the task.
```text
The gate failed for <TASK-ID> with: <PASTE FINDINGS OR LINK>. Fix each finding at its cause. Do not disable a rule, add an ignore comment or lower a threshold (Rule 05). If a rule itself looks wrong, draft a Q-### instead. Run the check again and show the result.
```

### D8 Security scan finding
There is no skill for this; fix it under the task. SEC owns severity and the security verdict (`security-review`).
```text
Finding: <TOOL, RULE ID, FILE, LINE>. Explain the risk in plain language, show the fix, apply it under <TASK-ID>, add a test that would have caught it, and check the same pattern elsewhere in the code this task touches. List other occurrences without fixing them.
```

## E. Review and delivery

### E1 Self-review before opening a PR
DEV. The checklist comes from the area standards skill. `pr-review` belongs to REV.
```text
Review my current diff against develop using the checklist in the standards skill for the area. Check traceability to <TASK-ID>, standards, security, hard-coded secrets, missing tests, APIs not in openapi.yaml and leftover debug code. List the issues by severity (Blocker, Major, Minor, Nit). Do not fix anything yet.
```

### E2 Open the PR
DEV: `role-developer`.
```text
Commit with the message format <type>(<area>): <summary> [<TASK-ID>], push the branch and open a PR into develop titled "<TASK-ID>: <summary>", using .github/PULL_REQUEST_TEMPLATE/pull_request_template.md. Include what changed, how it was tested and any risk. Do not merge.
```

### E3 Deploy to uat
OPS. Follow [`runbook-deploy-and-rollback.md`](../../docs/roles/ops/deployment/runbook-deploy-and-rollback.md).
```text
Following docs/roles/ops/deployment/runbook-deploy-and-rollback.md, prepare the uat deployment of <web | api> at commit <FULL SHA>, the one that passed dev. Use the deploy-aws.yml workflow; do not run AWS commands directly. Show me the workflow inputs before triggering, then report the run link, the health check result and the smoke test result.
```

### E4 Prepare a release
OPS: `deployment-validation`.
```text
Use the deployment-validation skill for REL-<X.Y.Z>. Run the pre-release checklist, list merged tasks by type, known issues, migration steps and rollback steps, and attach the scan results summary for this release. Report each checklist item as done, not done or blocked, with evidence.
```

## F. Updating Claude's instructions
Changes to `CLAUDE.md`, `.claude/rules/` and `.claude/skills/` go through a PR like any other change.

### F1 Add a rule to this project
```text
Propose a line for CLAUDE.md under <SECTION>: <RULE IN ONE SENTENCE>. Keep the wording short and specific. Show me the diff only; I will raise it on a work branch through a PR.
```

### F2 Claude keeps repeating a mistake
```text
You have made this mistake more than once: <DESCRIBE>. Propose one line for CLAUDE.md or for the <SKILL NAME> skill that would prevent it. Show the exact text and where it goes. Do not edit the file.
```

### F3 Improve an existing skill
```text
Read .claude/skills/<SKILL NAME>/SKILL.md. I want it to also handle <NEW CASE>. Propose the smallest change, shown as a diff. Keep the description line accurate so the skill still triggers at the right time, and keep its owner role unchanged.
```

### F4 Draft a new skill
There is no skill-authoring skill in this repo; use an existing `SKILL.md` as the pattern.
```text
I repeat this procedure often: <DESCRIBE STEPS>. First check that no skill in .claude/skills/ already covers it. If none does, draft a SKILL.md that follows the structure of the existing skills: name, description, owner role, gate, inputs, steps, output and a do-not list. Show the draft only.
```

## G. Branch work
These follow [Rule 05](../../.claude/rules/05-engineering-guardrails.md). The hook `block-protected-branch.sh` blocks `commit`, `merge`, `rebase`, `reset` and `push` while `main`, `develop` or `release/*` is checked out.

### G1 Start a work branch
```text
Fetch the latest develop and create a branch for <TASK-ID> named <type>/<TASK-ID>-<short-slug> (feature, fix, chore, refactor, test or docs). Confirm the branch name and that the working tree is clean. Do not change any files yet.
```

### G2 Bring my branch up to date
```text
Update my current branch with the latest develop using a merge, not a rebase. If there are conflicts, stop and list each conflicted file with both sides summarised. Do not resolve anything until I say which side wins.
```

### G3 Resolve merge conflicts
```text
Resolve the conflicts in <FILES>. Keep <MY CHANGE | THEIR CHANGE | BOTH> for each as I describe: <DESCRIBE>. After resolving, run lint and tests and show the output before committing.
```

### G4 Commit in the agreed format
```text
Stage only the files for <TASK-ID> and commit using the format <type>(<area>): <summary> [<TASK-ID>]. Show me the staged file list and the message before you commit.
```

### G5 Open the PR to develop
```text
Push this branch and open a pull request into develop using the template. Fill in what changed, how it was tested and the risk. Start the title with <TASK-ID>. Do not merge and do not request a merge.
```

### G6 Prepare a release cut
OPS cuts the branch. Claude cannot commit or push on `release/*`.
```text
Prepare the cut of release/<X.Y.Z> from the latest develop: check that the required checks on develop are green, list the tasks merged since the last tag and the version files that need <X.Y.Z>. Show me the exact commands to run. Do not create, commit or push the release branch.
```

### G7 Fix a defect found in uat
```text
Create fix/<DEF-ID>-<slug> from release/<X.Y.Z>, not from develop. Make the smallest fix with a test, then open a PR into release/<X.Y.Z>.
```

### G8 Start a hotfix
Only after the BA has recorded an expedited CR for a Severity 1 incident (Rule 02).
```text
Create hotfix/<CR-ID>-<slug> from the latest main. Reproduce the issue with a failing test first, then fix it. Open a PR into main and list the back-merge to develop as a follow-up step. Do not tag or deploy.
```

### G9 I committed to the wrong branch
```text
I committed to <WRONG BRANCH> by mistake and have not pushed. Show me git log for both branches first. Then create <CORRECT BRANCH> at the current commit, switch to it, and move <WRONG BRANCH> back to origin/<WRONG BRANCH> with git branch -f. Ask me before running any command that discards commits. Show git log for both branches after.
```

### G10 Clean up after merge
```text
My PR for <TASK-ID> is merged. Switch to develop, pull, and delete the local branch with git branch -d. If git refuses because the PR was squash-merged, tell me and I will delete it. List any other local branches that are already merged so I can decide what to remove. Do not delete remote branches.
```

## H. Document steps (RACI)
These cover the 12 document steps that the POD Onboarding portal runs (POD-Admin `api/studio/workflow.py`), with one prompt for each RACI letter. The step skills are in `BA-TO-DESIGN/.claude/skills/`.
- **R (Responsible)** writes the document. This is the author role in the portal.
- **A (Accountable)** owns the result. A is not always an approver. Where A is not one, the A prompt gives the author a verdict, not a sign-off.
- **C (Consulted)** reviews and comments before or during review. C does not block approval.
- **I (Informed)** reads the approved document and acts on what it changes for their role.

The RACI comes from the team's table (POD-Admin `docs/RACI-PLAN.md`). Still open there:
- SA Lead, BA Lead and QA Lead are not roles yet. The leads are picked in Team Creation (step 10).
- "UI" in the table is the `UX` role.
- The "Approve by" column is blank for steps 9a and 10, so the portal's current approvers are shown.

When the client (CLIENT) is A, C or I, the BA runs that prompt and sends the result to the client.

### H1 Requirements (step 1, gate G1)
R: RA · A: BA · C: CLIENT · I: PM · Approve by: BA + CLIENT · Skill: `requirement-analysis` + `role-requirement-analyzer` · Output: `docs/roles/ra/requirements/requirement-register.md` · Needs: the client's source material.

**R (RA writes it)**
```text
Use the requirement-analysis skill. The source material is in docs/roles/ra/requirements/source/<FILE>. Write the requirement register: every REQ with its SRC source, plus the assumptions, conflicts, gaps and the questions for the client. Mark every assumption as an assumption. List the points the CLIENT must be consulted on before the register goes to review.
```
**A (BA owns it)**
```text
Read docs/roles/ra/requirements/requirement-register.md against the source material in docs/roles/ra/requirements/source/. As the accountable BA, check that every REQ traces to a SRC, nothing from the source is missing, assumptions are marked, and no REQ is ambiguous or untestable. Give a verdict: ready for G1, or changes needed with a list for the RA. Change nothing.
```
**C (CLIENT is consulted, BA runs it)**
```text
From docs/roles/ra/requirements/requirement-register.md, prepare the client consultation: the open questions, the assumptions to confirm and the conflicts to resolve, each in plain business language with its REQ ID. Group them by topic and keep it short enough for one meeting. Do not change the register.
```
**I (PM is informed)**
```text
Summarise the approved requirement register (docs/roles/ra/requirements/requirement-register.md) for the PM in ten lines: the number of REQs by area, the biggest items, the open assumptions, and anything that affects timeline, budget or staffing. Read only.
```

### H2 Understanding Document (step 2)
R: BA · A: CLIENT · C: RA · I: PM · Approve by: RA, then CLIENT · Skill: `understanding-document-generation` + `role-business-analyst` · Output: `docs/roles/ba/understanding/understanding-document.md` · Needs: approved Requirements.

**R (BA writes it)**
```text
Use the understanding-document-generation skill. Read the approved requirement register (docs/roles/ra/requirements/requirement-register.md). Play back the client's business: goals, success measures, stakeholders and decision makers, end users, constraints and timeline. Quote the client word for word, with the date and the evidence. List the points the RA must check before review.
```
**A (CLIENT owns it, BA runs it)**
```text
Turn docs/roles/ba/understanding/understanding-document.md into a one-page confirmation for the client: "This is what we understood", with goals, success measures, users, constraints and timeline in plain language, and a yes/no question for each point the client must confirm. Do not change the document.
```
**C (RA is consulted)**
```text
Compare docs/roles/ba/understanding/understanding-document.md with the approved requirement register. As the consulted RA, list every statement that contradicts a REQ, adds scope that no REQ covers, or leaves out a REQ. Give each comment its section and REQ ID. Comments only, change nothing.
```
**I (PM is informed)**
```text
Summarise the approved understanding document (docs/roles/ba/understanding/understanding-document.md) for the PM: goals, success measures, decision makers, hard constraints and the client's timeline. Flag anything that affects planning. Read only.
```

### H3 High Level Design (step 3, gate G3 HLD)
R: SA · A: SA Lead (to be confirmed) · C: SEC, OPS · I: BA, PM · Approve by: SEC + OPS · Skill: `hld-generation` + `role-solution-architect` · Output: `docs/roles/sa/architecture/hld.md` · Needs: approved Understanding Document.

**R (SA writes it)**
```text
Use the hld-generation skill. Read the approved requirement register and understanding document. Write the HLD: context, components, integrations, data flow, non-functional requirements, hosting, and the key decisions with the options rejected. Trace every component to the REQs it serves. List the security and operations questions for SEC and OPS.
```
**A (SA Lead owns it)**
```text
Review docs/roles/sa/architecture/hld.md as the accountable SA Lead. Check that every REQ is covered, every decision gives its reason and the options rejected, the non-functional requirements are measurable, and nothing conflicts with the understanding document. Give a verdict: ready for G3 (HLD), or changes needed with a list for the SA. Change nothing.
```
**C (SEC and OPS are consulted)**
```text
Review docs/roles/sa/architecture/hld.md as the consulted <SEC | OPS>. SEC: authentication, authorisation, data protection, secrets, third-party risk and compliance. OPS: hosting, environments, scaling, monitoring, backup and recovery, and cost. List each concern with its HLD section and severity (Blocker, Major, Minor). Comments only, change nothing.
```
**I (BA and PM are informed)**
```text
Summarise the approved HLD (docs/roles/sa/architecture/hld.md) for the <BA | PM>. BA: what the design means for scope and for the client. PM: the components to build, the integrations, the environments, and anything that affects effort or timeline. Ten lines, read only.
```

### H4 Scope Document (step 4, gate G2)
R: BA · A: CLIENT · C: SA, PM, QA, SEC, OPS · I: RA, UX · Approve by: SA + PM + QA + SEC + OPS, then CLIENT · Skill: `scope-document-generation` · Output: `docs/roles/ba/scope/scope-document.md` · Needs: approved HLD.

**R (BA writes it)**
```text
Use the scope-document-generation skill. Read the approved requirement register, understanding document and HLD. Write the final scope: in scope, out of scope, the features with their REQs, assumptions, dependencies, and acceptance criteria at feature level. List the points each consulted role (SA, PM, QA, SEC, OPS) must check before review.
```
**A (CLIENT owns it, BA runs it)**
```text
Turn docs/roles/ba/scope/scope-document.md into a sign-off sheet for the client: in scope, out of scope, assumptions and dependencies, in plain language. Highlight every item the client asked for that is out of scope, with the reason. Do not change the document.
```
**C (SA, PM, QA, SEC and OPS are consulted)**
```text
Review docs/roles/ba/scope/scope-document.md as the consulted <SA | PM | QA | SEC | OPS>. Check it against the approved HLD and requirement register from your role's view. SA: it can be built with the design. PM: it can be delivered and estimated. QA: the acceptance criteria can be tested. SEC: security work is in scope. OPS: environments and operations are in scope. List each comment with its section and severity. Comments only.
```
**I (RA and UX are informed)**
```text
Summarise the approved scope document (docs/roles/ba/scope/scope-document.md) for the <RA | UX>. RA: which REQs are in, out or changed. UX: the features and users that will need screens. Read only.
```

### H5 Proposal (step 5)
R: BA · A: CLIENT · C: PM · I: SA · Approve by: PM, then CLIENT · Skill: `proposal-generation` · Output: `docs/roles/ba/proposal/proposal.md` · Needs: approved Scope Document.

**R (BA writes it)**
```text
Use the proposal-generation skill. Read the approved scope document and HLD. Write the proposal: the solution in business terms, deliverables, phases, timeline, team, commercial assumptions, and what the client must provide. Leave every price or rate as <TO CONFIRM WITH PM>. List the questions for the PM.
```
**A (CLIENT owns it, BA runs it)**
```text
Check docs/roles/ba/proposal/proposal.md the way the client will read it: is every deliverable in the approved scope, is the timeline clear, and are the client's obligations and the commercial assumptions stated? List anything a client would question or misread. Change nothing.
```
**C (PM is consulted)**
```text
Review docs/roles/ba/proposal/proposal.md as the consulted PM. Check the phases, timeline, team and effort against the approved scope and HLD. Flag any commitment the team cannot deliver, with its section and the reason. Comments only.
```
**I (SA is informed)**
```text
Summarise the approved proposal (docs/roles/ba/proposal/proposal.md) for the SA: the technical commitments made to the client, the deadlines, and anything that differs from the HLD. Read only.
```

### H6 Low Level Design (step 6, gate G3 LLD)
R: SA · A: PM · C: CLIENT · I: DEV, QA · Approve by: PM, then CLIENT · Skill: `lld-generation` · Output: `docs/roles/sa/architecture/lld.md` · Needs: approved Proposal.

**R (SA writes it)**
```text
Use the lld-generation skill. Read the approved HLD, scope document and proposal. Write the LLD: modules, data model, API operations (for openapi.yaml), sequence flows, error handling and configuration. Trace each module to its features and REQs. List the decisions the CLIENT must be consulted on, such as third-party services or how long data is kept.
```
**A (PM owns it)**
```text
Review docs/roles/sa/architecture/lld.md as the accountable PM. Check that it covers everything in the approved scope and proposal, adds nothing extra, and is detailed enough to split into one-PR tasks. Flag anything that changes effort or timeline. Give a verdict: ready, or changes needed with a list for the SA. Change nothing.
```
**C (CLIENT is consulted, BA runs it)**
```text
From docs/roles/sa/architecture/lld.md, list the decisions the client must confirm: third-party services, which data is kept and for how long, integrations with their systems, and access and roles. Put each one in plain language with its LLD section. Do not change the document.
```
**I (DEV and QA are informed)**
```text
Summarise the approved LLD (docs/roles/sa/architecture/lld.md) for <DEV | QA>. DEV: the modules, data model, API operations and the standards that apply. QA: the flows, error cases and integrations to test. Read only.
```

### H7 User Stories (step 7, gate G3)
R: BA · A: BA Lead (to be confirmed) · C: RA, QA · I: PM · Approve by: BA · Skill: `user-story-and-acceptance-criteria` · Output: `docs/roles/ba/scope/user-stories.md` · Needs: approved LLD.

**R (BA writes it)**
```text
Use the user-story-and-acceptance-criteria skill. Read the approved scope document and LLD. Write the user stories with Given/When/Then acceptance criteria. Trace each story to its REQ and feature. List the stories the RA and QA should check first.
```
**A (BA Lead owns it)**
```text
Review docs/roles/ba/scope/user-stories.md as the accountable BA Lead. Check that every in-scope feature has stories, every story traces to a REQ, and every acceptance criterion can be tested and has only one meaning. Give a verdict: ready for G3, or changes needed with a list. Change nothing.
```
**C (RA and QA are consulted)**
```text
Review docs/roles/ba/scope/user-stories.md as the consulted <RA | QA>. RA: REQs with no story, and stories that change what a REQ means. QA: acceptance criteria that cannot be tested, and missing negative and edge cases. List each comment with its story ID. Comments only.
```
**I (PM is informed)**
```text
Summarise the approved user stories (docs/roles/ba/scope/user-stories.md) for the PM: the stories by feature, the largest ones, and the dependencies between them, as input to sprint planning. Read only.
```

### H8a Test Cases (step 8a, gate G4)
R: QA · A: QA Lead (to be confirmed) · C: BA · I: PM, DEV · Approve by: QA + BA · Skill: `test-case-generation` + `role-qa-engineer` · Output: `docs/roles/qa/test-cases/test-cases.md` · Needs: approved User Stories.

**R (QA writes it)**
```text
Use the test-case-generation skill. Read the approved user stories and LLD. Write the test cases: for each acceptance criterion, the positive, negative and edge cases, with steps, data and the expected result. Trace each TC to its story and REQ. List the acceptance criteria the BA must clarify.
```
**A (QA Lead owns it)**
```text
Review docs/roles/qa/test-cases/test-cases.md as the accountable QA Lead. Check that every acceptance criterion is covered, each TC has a clear expected result, and the priorities are right. Report the coverage gaps. Give a verdict: ready, or changes needed with a list. Change nothing.
```
**C (BA is consulted)**
```text
Review docs/roles/qa/test-cases/test-cases.md as the consulted BA. Check that each TC tests the business behaviour its story intends, and list the TCs whose expected result differs from the acceptance criteria. Give the TC and story IDs. Comments only.
```
**I (PM and DEV are informed)**
```text
Summarise the approved test cases (docs/roles/qa/test-cases/test-cases.md) for the <PM | DEV>. PM: the number of TCs by story and the test effort. DEV: the cases and edge cases the code must handle. Read only.
```

### H8b UI Design (step 8b, gate G3 UI)
R: UX · A: BA · C: CLIENT · I: DEV, QA · Approve by: BA, then CLIENT · Skill: `role-ui-ux-master` · Output: `docs/roles/ux/ui-ux/design-specification.md` · Needs: approved User Stories.

**R (UX writes it)**
```text
Use the role-ui-ux-master skill. Read the approved user stories and scope document. Write the design specification: the screens (SCR-###) with their stories, flows, components, states (empty, loading, error) and accessibility notes. List the design choices the CLIENT must confirm, such as branding, key flows and content.
```
**A (BA owns it)**
```text
Review docs/roles/ux/ui-ux/design-specification.md as the accountable BA. Check that every story has its screens, every flow matches the acceptance criteria, and nothing on a screen is out of scope. Give a verdict: ready for G3 (UI), or changes needed with a list for UX. Change nothing.
```
**C (CLIENT is consulted, BA runs it)**
```text
From docs/roles/ux/ui-ux/design-specification.md, prepare the client design review: the key screens and flows in order, and the questions on branding, content and the main user journeys. Plain language, for one meeting. Do not change the document.
```
**I (DEV and QA are informed)**
```text
Summarise the approved design specification (docs/roles/ux/ui-ux/design-specification.md) for <DEV | QA>. DEV: the screens, the components to reuse or build, and their states. QA: the flows and UI states to test. Read only.
```

### H9a Test Case Update & Freeze (step 9a, gate G4)
R: QA · A: QA Lead (to be confirmed) · C: BA, UX · I: PM, DEV · Approve by: blank in the table (the portal uses QA + BA) · Skill: `ui-test-case-preparation` · Output: `docs/roles/qa/test-cases/test-cases-frozen.md` · Needs: approved Test Cases and UI Design.

**R (QA writes it)**
```text
Use the ui-test-case-preparation skill. Read the approved test cases and design specification. Update the test cases for the real screens (SCR-###), flows and UI states, add the missing UI cases, and freeze the set as the baseline. List what changed from the approved test cases, and the points the BA and UX must confirm.
```
**A (QA Lead owns it)**
```text
Review docs/roles/qa/test-cases/test-cases-frozen.md as the accountable QA Lead. Check that every screen and state in the design specification is covered, every change from the approved test cases has a reason, and the set is complete enough to freeze. Give a verdict: freeze it, or changes needed with a list. Change nothing.
```
**C (BA and UX are consulted)**
```text
Review docs/roles/qa/test-cases/test-cases-frozen.md as the consulted <BA | UX>. BA: TCs that no longer match the stories. UX: TCs that do not match the screens, flows or states in the design specification. List each comment with its TC ID and its SCR or story ID. Comments only.
```
**I (PM and DEV are informed)**
```text
Summarise the frozen test case baseline (docs/roles/qa/test-cases/test-cases-frozen.md) for the <PM | DEV>: what changed since the approved test cases, and what the baseline means for done. Read only.
```

### H9b Sprint Plan & Milestones (step 9b, gate G4)
R: PM · A: PM · C: SA, QA, BA · I: DEV, OPS · Approve by: SA + QA + BA · Skill: `sprint-plan-and-milestones` + `role-project-manager` · Output: `docs/roles/pm/sprint/sprint-plan.md` (its JSON block is published as workspace tasks) · Needs: approved Test Cases and UI Design.

**R (PM writes it)**
```text
Use the sprint-plan-and-milestones skill. Read the approved scope, proposal, LLD, user stories, test cases and design specification. Write the sprint plan: milestones with dates, sprints, and tasks small enough for one PR each, split by web, API, mobile, QA and infra. Give each task acceptance criteria, an estimate, an owner role and its dependencies. List the points the SA, QA and BA must check.
```
**A (PM owns it)**
```text
Review docs/roles/pm/sprint/sprint-plan.md as the accountable PM. Check the milestones against the proposal's timeline, that every story has tasks, that no task is larger than one PR, and that the dependencies leave no sprint blocked. Give a verdict: ready for review, or changes needed with a list. Change nothing.
```
**C (SA, QA and BA are consulted)**
```text
Review docs/roles/pm/sprint/sprint-plan.md as the consulted <SA | QA | BA>. SA: tasks that do not match the LLD, or are in the wrong technical order. QA: test effort or test tasks that are missing. BA: stories without tasks, and milestones that break a client commitment. List each comment with its task ID. Comments only.
```
**I (DEV and OPS are informed)**
```text
Summarise the approved sprint plan (docs/roles/pm/sprint/sprint-plan.md) for <DEV | OPS>. DEV: the first sprint's tasks and their dependencies. OPS: the environments, pipelines and infra tasks needed, and by when. Read only.
```

### H10 Team Creation (step 10, gate G4)
R: PM · A: PM · C: SA, BA · I: all team members · Approve by: blank in the table (the portal uses BA) · Skill: `team-creation` · Output: `docs/roles/pm/team-allocation.md` · Needs: approved Sprint Plan.

**R (PM writes it)**
```text
Use the team-creation skill. Read the approved sprint plan. Write the team allocation: each role with its person, allocation and dates, and the leads (SA Lead, BA Lead, QA Lead). Check that every task's owner role is staffed for its sprint. List the points the SA and BA must check.
```
**A (PM owns it)**
```text
Review docs/roles/pm/team-allocation.md as the accountable PM. Check that no person is allocated over 100% in any sprint, every lead is named, and the start dates fit the first milestone. Give a verdict: ready for review, or changes needed with a list. Change nothing.
```
**C (SA and BA are consulted)**
```text
Review docs/roles/pm/team-allocation.md as the consulted <SA | BA>. Check that the skills and allocation fit the work in the sprint plan, and flag roles that are short of people or missing. Comments only.
```
**I (all team members are informed)**
```text
Write a short welcome note from the approved team allocation (docs/roles/pm/team-allocation.md) and sprint plan: who is on the team and in which role, the leads, the first milestone, and where the approved documents are. One screen. Read only.
```
