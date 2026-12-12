---
name: pr-review
description: Pull-request review skill, owned by the Code Reviewer. Runs the PR review checklist against a pull request diff — traceability to an assigned task, coding standards, architecture and API-contract compliance, security issues, hardcoded secrets, tests and coverage, CI results and scope creep — and posts a structured review with severity per finding. Use when reviewing a pull request.
---

# Skill: PR review

**Owner:** REV · **Stage:** Build (per task) · **Output:** a structured review comment on the PR (through GitHub MCP or `gh`), review evidence saved under `reports/code-review/`, Workspace update (review result, actual time, available token usage), and the review verdict

## Pre-flight — stop if any fails
- The active role is **REV**. Any other role → decline (Type D). The author may self-check this list; that is not a review.
- The reviewer is not the PR author (check `TEAM.md`).
- The PR is identified (number or URL). Note the PR head commit SHA you review. Read the **whole** diff and the linked task. Do not review from the title or the description alone.

## Checklist (each item → pass, or a finding)
1. **Traceability.** The title starts with a `TASK-###` that is on the board, assigned to the author, and `In progress` or `In review`. The PR links the REQ/AC.
2. **Scope.** The changes implement the task's AC — nothing missing, nothing extra (extra features, unrelated refactors, new dependencies without justification = scope creep). Also flag:
   - **Speculative code** (unused abstractions, options, parameters or "future" hooks) → Major.
   - **Changes to files the task does not need** (reformatting, drive-by edits) → Major.
   - **Deleted files outside the task's scope** → Blocker.
   - **Leftovers** from the author (debug logs, temporary files, commented-out code) → Minor.
3. **Standards.** **Read** the relevant standards file before judging: `.claude/skills/react-coding-standards/SKILL.md`, `.claude/skills/nestjs-coding-standards/SKILL.md` or `.claude/skills/kmp-coding-standards/SKILL.md`. They do not auto-load for a diff read through GitHub. Check structure, naming, patterns, error handling and logging.
4. **Architecture and contract.** Matches the LLD. Endpoints, DTOs and response shapes match `openapi.yaml`. Schema changes ship as migrations matching the database design. Any deviation needs a new design-document version or an ADR.
5. **Security (OWASP).** Check every rule in the *Security* section of the relevant standards skill: OWASP Top 10 for web, OWASP Top 10 + API Security Top 10 for the API, OWASP MASVS for mobile. At minimum: input validation; authN/authZ on every new endpoint or route, including object-level (IDOR/BOLA) scoping; no injection (SQL/NoSQL/command); no XSS sinks; no mass assignment or over-exposed response fields; no sensitive data in logs; safe file handling; dependency vulnerabilities. Every breach is a **Blocker**. Cite the OWASP item (for example `API1`, `A03`, `MASVS-NETWORK`) in the Reference column.
6. **Secrets.** No keys, tokens, passwords, private URLs or real `.env` files in the diff or its history.
7. **Tests.** Unit tests exist for the new logic and cover the error paths; integration tests exist where the standards require them; coverage thresholds are met; tests actually assert behaviour.
8. **CI.** Every required check is green. **Quote the actual status** for the reviewed head SHA — never assume it.
9. **Quality.** Correctness and edge cases, readability, no dead code or commented-out blocks, no TODO without a `TASK-###`/`Q-###` reference, migrations are reversible.

## Severity
- **Blocker** — security issue, secret, broken contract, failing CI, no task, scope creep, data-loss risk, files deleted outside the task.
- **Major** — a standards breach that matters, a missing test, a probable bug.
- **Minor** — maintainability.
- **Nit** — style or preference.

## Output format
```
## Review — TASK-### — <verdict: APPROVE | REQUEST CHANGES>
Reviewed head SHA: <sha>   CI: <check: status, …>   Coverage: <value vs threshold>
| # | Severity | File:line | Finding | Reference | Suggested fix |
Summary: <2–3 lines>. Human approval by an authorized approver is still required.
```
Verdict = APPROVE only with zero Blocker or Major findings. Save the review evidence under `reports/code-review/`, update Workspace with review result, actual time and available token usage (never fabricate), and — only after authorized human approval and green CI lead to merge — set the task to `Merged` with the PR link and return it to DEV/OPS for test-environment deployment and build readiness validation. **Never mark a task QA-eligible (`Ready for QA`) immediately after merge.**

## Teams approval integration

This skill's review approval is enforced through the shared Teams approval flow. When the pull-request review is ready, set it **Pending Review** and raise the approval request with `send_approval_request` (reviewers: REV review plus an authorized human approver (block on any open Blocker or Major)). Wait on `get_approval_status`, then follow the standard handling: **Approved** → hand off to the next stage; **Changes Requested** → revise to a new version (same id), preserve the previous one, and resubmit as **Pending Re-approval**; **Rejected** → stop; **Hold** → pause; unknown business behaviour → `request_human_clarification`. Report progress with `send_status_update` / `send_notification` and blockers with `send_error_notification`. **No approval, no next stage.** Full contract: [`docs/teams-approval-flow.md`](../../../docs/teams-approval-flow.md).
