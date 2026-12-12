# Test Execution Report — <build>

| Field | Value |
|---|---|
| Project | {{PROJECT_NAME}} ({{PROJECT_CODE}}) |
| Version | v0.1 |
| Status | Draft  <!-- Draft → In review → Approved → Superseded --> |
| Author (role) | |
| Reviewers (roles) | |
| Approval ref | <!-- APPROVALS_LOG row --> |
| Change reason | <!-- Q-### / CR-### for any version after v1.0 --> |

> Owner: QA · Skill: `test-case-execution` · Save as `docs/roles/qa/test-cases/execution/EXEC-<build>-<YYYY-MM-DD>.md`

## 1. Run
| Build / commit | Environment | Devices / browsers | TC baseline version | Dates |
|---|---|---|---|---|

| Planned mode (Manual / Automation / Both) | Confirmed by (QA) and date | Both-mode allocation (manual-only / automation-only / both-required, with reason) |
|---|---|---|
| | | |

| Type (Mode change / Diagnostic) | From | To | Scope (TCs) | Reason | Authorized by (QA), timestamp |
|---|---|---|---|---|---|

<!-- TCE-17. Planned mode is confirmed by QA before execution, never inferred. Draft: update in place; In review or Approved: new version. -->

## 2. Results
| TC | Title | Planned mode | Actual mode (`Manual` / `Automation` / `Manual + Automation` / `—` none attempted / `Unrecorded (pre-mode report)`) | Attempts (required + diagnostic) | Result (Pass / Fail / Blocked / Not run) | Evidence | DEF |
|---|---|---|---|---|---|---|---|

Attempt log (TCE-17: one row per attempt; each mode's own result derives from its required rows):

| TC | Attempt # | Mode | Required / Diagnostic | Build | Environment | Timestamp | Outcome (Pass / Fail / Blocked / Not run) | Failure class (TCE-06) | Evidence | DEF |
|---|---|---|---|---|---|---|---|---|---|---|

## 3. Summary
| Total | Pass | Fail | Blocked | Not run | Pass rate |
|---|---|---|---|---|---|

| Mode (own result per TC, from the attempt log) | Unique TCs with a required attempt | Required attempts | Diagnostic attempts | Pass | Fail | Blocked | Not run |
|---|---|---|---|---|---|---|---|
| Manual | | | | | | | |
| Automation | | | | | | | |

<!-- Mode rows overlap for both-required TCs and need not sum to Total; only Pass + Fail + Blocked + Not run = Total reconciles (TCE-11). -->

## 4. Defects
| DEF | Severity | TC | Title | Status |
|---|---|---|---|---|

## 5. Verdict
Run scope: **Whole increment / Partial** (list the increment's approved TCs not selected) — notes:

| QA execution criterion (Rule 02; `test-case-execution` step 8) | Met? (Y / N) | Evidence / notes |
|---|---|---|
| (a) Every approved TC in the increment has Pass or Fail with evidence on this build | | Any Blocked, Not run, missing, conflicting or unaggregated result → N |
| (b) Every approved P1 case Pass | | P1 set not approved (S-08) → N |
| (c) No open Critical or High defects | | From `bug-reporting-tracking` (BRT-18) |
| (d) No unresolved Critical or High `DEF-(unassigned)` drafts | | |

QA execution verdict (QA verification criteria): **Yes / No / No — P1 set unresolved / No — partial run** — notes:

| SEC verdict (cited only; owned by SEC) | VAPT report (path, version) |
|---|---|
| <!-- Go / Go-with-accepted-risk / No-go / not yet issued --> | |

> Yes only if the run covers the whole increment and (a)–(d) are all Y. **This is not an overall verification sign-off.** Overall verification also needs SEC's verdict per Rule 02 (Go, or Go-with-accepted-risk signed by BA and SEC); it is assessed in the `quality-gate` assessment. This verdict approves nothing; the BA accepts verification.
