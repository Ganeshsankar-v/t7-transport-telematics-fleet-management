---
name: test-plan-generation
description: Test planning skill, owned by QA. Produces a risk-based, traceable test plan for an increment or approved CR from the approved scope, acceptance criteria, application flows and design — objectives, scope, strategy per level/type/platform, automation approach, environments, synthetic data, entry/exit/suspension criteria, defect management, reporting, risks and dependencies. Does not produce test cases, scripts or results. Use when planning testing for an increment before or alongside test case design.
---

# Skill: Test plan generation

**Owner:** QA · **Stage:** Planning · **Draft version:** 0.2 · **Template:** `docs/templates/qa/13-test-plan.md` · **Output:** `docs/roles/qa/test-cases/test-plan.md`

## Objective
Produce a reviewable, risk-based, traceable test plan stating what is tested, how, where, with what data, when testing starts, pauses and stops, and what is unresolved — derived only from approved artefacts. It guides `test-case-generation`, `test-case-review` and `test-case-execution`; it does not replace them.

## Information labels
Every substantive statement carries exactly one label:

| Label | Meaning | Required evidence |
|---|---|---|
| **Confirmed** | Stated in an approved source | Source ID and version (e.g. `SCOPE v1.0 §3`, `REQ-NFR-004`, Rule 02) |
| **Proposed** | QA's professional recommendation, not yet approved | Rationale; becomes Confirmed only through review/approval |
| **Pending** | Needed but not available or not decided | Open `Q-###` and owning role |
| **N/A** | Not applicable to this increment | Written justification (TPG-07) |

## Inputs

**Mandatory (pre-flight fails without them)**
- `docs/governance/PROJECT_STATE.md` — current gate, active increment, approved baseline versions.
- Approved scope document: in-scope / out-of-scope items, `REQ-FR-###`, `REQ-NFR-###` and `AC-###`.
- Approved application flow (`FLOW-###`) for the increment.
- `docs/governance/QUERIES.md` and approved CRs in `docs/governance/CHANGE_REQUESTS.md` (open questions and pending changes affecting inputs).

**Conditional (use when they exist and apply; otherwise mark dependent content Pending or N/A)**
- HLD (NFR approach, security architecture, deployment topology) and LLD / `docs/roles/sa/architecture/openapi.yaml` / roles matrix — needed for API, permission and integration strategy.
- Approved UI/UX screens (`SCR-###`) — needed for web/mobile UI, accessibility and compatibility strategy.
- `docs/governance/RAID_LOG.md` — existing risks, assumptions and dependencies.
- `docs/governance/TEAM.md` — named people for roles and responsibilities.
- PM sprint plan / `docs/sprint/TASK_BOARD.md` — **not required during test plan drafting**. If absent or not approved, schedule and effort are `Pending PM` with a `Q-###` (TPG-05).
- Existing `docs/roles/qa/test-cases/test-plan.md` (for revisions) and `docs/roles/qa/test-cases/test-cases.md` (to avoid contradicting an approved baseline).
- `mcp/README.md` — only if an MCP server is used (TPG-13).

## Pre-flight — stop if any fails
1. The active role is **QA**. Any other role → decline (Type D). If the role cannot be established, ask; produce nothing.
2. The increment's **design baseline is approved** in `PROJECT_STATE.md` and the scope document is `Approved` (Rule 01 checks 3–5, Rule 02). Otherwise → stop and report which approval is missing.
3. Every mandatory input above is present, readable and at the approved version recorded in `PROJECT_STATE.md`. Missing or unapproved → stop, report the blocker and raise a `Q-###`; do not reconstruct it.
4. The request traces to approved scope or an approved CR (Rule 01 check 4). New or changed scope → Type C, `CR candidate` to the BA.
5. Open `Q-###` or pending CRs that affect a mandatory input are listed; the affected plan sections are marked `Pending` (not invented, not omitted).

Declines or stops in items 1–4 use the Rule 01 format and log a `Q-###` **before** replying: item 1 → `To:` QA (the owning role), or `To: BA` if the request came from the client; items 2–3 → `To: BA` as `Blocker`, naming the missing approval or artefact and its owning role in the row; item 4 → `To: BA` as `CR candidate`.

