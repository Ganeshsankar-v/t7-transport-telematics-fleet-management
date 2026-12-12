# base-sync — keep client projects independent of POD-Base

Client projects are created from POD-Base with GitHub **"Use this template"**. That gives each project its own repository with its own history and **no link back to the base**:

- A change in POD-Base never reaches a project on its own.
- Project members never need access to POD-Base.
- Base updates are **pulled on demand** by a base admin, through a normal PR in the project.

For the end-to-end flow (who does what, from "Use this template" to the update window on members' PCs), see [USAGE-FLOW.md](USAGE-FLOW.md).

`base-sync.mjs` is plain Node (18+, no dependencies). It reads [`.pod/base-manifest.json`](../../.pod/base-manifest.json), which is the single source of truth for which files belong to the base.

## File classes (`.pod/base-manifest.json`)

| Class | Meaning in a project | On sync |
|---|---|---|
| `baseOwned` | Rules, skills, hooks, `settings.json`, templates, scripts, workflows… Members can **read** them. Only base admins may change them. | Replaced with the new base version. Files deleted in the base are deleted. |
| `mergeOnSync` | `CLAUDE.md`, `README.md`, `.mcp.json`, `.gitignore`… The project fills in its own values. | The base change is applied as a 3-way merge. A conflict is left for a person to merge by hand. Project values are never overwritten. |
| *(anything not listed)* | Project-owned: `docs/governance/**`, `docs/sprint/**`, `apps/**`… | Never touched. |
| `baseOnly` | Files and globs that exist only in POD-Base: the implementation-plan deck, the `pod-admin/` page, this repo's own test and demo documents, its change requests and hook state. | Removed by `init` (and by the `pod-admin` page when it creates a project). Never copied by `sync`. |
| `clearOnInit` | Governance logs that carry POD-Base's own records (`QUERIES.md`, `APPROVALS_LOG.md`, `TASK_BOARD.md` and so on). | `init` removes every record row (`Q-###`, `CR-###`, `R/A/I/D-###`, `DEC-###`, `TASK-###`, or a dated approval row) and keeps the headers and empty tables. |
| `generated` | `.github/CODEOWNERS` (built from `baseOwned` + `baseAdmins`) and the lock rules in `.claude/settings.json`. | Regenerated, never copied. |

`baseAdmins` lists the people who may change base files in projects. To add or remove an admin, edit the list in POD-Base (through a PR), release a new base version, then sync the projects. **Fill in `github` (the GitHub login) for every admin.** The CI check can only recognise logins. CODEOWNERS uses the login if it is set, otherwise the email. The email must be a verified email on that person's GitHub account.

## Commands

Run every command from the project root.

| Command | Who | What it does |
|---|---|---|
| `init [--details <file> \| --no-details] [--new-origin <url>] [--integration-branch dev\|develop] [--dry-run]` | OPS / PM at initialization, once | Refuses to run if the project is already initialized. If a remote points at POD-Base (the repo was `git clone`d), refuses unless `--new-origin <project-repo-url>` is given; it then removes the POD-Base remote(s) and sets `origin` to the new URL. Fills the project details (see below) into the `CLAUDE.md` Project table, `PROJECT_CONFIG.md` (`delivery_mode`), `TEAM.md` and `PROJECT_STATE.md`, and saves them to `.pod/project-setup.json`. On a protected branch it creates `chore/<CODE>-INIT-project-setup`. Removes the tracked files that match `baseOnly`, clears POD-Base's own records from the `clearOnInit` logs, generates `CODEOWNERS`, adds the project lock (`permissions.deny` for every `baseOwned` path) to `.claude/settings.json`, and writes `.pod/base.json`. Git history is kept. |
| `sync --to X.Y.Z --task TASK-### [--dry-run]` | A base admin (needs read access to POD-Base) | See below. |
| `check --base <ref> --author <login>` | CI (`base-files-guard` workflow) | Fails when the PR changes a `baseOwned` file (paths in `baseOnly` are not counted) and the author is not in `baseAdmins[].github`. It reads the manifest from the **target** branch, so a PR cannot unprotect itself. Always passes in POD-Base itself. One exception, for the first `init` PR (the target branch has no `.pod/base.json` yet): it passes when the only base-owned changes are `CODEOWNERS` and the `settings.json` lock, and both are exactly what `init` generates from the target branch's manifest. |
| `codeowners [--write]` | Base admin | Prints `CODEOWNERS` for the current manifest, or writes it with `--write`. |
| `list-owned` | Scripts | Prints the `baseOwned` patterns, one per line. |

`init` and `sync` change files and commit only on a work branch. **They never push, open a PR or merge.** A person does those steps.

### Project details for `init`

`init` takes the project details in one of three ways:

- `--details <file>`: a JSON file with `client`, `project`, `code` (`^[A-Z][A-Z0-9]{1,9}$`), `database`, `tracker`, `environments`, `hosting`, `integration` (`dev` or `develop`), `deliveryMode` (`team` or `solo`) and `team[]` (`role`, `code`, `name`, `handle`, `approver`, `backup`). The `pod-admin` page writes this file with **Download project-setup.json**, and no token is needed for that. Only these keys are read, so a token in the file is never copied.
- No flag, in a terminal: `init` asks the questions, using the `pod-admin` defaults (PostgreSQL, `docs/sprint/TASK_BOARD.md`, `local, staging, production`, AWS, `develop`, `team`).
- `--dry-run` with no details and no terminal (for example from the SessionStart hook): previews the run with placeholders. It also works on a clone before `--new-origin` is known. The real run still needs the URL and the details.
- `--no-details`: leaves the four files as they are. You must give `--integration-branch` and run on a work branch.

Roles missing from the team list are added as pending. If both `--integration-branch` and the details give a branch, they must match.

## Pulling a base update into a project

Before you start:

1. A base admin releases the new version: the change is merged to POD-Base `main`, an entry is added to [`BASE_CHANGELOG.md`](../../BASE_CHANGELOG.md), and a person creates the tag `base-vX.Y.Z` on `main`.
2. In the project, the BA has approved and assigned a `TASK-###` for the sync. Read the changelog entry first. If it says **Breaking for projects: yes**, plan the manual steps it lists.

Then run the sync:

```bash
git fetch origin
node scripts/base-sync/base-sync.mjs sync --to 0.2.0 --task TASK-045 --dry-run   # report only
node scripts/base-sync/base-sync.mjs sync --to 0.2.0 --task TASK-045
```

What the sync does:

1. Fetches `base-vX.Y.Z` and the project's current base tag straight from the base URL into temporary refs. It adds no remote, and the refs are deleted afterwards.
2. Creates `chore/TASK-###-base-sync-vX.Y.Z` from `origin/<integration branch>`.
3. Replaces `baseOwned` files and deletes the ones that were removed in the base.
4. Merges `mergeOnSync` changes with `git apply --3way`. When a file cannot merge cleanly, the base change is saved under `.pod/sync/vX.Y.Z/` and listed for you to merge by hand.
5. Regenerates `CODEOWNERS` and the settings lock, and updates `.pod/base.json`.
6. Commits `chore(base): sync POD base to vX.Y.Z [TASK-###]`. If there are manual merges, it does not commit: you resolve them, delete the `.patch` files and commit yourself.
7. Prints the changelog entry and the `git push` / `gh pr create` commands for you to run.

Because the sync copies paths from the tag and never runs `git merge`, the project and the base do not need to share any history.

**After the PR is merged:** on PCs that use [base-lock](../base-lock/README.md), the locked files must be opened for update (`base-lock.ps1 -Action open`) before members pull. Otherwise git cannot replace the read-only files.

## Layers of protection in a project

| Layer | Stops | Set up by |
|---|---|---|
| Branch protection + **Require review from Code Owners** | Merging a change to base files without a base admin's approval | OPS at initialization (GitHub settings) |
| `base-files-guard` required check | A PR from a non-admin that touches base files | OPS at initialization (make the check required) |
| `.claude/settings.json` deny rules | Claude sessions editing base files | `init` / `sync` |
| [base-lock](../base-lock/README.md) (Windows NTFS) | Members changing base files on their own PC | IT / OPS on each PC |

The deny rules are added **only in projects**, by `init`. POD-Base itself has none, because base admins have to edit these files there.
