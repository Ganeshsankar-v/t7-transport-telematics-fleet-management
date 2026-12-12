# Transport Telematics & Fleet Management

**Mohan** · project code `T7` · TZ AI Pod (Development to Deployment)

This repo was created by the POD onboarding app from POD-Base 0.1.0 after onboarding was approved. The documents below are the approved BA-to-Design handover: build from them, never edit them in place (a change goes to the BA as a change request).

## Project

| Field | Value |
|---|---|
| Client | Mohan |
| Project | Transport Telematics & Fleet Management |
| Code (ID prefix) | T7 |
| Integration branch | `develop` |
| Delivery mode | team |
| Task tracker | TZ Workspace (OpenProject) (t7) |
| Database | PostgreSQL (POD-Base default) |
| Environments | dev, staging, production (POD-Base default) |
| Hosting | AWS (POD-Base default) |

## Onboarding so far

| Gate | Status | On |
|---|---|---|
| G0 Project initialized | Approved | 2026-12-12 |
| G1 Requirements baselined | Not started |  |
| G2 Scope approved | Not started |  |
| G3 Design approved | Not started |  |
| G4 Plan approved — build authorized | Not started |  |
| G6 Verified | Not started |  |
| G7 Released | Not started |  |

## Approved documents

| Document | Version | Approved on | Path |
|---|---|---|---|
| Requirements | v4 | 2026-12-12 | [docs/roles/ra/requirements/requirement-register.md](docs/roles/ra/requirements/requirement-register.md) |
| Understanding Document | v3 | 2026-12-12 | [docs/roles/ba/understanding/understanding-document.md](docs/roles/ba/understanding/understanding-document.md) |
| High Level Design | v2 | 2026-12-12 | [docs/roles/sa/architecture/hld.md](docs/roles/sa/architecture/hld.md) |
| Scope Document | v2 | 2026-12-12 | [docs/roles/ba/scope/scope-document.md](docs/roles/ba/scope/scope-document.md) |
| Proposal | v1 | 2026-12-12 | [docs/roles/ba/proposal/proposal.md](docs/roles/ba/proposal/proposal.md) |
| Low Level Design | v2 | 2026-12-12 | [docs/roles/sa/architecture/lld.md](docs/roles/sa/architecture/lld.md) |
| User Stories | v1 | 2026-12-12 | [docs/roles/ba/scope/user-stories.md](docs/roles/ba/scope/user-stories.md) |
| Test Cases | v1 | 2026-12-12 | [docs/roles/qa/test-cases/test-cases.md](docs/roles/qa/test-cases/test-cases.md) |
| UI Design | v1 | 2026-12-12 | [docs/roles/ux/ui-ux/design-specification.md](docs/roles/ux/ui-ux/design-specification.md) |
| Test Case Update & Freeze | v2 | 2026-12-12 | [docs/roles/qa/test-cases/test-cases-frozen.md](docs/roles/qa/test-cases/test-cases-frozen.md) |
| Sprint Plan & Milestones | v2 | 2026-12-12 | [docs/roles/pm/sprint/sprint-plan.md](docs/roles/pm/sprint/sprint-plan.md) |
| Team Creation | v3 | 2026-12-12 | [docs/roles/pm/team-allocation.md](docs/roles/pm/team-allocation.md) |

## Team

| Role | Name |
|---|---|
| Project Manager | GaneshSankar V |
| QA Engineer | Ganesan RT |
| Developer — API | Ashraf Akram N |
| Developer — mobile | Agilan S |

Full role matrix: [docs/governance/TEAM.md](docs/governance/TEAM.md).

## Getting started

1. Clone the repo and check out `develop`.
2. Open it in Claude Code and load your role skill first (for example `/role-developer`).
3. Read [docs/governance/PROJECT_STATE.md](docs/governance/PROJECT_STATE.md) and your items in [docs/governance/QUERIES.md](docs/governance/QUERIES.md) and the TZ Workspace.
4. Work on a `feature/TASK-###-…` branch cut from `develop`; open a PR into it.

OPS first: branch protection on `main`, `develop` and `release/*` (Q-001). No build starts before the OPS repo setup sign-off.

## Skills in this repo

The Development-to-Deployment skills (the BA-to-Design skills stay in the onboarding app):

`bug-reporting-tracking`, `bulk-workpackage-import`, `deployment-validation`, `failure-recovery`, `kmp-coding-standards`, `nestjs-coding-standards`, `pipeline-setup`, `pr-review`, `project-initialization`, `qa-reporting`, `quality-gate`, `react-coding-standards`, `role-base-admin`, `role-code-reviewer`, `role-developer`, `role-devops-engineer`, `role-qa-engineer`, `role-security-engineer`, `security-review`, `test-automation`, `test-case-execution`, `test-data-management`, `test-plan-generation`, `workspace-task`

## Industry

Industries: Automobile.

No industry skills were picked.

Rules: [.claude/rules/](.claude/rules/) · Project instructions: [CLAUDE.md](CLAUDE.md)