## Mandatory rules
- **TPG-01 — Authority and prerequisites.** Run only as QA with approved design and scope baselines. Stop on any pre-flight failure.
- **TPG-02 — Approved sources only.** Plan only in-scope `REQ-FR-###` / `REQ-NFR-###` and approved CRs. Record every source and version in §1.
- **TPG-03 — No invention.** Never invent requirements, business rules, AC, thresholds, SLAs, load profiles, timelines, effort, resources, environments, devices or browsers. Gaps become `Pending` with a `Q-###` to the owning role.
- **TPG-04 — Labelled content.** Label every substantive statement with the evidence required in **Information labels**. A table row gets one label; if its content mixes classifications, use the least certain (Pending over Proposed over Confirmed) and explain the split in the evidence column.
- **TPG-05 — Schedule and effort.** Take schedule, milestones and effort only from an approved PM sprint plan or task board. If unavailable during planning, write `Pending PM` and raise a `Q-###` `To: PM`. QA may state *test-activity sequencing* (e.g. smoke before regression) as Proposed, without dates or hours.
- **TPG-06 — Thresholds and scales.** Take thresholds only from approved sources: `REQ-NFR-###`, Rule 05 (coverage defaults), Rule 02 (gate exit criteria), the QA role defect scale (Critical / High / Medium / Low) and the RAID log risk scale (Probability L/M/H × Impact L/M/H). Do not create numeric scoring thresholds. A recommendation without an approved basis is Proposed.
- **TPG-07 — Applicability.** Include a type, level or platform only when it applies. Assess every type in the **Testing type catalogue** (TT-01 to TT-31): each is either selected in §5 with its approved basis, or listed in §6 with a justification. Selecting a type plans it; it never authorizes execution, tools or environments.
- **TPG-08 — Lane boundaries.** QA may plan **functional security checks** that trace to approved requirements (authentication, authorization/permission matrix, input validation, session expiry, error disclosure). A check that traces only to approved design (HLD/LLD), not to a `REQ-*`, is labelled Proposed. Specialized security assessment (SAST, DAST, dependency/container scanning, mobile VAPT, penetration testing) is SEC-owned via `security-review`; the plan references it as a dependency and does not plan it. Environments are OPS-owned; schedule and effort are PM-owned.
- **TPG-09 — Synthetic data.** Specify test data requirements using synthetic data only. Never include real personal data, credentials, tokens or secrets.
- **TPG-10 — Reference integrity and reconciliation.** Every REQ, AC, FLOW, SCR and `operationId` reference must resolve to an approved source record. No duplicate entries in any list or table. Reconcile template §3.3 counts using **unique REQ IDs** (each REQ counted once however many ACs, FLOWs or platforms it maps to). In-scope = `REQ-FR` + `REQ-NFR`; in-scope + out-of-scope = the applicable source total in the scope document; `Pending` is a subset of in-scope, never added to the total. Every in-scope REQ appears exactly once in §3.1 and once in §16. Fix any mismatch **in the plan** before handoff. A broken reference or count mismatch **in a source artefact** is not patched (TPG-15): raise a `Q-###` to its owner, mark affected rows `Pending`, list it in the handoff; the plan may still go to review.
- **TPG-11 — No downstream artefacts.** Do not produce `TC-###` test cases, test steps, automation scripts or skeletons, execution results, coverage evidence or defect records.
- **TPG-12 — Framework alignment.** Automation strategy follows existing paths and conventions: Playwright in `apps/web/e2e/`, Maestro in `apps/mobile/maestro/`, API tests in `apps/api/test/` using the repository's existing framework. If the API framework is not established, record it as a dependency; do not select or install one.
- **TPG-13 — Tools and MCP.** MCP is optional. Use only servers listed as `Active` in `mcp/README.md`, within their access rules. Do not install, configure or hardcode MCP servers. Without MCP, use native repository file access; a source that cannot be read is Pending, never assumed.
- **TPG-14 — Plan before writing.** Post a short plan and get confirmation before writing any file (Rule 06).
- **TPG-15 — Baselines and change.** Never edit an approved test plan, or any approved baseline, in place. Changes produce a new version and a new review (Rule 03). A scope change needs an approved `CR-###`; a clarification needs the new version approved and recorded in `APPROVALS_LOG.md`. A `Q-###` records the reason but **never by itself authorizes** a change to an approved baseline. Scope or design gaps go to their owners; QA does not patch them.
- **TPG-16 — No approval authority.** Do not approve the plan, record approvals for anyone, change `PROJECT_STATE.md` or advance any gate. "Ready for review" is not gate approval. No reviewer/approver workflow is defined (GOV-03); do not assume or grant one. If an approval of the plan is nevertheless recorded in `APPROVALS_LOG.md`, treat that version as Approved for TPG-15 and raise the authority question `To: BA`.
- **TPG-17 — No silent gaps.** Record every missing input, assumption, open `Q-###`, dependency and risk in the plan and in the handoff.

