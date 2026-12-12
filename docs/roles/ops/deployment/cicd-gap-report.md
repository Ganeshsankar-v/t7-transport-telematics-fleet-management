# CI/CD production-readiness review — gap report

| Field | Value |
|---|---|
| Project | TZ AI Pod — Base Setup (copied into every client project) |
| Version | v0.1 |
| Status | Draft |
| Author (role) | OPS |
| Reviewers (roles) | REV (workflows), SEC (security findings), SA (architecture findings), BA (readiness, open decisions) |
| Approval ref | Pending — review on PR #3 |
| Change reason | First version — WS10 production-readiness review |
| Template | None matches |
| Date | 2026-12-04 |

> Owner: OPS · Scope: everything on `feature/WS10-ci-cd-pipelines` — five workflows, `dependabot.yml`, the `pipeline-setup` skill, the workflows README and the documents in `docs/roles/ops/deployment/`. Overview: [guide](ci-cd-pipeline-guide.md).

## 1. Readiness assessment
**Not ready for a client project yet. Ready for review.**

- The pipeline design is complete for the stack in `CLAUDE.md` (GitHub Actions, SonarCloud after approval, ECR, ECS Fargate, OIDC, KMS, Secrets Manager, Google Play, App Store Connect).
- Every Critical and High finding below is either **implemented** or **documented with an owner**.
- What is still missing is **evidence**:
  - nothing has run against real apps or AWS;
  - `actionlint` has not been run;
  - seven decisions block the first production deploy or a pipeline sign-off (§7).

**It can go to production once all three of these hold:**
1. the [validation checklists](cicd-validation-checklists.md) are worked through in a real project, with run links;
2. Q-005, Q-006 (only if SonarCloud is wanted), Q-012, Q-015, Q-018 and Q-019 are answered;
3. REV, SEC, SA and BA have reviewed and signed off on PR #3.

Status labels used below:
- **Implemented**: in a workflow and behaviour-tested locally against stubs.
- **Implemented (untested)**: in a workflow, but not executable here.
- **Documented**: a procedure or a recommendation, with no automation.
- **Open**: waiting on a `Q-###`.

