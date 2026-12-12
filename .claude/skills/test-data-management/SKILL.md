---
name: test-data-management
description: Proposed QA-owned skill. Generates synthetic test data from approved scope, acceptance criteria and field rules; validates it statically rule by rule (intent versus outcome); maps records to test cases and scripts; versions the register with history and impact lists; and records per-record, per-environment, per-build readiness with evidence. Never changes test cases, expected results, scripts, gates or approvals. Use when QA needs a test data register, data validation, data-to-TC mapping or data readiness before execution.
---

# Skill: Test data management

**Owner:** QA · **Stage:** supports Planning (design) and Build/Verification (readiness) — adds **no** readiness criterion · **Status: Proposed — not governance-approved.** IDs and templates are Proposed until the governance decisions listed under TDM-04 are recorded; client-project adoption is disabled until then. · **Templates:** `docs/templates/qa/supporting/test-data-register.md`, `docs/templates/qa/supporting/test-data-readiness.md` · **Output:** a register (and readiness records) returned in the session unless a write route is approved (TDM-02).

## Objective
Give every test case synthetic, traceable, validated data, and prove — per record, environment, build and run — that the data is usable before execution. Data supports approved test cases; it never redefines them.

## Modules
| Module | Purpose | Writes |
|---|---|---|
| **Generation** | Synthetic records from approved scope, AC and field rules | Register records |
| **Validation** | Static rule-by-rule check; intent versus outcome | Findings `TDF-###` |
| **Mapping** | Record → TC → script links | Register mapping section |
| **Versioning** | Lifecycle, history, withdrawal, impact list | New register version |
| **Readiness** | Runtime verification per record, environment, build, run | `READY-…` records |

## Identifiers (all permanent, never reused; Proposed until Rule 03 has a row)
| Concept | Format | Changes when |
|---|---|---|
| Dataset ID | `TD-001` | New entity, screen, API operation, platform or purpose |
| Record ID | `TD-001-R01` | Different intent or rule |
| Record revision | `Rev 1` | Value or format correction, same intent and rule |
| Register version | `v1.0` | Any change to the register file |

Also: finding `TDF-###`; readiness file `READY-<build>-<env>-<YYYY-MM-DD>[-nn].md`; run label = the execution report ID, or `RUN-<build>-<env>-<nn>` until a report exists.

## Responsibility boundaries
| Skill | Owns | This skill never |
|---|---|---|
| `test-case-generation` / `-review` | Test cases, expected results, review | Edits cases or expected results |
| `test-automation` | Scripts | Edits scripts |
| `test-case-execution` | Runs, results, defects | Records or alters a result |
| **`test-data-management`** | Data records, validation, mapping, versions, readiness | — |
| OPS / authorized data owner | Provisioning and reset in environments | — |

## Inputs (TDM-01 detail)
| Module | Mandatory |
|---|---|
| Generation | Approved scope, AC and field rules (LLD, OpenAPI or AC); the increment's sprint plan approved (Rule 02) or an approved CR |
| Validation | A register draft and the same rules |
| Mapping | The register and TCs at least `In review` |
| Versioning | An existing register; a `CR-###` or `Q-###` reason for any change to an In review or Approved version |
| Readiness | A frozen register version, a deployed build and an agreed non-production environment (Build or Verification stage) |

## Pre-flight — stop if any fails
1. Active role is **QA** (in `solo` delivery mode, per `PROJECT_CONFIG.md`). Otherwise decline (Type D), `Q-###` `To:` QA.
2. Rule 01 five checks pass for the requested activity; the inputs above exist and are approved or at the stated status.
3. The request is Phase 1 work (TDM-04).

Failures use the Rule 01 "NOT ACCEPTED" format and log a `Q-###` before replying. A failed input blocks that module only.

**Enforcement.** The Web Sign-off hook (`validate-web-signoff.mjs`) blocks the whole skill until Web Sign-off validates, as for the other QA work skills: every module's inputs are handover artefacts. The hook sees only the skill name, so the per-module prerequisites above (sprint plan approved, TC status, frozen register, deployed build) are enforced by this pre-flight, not by a hook.

## Mandatory rules