## Procedure
0. **Plan and confirm (TPG-14).** Post: output file and version, sources and versions, increment/CRs covered, known gaps and `Q-###` to raise, and verification (quality checklist). Wait for confirmation.
1. **Collect inputs.** Run pre-flight. Record each source and version (§1). List open `Q-###`, pending CRs, RAID items affecting the increment.
2. **Objectives and scope (§2–§3).** State test objectives traced to the increment's approved goals. List in-scope `REQ-FR-###` / `REQ-NFR-###` with their AC and FLOW references, and out-of-scope items taken verbatim from the scope document. Fill §3.3 from unique REQ IDs (TPG-10): in-scope + out-of-scope = source total; Pending ⊆ in-scope.
3. **Risk assessment (§4).** For each in-scope REQ or FLOW, record risk using the RAID scale (Probability L/M/H, Impact L/M/H) with a rationale. Derive testing priority P1–P3 using existing project criteria; if none exist, label the mapping Proposed. Ask the PM to log new risks in `RAID_LOG.md` (QA does not write it).
4. **Strategy (§5).** Using the **Testing type catalogue**, select applicable levels (smoke, sanity, integration, system, end-to-end, regression), platforms (web, mobile, API) and approach types (positive, negative, boundary, permission, error path, plus database, data integrity, UI/UX, localization and exploratory where applicable). Plan NFR types (performance family, functional security checks, accessibility, usability, compatibility, cross-browser, cross-device) only where a `REQ-NFR-###` or approved design element defines them. Undefined targets → Pending.
5. **Exclusions (§6).** List every type not selected, with justification (TPG-07).
6. **Automation (§7).** Classify planned coverage as manual vs automation candidate per platform and framework (TPG-12). State selection criteria as Proposed unless approved criteria exist. Do not claim automation exists.
7. **Environments and data (§8–§9).** State environment needs (from HLD/OPS), devices/browsers (from approved sources only), and synthetic data requirements: categories, volumes only where specified, privacy constraints, reset/refresh needs; where `test-data-management` is used, link each category to its register datasets. Unknowns → Pending to OPS/SA/BA.
8. **Roles, schedule and effort (§10–§11).** Map test responsibilities to pod roles; name people only from `TEAM.md`. Schedule and effort per TPG-05.
9. **Criteria and defects (§12–§14).** Write entry, exit, suspension and resumption criteria that are **observable** (a verifiable state, artefact or count), sourced from Rule 02 and approved artefacts, otherwise Proposed or Pending. Defect management uses the QA role severity scale, the `DEF-###` convention and the release rule (no open Critical/High). The QA role names the severity levels but does not define them: take definitions only from an approved project source, otherwise mark them Pending with a `Q-###`. In §17.1, the ID is the PM's RAID `D-###` once logged; until then, cite the `Q-###` that asked the PM to log it. Do not create new ID prefixes.
10. **Deliverables, reporting, traceability (§15–§16).** List deliverables (test plan, test cases, execution reports in `docs/roles/qa/test-cases/execution/`, defect list) and the reporting cadence/format from existing templates. Build REQ → AC → FLOW → planned level/type/platform traceability, with no `TC-###`.
11. **Dependencies, assumptions, risks (§17) and CR impact (§18).** Apply the **Change impact — approved CRs** procedure when CRs exist; otherwise mark §18 N/A.
12. **Validate and hand off.** Validate references and counts (TPG-10), labels (TPG-04), run the quality checklist, set `In review`, prepare the handoff. Do not advance the gate.

