# Git branching strategy

| Field | Value |
|---|---|
| Document | Git branching strategy |
| Version | v0.1 (Draft) |
| Status | In review |
| Author role | OPS |
| Reviewers | BA, SA, REV |
| Source | "Pod Foundation: Git Branching Strategy" v0.1 (2026-12-05), adapted to this repo's conventions — see [Differences from the source](#differences-from-the-source) |
| Approval reference | Q-022 (pending) |

This is the branching model for every pod project. It maps three long-lived lines to the three environments and keeps every other branch short. The binding rules are in [Rule 05](../../../../.claude/rules/05-engineering-guardrails.md). This document explains them and gives the commands. If the two disagree, Rule 05 wins.

The three environments are **dev**, **uat** (the staging environment, Q-011) and **production**.

## The model in five rules
1. **`main` is production.** It changes only through a reviewed PR from a `release/*` or `hotfix/*` branch, and every merge gets a version tag.
2. **The integration branch (`develop`) is where work comes together.** All day-to-day work merges here by PR and deploys to dev automatically. The branch name comes from the `CLAUDE.md` Project table. Some projects call it `dev` (Q-008).
3. **`release/x.y.z` is what QA tests.** It is cut from `develop`, promoted to uat, and accepts bug fixes only.
4. **One task, one short branch, one PR.** Work branches live one to three days.
5. **Nobody commits directly to a long-lived branch,** and that includes Claude Code.

```mermaid
gitGraph
  commit id: "init"
  branch develop
  commit
  branch feature/TASK-012
  commit
  commit
  checkout develop
  merge feature/TASK-012
  branch release/1.2.0
  commit id: "fix DEF-031"
  checkout main
  merge release/1.2.0 tag: "v1.2.0"
  checkout develop
  merge main id: "back-merge"
```

## Branches
| Branch | Deploys to | Created from | Merges into | Lifetime |
|---|---|---|---|---|
| `main` | production (manual, after release approvals) | not branched for normal work | receives `release/*` and `hotfix/*` only | Permanent |
| `develop` | dev (automatic on merge) | `main`, once at initialization | receives work branches | Permanent |
| `release/x.y.z` | uat (promoted by OPS) | `develop` | `main`, then back to `develop` | Days to two weeks |
| `hotfix/CR-###-…` | uat, then production | `main` | `main`, then back to `develop` (and any open `release/*`) | Hours to a day |
| `feature/`, `fix/`, `chore/`, `refactor/`, `test/`, `docs/` | not deployed | `develop` (or `release/x.y.z` for a uat fix) | the branch it was cut from | One to three days |

How builds reach each environment (build once, promote by image digest, approvals, rollback) is described in the [CI/CD pipeline guide](ci-cd-pipeline-guide.md) and the [deploy and rollback runbook](runbook-deploy-and-rollback.md). They are not repeated here.

**Why this model**
- Each environment maps to one branch, so the branch name tells you what is running where.
- QA gets a stable target. New work keeps merging into `develop` without disturbing the candidate under test.
- It suits mobile releases, which need a frozen version while store review and staged rollout happen ([mobile release runbook](runbook-mobile-release.md)).

The cost is one extra long-lived branch and a back-merge after each release. A project with a single web app and no formal QA cycle could drop `develop` and release from `main`. That is a per-project decision for the SA, recorded as an ADR.

## Environments
| Environment | Source | Deployment | Approval | Used by |
|---|---|---|---|---|
| dev | `develop` | automatic on every merge | none | Developers |
| uat | `develop` or `release/x.y.z` | OPS promotes the digest that passed dev | QA or BA (GitHub environment reviewers) | QA, BA, client UAT |
| production | `main` or `release/x.y.z` at `vX.Y.Z` | OPS promotes the digest that passed uat, after release approvals are recorded | authorized approvers in `TEAM.md` | End users |

Each environment has its own API base URL and keys, supplied at build or deploy time. Nothing environment-specific is committed. Names live in the [workflows README](../../../../.github/workflows/README.md).

