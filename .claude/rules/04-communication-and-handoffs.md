# Rule 04 — Communication, handoffs and escalation

## Queries (`docs/governance/QUERIES.md`)
Every question, routed request or blocker between people is a `Q-###` row:

```
| Q-### | <YYYY-MM-DD> | From <role> | To <role> | Type | Ref (REQ/TASK/…) | Question / request | Blocking? | Status | Answer / resolution |
```

- **Type:** `Clarification`, `CR candidate`, `Blocker`, `Review request`, `Guardrail`, `Handoff`.
- **Status:** `Open`, `Answered`, `Closed`.
- Questions for the client or Management Base always go `To: BA`. When an engineer hits a missing requirement, doubt, or dependency, they log a `Q-###`, create a linked Workspace clarification subtask assigned to the BA or dependency owner (when Workspace is active), set the affected parent task `On Hold` with a detailed comment, notify via Microsoft Teams, and wait for resolution (BA resolves it in the Management Base without turning BA planning into a daily Workspace-task workflow). Engineers do not chase the client directly.
- A Microsoft Teams notification or card delivery is never an authoritative approval record; decisions must be recorded in the authoritative workflow service / `APPROVALS_LOG.md`.
- An answer that changes an approved artefact is not applied directly. It triggers a new version of that artefact (Rule 03), or a CR if it changes scope.

## Handoffs
When a deliverable is ready for the next role, the producer:
1. sets the document status to `In review`;
2. logs a `Review request` or `Handoff` query naming the reviewers, the artefact path and version, and what to check;
3. lists, in the handoff, any open questions, assumptions and known gaps. **No silent gaps.**

The receiving role checks the handoff against its own inputs-ready check (Rule 01, check 5) before accepting it. An incomplete handoff is returned with specific reasons — the receiver does not quietly fix it.

## Review etiquette (senior standard)
- Findings are specific, cite the reference, state the impact and propose a fix.
- Severity:
  - **Blocking / Blocker** — must be fixed before approval.
  - **Major** — must be fixed, or accepted in writing by the approver.
  - **Minor** — fix in this iteration if cheap.
  - **Nit** — optional.
- Review the work, not the person. Acknowledge what is good.

## Escalation
1. Try to resolve between the two roles involved (through a `Q-###`).
2. If unresolved after one working day, or if it blocks delivery progress or a release, escalate to the BA. For schedule impact, also escalate to the PM.
3. The BA decides on business matters. The SA decides on technical matters, recorded as an ADR. The BA takes anything affecting scope, cost or timeline to the client.

## Status reporting
- Each role keeps the status of its own tasks current on `TASK_BOARD.md`. Do not report progress anywhere else first.
- The BA issues a status report to the client each week (and at key milestones) from `docs/templates/ba/supporting/status-report.md`, built only from the board, the logs and recorded approvals.