## Testing type catalogue
Canonical testing types for the QA skills, cited by TT ID. A definition, not an input, so `test-case-generation` can use it without an approved plan (GOV-04). A type can be planned, designed, reviewed and reported; executing it still needs the last-column conditions and `test-case-execution`. Nothing here sets a threshold, device or browser matrix, framework or mandatory type.

**How a type appears in test cases** (template 10 fields are single-valued; S-11):
- **Primary Type** — Positive, Negative, Boundary, Permission, Error path or NFR (unchanged).
- **Primary Platform** — Web, API or Mobile (unchanged).
- **Tag** — a non-exclusive coverage or test-set tag recorded in the coverage summary. Tags never add to any count and a case may carry several.
- **Derived** — read from existing fields (e.g. traces to `REQ-FR`).
- **Activity** — a run or session activity, not a test-case attribute.

| ID | Type | Category | In test cases | Plan section | Applies only when |
|---|---|---|---|---|---|
| TT-01 | Functional | Functional | Derived (traces to `REQ-FR`) | §5.3 | In-scope `REQ-FR` |
| TT-02 | Smoke | Functional | Tag `smoke` | §5.1 | Set defined by an approved plan; otherwise proposed |
| TT-03 | Sanity | Functional | Tag `sanity` | §5.1 | As TT-02 |
| TT-04 | Regression | Functional | Tag `regression` | §5.1 | Regression scope from the plan or a CR |
| TT-05 | Retesting | Functional | Activity (retest run) | §14 | A fixed defect on an identified build |
| TT-06 | Positive | Functional | Primary Type | §5.3 | Defined behaviour |
| TT-07 | Negative | Functional | Primary Type | §5.3 | Defined invalid inputs or states |
| TT-08 | Boundary | Functional | Primary Type | §5.3 | Defined limits |
| TT-09 | Permission | Functional | Primary Type | §5.3 | Approved roles matrix or AC |
| TT-10 | Error path | Functional | Primary Type | §5.3 | Defined failures |
| TT-11 | Web | Platform | Primary Platform | §5.2 | Web in scope |
| TT-12 | Mobile | Platform | Primary Platform | §5.2 | Mobile in scope |
| TT-13 | API | Platform | Primary Platform | §5.2 | Approved OpenAPI contract |
| TT-14 | Database | Platform / integration | Tag `database` | §5.3 | Approved database design (`ENT-###`); API-level verification first; direct access only when SEC and OPS explicitly authorize it, read-only by default (Rule 05); never production data changes |
| TT-15 | Integration | Platform / integration | Tag `integration` | §5.1 | Integration defined in HLD / LLD / OpenAPI |
| TT-16 | End-to-end | Platform / integration | Tag `e2e` | §5.1 | A complete approved `FLOW` |
| TT-17 | Data integrity | Platform / integration | Tag `data-integrity` | §5.3 | Approved data rules (AC, LLD, database design) |
| TT-18 | UI/UX | UI and compatibility | Tag `ui` (case cites `SCR`) | §5.3 | Approved screens; design review stays with UX |
| TT-19 | Cross-browser | UI and compatibility | Tag `cross-browser`; runs per browser are instances | §5.4 | Browser list from an approved source |
| TT-20 | Cross-device | UI and compatibility | Tag `cross-device`; runs per device are instances | §5.4 | Device list from an approved source |
| TT-21 | Compatibility | UI and compatibility | Tag `compatibility` | §5.4 | Approved OS / version / environment requirements |
| TT-22 | Accessibility | UI and compatibility | NFR, tag `accessibility` | §5.4 | Approved accessibility criteria (`REQ-NFR` or approved design standard) |
| TT-23 | Usability | UI and compatibility | NFR, tag `usability` | §5.4 | Approved observable usability criteria; otherwise exploratory only |
| TT-24 | Localization | UI and compatibility | Tag `localization` | §5.3 | Approved locales, formats and strings |
| TT-25 | Performance | Performance | NFR, tag `performance` | §5.4 | Measurable `REQ-NFR` thresholds, approved tool (ADR), OPS-approved environment, an owner (DEP-02) |
| TT-26 | Load | Performance | NFR, tag `load` | §5.4 | As TT-25, plus an approved workload profile |
| TT-27 | Stress | Performance | NFR, tag `stress` | §5.4 | As TT-26, plus approved expected behaviour beyond expected load |
| TT-28 | Spike | Performance | NFR, tag `spike` | §5.4 | As TT-27, for sudden load |
| TT-29 | Endurance | Performance | NFR, tag `endurance` | §5.4 | As TT-26, plus an approved duration |
| TT-30 | Exploratory | Other | Activity (charter session, no `TC-###`) | §5.3 | A charter traced to `REQ` / `FLOW`; findings need an approved expected behaviour to become defects |
| TT-31 | Functional security | Other | Tag `security` | §5.4 | TPG-08 checks; SAST, DAST, scanning, VAPT and penetration testing stay with SEC |