## Naming
Branch names follow `<type>/<ID>-<short-slug>`, in lower case except for the ID, with words joined by hyphens. The ID makes every branch traceable to the board (Rule 03).

| Prefix | Use for | ID | Example |
|---|---|---|---|
| `feature/` | New behaviour for a task | `TASK-###` | `feature/TASK-012-otp-login` |
| `fix/` | Defect found in dev, uat or during development | `DEF-###` | `fix/DEF-031-token-refresh` |
| `chore/` | Dependencies, config, tooling | `TASK-###` | `chore/TASK-040-upgrade-nest` |
| `refactor/` | Structure change, no behaviour change | `TASK-###` | `refactor/TASK-041-split-auth-module` |
| `test/` | Tests only | `TASK-###` | `test/TASK-042-booking-e2e` |
| `docs/` | Specs, ADRs, README | `TASK-###` | `docs/TASK-043-api-contract-v2` |
| `release/` | Release candidate | version | `release/1.2.0` |
| `hotfix/` | Urgent production fix (expedited CR, Rule 02) | `CR-###` | `hotfix/CR-007-payment-crash` |

In the base (foundation) repo itself, work items are workstreams (`WS#`), for example `feature/WS11-git-branching-strategy`.

**Base sync branches.** `chore/TASK-###-base-sync-vX.Y.Z` (for example `chore/TASK-045-base-sync-v0.2.0`) pulls a released POD-Base version into a project. It is created by `scripts/base-sync/base-sync.mjs sync` and opened as a PR only by a **base admin** (listed in `.pod/base-manifest.json`). Any other PR that changes base-owned files fails the `base-files-guard` check. See [scripts/base-sync/README.md](../../../../scripts/base-sync/README.md).

### Commit messages
Format: `<type>(<area>): <summary> [<ID>]`. Types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `ci`. Write the summary in the imperative, in under about 70 characters. PR titles start with the ID (`TASK-012: Add OTP login`).

```text
feat(auth): add OTP login [TASK-012]
fix(booking): handle expired token on refresh [DEF-031]
chore(deps): upgrade NestJS to current LTS [TASK-040]
```

### Versions and tags
Semantic versioning: `MAJOR.MINOR.PATCH`. Branch `release/1.2.0` produces tag `v1.2.0` and release `REL-1.2.0`. A hotfix on top produces `v1.2.1`. Tags are created only on `main`, only by OPS, and are never moved or deleted. Normally the `tag-release` job of the production deploy (`deploy-aws.yml`, or `release-mobile.yml` for the Play production track), which OPS runs behind the production environment reviewers, creates the annotated tag after a successful deploy, on the `main` commit that merged the release ([scripts/release-notes](../../../../scripts/release-notes/README.md)). If that job cannot tag (release not merged yet, ruleset bypass missing), OPS fixes the cause and re-runs the job, or tags by hand. Claude Code never creates tags.

## Daily flow
```bash
git switch develop && git pull
git switch -c feature/TASK-012-otp-login       # one task, one branch

# ... work with Claude Code, commit small and often ...
git add -p
git commit -m "feat(auth): add OTP login [TASK-012]"

git fetch origin && git merge origin/develop   # stay current, at least daily
git push -u origin feature/TASK-012-otp-login
gh pr create --base develop --fill             # open the PR; never merge it yourself
```

### Keeping a branch current
Merge `origin/develop` into your work branch at least once a day. **Use merge, not rebase**, on any branch that has been pushed. Rebasing rewrites history and needs a force push, which the guardrails ask about or block.

### Pull request rules
- **Small.** Aim for under about 400 changed lines. Split larger tasks at planning time (`sprint-task-generation`), not at review time.
- **Complete.** Tests included, checks green, [PR template](../../../../.github/PULL_REQUEST_TEMPLATE/pull_request_template.md) filled in: what changed, how it was tested, risk.
- **Reviewed by a person.** REV reviews (`pr-review`). An authorized approver who is not the author approves and merges. Claude Code may open a PR but never merges one.
- **Squash merge into `develop`.** One task becomes one commit, which keeps history readable and reverts simple.
- **Branch deleted on merge.** Turn on automatic deletion of head branches.

