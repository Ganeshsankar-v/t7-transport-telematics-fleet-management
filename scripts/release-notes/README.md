# Release notes and release tag

Base-owned. Used by the deploy workflows in client projects. Owner of the output: Release/DevOps (OPS).

| File | What it does |
|---|---|
| `generate-release-notes.mjs` | Writes **build notes** (dev and uat deploys, mobile testing tracks and TestFlight: the QA handoff) or **release notes** (production, Play production track) from git history, `docs/sprint/TASK_BOARD.md`, `docs/governance/APPROVALS_LOG.md` and `CLAUDE.md`. Node 18+, no dependencies. |
| `tag-release.sh` | Creates the annotated release tag `vX.Y.Z` on `main` after a successful production deploy. Called only by the `tag-release` jobs. |
| `docs/templates/ops/supporting/build-notes.md`, `release-notes.md` | The layouts. Everything below `<!-- generated -->` is rendered; `%%NAME%%` placeholders are filled by the script. |

## What goes into the notes
- Commits in `from..to`. `--from` defaults to the nearest `v*` tag before `--to`; the workflows pass the commit that was running before the deploy instead, when they can find it.
- IDs `TASK-###`, `DEF-###`, `CR-###` from the commit subject (squash merges carry the PR title), and bracketed `[ID]` in the body.
- Each `TASK-###` is enriched from `TASK_BOARD.md` (title, `REQ` / `AC`, owner role, status). A task not on the board says so.
- Changed files matching `migrations/`, `migration/` or `db/migrate/` are listed as database migrations.
- Release notes add the approval rows for the version from `APPROVALS_LOG.md`.
- Commits without an ID are listed under **Not traceable** (a Rule 03 process defect). They are never dropped or guessed.
- A value that cannot be found is written as `Not available`.

OPS completes only the manual sections (build notes: *Known issues*; release notes: *User-facing changes*, *Known issues*, *Accepted risks*). The generated facts are never edited: fix the source (commit message, board) and regenerate.

## Where it runs

| Workflow | When | Output |
|---|---|---|
| `deploy-aws.yml`, job `deploy` | Successful deploy to dev or uat | `build-notes.md` in the job summary and the deploy artifact |
| `deploy-aws.yml`, job `deploy` | Successful production deploy (not a rollback) | `release-notes.md` in the job summary and the deploy artifact |
| `deploy-aws.yml`, job `tag-release` | After that production deploy, `release_version` set | Tag `vX.Y.Z` |
| `release-mobile.yml`, jobs `android` / `ios` | Successful upload (testing tracks, TestFlight: build notes; Play production: release notes) | Job summary and artifact `release-mobile-<platform>-notes-<run>` |
| `release-mobile.yml`, job `tag-release` | After a successful Play production upload | Tag `vX.Y.Z` |

The notes steps are `continue-on-error`: a notes failure never fails or rolls back a deploy. They need `fetch-depth: 0` on the checkout.

## Keeping the notes (OPS)
1. Download the artifact from the run.
2. On a work branch under the deploy or release task, commit:
   - build notes → `docs/roles/ops/deployment/releases/builds/<app>-<sha7>-<env>.md`
   - release notes → `docs/roles/ops/deployment/releases/REL-x.y.z.md`
3. Complete the manual sections, open the PR.
4. Build notes: hand them to QA with a `Handoff` `Q-###` (QA uses them in `test-case-execution` TCE-02). Release notes: record them in template 12 §5 (`deployment-validation` step 9).

CI never commits files.

## Release tag rules (`tag-release.sh`)
- Runs only from `release/x.y.z` (matching the version), `hotfix/*` or `main`.
- The deployed commit must already be merged into `origin/main`. If not, the job fails, **no tag is created**; merge the release PR, then re-run the failed job.
- The tag goes on the `main` commit that brought the release in (the deployed commit itself, or the first-parent merge commit), and that commit's content must equal the deployed content.
- An existing tag is never moved: same commit → skip (web and api deploy separately); another commit → fail, OPS investigates.
- Tag message: `Release REL-x.y.z` plus the `--summary` output.

**One-time setup per project (OPS, `pipeline-setup`):** on the `v*` tag ruleset, add the repository's GitHub Actions identity as a bypass actor for creation only; updates and deletions stay blocked for everyone. Without it the tag step fails safely and OPS tags by hand ([git-branching-strategy.md](../../docs/roles/ops/deployment/git-branching-strategy.md#versions-and-tags)).

Claude Code never creates tags (`git tag` is denied in `.claude/settings.json`).

## Running locally
```bash
node scripts/release-notes/generate-release-notes.mjs --type build --to HEAD --env dev --app api --from <sha>
node scripts/release-notes/generate-release-notes.mjs --type release --to HEAD --env production --app web --version REL-1.2.0 --out notes.md
TAG_DRY_RUN=1 bash scripts/release-notes/tag-release.sh REL-1.2.0 <deployed-sha> refs/heads/release/1.2.0
```
`TAG_DRY_RUN=1` runs every check and prints the tag it would create; it creates and pushes nothing.
