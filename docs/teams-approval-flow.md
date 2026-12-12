# Teams approval flow — shared integration contract for all skills

This is the one place that describes **how every gated skill routes its human approval through Microsoft Teams**, using the orchestrator's MCP tools. Each skill's own `SKILL.md` has a short **"Teams approval integration"** section that points here and names its gate, artifact and primary call. Keep this file as the single source of truth; don't duplicate the mechanics into each skill.

> Built system: the tools are exposed by the Teams MCP server (`apps/mcp-teams`); the **NestJS backend (`apps/api`) is the source of truth** for every decision. Skills hold **no** Microsoft credentials. With `TEAMS_ENABLED=false` the backend uses deterministic stubs, so the whole flow runs locally without a tenant. See `docs/deployment/README.md`.

## The principle

**No approval, no next stage.** A skill may hand its artifact to the next stage **only** after the backend records an authorized human **Approved** decision. Delivery of a Teams message is *not* approval; only a persisted, authorized decision is.

## The MCP tools a skill may call

| Tool | Use it to |
|---|---|
| `send_document_review_request` | Raise the approval gate for a **document** (BRD/FRD/SRS/HLD/LLD/flow/scope/test baseline…). Sends the interactive card (Approve / Reject / Request Changes / Ask Question / Hold). |
| `send_approval_request` | Raise an approval request that isn't a document review (Web Sign-off intake, plan sign-off, PR review, QA/SEC go-no-go, UAT, release). |
| `get_approval_status` | Poll the decision for a request. Never act until this returns a terminal decision. |
| `get_pending_human_response` | List what's still awaiting a human, for a project/skill. |
| `request_human_clarification` | Ask a human a question when business behaviour is unknown — **never guess**. |
| `get_clarification_response` | Read the answer to a clarification before resuming. |
| `send_status_update` | Report progress / status transitions (In Progress, Pending Review…). |
| `send_notification` | General notice (stage started/completed, document generated, build result…). |
| `send_error_notification` | Report a blocker/error you cannot resolve (never fail silently). |

## The decision-handling pattern (every gate)

1. Produce your artifact (document / plan / code+PR / test result / release).
2. Set status **Pending Review** and raise the gate (`send_document_review_request` or `send_approval_request`) with the project, artifact id/version, the approval-request id, and the assigned reviewer(s).
3. Wait on `get_approval_status`. Then:
   - **Approved** → set **Approved**, record it, and **hand off to the next stage/skill**.
   - **Changes Requested** → read the feedback, go to **Revision In Progress**, revise, bump to a **new version** (same document id, e.g. `v1.0 → v1.1`), **preserve the previous version**, and resubmit a new approval request (**Pending Re-approval**).
   - **Rejected** → **stop**. Preserve the submitted version, report, and do **not** start the next stage.
   - **Hold** → **pause** until an authorized human resumes it.
   - Need a decision on unknown behaviour → `request_human_clarification` (status **Clarification Required**), wait for `get_clarification_response`, then continue.
4. **Team mode** (`delivery_mode: team`): never approve your own work; the approver is always a different, authorized human. **Solo mode** (`delivery_mode: solo` in `docs/governance/PROJECT_CONFIG.md`): the single operator may review and approve their own internal reviews and record the human decision — the **client** approvals (requirements, scope, and production release) still need the real client with cited evidence and are never self-approved. The mode changes *who* may approve, never that a decision must be recorded before the next stage.

## Status vocabulary

`Not Started` · `In Progress` · `Pending Review` · `Approved` · `Rejected` · `Changes Requested` · `Revision In Progress` · `Pending Re-approval` · `Clarification Required` · `Blocked` · `On Hold` · `Completed` · `Failed` · `Cancelled`

Keep the document lifecycle, the approval lifecycle, message delivery and skill execution as **separate** statuses — don't conflate "message sent" with "approved".

## Error handling (every skill)

If an input is missing/ambiguous, a change isn't traceable to the approved baseline (scope violation), an approval times out, or Teams/the backend is unavailable: send `send_error_notification`, set the task **Blocked**, and report the blocker. **Never** fabricate an approval, skip the gate, or proceed on assumption.