## Release flow
```bash
# 1. Cut the release candidate (OPS)
git switch develop && git pull
git switch -c release/1.2.0
#    bump version to 1.2.0, commit, push; OPS promotes the dev-passed digest to uat

# 2. QA finds a defect: fix it on the release line (DEV)
git switch -c fix/DEF-031-token-refresh release/1.2.0
#    PR into release/1.2.0 -> rebuild, dev, then promote to uat again

# 3. QA and SEC sign off, release approvals recorded: PR release/1.2.0 -> main, merge
#    production deploy (release_version REL-1.2.0) follows the runbook and waits for approval;
#    after it succeeds, its tag-release job creates v1.2.0 on the main merge commit.
#    Only if that job cannot tag (see its summary), OPS tags by hand:
git switch main && git pull
git tag -a v1.2.0 -m "Release 1.2.0"
git push origin v1.2.0

# 4. Bring the release fixes back
#    PR main -> develop, merge, delete release/1.2.0
```
- **Scope is frozen at the cut.** Anything not in `develop` when the branch is created waits for the next release.
- **Fixes go to the release branch first,** through a PR, never to `develop` first.
- **Merge commit into `main`,** not squash, so the release history and the back-merge stay clean.
- **Back-merge straight after tagging.** A skipped back-merge is the most common reason a fixed bug comes back in the next release.

## Hotfix flow
Only for a Severity 1 production incident, after the BA records an expedited CR (Rule 02).
```bash
git switch main && git pull
git switch -c hotfix/CR-007-payment-crash
#    failing test first, then the fix; push -> verify in uat
#    PR into main, review + approval, merge
git switch main && git pull
#    production deploy from hotfix/CR-007-… (release_version REL-1.2.1) tags v1.2.1 when it succeeds;
#    only if its tag-release job cannot tag:
git tag -a v1.2.1 -m "Hotfix 1.2.1" && git push origin v1.2.1
#    PR main -> develop so the fix is not lost
```
If a release branch is open when a hotfix lands, also merge `main` into that release branch so the candidate in uat contains the fix.

## GitHub settings
Branch rulesets are what actually enforce this strategy. Everything else is convention. They are set during repo setup (`project-initialization`) and read back as evidence ([validation checklists](cicd-validation-checklists.md)).

| Rule | `main` | `develop` | `release/*` |
|---|---|---|---|
| Require a pull request before merging | Yes | Yes | Yes |
| Required approvals | 1 authorized approver (2 proposed, Q-022) | 1 | 1 |
| Require review from code owners | Yes, once `CODEOWNERS` exists (Q-002, Q-020) | Yes | Yes |
| Dismiss stale approvals on new commits | Yes | Yes | Yes |
| Require status checks (`ci-web`, `ci-api`, `ci-mobile`, `base-files-guard`) | Yes | Yes | Yes |
| Require branch to be up to date before merging | Yes | Yes | Yes |
| Require conversation resolution | Yes | Yes | Yes |
| Block force pushes | Yes | Yes | Yes |
| Restrict deletions | Yes | Yes | Yes |
| Allowed merge method | Merge commit | Squash | Squash for fixes |
| Who can bypass | Nobody | Nobody | Nobody |

