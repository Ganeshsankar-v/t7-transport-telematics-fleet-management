# POD-Base usage flow — from template to locked project

This page explains the whole life cycle of a client project made from POD-Base: who does each step, in which order, and what members see. Command details are in [base-sync/README.md](README.md) and [base-lock/README.md](../base-lock/README.md). This page links to them and does not repeat them.

## Who does what

| Person | Has access to POD-Base? | Does |
|---|---|---|
| **Base admin** (listed in `baseAdmins` in [`.pod/base-manifest.json`](../../.pod/base-manifest.json)) | Yes (write) | Creates project repos from the template, changes and releases the base, runs base syncs in projects, approves base-file changes (Code Owner). Works in a Claude session loaded with `/role-base-admin`. |
| **PM / OPS** in the project | No | Runs `init` at project initialization, sets branch protection and required checks. |
| **IT / OPS** with an admin account on the PC | No | Installs the local lock on each member PC and opens update windows. |
| **Member** (any pod role) | **No** | Works in the project. Can read base files but cannot change them. |

## The flow at a glance

```
POD-Base (private)                         Client project (own repo, no link back)
──────────────────                         ────────────────────────────────────────
                    "Use this template"
main ──────────────────────────────────►   1. repo created            (base admin)
                                           2. init on chore branch    (PM / OPS)  → PR → merge
                                           3. branch protection       (OPS)
                                           4. base-lock on each PC    (IT / OPS)
                                           5. members work day to day
6. base change → PR → changelog → tag
   base-vX.Y.Z                             7. sync --to X.Y.Z         (base admin) → PR → merge
                                           8. update window on PCs    (IT / OPS)  open → pull → lock
```

## 1. Create the project repo (base admin, once)

1. On GitHub, open POD-Base and click **Use this template**, then **Create a new repository** in the pod organization. Make it private.
2. Create the integration branch (`dev` or `develop`) from `main`.
3. **Never `git clone` POD-Base or push the base into a project.** A clone keeps `origin` pointing at the base. `init` refuses to run if any remote points at POD-Base, unless you give `--new-origin` (see *If you cloned* below).

Members get access to the **project** repo only, never to POD-Base.

### If you cloned POD-Base

When you open Claude in the clone, it runs `init --dry-run` automatically, shows what will be removed and filled, and hides POD-Base's queries. Claude then offers to finish the setup: it asks for the empty project repo URL and the project details, and runs the real `init` once you confirm (deleting files always needs your OK). To do it by hand, create an empty project repo on GitHub, then run:

```bash
node scripts/base-sync/base-sync.mjs init --new-origin <project-repo-url> --dry-run   # report only
node scripts/base-sync/base-sync.mjs init --new-origin <project-repo-url>
```

`init` asks for the project details, or reads them from `--details project-setup.json`. It then:
- removes the POD-Base remote and sets `origin` to the project repo;
- creates `chore/<CODE>-INIT-project-setup` if you are on `main` or `develop`;
- fills the project details, removes base-only files and clears POD-Base's records.

It prints the next steps: push `main`, create and push the integration branch, commit, push the work branch and open the PR. POD-Base's git history stays in the clone.

## 2. Initialize the project (PM / OPS, post Web Sign-off)

This is part of the `project-initialization` skill. In the project clone:

```bash
git switch -c chore/TASK-001-base-init origin/dev
node scripts/base-sync/base-sync.mjs init --integration-branch dev --dry-run   # report only
node scripts/base-sync/base-sync.mjs init --integration-branch dev
git push -u origin chore/TASK-001-base-init                                     # then open the PR
```

`init` asks for the project details if you do not give `--details <file>` or `--no-details` (see the README). It then:
- fills the `CLAUDE.md` Project table, `PROJECT_CONFIG.md`, `TEAM.md` and `PROJECT_STATE.md`;
- removes the base-only files and clears POD-Base's records from the governance logs;
- generates `.github/CODEOWNERS`;
- adds the Claude deny rules for base files to `.claude/settings.json`;
- writes `.pod/base.json`, which records the base version this project is on.

The PR is reviewed and merged like any other PR.

## 3. Protect the branches (OPS, repo setup, GitHub settings)

On `main`, the integration branch and `release/*`, turn on:
- PR required, with at least 1 approval;
- **Require review from Code Owners**, so a base admin must approve any change to base files;
- required status check **`base-files-guard`**, which fails a PR from a non-admin that touches base files;
- no force push, no deletion, and stale approvals dismissed on new commits.

Read the settings back afterwards and record them as the OPS repo setup sign-off. Web Sign-off validation does not wait for this step: once Web Sign-off is validated and approved by the BA, project initialization and planning start. OPS repo setup must be done before engineering build starts (Rule 02).

## 4. Lock base files on each member PC (IT / OPS, once per PC)

