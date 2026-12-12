# Rule 03 — Traceability, IDs and records

## ID conventions
IDs are permanent. They are never reused or renumbered, even when an item is removed (mark it `Withdrawn` instead).

| Prefix | Item | Owner |
|---|---|---|
| `REQ-FR-###` / `REQ-NFR-###` | Functional / non-functional requirement | RA |
| `AC-###` | Acceptance criterion (references its `REQ`) | BA |
| `FLOW-###` | User journey / application flow | SA + BA |
| `SCR-###` | Screen | UX |
| `API` `operationId` | API operation in `docs/roles/sa/architecture/openapi.yaml` | SA |
| `ENT-###` | Data entity | SA |
| `ADR-###` | Architecture decision record | SA |
| `DEC-###` | Business or project decision | BA |
| `TASK-###` | Task | PM (create) / BA (approve, assign) |
| `TC-###` | Test case | QA |
| `DEF-###` | Defect | QA |
| `SEC-###` | Security finding | SEC |
| `CR-###` | Change request | BA |
| `Q-###` | Query or routed request | Anyone |
| `R-###`, `A-###`, `I-###`, `D-###` | Risk, assumption, issue, dependency | PM |
| `REL-x.y.z` | Release | OPS |

## Trace chain
`Source → REQ → AC → FLOW → SCR / API → TASK → commit/PR → TC → DEF → REL`

- Every artefact cites the IDs it implements. Commits and PR titles start with the `TASK-###` they implement.
- Nothing exists without a parent. Code with no `TASK`, a task with no `REQ`, or a test case with no `REQ`/`AC` is a defect in the process. The reviewer flags it.

## Document status
`Draft → In review → Approved → Superseded`

- Every document carries a header block with: ID or name, version, status, author role, reviewers and the approval reference.
- An **Approved document is never edited in place.** Changing it means a new version (`v1.1`, `v2.0`), a reason (a `CR-###` or `Q-###`) and a new approval. Mark the old version `Superseded`.
- Versioning: minor (`v1.1`) for a CR or clarification; major (`v2.0`) for re-baselining.

## Governance file ownership

| File | Who may write |
|---|---|
| `PROJECT_STATE.md` | BA only |
| `APPROVALS_LOG.md` | Append-only. Each role appends **its own** sign-offs only. The BA records client approvals together with their evidence. Never record a sign-off on someone else's behalf. |
| `CHANGE_REQUESTS.md`, `change-requests/` | BA opens and closes CRs. SA, PM, QA, SEC and OPS add impact sections. |
| `QUERIES.md` | Anyone appends. The addressee answers. The raiser (or the BA, for client items) closes. |
| `DECISIONS_LOG.md` | BA (business). SA records technical decisions as ADRs and links them here. |
| `RAID_LOG.md` | PM, who adds items raised by any role. |
| `TEAM.md` | PM during `project-initialization` (after Web Sign-off). BA afterwards. |
| `docs/sprint/TASK_BOARD.md` | PM adds tasks (`Proposed`). BA moves them to `Approved` / `Assigned`. The assignee moves their own tasks to `In progress` / `In review` / `Blocked`. REV moves them to `Merged`. QA moves them to `Verified` or reopens them. |

> **Solo mode** (`delivery_mode: solo` in `docs/governance/PROJECT_CONFIG.md`): the single operator may record every sign-off in `APPROVALS_LOG.md` and may move items across all board columns, since they hold all roles. The audit trail is otherwise unchanged — IDs, the trace chain, document status and versioning, and the append-only nature of `APPROVALS_LOG.md` all stay in force. Client sign-offs are still recorded only with cited client evidence, never self-approved.

## Recording approvals
Use exactly this line format in `APPROVALS_LOG.md`:

```
| <YYYY-MM-DD> | <Stage or artefact + version> | <Role> | <Name> | Approved / Approved with conditions / Rejected | <evidence or conditions> |
```

Client approvals must cite evidence: an email subject and date, meeting minutes, or a client statement in a BA session. A verbal, implied, or Teams-notification-only message is not an authoritative approval record.

## Evidence locations
Where skills produce engineering evidence, retain existing approved paths (`apps/<app>/reports/`, `docs/roles/qa/test-cases/execution/`, `docs/roles/sec/security/`, `docs/roles/ops/deployment/`) and also allow structured evidence outputs under `reports/unit-tests/<task-id>/`, `reports/code-review/`, `reports/qa/<task-id>/`, `reports/security/`, and `reports/deployment/`.