## 2. Findings
| # | Severity | Area | Finding | Resolution | Status |
|---|---|---|---|---|---|
| C1 | **Critical** | Deploy | Smoke tests failing **after** ECS reported the service stable left the faulty revision serving traffic. The job only printed a rollback command | Automatic rollback to the revision recorded before the deploy. It runs on any failure after the service changed, then verifies revision, `COMPLETED`, task count and health, measures the duration and raises an `INCIDENT` annotation. An unverified rollback fails the job loudly | Implemented; whether production may use it is Q-019 |
| H1 | High | Governance | Production release approvals were only a manual pre-check by OPS | Production now requires `release_version`. The workflow reads `APPROVALS_LOG.md` from the branch it runs on and needs approval rows matching `release_version` for BA and Client. **During this review the first version matched `REL-1.2.1` against `REL-1.2.10`, and ignored a later `Rejected` row. Both are fixed:** exact word match, and the last row for each role decides | Implemented |
| H2 | High | Governance | Workflow files and `.claude/**` can change with any approver's review | CODEOWNERS naming OPS and SEC for workflows, with code-owner review required | Documented; blocked by `TEAM.md` (Q-002 → Q-020) |
| H3 | High | CI testing | No API integration, database or contract tests, and no migration test | ci-api starts a throwaway database container (`API_DATABASE`, `CI_DB_IMAGE`), then runs `migration:check` (up, down, up) and `test:e2e` | Implemented (untested — no app); image policy and contract tool are Q-016 |
| H4 | High | Supply chain | The signed SBOM attestation was created but never checked before deploy | `cosign verify-attestation --type cyclonedx` runs together with the signature check before every deploy | Implemented (untested — no KMS key) |
| H5 | High | Database | No migration procedure | [Migration procedure](database-migration-procedure.md) covers review, approval, backup, backup verification, execution, validation, restore, expand-and-contract and zero downtime. The pipeline never runs migrations | Documented; architecture is Q-015 |
| H6 | High | Operations | No monitoring, alarms or post-release observation | Observation window in the deploy job: production defaults to 15 minutes and checks health, revision, tasks and CloudWatch alarms. The [monitoring procedure](monitoring-and-incident-response.md) proposes signals and thresholds | Window implemented; alarms need an infrastructure task; values are Q-018 |
| M1 | Medium | CI testing | No test reports kept | JUnit, coverage, Playwright and Xcode results uploaded with `if: always()` and kept 30 days | Implemented |
| M2 | Medium | CI testing | No web end-to-end tests; iOS was only built, not tested | Playwright `test:e2e` in ci-web; `xcodebuild test` on a simulator (`IOS_TEST_DESTINATION`) | Implemented (untested) |
| M3 | Medium | Mobile | One shared build number cannot follow two stores that each have builds uploaded by hand | Per-platform offsets `ANDROID_BUILD_NUMBER_OFFSET` and `IOS_BUILD_NUMBER_OFFSET`, capped below Google Play's limit | Implemented |
| M4 | Medium | Mobile | Signing was not validated before upload | Android: `jarsigner -verify -strict` and the certificate fingerprint must equal `ANDROID_UPLOAD_CERT_SHA256`. iOS: Distribution identity present; profile bundle ID matches and is not expired; IPA bundle ID, version, build number and `codesign --verify` | Implemented (untested — no JDK, certificates or Xcode project) |
| M5 | Medium | Audit | The deployment record did not name the approver or the release | `deploy-record.json` now records the release, the approvers (from the run's approvals API), automatic rollback and its duration | Implemented (untested — needs a real run) |
| M6 | Medium | Audit | No retention policy. An ECR lifecycle policy could delete images needed for rollback | [Guide §8](ci-cd-pipeline-guide.md#8-artifacts-retention-and-traceability): retention table, a lifecycle rule that never expires referenced or tagged images, and the trace chain | Documented; periods are Q-014; lifecycle policy needs an infrastructure task |
| M7 | Medium | Governance | Nothing updated the pinned action SHAs | `.github/dependabot.yml` (github-actions, weekly, grouped) | Implemented; add npm and gradle when the apps exist |
| M8 | Medium | Mobile | The package name and versionCode inside the AAB are not checked | Not implemented: it needs `bundletool`, which is not in the stack. Google Play rejects a mismatch or a reused versionCode at upload | Documented in the [mobile runbook](runbook-mobile-release.md) |
| M9 | Medium | Security | No MobSF, no mobile dependency scan beyond Dependabot, no DAST in the pipeline, no SLSA build provenance | Not wired. MobSF and DAST are SEC decisions; provenance is a SEC recommendation | Open — Q-012 |
| L1 | Low | Workflows | The three `changes` jobs had no timeout; 30 minutes was tight for CI with e2e | 5 minutes for `changes`; 45 for ci-web and ci-api | Implemented |
| L2 | Low | Workflows | Branch filter `release/**` disagreed with Rule 05's `release/x.y.z` | `release/*` everywhere | Implemented |
| L3 | Low | Docs | Names written as shorthand (`ECR_REPOSITORY_WEB` / `_API`) | Full names in the README. All 43 `vars`/`secrets` names and the 5 deploy inputs are cross-checked against it | Implemented |
| L4 | Low | Governance | The release-approval check accepts `Approved with conditions` | Rule 03 permits it, but the conditions are not checked automatically | Open — Q-019 |
| L5 | Low | Tooling | The release-approval check was tested only with BSD awk (macOS); the runner uses a different awk | POSIX features only (`split` with a regex, `tolower`) | Unverified until the first production run |

## 3. Documentation conflicts (task §2)
| # | Conflict | How it is resolved | Status |
|---|---|---|---|
| 1 | Draft status vs "approved through PR #3" | Guide header says "Pending — review on PR #3". Every document is Draft. No approval is claimed anywhere | Resolved |
| 2 | AWS vs DigitalOcean | The pipeline follows the hosting the session owner chose (AWS). The `CLAUDE.md` placeholder still lists both. Nothing was changed for DigitalOcean | **Open — Q-005 (SA ADR)** |
| 3 | SBOM kept 30 vs 90 days | Both are right, for different things: the CI SBOM is PR evidence (30 days); the deploy SBOM is a release record (90 days, plus a signed attestation in ECR for the image's life). See guide §8 | Resolved; final periods are Q-014 |
| 4 | Android signing variable names | `ANDROID_KEYSTORE_BASE64` is a secret, decoded to `ANDROID_KEYSTORE_PATH` at runtime; then `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` and the new `ANDROID_UPLOAD_CERT_SHA256`. Workflow, README, skill contract and runbook are aligned | Resolved |
| 5 | Mobile version and build-number strategy | `version` input → `VERSION_NAME` / `MARKETING_VERSION`. Build number = run number + platform offset → `VERSION_CODE` / `CURRENT_PROJECT_VERSION` | Resolved |
| 6 | `release/*` vs `release/**` | `release/*` (Rule 05: `release/x.y.z`) | Resolved |
| 7 | Rollback by image tag vs task definition revision | Both are kept on purpose. `image_tag` returns to an earlier image with today's configuration and passes every check. `rollback_revision` restores an exact earlier image **and** configuration. [Runbook §6](runbook-deploy-and-rollback.md#6-manual-rollback) | Resolved |
| 8 | Workflow implementation vs documented capabilities | The documents describe only what is wired. Anything not wired is listed as such: MobSF, DAST, provenance, Firebase, external notifications, AAB contents | Resolved |
| 9 | KMS permissions for signing and verifying | Only the dev role gets `kms:Sign`, plus `kms:GetPublicKey`. uat and production get `kms:GetPublicKey` only: cosign verifies locally with the public key, so `kms:Verify` is not granted. See [IAM §4](aws-iam-oidc.md) | Resolved in documentation; SEC to ratify (Q-012) |
| 10 | Different scanning requirements across documents | One table, in [checklists §1](cicd-validation-checklists.md#1-security-scans-and-blocking-thresholds-single-source). The README, skill and guide now link to it | Resolved; thresholds still need SEC ratification (Q-012) |

## 4. Coverage of the review scope
| Area | Implemented | Documented only | Not done / open |
|---|---|---|---|
| CI testing | lint, types, unit + coverage 80/70, web e2e, API integration/DB/migration, iOS simulator tests, reports, Docker build | regression and test-data approach (Q-017) | component tests rely on `test:cov` per the React standards; contract-test tool (Q-016); flaky-test policy (Q-017) |
| Security | Semgrep, npm audit, Trivy (CI + pre-push), SBOM, KMS signing, signature and attestation verification, SHA pinning, no injection, fork isolation, least privilege, OIDC | secret scanning and push protection, exceptions process, IAM least privilege | MobSF, DAST, provenance (Q-012); SonarCloud off (Q-006) |
| Docker / AWS | build once, digest promotion, immutability check, circuit-breaker detection, deploy concurrency, 90-minute timeout | Dockerfile checklist, ECR lifecycle, task definitions, Secrets Manager, CloudWatch | no Dockerfiles exist yet (WS2); no AWS resources (needs a task) |
| Deploy and rollback | dev automatic; uat/production approvals; release approval check; health, smoke, observation; automatic rollback with timing; manual rollback by tag or revision | runbook, rehearsal, incident steps | external notifications (Rule 05 approval) |
| Database | migration check in CI | full procedure | architecture (Q-015) |
| Mobile | preflight, per-platform numbering, signing/profile/IPA checks, Play staged rollout behind approval, TestFlight upload | store setup, staged/phased rollout, halt procedure | AAB contents check; App Store submission stays manual by design |
| Monitoring | observation window with alarms | signals, thresholds, severities, incident flow, recovery checklist | alarms and SNS (infrastructure task; Q-018) |
| Artifacts and audit | deployment record (release, digest, revisions, approvers); SBOM artifacts | retention table, trace chain | retention decisions (Q-014) |
| Governance | concurrency, timeouts, caching, Dependabot, input validation, environment gating | branch protection, settings and reviewer read-backs | CODEOWNERS (Q-020) |

## 5. Validation executed (2026-12-04, on the author's macOS machine)
| Check | Command / method | Result |
|---|---|---|
| YAML syntax | `ruby -ryaml` `YAML.load_file` on 5 workflows + `dependabot.yml` | 6/6 parsed |
| Action pinning | every `uses:` must end in a 40-character SHA | 0 unpinned |
| Script injection | `${{` inside any `run:` | 0 of 60 scripts |
| Shell syntax | `bash -n` on every extracted `run:` script | 60/60 pass |
| Permissions | workflow and job `permissions` listed | `contents: read` on all 5 workflows; extras only in deploy (`id-token: write`, `actions: read`) and mobile preflight (`checks: read`) |
| Untrusted triggers | grep `pull_request_target`, `workflow_run` | none |
| Names | every `vars.*` / `secrets.*` and deploy input present in the README | 43/43 names, 5/5 inputs |
| Links | relative links and anchors in the README, skill and `docs/roles/ops/deployment/` | all resolve (re-checked after this report was written) |
| Deploy plan | stubbed run: 8 cases (production with/without and malformed `release_version`, production rollback, uat without/short tag, non-numeric revision, dev) | 8/8 as expected |
| Release approval check | stubbed log: 7 cases (both approved, client missing, `REL-1.2.10` vs `REL-1.2.1`, later Rejected, non-matching release rows, with conditions, OPS signing) | 7/7 after the fix (case 3 matched wrongly before) |
| Observation window | fake clock: 9 cases (production default 15 min, uat 0, invalid values, health failure at minute 4, revision changed, 1 of 2 tasks, alarm firing, no prefix) | 9/9 |
| Automatic rollback | stubbed AWS: verified, rollout FAILED, unhealthy, no previous revision | 4/4 (correct exit codes and `AUTO_ROLLBACK` values) |
| Mobile build numbers | 5 cases (two platforms, unset, negative, over the limit) | 5/5 |
| Earlier session (not re-run, those steps unchanged) | immutability, promotion-gate digest mismatch, digest resolution, rollout verification (circuit breaker, IN_PROGRESS, 1 of 2), ci-mobile check-run expression | passed then |
| GitHub CI on PR #3 (earlier commit) | runs 47313657141, 47313656954, 47313656938 | `changes` passed; ci-* skipped correctly (no apps) |

**Not executed** (needs actual apps, AWS or tools that are not available):
- `actionlint`: installing it was not authorized in this session.
- Docker builds and Trivy (no Docker, no Dockerfiles).
- Unit, e2e and coverage enforcement (no apps).
- Semgrep and npm audit failure conditions.
- cosign signing, verification and attestation (no KMS key).
- ECR/ECS deploy, digest promotion and rollback on AWS.
- GitHub environment approvals.
- Android signing check (no JDK here).
- iOS identity, profile and IPA checks (no certificates or Xcode project).
- Play and TestFlight uploads.

## 6. Manual configuration (per project, under a task)
GitHub:
- branch protection and required checks;
- secret scanning and push protection;
- Actions policy;
- five environments with reviewers from `TEAM.md`;
- variables and secrets exactly as named in the [README](../../../../.github/workflows/README.md);
- CODEOWNERS (Q-020).

AWS:
- OIDC provider and roles;
- ECR repositories with a lifecycle policy;
- KMS signing key;
- ECS clusters, services and task definitions;
- Secrets Manager entries;
- CloudWatch log groups and alarms, plus the SNS topic.

Stores:
- Play Console app and first manual upload;
- service account;
- upload keystore and its fingerprint;
- App Store Connect app;
- API key;
- distribution certificate and profile.

SonarCloud: only after Q-006.

## 7. Open decisions
The full list, with owners, is in [guide §11](ci-cd-pipeline-guide.md#11-open-decisions). These block the first production deploy or a sign-off:

| Q | Owner | Decision |
|---|---|---|
| Q-005 | SA | hosting |
| Q-012 | SEC | scanners and thresholds |
| Q-015 | SA | migrations |
| Q-016 | SA | CI database and contract tests |
| Q-018 | SA, BA, PM | monitoring |
| Q-019 | BA | automatic rollback and release approval format |
| Q-002 → Q-020 | PM | team and CODEOWNERS |

## 8. Remaining risks (for the PM's RAID log)
| Risk | Impact | Mitigation |
|---|---|---|
| Workflows not yet run end to end; `actionlint` not run | An error is found only in the first real project | Run `actionlint` in REV review; prove each item in the checklists in the first project |
| Automatic rollback cannot undo a database change | Rollback leaves the app and schema mismatched | Expand-and-contract only; destructive changes separately approved (migration procedure) |
| Release approval check depends on how the BA writes rows | A valid approval is not recognised and production is blocked (fails safe) | Q-019 confirms the format |
| Retention not agreed | Evidence lost after 90 days | Copy run URLs into the release document; Q-014 |
| Workflow changes without CODEOWNERS | A weakened check merges with one approval | REV rule: reject any change that weakens a check; Q-020 |
| No external alerting | Production alarms noticed late outside working hours | Observation window plus a 24-hour watch; Q-018 |
