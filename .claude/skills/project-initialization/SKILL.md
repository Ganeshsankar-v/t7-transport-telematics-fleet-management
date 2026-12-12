---
name: project-initialization
description: Web Sign-off handover validation and project initialization skill, owned by the Project Manager (with Release/DevOps and BA). Validates the Web Sign-off handover and approved BA-to-Design documents from the other team's Python Streamlit dashboard, initializes the engineering repo from this base — fills CLAUDE.md placeholders, TEAM.md and PROJECT_STATE.md, wires .env.example files, sets up the GitHub repo with main plus the project's chosen integration branch and protection rules, and verifies the docs/ skeleton. Use when starting a new client engineering project after Web Sign-off.
---

# Skill: Project initialization (post Web Sign-off)

**Owner:** PM (repo, branch protection and secrets steps are done by OPS; Web Sign-off is validated with BA) · **Stage:** Web Sign-off handover · **Output:** validated handover baseline + a runnable, governed engineering repo on day one.

## Pre-flight — stop if any fails
- The active role is **PM** (or **OPS** for the steps marked OPS, or **BA** for Web Sign-off recording). Any other role → decline (Rule 01, Type D).
- `PROJECT_STATE.md` shows Web Sign-off not yet initialized/passed, or Web Sign-off handover artifacts have just been delivered. Re-initializing after Web Sign-off is passed needs a BA decision.
- **Web Sign-off handover check:** Validate the Web Sign-off and required approved BA-to-Design documents (`Final Scope`, `BRD`, `FRD`, `SRS`, `HLD`, `LLD`, `UI/UX design`, `API contracts`, `Database design`, `RTM`, `Acceptance criteria`, `Web Sign-off`) by running `node .claude/hooks/validate-web-signoff.mjs`. **Never regenerate or modify approved BA-to-Design documents.** If any required handover item is missing or not `Approved`, stop and route the gap to the BA-to-Design team (`Q-###` `To: BA`).
- The BA has given you, in writing (a `Q-###`, `DEC-###`, or the Web Sign-off handover payload): the client name, project name, project code, chosen database (PostgreSQL **or** MongoDB), task tracker, hosting target, integration branch name (`dev` or `develop`) and team list. **Do not make up any of these.** Ask the BA for whatever is missing.

## Procedure
0. **Validate Web Sign-off handover.** Record the `Web Sign-off` approval in `docs/governance/APPROVALS_LOG.md` (with Streamlit handover evidence) and populate the `Approved baselines` table in `docs/governance/PROJECT_STATE.md` for every handed-over document (`Final Scope`, `BRD`, `FRD`, `SRS`, `HLD`, `LLD`, `UI/UX design`, `API contracts`, `Database design`, `RTM`, `Acceptance criteria`, `Web Sign-off`), then run `node .claude/hooks/validate-web-signoff.mjs` and confirm exit 0.
1. **Project facts.** Fill the `{{...}}` placeholders in the `CLAUDE.md` Project table. Leave the rest of CLAUDE.md unchanged.
2. **Team.** Fill `docs/governance/TEAM.md` from the BA's list. Confirm that each role has a named holder and that authorized PR approvers are marked.
3. **Base decisions.** In `DECISIONS_LOG.md`, fill the "Confirmed value" column for the five base-setup decisions, citing the BA's `DEC-###`.
4. **State.** Set the project name and code in `PROJECT_STATE.md` (the BA changes the gate status, not you).
5. **Env files (OPS).** For each app, make sure there is a `.env.example` listing every variable with a placeholder value and a comment. Never create or read real `.env` files with secrets. Real values go in the CI/hosting secret store.
6. **Repository (OPS)** — via GitHub MCP or `gh`, with human confirmation:
   - A base admin creates the repo in the pod organization with **"Use this template"** on POD-Base. **Never `git clone` POD-Base or push the base into the project.** The project must have no remote or access link to the base. Create the project's integration branch (from the `CLAUDE.md` Project table — `dev` or `develop`) from `main`.
   - Run `node scripts/base-sync/base-sync.mjs init --details <project-setup.json>` (from the `pod-admin` page), or plain `init` to answer the questions. Check the result with `--dry-run` first. If the repo was `git clone`d from POD-Base, add `--new-origin <project-repo-url>`. `init` fills steps 1, 2 and 4 above (the CLAUDE.md Project table, `delivery_mode`, TEAM.md and the PROJECT_STATE project row), so check those files instead of editing them by hand. On `main` or the integration branch it creates `chore/<CODE>-INIT-project-setup`. It removes base-only files, clears POD-Base's records from the governance logs, generates `.github/CODEOWNERS`, adds the base-file deny rules to `.claude/settings.json` and writes `.pod/base.json`. Commit the result and open a PR.
   - Protect `main`, the integration branch and `release/*`: PR required, at least 1 approval from an authorized approver, **Require review from Code Owners**, required status checks including **`base-files-guard`**, no force push, no deletion, stale approvals dismissed on new commits.
   - Turn on secret scanning and Dependabot alerts.
   - **Local lock (IT / OPS).** Confirm that members are not local Windows administrators, and log this as an assumption in the RAID log through the PM. Then run `scripts/base-lock/base-lock.ps1 -Action install -Repo <clone path>` elevated on each member's PC. See `scripts/base-lock/README.md`.
7. **Docs skeleton.** Check that every folder in `docs/` exists, along with the governance files and the templates.
8. **Smoke check.** Once the app scaffolds exist (workstream 2), confirm that all three apps install and start locally. Record the result. **Never claim this passed without running it.**

## Quality checklist
- [ ] `node .claude/hooks/validate-web-signoff.mjs` passes (Web Sign-off + approved handover documents validated)
- [ ] No `{{` placeholders left in the CLAUDE.md Project table
- [ ] TEAM.md complete; nobody is the sole approver of their own work
- [ ] Branch protection verified by reading the settings back, not just by setting them (OPS repo setup sign-off; it may follow Web Sign-off but is needed before build starts)
- [ ] Repo created from the template: `git remote -v` shows no POD-Base URL, `.pod/base.json` exists, `.github/CODEOWNERS` generated by `init`; code-owner review and `base-files-guard` required on every protected branch (read back)
- [ ] `base-lock.ps1 -Action status` checked on each member PC, or the PCs still to be locked are listed in the handoff

## Handoff
Raise a `Review request` (`To: BA`) with the Web Sign-off validation output and repo evidence (repo URL, protection settings read back, smoke-check output). The BA confirms **Web Sign-off** and updates `PROJECT_STATE.md` without waiting for OPS. OPS records its repo setup sign-off (repo, protection read back, env files) when it is done, and before engineering build starts (Rule 02, *OPS repo setup sign-off*).

## Teams approval integration

This skill's handover approval — **Web Sign-off** — is enforced through the shared Teams approval flow. When the Web Sign-off handover is validated and the initialized engineering project (CLAUDE.md, TEAM.md, env files, repo) is ready, set it **Pending Review** and raise the approval request with `send_approval_request` (reviewer: BA; the OPS repo setup sign-off is separate and needed before build starts). Wait on `get_approval_status`, then follow the standard handling: **Approved** → hand off to the next stage; **Changes Requested** → revise to a new version (same id), preserve the previous one, and resubmit as **Pending Re-approval**; **Rejected** → stop; **Hold** → pause; unknown business behaviour → `request_human_clarification`. Report progress with `send_status_update` / `send_notification` and blockers with `send_error_notification`. **No approval, no next stage.** Full contract: [`docs/teams-approval-flow.md`](../../../docs/teams-approval-flow.md).
