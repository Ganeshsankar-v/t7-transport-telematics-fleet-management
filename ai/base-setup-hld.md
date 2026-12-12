# High Level Design (HLD) — TZ AI Pod Base Setup

| Field | Value |
|---|---|
| Project | TZ AI Pod — Base Setup (the template every client project is cloned from) |
| Version | v0.2 |
| Status | Draft |
| Author (role) | Base-setup maintainer |
| Reviewers (roles) | SA (technical standards), BA (process and governance) |
| Approval ref | — (base-setup documentation; outside client-project approvals) |
| Change reason | v0.2 — aligned with the current repo: skill 4 split into `hld-generation` (4a) and `lld-generation` (4b); source deck and placeholder files shown; repo now under git |
| Source | *POD Base Setup — Implementation Plan v2* (deck dated 3 Dec 2026) and the files in this repository |

> This document describes the **base setup itself**. It is not a client-project HLD. A client project writes its own HLD at `docs/roles/sa/architecture/hld.md` with the `hld-generation` skill (and its LLD with `lld-generation`), after scope approval.
> Structure follows `docs/templates/sa/03-hld.md`.

---

## 0. Project structure at a glance (start here)

### 0.1 The idea in plain words
- The **client** talks only to the **Business Analyst (BA)**.
- Each team member opens **Claude Code** in this folder and types their **role command** (for example `/role-developer`). From then on, that session behaves like a senior person in that role.
- **Rules** (in `.claude/rules/`) apply to everyone, all the time. They decide what a role may do and what it must politely refuse.
- **Skills** (in `.claude/skills/`) are step-by-step playbooks: 10 set who you are (role skills), and 17 say how to do a job (work skills — the deck's 16, with skill 4 split into 4a HLD and 4b LLD).
- **Records** (in `docs/governance/` and `docs/sprint/`) say what has been agreed, approved and assigned. If it's not written there, it hasn't been agreed.
- **Templates** (in `docs/templates/`) make every document look the same on every project.

### 0.2 Folder and file map

✅ = ready to use · ⏳ = empty placeholder, built in a later workstream (it holds only a `.gitkeep` file, so git keeps the folder)

```
POD Base/
├── CLAUDE.md ✅                     Read first by every session: project facts, role list, how a session starts
├── README.md ✅                     Quick start for the team
├── .gitignore ✅                    Keeps secrets (.env, keys) and build output out of git
├── POD Base Setup - Implementation Plan v2.pptx   The source deck this setup is built from
│
├── .claude/                        ── The AI layer (Claude Code loads this automatically) ──
│   ├── settings.json ✅             Hard safety blocks: no reading .env/keys, no pushing to main/dev, asks before risky commands
│   ├── rules/                      Rules for EVERY role, always on
│   │   ├── 00-operating-model.md ✅      One role per session; client → BA only; behave like a senior engineer
│   │   ├── 01-scope-and-authority.md ✅  The 5 checks before any work; how to say "NOT ACCEPTED"
│   │   ├── 02-delivery-lifecycle.md ✅   Delivery lifecycle, Web Sign-off, CRs & approvals
│   │   ├── 03-traceability-and-records.md ✅  ID formats (REQ, TASK, TC…); who may edit which record
│   │   ├── 04-communication-and-handoffs.md ✅ Queries, handoffs, review severity, escalation
│   │   ├── 05-engineering-guardrails.md ✅ Branches, PRs, secrets, tests, honest reporting
│   │   ├── 06-working-style.md ✅        Don't assume; minimum work; plan first; verify before done
│   │   ├── 10-path-apps-web.md ✅        Extra rules when working in apps/web
│   │   ├── 11-path-apps-api.md ✅        Extra rules when working in apps/api
│   │   ├── 12-path-apps-mobile.md ✅     Extra rules when working in apps/mobile
│   │   ├── 13-path-docs-governance.md ✅ Extra rules when editing the governance records
│   │   └── 14-path-approved-docs.md ✅   Approved documents are never edited in place
│   └── skills/                     Playbooks (each folder has one SKILL.md)
│       ├── role-business-analyst/ ✅      /role-business-analyst
│       ├── role-requirement-analyzer/ ✅  /role-requirement-analyzer
│       ├── role-solution-architect/ ✅    /role-solution-architect
│       ├── role-ui-ux-designer/ ✅        /role-ui-ux-designer
│       ├── role-project-manager/ ✅       /role-project-manager
│       ├── role-qa-engineer/ ✅           /role-qa-engineer
│       ├── role-developer/ ✅             /role-developer
│       ├── role-code-reviewer/ ✅         /role-code-reviewer
│       ├── role-security-engineer/ ✅     /role-security-engineer
│       ├── role-devops-engineer/ ✅       /role-devops-engineer
│       ├── project-initialization/ ✅     Work skill 1  · PM  · Web Sign-off
│       ├── requirement-analysis/ ✅       Work skill 2  · RA  · Requirements
│       ├── scope-document-generation/ ✅  Work skill 3  · BA  · Scope
│       ├── hld-generation/ ✅             Work skill 4a · SA  · HLD (SEC + OPS sign-off)
│       ├── lld-generation/ ✅             Work skill 4b · SA  · LLD (after HLD sign-off)
│       ├── application-flow-generation/ ✅ Work skill 5 · SA+BA · Flows
│       ├── figma-design-review/ ✅        Work skill 6  · UX  · UI design review
│       ├── sprint-task-generation/ ✅     Work skill 7  · PM  · Sprint plan
│       ├── test-case-generation/ ✅       Work skill 8  · QA  · Test cases
│       ├── test-case-review/ ✅           Work skill 9  · QA  · Test case review
│       ├── react-coding-standards/ ✅     Work skill 10 · DEV web · loads itself in apps/web
│       ├── nestjs-coding-standards/ ✅    Work skill 11 · DEV API · loads itself in apps/api
│       ├── kmp-coding-standards/ ✅       Work skill 12 · DEV mobile · loads itself in apps/mobile
│       ├── test-case-execution/ ✅        Work skill 13 · QA  · Verification
│       ├── pr-review/ ✅                  Work skill 14 · REV · PR review
│       ├── security-review/ ✅            Work skill 15 · SEC · Security verdict
│       └── deployment-validation/ ✅      Work skill 16 · OPS · Release validation
│
├── docs/                           ── Everything the project agrees and produces ──
│   ├── governance/                 The project's official record (read at every session start)
│   │   ├── PROJECT_STATE.md ✅      Which gate we are at; which documents are approved (BA only)
│   │   ├── APPROVALS_LOG.md ✅      Every sign-off, with evidence; append-only
│   │   ├── QUERIES.md ✅            Questions, refusals and requests passed between people (Q-###)
│   │   ├── CHANGE_REQUESTS.md ✅    Scope changes after baseline (CR-###), BA only
│   │   ├── change-requests/ ⏳      One file per change request
│   │   ├── DECISIONS_LOG.md ✅      Business decisions + the 5 open base-setup decisions
│   │   ├── RAID_LOG.md ✅           Risks, assumptions, issues, dependencies (PM)
│   │   ├── TEAM.md ✅               Who holds which role; who may approve PRs
│   │   └── status-reports/ ⏳       Weekly client status reports (BA)
│   ├── requirements/source/README.md ✅  Where the BA stores raw client files (SRC-###)
│   ├── scope/ ⏳                    Scope document (BA)
│   ├── architecture/ ⏳             HLD, LLD, database design, openapi.yaml, application flow (SA)
│   │   └── adr/ ⏳                  Architecture decision records
│   ├── ui-ux/ ⏳                    Design specification (UX)
│   │   └── reviews/ ⏳              Figma review reports
│   ├── sprint/TASK_BOARD.md ✅      All tasks: Proposed → Assigned → … → Verified
│   ├── test-cases/ ⏳               Test cases (QA)
│   │   └── execution/ ⏳            Test run reports with evidence
│   ├── security/ ⏳                 VAPT reports (SEC)
│   ├── deployment/ ⏳               Release documents (OPS)
│   └── templates/ ✅                The 12 standard templates + 4 supporting ones
│       ├── 01-client-requirement-document.md … 12-deployment-and-release.md
│       └── supporting/  change-request · status-report · figma-review-report · test-execution-report
│
├── ai/                             ── Explanations for humans ──
│   ├── README.md ✅                 Why skills/rules live in .claude/ and not ai/
│   ├── base-setup-hld.md ✅         This document
│   ├── workflows/delivery-lifecycle.md ✅  The lifecycle as a picture + a worked "refusal" example
│   └── prompts/ ⏳                  Optional reusable prompts
│
├── .github/                        ── GitHub ──
│   ├── PULL_REQUEST_TEMPLATE/pull_request_template.md ✅  PR checklist with test evidence
│   ├── ISSUE_TEMPLATE/ ✅           Task and defect forms; blank issues off
│   └── workflows/ ⏳                CI pipelines (workstreams 7–10)
│
├── mcp/README.md ✅                 List of approved external connectors (Figma, Playwright, DB…) — none set up yet
├── apps/ ⏳                         web/ (React) · api/ (NestJS) · mobile/ (Kotlin Multiplatform) — workstream 2
├── packages/ ⏳                     shared-types/ · api-client/ · shared-config/ — workstream 2
├── scripts/ ⏳                      document-parser/ · project-initializer/
└── infrastructure/ ⏳               docker/ · github-actions/ · deployment/ — workstream 10
```

### 0.3 What each person uses

| I am… | I type | I read first | I write to |
|---|---|---|---|
| Client | `/role-business-analyst` | — (the BA explains) | Nothing directly; the BA records it |
| Business Analyst | `/role-business-analyst` | PROJECT_STATE, QUERIES, TASK_BOARD | scope/, PROJECT_STATE, APPROVALS_LOG (own + client), CHANGE_REQUESTS, TASK_BOARD (approve and assign), status-reports/ |
| Requirement Analyzer | `/role-requirement-analyzer` | requirements/source/ | requirements/requirement-register.md, QUERIES |
| Solution Architect | `/role-solution-architect` | Approved scope | architecture/ — HLD first (4a); then, after SEC + OPS sign-off, LLD, database design and openapi.yaml (4b); application flow; adr/ |
| UI / UX Designer | `/role-ui-ux-designer` | Approved application flow | ui-ux/ |
| Project Manager | `/role-project-manager` | Approved design | sprint/ (plan + Proposed tasks), RAID_LOG, TEAM |
| QA Engineer | `/role-qa-engineer` | Scope AC, application flow | test-cases/, defects, TASK_BOARD (Verified / Reopened) |
| Developer | `/role-developer` | My assigned tasks, LLD, openapi.yaml, screens | apps/…, PRs, TASK_BOARD (own tasks) |
| Code Reviewer | `/role-code-reviewer` | PR + its task + standards skill | PR review comments, TASK_BOARD (Merged) |
| Security / VAPT | `/role-security-engineer` | HLD, scan reports | security/, HLD sign-off in APPROVALS_LOG |
| Release / DevOps | `/role-devops-engineer` | HLD, release contents, approvals | deployment/, infrastructure/, .github/workflows/, HLD sign-off in APPROVALS_LOG |

Everyone may add a question or routed request to `QUERIES.md`, and add **their own** sign-offs to `APPROVALS_LOG.md`.

### 0.4 Where do I find…?

| Question | Look in |
|---|---|
| What stage is the project at? | `docs/governance/PROJECT_STATE.md` |
| Was this approved? | `docs/governance/APPROVALS_LOG.md` |
| What should I work on? | `docs/sprint/TASK_BOARD.md` (your name, status Assigned) |
| Someone asked me something | `docs/governance/QUERIES.md` (To: your role) |
| The client wants something new | Only the BA handles it → `CHANGE_REQUESTS.md` |
| How do I write document X? | `docs/templates/` |
| Why was this designed this way? | `docs/roles/sa/architecture/adr/`, `docs/governance/DECISIONS_LOG.md` |
| What am I not allowed to do? | Your role skill ("You may not") and `.claude/rules/` |

---

## 1. Context

The base turns the implementation plan's "skills, not agents" decision into a repository. Ten human roles each work in their own Claude Code session. What a session may do is controlled by files versioned in the repo, not by a running service.

```mermaid
flowchart LR
  Client([Client]) <--> BA[BA session]
  subgraph Pod["Pod — one Claude Code session per person"]
    BA
    RA[RA] 
    SA[SA]
    UX[UX]
    PM[PM]
    QA[QA]
    DEV[DEV web/API/mobile]
    REV[REV]
    SEC[SEC]
    OPS[OPS]
  end
  Pod <--> Repo[(Project repo<br/>rules · skills · governance records · docs · code)]
  Repo <--> GH[GitHub<br/>branch protection · PRs · Actions]
  Pod -. approved MCP servers only .-> Ext[Figma · Playwright · DB · Postman · Sentry …]
```

| Actor / system | Interaction with the base |
|---|---|
| Client | Talks to the BA session. May clarify already-approved items with other roles; new asks are routed back to the BA. |
| Pod member (10 roles) | Opens Claude Code in the repo and loads their `/role-*` skill first. |
| Claude Code (2.1.x, verified on 2.1.197) | Loads `CLAUDE.md`, `.claude/rules/`, `.claude/settings.json` and `.claude/skills/` from the repo. |
| GitHub (paid organization) | Hosts the repo; enforces branch protection, required checks and human approval on the server side. |
| MCP servers | The only route out to external systems. Listed in `mcp/README.md`; none configured yet (workstream 3). |

## 2. Modules

| # | Module | Location | Responsibility | Loaded / used | Status |
|---|---|---|---|---|---|
| M1 | Project instructions | `CLAUDE.md` | Project facts (placeholders), role table, session-start routine, sources of truth | Every session | Built |
| M2 | Global rules | `.claude/rules/00`–`06` | 00 operating model · 01 scope and authority check · 02 lifecycle and gates · 03 traceability and records · 04 communication · 05 engineering guardrails · 06 working style | Every session; overrides conversation | Built |
| M3 | Path rules | `.claude/rules/10`–`14` | Extra rules when working in `apps/web`, `apps/api`, `apps/mobile`, governance records and project documents | When matching files are touched (see R-1) | Built |
| M4 | Role skills (10) | `.claude/skills/role-*` | Persona, ownership, authority, refusal triggers and handoffs for each role | Only when a person types `/role-…` (`disable-model-invocation: true`) | Built |
| M5 | Work skills (16; skill 4 split into 4a/4b = 17 folders) | `.claude/skills/<skill>` | The 16 playbooks from workstream 4. Each one checks the owner role and the gate before running, then gives the procedure, quality checklist and handoff. | By the owning role. The three standards skills auto-load through `paths:` | Built |
| M6 | Permission guardrails | `.claude/settings.json` | 26 deny rules (real `.env`/key files; pushes to `main`/`dev`; force-push to `main`/`dev`), 13 ask rules (push, force-push, hard reset, `rm -rf`, merge, release…) | Every session, enforced by Claude Code | Built |
| M7 | Governance records | `docs/governance/`, `docs/sprint/TASK_BOARD.md` | Project state, approvals log, CRs, queries, decisions, RAID log, team list, task board | Read at every session start; written per Rule 03 ownership | Built (empty) |
| M8 | Document templates | `docs/templates/` (12 + 4 supporting) | Workstream 5 templates, plus change request, status report, Figma review and test execution report | Used by the work skills | Built |
| M9 | Project document folders | `docs/roles/<role>/`: `ra/requirements`, `ba/scope`, `sa/architecture`, `ux/ui-ux`, `pm/sprint` (sprint plan), `qa/test-cases`, `sec/security`, `ops/deployment`; `docs/sprint` (task board) | Where each role's approved artefacts live | Per gate | Folders only |
| M10 | GitHub templates | `.github/PULL_REQUEST_TEMPLATE`, `.github/ISSUE_TEMPLATE` | PR checklist with evidence; task and defect issues | GitHub | Built |
| M11 | AI-layer docs | `ai/README.md`, `ai/workflows/delivery-lifecycle.md`, this file | Explains the `ai/` → `.claude/` mapping and the lifecycle | Humans | Built |
| M12 | MCP register | `mcp/README.md` | Approved servers, which skills use each, access rules | Humans; Rule 05 | Register only |
| M13 | App monorepo | `apps/web`, `apps/api`, `apps/mobile`, `packages/*` | React, NestJS, KMP apps and shared packages | — | Empty (workstream 2) |
| M14 | Scripts and infrastructure | `scripts/*`, `infrastructure/*`, `.github/workflows/` | Document parser, project initializer, Docker, pipelines, deployment | — | Empty (workstreams 2, 7–10) |

### Role → work skill ownership (M4 → M5)

| Role | Work skills |
|---|---|
| BA | scope-document-generation, application-flow-generation (co-owner) |
| RA | requirement-analysis |
| SA | hld-generation, lld-generation, application-flow-generation |
| UX | figma-design-review |
| PM | project-initialization, sprint-task-generation |
| QA | test-case-generation, test-case-review, test-case-execution |
| DEV | react-coding-standards, nestjs-coding-standards, kmp-coding-standards |
| REV | pr-review |
| SEC | security-review |
| OPS | deployment-validation (and the repo-protection steps of project-initialization) |

## 3. How a session is assembled

```mermaid
flowchart TD
  Start[Person opens Claude Code in the repo] --> L1[CLAUDE.md + rules 00–06 + settings.json load]
  L1 --> Q{Role skill loaded?}
  Q -- no --> Ask[Ask the person's role · no deliverables]
  Q -- yes --> L2[/role-x: persona, authority, refusals/]
  L2 --> Read[Read PROJECT_STATE · QUERIES · TASK_BOARD]
  Read --> Req[Request arrives]
  Req --> Chk{Rule 01: five checks<br/>who · role · gate · traceability · inputs}
  Chk -- fail --> Decl[NOT ACCEPTED + Q-### routed to owner/BA]
  Chk -- pass --> Plan[Rule 06: plan + success criteria, confirm]
  Plan --> Work[Owning work skill runs · path rules / standards auto-load on apps/**]
  Work --> Verify[Loop until checklist verified with evidence]
  Verify --> Hand[Handoff: In review + Q-### Review request]
```

Precedence when instructions conflict (Rule 00): rules → role skill → work skill → conversation.

## 4. Data flow — records through the lifecycle

```mermaid
flowchart LR
  SRC[requirements/source SRC-###] -->|RA| REG[requirement-register REQ]
  REG -->|BA| SCOPE[scope-document AC]
  SCOPE -->|SA 4a| HLD[hld + ADRs]
  HLD -->|SEC + OPS sign-off · SA 4b| LLD[lld · db · openapi]
  SCOPE -->|SA+BA| FLOW[application-flow FLOW]
  FLOW -->|UX| UI[design-spec SCR + Figma review]
  LLD & FLOW -->|PM| BOARD[TASK_BOARD TASK]
  FLOW -->|QA| TC[test-cases TC]
  BOARD -->|DEV| PR[PR → dev]
  PR -->|REV| PR
  PR -->|QA| EXEC[execution report DEF]
  PR -->|SEC| VAPT[vapt-report SEC]
  EXEC & VAPT -->|OPS| REL[release REL-x.y.z]
```

Cross-cutting records, written according to the Rule 03 ownership table:

| Record | Written by |
|---|---|
| `PROJECT_STATE.md` | BA only. Holds the current gate and the approved baselines. |
| `APPROVALS_LOG.md` | Append-only. Each role writes only its own sign-off; the BA adds client approvals with evidence. |
| `QUERIES.md` | Every routed request, refusal and handoff. |
| `CHANGE_REQUESTS.md` | BA. The only route for scope changes after baseline freeze. |

Lifecycle milestones and their sign-offs are defined in Rule 02.

## 5. Approach to non-functional requirements

| Need (from the deck and your brief) | Approach |
|---|---|
| Roles behave like accountable senior people | Persona and authority in each role skill. Conduct in Rule 00. Working style in Rule 06. One role per session; no switching mid-session. |
| Out-of-scope requests are refused | Rule 01 five checks plus request types A–E. A fixed refusal format. Every refusal logged as `Q-###`. Tested live: the UI/UX role declined an unscoped "referral screen" from the client. |
| Client goes only through the BA | Rule 00. Other roles log new asks as `CR candidate` to the BA and do not promise or estimate. |
| Same output every time | Templates (M8), quality checklists in every work skill, and the ID and trace chain (Rule 03). |
| Reviewable, diffable, versioned | Everything is plain Markdown or JSON in git. Changes go through a PR (SA approves standards, BA approves process). |
| Nothing to run or monitor | No agents, no orchestrator, no runtime. Claude Code reads files only. |
| Honest verification | Rule 05 "Honesty in verification" and Rule 06 "loop until verified". QA, SEC and OPS skills require evidence for every check. |
| Works for big projects | Design-to-release stages run per increment (Rule 02). Permanent IDs. CR-based baseline versions. |

## 6. Security architecture

Defence in layers, from the strongest to the weakest:

| Layer | Mechanism | Enforced by |
|---|---|---|
| 1. Server | Branch protection on `main`, `dev` and `release/*`: PR required, authorized approval, required checks, no force-push or deletion; secret scanning; Dependabot alerts | GitHub (set during `project-initialization`) |
| 2. Client permissions | `settings.json`: deny real `.env`/key/keystore files and `secrets/**`; deny pushes and force-pushes to `main`/`dev`; ask for other pushes, force-push, hard reset, `rm -rf`, merge, release | Claude Code |
| 3. Instructions | Rules 05 and 06: no secrets, synthetic data only, approved MCP servers only, destructive actions need confirmation; SEC severity policy blocks releases with open Critical or High findings | The model following rules |
| 4. Repo hygiene | `.gitignore` excludes `.env*` (except `.env.example`), keys and build outputs | git |

Layer 3 is guidance, not enforcement. Anything that must never happen is also backed by layer 1 or 2.

## 7. Deployment topology — how the base is distributed and used

```mermaid
flowchart LR
  Base[(Base repo<br/>TZ AI Pod org)] -->|clone / template| Proj[(Client project repo)]
  Proj -->|PM: project-initialization| Init[Placeholders filled · TEAM · protection · dev branch]
  Init --> Sessions[Each member: claude in repo → /role-x]
  Base -.->|fixes via PR, pulled into projects| Proj
```

- **Repository:** the base is a git repository (initial commit made). Empty placeholder folders hold a `.gitkeep` file so they survive cloning.
- **Discovery:** Claude Code finds skills only in `.claude/skills/`, and rules in `.claude/rules/`. The deck's `ai/skills` and `ai/rules` are therefore mapped there (ADR-B2).
- **Environments:** the dedicated pod server, staging and production are defined per project in its own HLD. The base provides only `infrastructure/` placeholders (workstream 10).
- **Prerequisites per person:** a Claude Code seat in the pod workspace, GitHub org membership, and Figma access for UX.

## 8. Architecture decisions

| ID | Decision | Options considered | Rationale |
|---|---|---|---|
| ADR-B1 | Roles are people with skills, not agents | Agent per role + orchestrator / skills | The deck's decision. No runtime to operate; reviewable text. |
| ADR-B2 | Skills and rules live in `.claude/`, not `ai/` | `ai/skills` + sync script / symlinks / `.claude/` | The only locations Claude Code discovers. One copy avoids drift. `ai/README.md` documents the mapping. |
| ADR-B3 | 10 role skills + 16 work skills (27 skill folders, with skill 4 split into 4a HLD / 4b LLD) | 16 work skills only / role skills only | The deck's 16 cover the work. Role skills add the persona, authority and refusal behaviour your brief requires. |
| ADR-B4 | Role skills cannot be invoked by the model | Model-invocable | Prevents a session drifting into another role. Only a person can set the role. |
| ADR-B5 | PM proposes tasks; BA approves and assigns | PM assigns / BA plans | Matches the deck (PM owns sprint and task generation) and your brief (BA approves the start and assigns). |
| ADR-B6 | State lives in Markdown records in `docs/governance/` | Tracker only / database | Works with no extra tooling and is versioned with the code. An external tracker mirrors it (open decision 3). |
| ADR-B7 | Real `.env`/key files hard-blocked | Ask each time | Your choice. Secrets belong in the CI and hosting secret store. |
| ADR-B8 | Force-push asks on feature branches; blocked to `main`/`dev` | Block entirely | Your choice. Allows rebasing your own branch; GitHub protection covers `release/*`. |
| ADR-B9 | Standards skills auto-load by path; reviewers read them directly | Path only | A path-scoped skill loads only when local files are touched, so a diff read from GitHub would miss it. |
| ADR-B10 | HLD and LLD are separate skills (4a / 4b); the LLD starts only after SEC + OPS sign off the HLD | One combined skill / LLD in parallel | Avoids detailed design on an architecture that may still change. Keeps the deck's numbering (4a / 4b). |

## 9. Risks and open questions

| ID | Item | Impact | Mitigation / owner |
|---|---|---|---|
| R-1 | `paths:` on rule files was not confirmed in the Claude Code binary (it was confirmed for skills) | If unsupported, rules 10–14 load in every session instead of only on matching paths | Harmless (short files). Verify when workstream 2 adds app code. |
| R-2 | Force-push to `release/*` is not blocked by `settings.json` | A session could ask to force-push a release branch | GitHub branch protection blocks it on the server. Verify during repo setup. |
| R-3 | Rule-based refusals depend on the model following instructions | A determined user could talk a session past a rule | Layers 1–2 enforce the critical cases. Gates need sign-offs recorded by named people. |
| R-4 | MCP servers are not configured | Skills that need Figma, Playwright or a database cannot run their MCP steps | Workstream 3. Status tracked in `mcp/README.md`. |
| R-5 | Behaviour tied to Claude Code 2.1.x frontmatter (`paths`, `disable-model-invocation`) | A future change could alter loading | Re-run the refusal test after Claude Code upgrades. |
| R-6 | Five base decisions are open (IDE, which IDE, tracker, document location, Docker) | Affects `project-initialization` and MCP scope | The deck recommends deciding the tracker first. Recorded in `DECISIONS_LOG.md`. |
| R-7 | App scaffolds, CI/CD and infrastructure are not built | Workstreams 2 and 7–11 are still required before the deck's validation gate | Follows the deck's phase plan. |
