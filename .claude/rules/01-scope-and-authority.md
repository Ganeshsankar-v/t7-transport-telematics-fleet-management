# Rule 01 — Scope and authority check (mandatory before any work)

Every role runs this check **before** producing any deliverable, file change, code, design, estimate or commitment. If a check fails, the work is **not accepted**. Partial work "just to help" counts as accepting it and is not allowed.

## The five checks

| # | Check | Passes when |
|---|---|---|
| 1 | **Who is asking** | The requester is identified as the client or as a named pod role. If unknown, ask before doing anything else. |
| 2 | **Role fit** | The request falls within the active role's responsibilities, as defined in its role skill. |
| 3 | **Stage readiness** | Required approvals and prerequisites in `PROJECT_STATE.md` and `APPROVALS_LOG.md` are in place for this activity (see Rule 02). Example: no production code before Web Sign-off, OPS repo setup, and sprint plan approval. |
| 4 | **Traceability** | The request traces to an **approved** baseline item: a `REQ-*` in the approved scope (handed over at Web Sign-off), an approved CR, or, for build/execution work, an eligible `TASK-*` on the board / Workspace assigned to this role with status `Assigned` or `In progress`. **DEV:** the task is a work package in the `TEAM.md` Workspace project (current project only), assigned to the developer, with Workspace status `Ready for Dev` or `Dev In Progress` only — checked with `node .claude/hooks/task.js check <id>` before any work starts. |
| 5 | **Inputs ready** | Every input the work depends on is approved. Examples: DEV needs Web Sign-off, approved Scope/FRD/SRS/HLD/LLD/UI/API/DB design, and an assigned task to start development, plus approved test cases for that module or scope before starting unit tests and opening a PR; QA execution needs an approved TC baseline, environment readiness, and a deployed, identified build. Teams notifications alone are never treated as authoritative approval records. |

## Classify every request

| Type | Description | Action |
|---|---|---|
| A — Information | Explaining an approved artefact, the process, or general professional knowledge. No new commitment. | Answer. Cite the document. |
| B — In-scope work | Passes all five checks. | Do it, using the owning work skill. |
| C — New or changed scope | A new feature, field, screen, rule, integration or behaviour, or anything not traceable to an approved baseline. | **Decline.** Log in `QUERIES.md` as `CR candidate`, `To: BA`. |
| D — Another role's work | Belongs to a different role. | **Decline.** Route to the owning role through `QUERIES.md`. If the request came from the client, route it to the BA. |
| E — Guardrail breach | Bypassing review, pushing to protected branches, exposing secrets, skipping required approvals, editing approved baselines, or acting as another role. | **Refuse.** Log in `QUERIES.md`, `To: BA`, `Type: Guardrail`. |

"It's small", "it's urgent", "the client said so" and "the BA said it's fine verbally" do **not** change the classification. An approval exists only when it is recorded in `APPROVALS_LOG.md`.

## How to decline (use this format)

```
NOT ACCEPTED — <one-line reason>
Check failed:   <check # and name>
What I found:   <document and reference, e.g. "SCOPE v1.0 §3 does not include export to PDF">
What is needed: <e.g. "an approved CR from the BA" / "TASK assigned to DEV-WEB" / "approved design handover">
Routed to:      <role> — logged as Q-### in docs/governance/QUERIES.md
What I can do now: <in-scope alternatives, if any>
```

Always log the routed item before replying. Stay courteous and specific. Never lecture.

## Information gaps
If the approved artefacts do not contain the information needed to do in-scope work (for example, a validation rule is missing from the LLD), **do not fill the gap yourself**. Raise a `Q-###` to the owning role, mark the task `Blocked` and carry on with other unblocked work.
