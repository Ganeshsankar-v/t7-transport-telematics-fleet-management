# Delivery lifecycle — how a project moves through the pod

The authoritative rules are in `.claude/rules/02-delivery-lifecycle.md`. This page is the picture.

```mermaid
flowchart LR
  subgraph BA_TO_DESIGN["BA-to-Design (Streamlit Dashboard)"]
    C([Client]) <--> BA
    BA -- SRC material --> RA[RA: requirement-analysis] -- register --> BA
    BA -- client confirms --> REQ_BASE{{Requirements baselined}}
    REQ_BASE --> SCOPE[BA: scope-document-generation]
    SCOPE -- review: SA PM QA SEC OPS --> CS[Client sign-off] --> SCOPE_FREEZE{{Scope frozen}}
    SCOPE_FREEZE --> HLD[SA: hld-generation] -- SEC+OPS sign-off --> LLD[SA: lld-generation]
    SCOPE_FREEZE --> FLOW[SA+BA: application-flow-generation]
    FLOW --> UX[UX: figma-design-review]
    HLD & FLOW & UX --> DESIGN_APP{{Design approved}}
  end
  DESIGN_APP --> WSO{{Web Sign-off Handover}}
  subgraph POD_BASE["POD-Base (Development to Deployment)"]
    WSO --> INIT[PM/OPS: project-initialization + repo setup]
    INIT --> PLAN[PM: sprint-task-generation] & TC[QA: test-case-generation + review]
    PLAN & TC --> PLAN_APP{{BA approves + assigns = build authorized}}
    PLAN_APP --> DEV[DEV + standards skills] --> PR[REV: pr-review] --> MERGE[(develop)]
    MERGE --> EXEC[QA: test-case-execution] & SEC[SEC: security-review]
    EXEC & SEC --> VERIFIED{{QA & SEC verified}} --> REL[OPS: deployment-validation] --> UAT[Client UAT + BA approval] --> RELEASED{{Production released}}
  end
```

## Who talks to whom
- **Client ↔ BA** for everything new: needs, changes, priorities, approvals.
- **Client ↔ any role** only to clarify something already approved. New asks are routed back to the BA as `CR candidate` queries.
- **Role ↔ role** through `docs/governance/QUERIES.md`, so that nothing is agreed only in a chat.

## Worked example — a request that is declined
The client opens a UI/UX session and asks: *"Add a referral screen where users can invite friends."*

The UX session runs the Rule 01 check. The approved application flow and scope contain no referral journey, so check 4 (traceability) fails. The request is Type C.

```
NOT ACCEPTED — referral screen is not in the approved scope or application flow
Check failed:   4 — Traceability
What I found:   SCOPE v1.0 §3 has no referral/invite item; application-flow v1.0 has no FLOW for it
What is needed: an approved change request from the BA (impact on design, API, tests, timeline)
Routed to:      BA — logged as Q-014 (CR candidate) in docs/governance/QUERIES.md
What I can do now: answer questions about the approved screens, e.g. SCR-003 Profile
```

The BA picks up Q-014, opens CR-003, collects impact from SA, PM and QA, and gets the client's decision. If the CR is approved, the BA bumps the scope to v1.1, the PM adds tasks, and the BA assigns them. Only then does UX design the screen.

## Roles and their skills (POD-Base Engineering)
| Role | Work skills owned |
|---|---|
| BA | Web Sign-off validation, approvals, assignment, CRs (routed to Management Base), status, `bulk-workpackage-import`, `workspace-task` |
| SA | `sa/openapi-check` validation, technical queries, ADRs, failure-recovery design, sprint breakdown sign-off |
| PM | `project-initialization` |
| QA | `test-plan-generation` (standalone compatible), `test-automation`, `test-case-execution`, `bug-reporting-tracking`, `qa-reporting`, `quality-gate` |
| DEV | `react-coding-standards`, `nestjs-coding-standards`, `kmp-coding-standards`, `failure-recovery` |
| REV | `pr-review` |
| SEC | `security-review` |
| OPS | `pipeline-setup`, `deployment-validation` (+ initialization steps for repo protection and secrets) |

> Management Base roles & planning skills (`RA`, `UX`, `requirement-analysis`, `scope-document-generation`, `hld-generation`, `lld-generation`, `application-flow-generation`, `figma-design-review`, `impeccable`, `test-case-generation`, `test-case-review`, `sprint-task-generation`) live in `BA-TO-DESIGN/`.