Rows for types without a fixed template row are added to the named table (rows only; no new tables or columns).

## Template compliance
`docs/templates/qa/13-test-plan.md` is the **single source of truth** for structure: header fields, label key, the 19 sections in order, every table and column. Copy it to `docs/roles/qa/test-cases/test-plan.md` and fill it in.

- All 19 sections are required. A section that does not apply states `N/A` with a justification; it is never deleted.
- Do not add, remove, rename or reorder sections, tables or columns. If the template cannot represent a required item, report it to the base-setup maintainer; do not modify the template.
- Every `Label` column uses one value from **Information labels**, with evidence in the `Source / rationale / Q-###` column.

**Header filling rules (Rule 03)**

| Field | Content |
|---|---|
| Version | `v0.1` for a new plan; next version per Rule 03 for changes after approval (TPG-15) |
| Status | `In review` at handoff; never set to `Approved` by the author |
| Author (role) | QA |
| Reviewers (roles) | `Pending — governance` (GOV-03) unless a reviewer workflow has been recorded in governance |
| Approval ref | Left empty; filled only after an approval is recorded in `APPROVALS_LOG.md` |
| Change reason | Empty for versions up to v1.0. After v1.0: the authorizing `CR-###`, or the `Q-###` behind an approved clarification version (TPG-15) |
| Increment / CRs | Increment name(s) from `PROJECT_STATE.md`; approved `CR-###` covered |

## Change impact — approved CRs
1. Confirm the CR is `Approved` in `CHANGE_REQUESTS.md` and the scope baseline version was bumped. Otherwise → stop; no planning for unapproved changes.
2. Identify affected REQs, AC, FLOW steps, NFRs, platforms and risks.
3. Update only the impacted plan sections in a new plan version; preserve unaffected content.
4. Define regression scope for the change, labelled Confirmed or Proposed.
5. Record the CR reference in the header and §18, and record each change in §18 with its change type (Added / Modified / Withdrawn).
6. Submit for review under existing governance; downstream test-case changes belong to `test-case-generation`.

## Output and traceability
- Write `docs/roles/qa/test-cases/test-plan.md`, and append the `Q-###` rows this skill raises to `docs/governance/QUERIES.md` (anyone may append, Rule 03). Do not write test cases, skeletons, other governance files or templates.
- Traceability stops at planned level/type/platform; `TC-###` mapping belongs to `test-case-generation`.
- Report: unique in-scope REQ count (FR / NFR), out-of-scope count, Pending count (subset of in-scope), excluded testing types, open `Q-###`, dependencies.
- If write access is unavailable, return the proposed content and state that no file was written.

## Relationship to other skills
- `test-case-generation` may use an approved plan as input: selected TT types (§5), exclusions (§6), regression scope and smoke/sanity sets drive case design and tags. Plan approval is **not** a prerequisite for it until governance makes it one (GOV-04).
- `test-case-review` checks cases against an approved plan's selected types; `test-automation` and `test-case-execution` use its automation approach and suites; `qa-reporting` and `quality-gate` use its approved exit criteria. None treat an unapproved plan as approved.
- `test-case-execution` reports against the plan's exit criteria where approved; otherwise Rule 02 verification criteria.
- `security-review` (SEC), `sprint-task-generation` (PM) and `deployment-validation` (OPS) own their content; the plan references them.