From an **elevated** PowerShell, run this on the member's PC after they have cloned the project:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\base-lock\base-lock.ps1 -Action install -Repo D:\work\acme-app
powershell -ExecutionPolicy Bypass -File C:\ProgramData\PodBaseLock\base-lock.ps1 -Action status -Repo D:\work\acme-app
```

`status` should show the task as registered and `Users` with read access (`RX`) on every target. Log in the RAID log (through the PM) which PCs are locked.

## 5. Day to day for members

| Member does | Result |
|---|---|
| Opens or reads a rule, skill, hook, template or `settings.json` | Works. Claude reads them as normal. |
| Edits project files (`docs/governance/**`, `docs/sprint/**`, `apps/**`, `CLAUDE.md`…) | Works. |
| `git pull` / `git switch` / `git merge` while the base files are unchanged | Works. |
| Saves a base file in VS Code (Ctrl+S) | **Fails:** "Failed to save '…': Insufficient permissions". The file on disk is unchanged. |
| Saves a base file with **auto-save** on | Every auto-save fails. The tab keeps the unsaved dot (●) and the text exists only in VS Code. Close the tab with **Don't Save**, or run **File: Revert File**. |
| Deletes, renames or moves a base file or folder (Explorer, terminal, VS Code) | **Fails:** "Access denied". |
| Asks Claude to edit a base file | Claude refuses (deny rules in `.claude/settings.json`). |
| Opens a PR that changes a base file | `base-files-guard` fails and a Code Owner (base admin) review is required. The PR cannot be merged. |

**Rules for members:**
- If you think a rule, skill or template is wrong, raise a `Q-###` in `docs/governance/QUERIES.md`. The fix is made in POD-Base and pulled into the project (steps 6–8).

## 6. Change and release the base (base admin, in POD-Base)

1. Change the base on a work branch in POD-Base, open a PR, get it reviewed and merge it into `main`.
2. Add an entry to [`BASE_CHANGELOG.md`](../../BASE_CHANGELOG.md): the version, what changed, and **Breaking for projects: yes/no** (with any manual steps).
3. Create the tag `base-vX.Y.Z` on `main`. A person does this; Claude never creates tags.

Nothing reaches any project yet.

## 7. Pull the update into a project (base admin, on demand)

1. In the project, the BA approves and assigns a sync task (for example `TASK-045`). Read the changelog entry first.
2. Run the sync from an up-to-date project clone:

   ```bash
   git fetch origin
   node scripts/base-sync/base-sync.mjs sync --to 0.2.0 --task TASK-045 --dry-run
   node scripts/base-sync/base-sync.mjs sync --to 0.2.0 --task TASK-045
   ```

3. The script creates `chore/TASK-045-base-sync-v0.2.0` and commits the result.
   - Base files are replaced.
   - `CLAUDE.md`, `README.md` and the other merge files are merged without losing project values.
   - If a merge file cannot merge cleanly, the script stops before committing. Merge by hand and commit yourself.
4. Push the branch and open the PR. The base admin is the author, so `base-files-guard` passes. Review and merge as usual.

What `sync` does step by step: [base-sync/README.md → Pulling a base update](README.md#pulling-a-base-update-into-a-project).

## 8. Update window on member PCs (IT / OPS, after the sync PR is merged)

The locked files must change on each PC, and members cannot change them. On each member PC, run from an elevated PowerShell:

```powershell
# 1. open the lock for a few hours
powershell -ExecutionPolicy Bypass -File C:\ProgramData\PodBaseLock\base-lock.ps1 -Action open -Repo D:\work\acme-app -Hours 4
```

```bash
# 2. member pulls (normal account)
git switch dev && git pull
git switch <work branch> && git merge dev
```

```powershell
# 3. lock again (also picks up base files the update added)
powershell -ExecutionPolicy Bypass -File C:\ProgramData\PodBaseLock\base-lock.ps1 -Action lock -Repo D:\work\acme-app
```

If nobody runs step 3, the scheduled task locks the files again when the window ends.

**If a member pulls while the files are still locked**, git prints `unable to unlink old '…': Invalid argument`. Nothing is lost: the branch does not move and the working tree stays clean. Open the window, then pull again.

## Changing the base admins

1. In POD-Base, edit `baseAdmins` in `.pod/base-manifest.json` through a PR. Fill in `github` (the login) for every admin. The CI check only recognises logins, and an email used in CODEOWNERS must be verified on that GitHub account.
2. Release a new base version (step 6).
3. Sync each project (step 7). `CODEOWNERS` is regenerated from the new list.

## Onboarding and offboarding a member

- **New member:** give them access to the project repo only. They clone it, then IT / OPS runs step 4 on their PC.
- **Member leaves, or the clone is deleted:** IT / OPS runs this elevated:
  `powershell -ExecutionPolicy Bypass -File C:\ProgramData\PodBaseLock\base-lock.ps1 -Action unlock -Repo D:\work\acme-app -RemoveTask`
  Without it, the locked folders cannot be deleted.
