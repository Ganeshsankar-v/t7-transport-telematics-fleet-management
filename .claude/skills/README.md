# Skills — role ownership index (Development to Deployment)

Every skill stays in its own top-level folder, `.claude/skills/<skill>/SKILL.md`. Claude Code (tested on 2.1.337) does not discover skills nested one folder deeper, so the role grouping is recorded here instead of in the folder layout. Do not move skills into role subfolders; see Q-025 in `docs/governance/QUERIES.md`.

> Management Base planning skills (`requirement-analysis`, `scope-document-generation`, `hld-generation`, `lld-generation`, `application-flow-generation`, `figma-design-review`, `impeccable`, `role-requirement-analyzer`, `role-ui-ux-designer`, `test-case-generation`, `test-case-review`, `sprint-task-generation`) live in [`BA-TO-DESIGN/.claude/skills/`](../../BA-TO-DESIGN/.claude/skills/README.md).

Owners and lifecycle stages are taken from each skill's own header. If this index and a skill disagree, the skill wins; fix this index.

## Skills by role

| Role | Skill | Kind | Command | Path | Stage / Timing |
|---|---|---|---|---|---|
| BA | role-business-analyst | Role | `/role-business-analyst` | [role-business-analyst/](role-business-analyst/SKILL.md) | All (session role) |
| SA | role-solution-architect | Role | `/role-solution-architect` | [role-solution-architect/](role-solution-architect/SKILL.md) | All (session role) |
| PM | role-project-manager | Role | `/role-project-manager` | [role-project-manager/](role-project-manager/SKILL.md) | All (session role) |
| PM | project-initialization | Work (see shared) | `/project-initialization` | [project-initialization/](project-initialization/SKILL.md) | Web Sign-off handover |
| QA | role-qa-engineer | Role | `/role-qa-engineer` | [role-qa-engineer/](role-qa-engineer/SKILL.md) | All (session role) |
| QA | test-plan-generation | Work (standalone compatible) | `/test-plan-generation` | [test-plan-generation/](test-plan-generation/SKILL.md) | Planning |
| QA | test-data-management | Work (proposed) | `/test-data-management` | [test-data-management/](test-data-management/SKILL.md) | Supports Planning and Build/Verification readiness (proposed, adds no readiness criterion) |
| QA | test-automation | Work (proposed) | `/test-automation` | [test-automation/](test-automation/SKILL.md) | Build (proposed, task-bound) |
| QA | test-case-execution | Work | `/test-case-execution` | [test-case-execution/](test-case-execution/SKILL.md) | Verification |
| QA | bug-reporting-tracking | Work | `/bug-reporting-tracking` | [bug-reporting-tracking/](bug-reporting-tracking/SKILL.md) | Verification (and retests until release) |
| QA | quality-gate | Work (proposed) | `/quality-gate` | [quality-gate/](quality-gate/SKILL.md) | Release readiness assessment |
| QA | qa-reporting | Work | `/qa-reporting` | [qa-reporting/](qa-reporting/SKILL.md) | Any stage where its sources exist |
| DEV | role-developer | Role | `/role-developer` | [role-developer/](role-developer/SKILL.md) | All (session role) |
| DEV (web) | react-coding-standards | Standards | `/react-coding-standards` | [react-coding-standards/](react-coding-standards/SKILL.md) | Build |
| DEV (API) | nestjs-coding-standards | Standards | `/nestjs-coding-standards` | [nestjs-coding-standards/](nestjs-coding-standards/SKILL.md) | Build |
| DEV (mobile) | kmp-coding-standards | Standards | `/kmp-coding-standards` | [kmp-coding-standards/](kmp-coding-standards/SKILL.md) | Build |
| REV | role-code-reviewer | Role | `/role-code-reviewer` | [role-code-reviewer/](role-code-reviewer/SKILL.md) | All (session role) |
| REV | pr-review | Work | `/pr-review` | [pr-review/](pr-review/SKILL.md) | Build / PR review (per task) |
| SEC | role-security-engineer | Role | `/role-security-engineer` | [role-security-engineer/](role-security-engineer/SKILL.md) | All (session role) |
| SEC | security-review | Work | `/security-review` | [security-review/](security-review/SKILL.md) | Verification & security review |
| OPS | role-devops-engineer | Role | `/role-devops-engineer` | [role-devops-engineer/](role-devops-engineer/SKILL.md) | All (session role) |
| OPS | pipeline-setup | Work | `/pipeline-setup` | [pipeline-setup/](pipeline-setup/SKILL.md) | Post Web Sign-off, and any pipeline change |
| OPS | deployment-validation | Work | `/deployment-validation` | [deployment-validation/](deployment-validation/SKILL.md) | Release & deployment |

## Shared skills

| Skill | Owners (from the skill header) | Command | Path | Stage / Timing |
|---|---|---|---|---|
| project-initialization | PM owns; BA validates Web Sign-off; OPS does the repo, branch protection and secrets steps | `/project-initialization` | [project-initialization/](project-initialization/SKILL.md) | Web Sign-off handover |
| react-, nestjs-, kmp-coding-standards | DEV applies; REV enforces; changes need SA approval | see above | see above | Build |
| bulk-workpackage-import | BA (epics/features), DEV and QA (their own tasks) | `/bulk-workpackage-import` | [bulk-workpackage-import/](bulk-workpackage-import/SKILL.md) | Any stage, for approved items only |
| workspace-task | BA, DEV and QA | `/workspace-task` | [workspace-task/](workspace-task/SKILL.md) | Any stage, for approved items only |
| failure-recovery | DEV (Stage 2), QA (Stage 3), OPS (Stage 4) | `/failure-recovery` | [failure-recovery/](failure-recovery/SKILL.md) | Build / QA / Release (per ADR-003) |

## Scripts and templates the skills rely on

| Used by | What | Path |
|---|---|---|
| pipeline-setup, deployment-validation, role-devops-engineer, test-case-execution | Build notes (dev, uat) and release notes (production), generated by the deploy workflows; release tag `vX.Y.Z` after production | [scripts/release-notes/](../../scripts/release-notes/README.md), `docs/templates/ops/supporting/build-notes.md`, `docs/templates/ops/supporting/release-notes.md` |

## Base maintenance (not a pod delivery role)

| Role | Skill | Command | Path | Stage / Timing |
|---|---|---|---|---|
| BADM | role-base-admin | `/role-base-admin` | [role-base-admin/](role-base-admin/SKILL.md) | None (POD-Base maintenance and base syncs) |
