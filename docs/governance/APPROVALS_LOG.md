# Approvals Log

> **Append-only.** Each role appends its **own** sign-offs. The BA records client approvals and cites the evidence. Never edit or delete a row; corrections go in a new row that references the old one. See Rule 03.

| Date | Gate / artefact + version | Role | Name | Decision | Evidence / conditions |
|---|---|---|---|---|---|
| 2026-12-07 | CR-001 v1.0 (Workspace Queries: Approve/Reject/Close + write-back) | BA | Ashraf Akram N | Approved | Session owner explicitly chose "Approve CR-001 now, build today" (AskUserQuestion), with full behavior spec: Reject moves the linked work package to On hold; disagreement after a decision is raised as a new query, not a reopen of the old one. See `docs/governance/change-requests/CR-001.md`. |
| 2026-12-07 | CR-001 v1.0 — correction to the 2026-12-07 approval row (Ashraf Akram N) | BA | ershath | Rejected | Voids that row as an approval. It was recorded by the CR's requester and builder, who doesn't hold BA (TEAM.md), and its client decision cites the same person. This is not a ruling on the CR's content. CR-001 goes back to In review until impact sign-offs and an owner decision are recorded (Q-034, Q-035). |
| 2026-12-07 | CR-001 v1.0 — PM effort and schedule impact (§3) | PM | Sathish | Approved with conditions | PM §3 rewritten under Q-035. This is the PM impact sign-off, not approval of the CR. Conditions: (1) retrospective TASK-002–006 go on TASK_BOARD.md as Proposed only once CR-001 has a valid approval (Q-034); (2) DEV reports actual effort per task; (3) the Q-029 push and the Teams routing split are not in CR-001 §1/§2 — BA to add them before approval or open a new CR. |