Also set:
- **Tag ruleset for `v*`:** restrict creation to OPS and to the GitHub Actions identity of this repository (bypass actor, so the production `tag-release` job can create the tag), and block updates and deletions for everyone.
- **Environments:** `dev`, `uat`, `production` (and the mobile ones), with reviewers and deployment branches as in the [workflows README](../../../../.github/workflows/README.md#environments).
- **`CODEOWNERS`** with owners for `.github/workflows/`, `.claude/`, `infrastructure/` and migrations. The base-owned entries (base admins) are generated by `base-sync.mjs init` and regenerated on every base sync. Do not edit them by hand.
- **Merge buttons:** allow squash and merge commits, and disable rebase merging.
- **Automatically delete head branches:** on.

## Claude Code guardrails
Claude Code enforces this strategy in three layers:

| Layer | Where | What it does |
|---|---|---|
| Instructions | `CLAUDE.md` § Git, Rule 05 | Tells every session the branching rules |
| Permissions | `.claude/settings.json` | **Deny:** pushes to `main`, `dev`, `develop` and `release/*` (including force pushes), `git tag`, pushing tags (`git push origin v…`, `--tags`), `gh pr merge`, `git branch -D`, `git push origin --delete`. **Ask:** any other push, `git merge`, `git rebase`, `git reset --hard` |
| Hook | `.claude/hooks/block-protected-branch.sh` | Blocks `git commit`, `merge`, `rebase`, `reset` and `push` while the checked-out branch is `main`, `dev`, `develop` or `release/*` |

GitHub rulesets remain the real lock, because a hook only sees what happens inside Claude Code.

**Two tasks at once:** use a separate git worktree per task so two Claude Code sessions never share a working folder:
`git worktree add ../proj-TASK-012 -b feature/TASK-012-otp-login develop`.

Ready-made prompts for branch work are in [`ai/prompts/PROMPTS.md`](../../../../ai/prompts/PROMPTS.md) § G.

## One-time setup per repository (project initialization)
1. Create `develop` from `main` and make it the default branch, so new PRs target it.
2. Add the three branch rulesets (`main`, `develop`, `release/*`) and the tag ruleset.
3. Create the environments with their secrets and reviewers (`pipeline-setup`).
4. Mark `ci-web`, `ci-api`, `ci-mobile` and `base-files-guard` as required checks.
5. Generate `CODEOWNERS` with `node scripts/base-sync/base-sync.mjs init --integration-branch develop` (the repo must be created from the POD-Base template, not cloned), and confirm the PR template.
6. Confirm the `CLAUDE.md` Git section, the permission rules and the hook are present.
7. **Dry run:** take one small task from a work branch to a `v0.1.0` tag in production, including a deliberate hotfix, before real work starts.

## To confirm
- Who may approve production deployments and create tags (`TEAM.md`, Q-002).
- Whether web, API and mobile live in one repository or three. The strategy is the same either way. With three repositories, each one is versioned and tagged separately.
- Whether client UAT happens in uat or needs its own environment.
- Two approvals on `main` (Q-022).

## Differences from the source
This document adapts "Pod Foundation: Git Branching Strategy" v0.1 to the conventions this repo already uses.

| Source v0.1 says | This repo uses | Reason |
|---|---|---|
| `release/x.y` → tag `v1.2.0` | `release/x.y.z` → tag `vX.Y.Z`, release `REL-x.y.z` | Rule 05, gap report L2, `deploy-aws.yml` |
| Ticket IDs such as `RS-142` | `TASK-###`, `DEF-###`, `CR-###` (`WS#` in the base repo) | Rule 03 |
| Environments Dev / Staging / Prod | `dev` / `uat` (staging, Q-011) / `production` | Pipeline guide, workflows README |
| Six workflows (`ci`, `quality`, `security`, `deploy-dev`, `deploy-staging`, `deploy-prod`) | `ci-web.yml`, `ci-api.yml`, `ci-mobile.yml`, `deploy-aws.yml`, `release-mobile.yml` (build once, promote by digest) | WS10. No workflow change in this document |
| Staging deploys automatically on push to `release/*`; production on tag push | uat and production are promoted manually by OPS, behind environment reviewers | `deploy-aws.yml`, release approvals |
| 2 approvals on `main` | 1 authorized approver | Initial setting; 2 proposed in Q-022 |
| Release branch cut by the tech lead | Cut by OPS | Rule 05 role table |
| `git reset --hard` denied | Asked (needs human confirmation). Blocked anyway on protected branches by the hook | Rule 05 treats it as a confirm-first destructive operation, not a forbidden one. Prompt G9 recovers without it (`git branch -f`) |
| Hotfix for any urgent fix | Only for a Severity 1 production incident with an expedited CR | Rule 02 |
| Prefix `skill/` | Not used. Skill changes use `feature/WS#-…` in the base repo | Existing branch history |