### A. Authority and inputs
- **TDM-01 — Inputs.** Each module needs its inputs above. A missing input fails that module only: decline in the Rule 01 format and raise a `Q-###`; never fill the gap.
- **TDM-02 — Authority.** Write only registers, datasets and readiness records, and only through a write route recorded in governance (otherwise return the content in the session). Never change test cases, expected results, scripts, `apps/**`, stage status or anyone's sign-off. QA specifies and verifies data; provisioning and reset stay with OPS or the authorized data owner.
- **TDM-03 — Synthetic data and credentials.** Synthetic data only (Rule 05); real-looking personal data or a literal credential is rejected. Record credentials as references (`env:NAME`, names agreed with OPS). The session never reads or prints a secret; for credential-bearing records the human or automation verifies at run time and the session records only the outcome.
- **TDM-04 — Status and scope.** Everything here is Proposed and adds no mandatory Planning or Verification readiness criterion. Pending governance: Rule 03 row for `TD-###`; register approval route; data owner in `TEAM.md`; template paths and write route; evidence location; `env:` naming. Until recorded, no client-project adoption. Phase 2 (volume or performance data, masked or production-derived data, automated provisioning or reset, CI seed tooling, generator libraries, cross-project datasets, fuzzing, gate changes) is declined.
- **TDM-05 — Activity selection.** If the request names no activity, ask with `AskUserQuestion`: single-select, no default, no "(Recommended)" label. First question: Generate, Validate, Map or Version, Readiness. If Map or Version: second question Mapping, Versioning, Both. A request naming exactly one activity skips the dialog. A request naming several runs them in the stated order under one plan, no dialog. **Before a multi-activity run, check once, at plan time, the inputs of every activity (TDM-01) including outputs of earlier ones in the chain; if any is missing, nothing in the chain starts — the plan names the activity and the missing input, and a `Q-###` goes to the role that must supply it.** Other, cancel, dismiss, an empty or non-naming answer or a tool error is not a selection: ask once more, then use a plain-text question; nothing runs without a valid selection. The dialog never selects an approval, severity or readiness verdict, and pre-flight and the tool call are never blocked. Post the plan and get confirmation before writing (Rule 06).

### B. Identification
- **TDM-06 — IDs.** Keep the four concepts distinct in every output. Before allocating, scan the register **and its history** (Withdrawn, Superseded, earlier versions) and open branches. An ID that appears anywhere in history is never reallocated. If two branches claim the same ID, the first claimant keeps it; the later claim is flagged as a conflict finding, gets a new ID and a `Q-###` is raised.
- **TDM-07 — Retention.**

| Change | Dataset ID | Record ID |
|---|---|---|
| Value/format correction, same intent and rule | Keep | Keep, revision +1 |
| Different intent or rule | Keep | New ID; old one Superseded |
| New entity, purpose, screen, API operation or platform | New ID | New IDs |
| Removed | Withdrawn | Withdrawn |
| Split or merge | New IDs; originals Withdrawn | New IDs; mapping history kept |

### C. Generation
- **TDM-08 — Source.** Every record cites an approved `REQ`, `AC` and field rule. A missing or conflicting rule leaves that record `Blocked-by Q-###`; the rest proceeds (TDM-16).
- **TDM-09 — Intent classes.** Valid, Boundary-valid, Boundary-invalid, Intentional-invalid. Generate boundaries only where an approved limit exists.
- **TDM-10 — Intentional-invalid.** State the exact rule violated, the approved rejection source and the negative-test purpose. Single fault by default; multi-fault must be declared.
- **TDM-11 — Platform shape.** Web, Mobile or API: state how data is supplied, without inventing selectors, screens or endpoints.
- **TDM-12 — Classification.** **Stateless:** supplied as input, no environment precondition. **Stateful:** needs any environment precondition — including an absent value, a uniqueness condition or created state. Reuse is **Reusable** or **Single-use**; a record whose use consumes or creates state is Single-use, and Single-use implies Stateful.

### D. Validation (static)
- **TDM-13 — Static checks.** A documented rule-by-rule check against the approved rules: mandatory fields, types, formats, length, range, enumerations, uniqueness, cross-field and business rules, referential consistency. It is **static**: it never claims a system accepted or rejected the data, and never produces "Verified" or "Ready" — those come only from runtime verification in Readiness (TDM-28). Label every result static or runtime.
- **TDM-14 — Intent versus outcome.** Compute the rule outcome independently of the declared intent. A mismatch is a generation defect. An invalid record that violates exactly its declared rule is **not** a defect.
- **TDM-15 — Negative-purpose fitness.** For each invalid record confirm: it violates only the declared rule (unless multi-fault is declared); other fields are valid so the fault is not masked; the rejection source exists and matches; the data reaches the rule under test. Failing any is a generation defect.
- **TDM-16 — Gaps.** An unsupported or ambiguous rule → finding plus `Q-###`. Block only the affected records and the TCs that depend on them.
- **TDM-17 — Findings.** `TDF-###` with severity (Rule 04), source, record and proposed fix.

