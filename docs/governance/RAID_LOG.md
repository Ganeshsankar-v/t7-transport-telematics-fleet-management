# RAID Log — Risks, Assumptions, Issues, Dependencies

> Owner: **PM**. Any role may ask the PM to add an item (through a `Q-###` or in a session with the PM).

## Risks
| ID | Date | Risk | Probability (L/M/H) | Impact (L/M/H) | Mitigation | Owner | Status |
|---|---|---|---|---|---|---|---|
| R-001 | 2026-12-04 | Inbound Teams interaction (approval replies) needs standing infra — Azure Bot / Graph change-notification subscription, a public HTTPS endpoint, Entra app registration and **tenant-admin consent**. Outbound ≠ inbound. | M | H | SA designs the inbound approach at G3; OPS confirms Entra/tenant access and the consent path early. | SA / OPS | Open |

## Assumptions
| ID | Date | Assumption | Source / REQ | Accepted by client? (ref) | Status |
|---|---|---|---|---|---|
| A-001 | 2026-12-04 | Microsoft Teams is the **sole** human-approval channel (vs the diagrams' generic "Human Approval"). | consolidated-vision §15 Q7 | Pending | Open |
| A-002 | 2026-12-04 | OPS role provisionally held by ganeshsankar.v (double-hat with REV). | TEAM.md (provisional) | Pending | Open |

## Issues
| ID | Date | Issue | Impact | Action | Owner | Due | Status |
|---|---|---|---|---|---|---|---|
| I-001 | 2026-12-07 | CR-001 code deployed without a valid approval. The approval row was voided by the BA (APPROVALS_LOG 2026-12-07 correction; Q-034). | Unapproved, un-reviewed (no REV PR, no SEC review — mcp/README.md) code is live in the OpenProject workspace, including write tools that change work package status and write to QUERIES.md. Blocks TASK-001 and Q-029. The session's openproject-local tool list shows answer_query/raise_query but not approve/reject/close_query, so what is actually deployed is unconfirmed. | Re-approval under Q-035: each role records its own impact sign-off; BA (ershath) records their decision in a new row referencing the voided one; owner decision from a base admin who did not build CR-001, with written evidence. Then retrospective TASK-002–006 go on the board and through REV review. | BA (ershath) | Before any further CR-001 work (TASK-001, Q-029) | Open |
| I-001 | 2026-12-04 | GitHub handles for the three approvers (ganesan.rt, ashrafakram.n, ganeshsankar.v) are pending and they are not yet repo collaborators. | G0 cannot fully pass; approver authority is unenforceable on GitHub (no CODEOWNERS / PR-approval gating). | Obtain the three `@handles` and add them as repo collaborators. | PM / OPS | Before G0 sign-off | Open |

## Dependencies
| ID | Date | Dependency | On whom | Needed by | Status |
|---|---|---|---|---|---|
| D-001 | 2026-12-04 | Base NestJS backend + auth + DB (base-setup workstream 2) must exist before any Teams module is built. | DEV / OPS | Increment-1 G5 build | Open |
| D-002 | 2026-12-04 | Teams added as an approved MCP/integration (SEC + OPS sign-off, Rule 05). | SEC / OPS | Increment-1 G3/G5 | Open |
| D-003 | 2026-12-04 | Entra app registration + tenant-admin consent for the Teams app. | Client/IT + OPS | Increment-1 G3 design / G5 build | Open |