## Quality checklist
- [ ] Pre-flight passed (QA role, approved design, mandatory inputs); plan confirmed before writing.
- [ ] Template `13-test-plan.md` followed: header block and all 19 sections, tables and columns unchanged; non-applicable sections state N/A with reason.
- [ ] Every source listed with its approved version; every statement labelled with evidence.
- [ ] References resolve; no duplicates; §3.3 counts reconcile per TPG-10 (unique REQ IDs).
- [ ] Risk uses the RAID L/M/H scale; no invented scoring thresholds.
- [ ] Every excluded testing type has a justification.
- [ ] Functional security checks trace to approved requirements; specialized security testing referenced to SEC.
- [ ] Schedule and effort from an approved PM source, or `Pending PM` with `Q-###`.
- [ ] Entry, exit, suspension and resumption criteria are observable and sourced or labelled.
- [ ] Synthetic data only; no secrets or real personal data.
- [ ] No test cases, scripts, results or approvals produced.
- [ ] Approved baselines untouched; changes versioned with a reason.
- [ ] All gaps, assumptions, dependencies and `Q-###` recorded; `Review request` `Q-###` logged.

## Review and handoff
1. Set status `In review` ("ready for review" — not gate approval).
2. Log a `Review request` `Q-###` in `QUERIES.md` naming path, version, what to check, and all open `Q-###`, assumptions, Pending items and gaps (Rule 04).
3. Addressee: `To: BA` for routing, because no test plan reviewer/approver is defined in governance (GOV-03). Suggest — labelled Proposed — review input from SA (design alignment), PM (schedule/effort), SEC (security boundary) and OPS (environments).
4. Do not self-approve, record approvals or update `PROJECT_STATE.md`.
5. Rework is targeted to flagged sections (Rule 06).

## Restrictions and stop conditions
**Stop and report when:** any pre-flight item fails; the request introduces new or changed scope (→ `CR candidate` to BA); completing a section would require inventing data (→ Pending + `Q-###` instead); or someone asks to approve the plan, skip review, skip the plan confirmation (TPG-14), mark criteria met, edit an approved baseline in place, or plan without approved inputs (→ Type E, `Guardrail` `Q-###` to BA).

**Never:** write test cases, scripts, skeletons or results; edit approved baselines, other skills, templates, governance files or MCP configuration; use unapproved MCP servers; advance gates.

## Governance conflicts and external dependencies (tracked separately)
Open at drafting; not resolved by this skill; route through governance.

| ID | Item | Impact | Owner |
|---|---|---|---|
| GOV-01 | **Resolved (availability only):** `docs/templates/qa/13-test-plan.md` exists and is this skill's single source of structure. No approval process for templates is defined | Template changes are not governed by a recorded approval | Base-setup maintainer |
| GOV-02 | Test plan not listed in Rule 02 planning criteria or in `role-qa-engineer` "What you own" | Plan is not a planning prerequisite; ownership is implicit | Base-setup maintainer / BA |
| GOV-03 | No reviewer or approver defined for the test plan | Plan cannot reach `Approved` under current governance | BA (governance) |
| GOV-04 | `test-case-generation` references the plan only as a supplementary input; plan approval is not a planning prerequisite | Possible overlap with its §1 Scope of testing | Base-setup maintainer |
| GOV-05 | `mcp/README.md` does not list this skill for any server | MCP use limited to general access rules | Base-setup maintainer |
| DEP-01 | API test framework in `apps/api/test/` not established | API automation strategy remains Pending | SA / DEV |
| DEP-02 | No role owns performance/load testing | Performance strategy Pending unless assigned | BA / SA |
| DEP-03 | All MCP servers `Not configured` | Skill relies on native file access | OPS |
| DEP-04 | No project-level test priority criteria | P1–P3 mapping labelled Proposed | QA / BA |