### E. Mapping
- **TDM-18 — Register as mapping source, never an override.** The register is the authoritative record→TC→script mapping. Mapping is many-to-many. A `TD` reference in a TC's "Test data (synthetic)" field is optional, added only at the TC's next natural revision. **A register mapping never overrides an approved TC.** If the register and an approved TC disagree, report the conflict, block execution of the affected TCs, raise a `Q-###` to the owners, and edit neither document; execution stays blocked until a new register version or a TC revision resolves it. Legacy free-text data and scripts with inline data stay valid and are never converted automatically.
- **TDM-19 — Reuse.** Reuse a record only where intent, rule and class fit. A change to a reusable record lists every mapped TC.
- **TDM-20 — Pinning.** A TC pins only to a register version that is **Approved**, or **In review** where validation use is explicitly authorized (cite the authorization). Drafts are never pinnable. A pinned version is frozen; its content never changes silently.
- **TDM-21 — Traceability.** `REQ → AC → FLOW/operationId → TD record → TC → script`. A record with no parent is an orphan finding.

### F. Versioning
- **TDM-22 — Lifecycle and approval.** Register versions: Draft → In review → Approved → Superseded. Review is by an independent reviewer who is not the author (team mode; solo per `PROJECT_CONFIG.md`). Each role records only its own sign-off. BA approval authority is **not assumed**: until governance confirms the route, never label a register "Approved"; the highest label is "In review — approval route pending". An In review version is usable only as TDM-20 allows.
- **TDM-23 — Baseline membership and history.** Per version each record is Included, Excluded (`Blocked-by Q-###`), Withdrawn, or Superseded-by `<ID>`. Blocked and Withdrawn records stay in the register and its history. Only Included records are pinned or executed against.
- **TDM-24 — Change handling.** Draft: correct in place, raise the version, keep a history entry. In review or Approved: never edit in place; create `test-data-register-v<X.Y>.md`, leave the old file unchanged (Superseded once the new one is approved). A `CR-###` or `Q-###` is required.
- **TDM-25 — Withdrawal.** Keep the ID, reason, version and reference; flag mapped TCs; never reuse the ID.
- **TDM-26 — Impact list.** On a change to an Included record, a TC revision or a CR, list affected TCs and scripts (`TA-12` mapping) with old and new revisions. Never edit TCs or scripts; TCs follow `test-case-generation`, scripts follow `TA-13` under a task.

### G. Readiness (runtime)
- **TDM-27 — Scope.** Evaluate per record, environment, build and run; never inherit across them. Non-production only; production is refused.
- **TDM-28 — Flow.** The only basis for "Verified" or "Ready" is **runtime verification** in a named environment with evidence. Stateless: no provisioning; needs Included, passed static validation and a frozen register version (record its status). Stateful: Generated → Provisioned → Verified; the initial-state spec names entities, values, relationships and preconditions; provisioning is by an authorized route; verification by UI, authorized API or authorized read-only query. Never Ready before Verified.
- **TDM-29 — Outcomes.** **Ready:** stateless as above, or stateful and verified. **Not Ready:** a known corrective action is pending. **Blocked:** external information, decision or dependency needed — `Q-###` and owner mandatory.
- **TDM-30 — Evidence, append-only.** Record verifier, timestamp, environment, build, method and evidence reference. Never Ready without evidence. With no approved evidence location, cite a CI or report link and raise a `Q-###` to OPS. Readiness records are append-only; a re-check creates a new record citing the previous one.
- **TDM-31 — Single-use and reuse.** Verify a Single-use record **before every consuming attempt, including a retry within the same run**; once consumed it is Not Ready until reset and re-verified. Verify Stateful records before each reuse in a new run. A new build or an environment refresh invalidates earlier verification.
- **TDM-32 — Handoff.** Cite the readiness record in the `test-case-execution` run plan (TCE-01 data set, TCE-02 data check). Raise a `Q-###` only for Not Ready or Blocked items needing another role; affected TCs follow TCE-06. Never alter a TC result.

## Procedure
0. Pre-flight; select the activity (TDM-05); validate chain dependencies; post the plan and get confirmation.
1. **Generate:** per approved rule, create records (TDM-08 to 12); list Blocked records with their `Q-###`.
2. **Validate:** run TDM-13 to 17; return findings; fix generation defects before mapping.
3. **Map / Version:** TDM-18 to 26; return the mapping, the new version and the impact list.
4. **Readiness:** TDM-27 to 31 for each record in the agreed environment and build; append records.
5. Check the output against the checklist and hand over (TDM-32). Handoffs follow Rule 04: list open questions, assumptions and gaps.

## Quality checklist
- [ ] Synthetic only; credentials by reference; no secret read or printed.
- [ ] Every record cites `REQ`, `AC` and rule; four identifiers distinct; no historical ID reused.
- [ ] Static and runtime results labelled; nothing "Verified" without evidence.
- [ ] No TC, script, expected result or result edited; register/TC conflicts reported and execution blocked.
- [ ] Register status never above "In review — approval route pending" unless governance confirms.
- [ ] Register and readiness files contain no `### TC-` headings.
- [ ] No client-project adoption; no Phase 2 content.
