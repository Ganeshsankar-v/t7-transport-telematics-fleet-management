# base-lock — make base files read-only on members' Windows PCs

GitHub (CODEOWNERS, branch protection, the `base-files-guard` check) stops changes to base files from being **merged**. `base-lock.ps1` goes one step further and stops members from **changing them on their own PC**. It uses NTFS permissions: members can open and read every base file, but saving, deleting or renaming one gives "Access denied".

The files it locks are the `baseOwned` paths in [`.pod/base-manifest.json`](../../.pod/base-manifest.json).

## Preconditions (IT policy — log this in the RAID log at initialization)

- **Members are not local Windows Administrators.** A local administrator can always take ownership of a file on their own PC, so no lock can hold against them.
- IT / OPS (or a base admin) has an administrator account on the PC to install the lock.
- Windows PowerShell 5.1 or later, and the project is cloned on an NTFS drive.

## Install (once per project clone, elevated PowerShell)

```powershell
powershell -ExecutionPolicy Bypass -File scripts\base-lock\base-lock.ps1 -Action install -Repo D:\work\acme-app
```

This does four things:

1. Copies the script to `C:\ProgramData\PodBaseLock\` (only administrators can change it).
2. Takes a snapshot of the targets in `C:\ProgramData\PodBaseLock\<id>\targets.json`.
3. Locks every target:
   - owner set to `Administrators`;
   - inheritance removed;
   - `Administrators` and `SYSTEM` get Full control, `Users` get Read & execute.
   - On each parent folder, `Users` are denied "delete child" (direct parents) or "delete" (higher folders), so a locked item cannot be removed or renamed through its folder.
4. Registers the scheduled task `PodBaseLock-<id>`. It runs as SYSTEM at start-up and every `lock.refreshMinutes` minutes, and re-applies the lock if anyone changed it.

## Actions

| Action | Elevated? | Use |
|---|---|---|
| `install` | Yes | First set-up on a PC (see above). |
| `lock` | Yes | Re-read the manifest, take a new snapshot and lock now. Run this after a base sync that adds or removes base paths. |
| `open [-Hours N]` | Yes | Unlock for N hours (default `lock.updateWindowHours`) so the member can pull a base update. The task re-locks automatically when the window ends. |
| `unlock [-RemoveTask]` | Yes | Remove the lock (offboarding, or before deleting the clone). `-RemoveTask` also deletes the task and the snapshot. |
| `enforce` | (SYSTEM task) | Re-lock, unless an `open` window is still running. |
| `status` | No | Show the task state, whether a window is open, and the `Users` permission on each target. |

All actions are logged to `C:\ProgramData\PodBaseLock\log.txt`.

## Day-to-day for members

- Reading base files, and Claude reading the rules and skills, works as normal.
- `git pull`, `git switch` and `git merge` work as normal as long as the base files do not change. They are the same on every branch until a base sync is merged.
- Editing a project file (`docs/governance/**`, `apps/**`…) works as normal.

## When a base sync PR has been merged

The locked files have to change on every member's PC, and the member cannot change them. So:

1. IT / a base admin runs, elevated:
   `powershell -ExecutionPolicy Bypass -File C:\ProgramData\PodBaseLock\base-lock.ps1 -Action open -Repo D:\work\acme-app -Hours 4`
2. The member pulls: `git switch <integration branch> && git pull`. Then they switch back to their work branch and merge the integration branch into it.
3. IT runs `-Action lock`, which also picks up new base paths. If nobody does, the scheduled task re-locks the files when the window ends.

If a member pulls while the files are locked, git reports `unable to unlink` for those files. Nothing is lost: run steps 1–3, then `git pull` again.

## Security design and limits

- The SYSTEM task runs the copy in `C:\ProgramData\PodBaseLock`, never the copy in the repo, so a member cannot change what SYSTEM runs.
- The SYSTEM task **never runs git**. A member controls `.git/config`, and git configuration can run arbitrary commands. The lock only changes permissions.
- `enforce` uses the snapshot an administrator took, not the live manifest. Every path must resolve inside the repo.
- The lock does not restore file **contents**. Because members cannot write to locked files, the contents can only change through an administrator. GitHub (CODEOWNERS + `base-files-guard`) is still the team-level backstop.
- A local administrator, or anyone with physical access who boots another OS, can bypass any NTFS lock. That is why the precondition above exists.
- The Claude Code deny rules in `.claude/settings.json` block Claude's edit tools and shell redirects. They do not cover every way a shell command can write a file. On a locked PC the NTFS lock covers that gap.

## What members see in editors

- **VS Code, Ctrl+S on a locked file:** "Failed to save '…': Insufficient permissions." The file on disk is unchanged.
- **VS Code with auto-save:** every auto-save fails the same way. The tab keeps the unsaved dot (●) and the edit lives only in VS Code (and its hot-exit backup). Close the tab with **Don't Save**, or run **File: Revert File**.
- **Explorer, Notepad, terminal:** delete, rename, move and overwrite fail with "Access denied".

## Verified on a Windows 11 PC (2026-12-05)

Run with a normal (non-elevated) session against a project created from the template:

- Reading base files works. Editing, overwriting, deleting or renaming a rule, skill, hook, template or `settings.json` is denied. Creating a file in `.claude\rules` and renaming `.claude` or `scripts` are denied too.
- Project files (`docs\governance\**`, `CLAUDE.md`) and `git status` work.
- `git pull` of a base update while locked fails with `unable to unlink`, without moving the branch or dirtying the tree. The `open` → pull → `lock` cycle works.
- A tampered ACL (`Users` given Full control) is restored by the SYSTEM task.
- VS Code Ctrl+S and auto-save on a locked file fail as described above.

The full flow (template → init → lock → sync → update window) is in [base-sync/USAGE-FLOW.md](../base-sync/USAGE-FLOW.md).
