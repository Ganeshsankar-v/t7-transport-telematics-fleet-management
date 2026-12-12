# CI/CD Pipeline Guide

| Field | Value |
|---|---|
| Project | TZ AI Pod — Base Setup (copied into every client project) |
| Version | v0.2 |
| Status | Draft |
| Author (role) | OPS |
| Reviewers (roles) | REV, SEC, SA, BA |
| Approval ref | Pending — review on PR #3 |
| Change reason | v0.2: production-readiness review — automatic rollback, observation window, release-approval check in the workflow, API integration and e2e tests, retention and traceability, document map (supersedes v0.1, never approved) |
| Template | None matches (template 12 is per release); structure follows the base-setup HLD |

> Owner: OPS · Related: [`pipeline-setup` skill](../../../../.claude/skills/pipeline-setup/SKILL.md) (OPS procedure, CI contract, AWS checks) · [workflows README](../../../../.github/workflows/README.md) (exact check, environment, secret and variable names) · [`deployment-validation` skill](../../../../.claude/skills/deployment-validation/SKILL.md) (release readiness)
>
> This guide explains **how the pipelines work and how each role uses them**. It does not repeat names, thresholds or procedures — each lives in exactly one file (document map below), so they cannot drift apart.

**Status of what is described here.** The workflows are on `feature/WS10-ci-cd-pipelines` (PR #3). Several choices are recommendations awaiting their owners (section 11). Until the apps exist (workstream 2) the CI jobs skip, and nothing has been deployed to AWS.

### Document map — one home per fact
| Fact | Single home |
|---|---|
| Check, environment, secret, variable and input **names** | [workflows README](../../../../.github/workflows/README.md) |
| Scan tools, **blocking thresholds**, quality and security checklists | [validation checklists](cicd-validation-checklists.md) |
| OPS setup procedure and the CI contract apps must meet | [`pipeline-setup` skill](../../../../.claude/skills/pipeline-setup/SKILL.md) |
| AWS IAM, OIDC trust, KMS, ECR, Secrets Manager | [AWS IAM and OIDC](aws-iam-oidc.md) |
| Deploy, promotion, rollback steps | [deploy and rollback runbook](runbook-deploy-and-rollback.md) |
| Mobile store releases | [mobile release runbook](runbook-mobile-release.md) |
| Database migrations | [migration procedure](database-migration-procedure.md) |
| Alarms, observation, incidents | [monitoring and incident response](monitoring-and-incident-response.md) |
| Release validation | [`deployment-validation` skill](../../../../.claude/skills/deployment-validation/SKILL.md) |
| Review findings and readiness | [gap report](cicd-gap-report.md) |
| How it all fits together | this guide |

---

## 1. Summary
- Every pull request runs **three required checks** — `ci-web`, `ci-api`, `ci-mobile` — covering lint, types, tests with coverage limits, builds, dependency, container and code security scans.
- A merge to `develop` builds each changed app's Docker image **once**, scans it, signs it and deploys it automatically to **dev**.
- The **same image** (identified by its digest) is promoted to **uat** with QA or BA approval, then to **production** with approval by the authorized approvers, only after BA and Client release approvals are recorded. Nothing is rebuilt on the way.
- Every deploy is **verified**: the new version must actually be running, healthy, pass smoke tests and, in production, stay healthy through an observation window. If any of that fails after the service changed, the pipeline **rolls back automatically** to the recorded revision and verifies the rollback.
- Production is refused unless BA and Client release approvals for the given `REL-x.y.z` are in `APPROVALS_LOG.md`.
- Mobile apps are released by hand-triggered workflows to **Google Play** and **App Store Connect / TestFlight**, only for commits that passed CI.
- No AWS keys are stored anywhere: GitHub signs in to AWS with short-lived credentials (OIDC).

## 2. The workflows at a glance
| Workflow | Runs when | What it produces |
|---|---|---|
| `ci-web.yml` | every PR; push to `develop`, `main`, `release/*` | `ci-web` check |
| `ci-api.yml` | same | `ci-api` check |
| `ci-mobile.yml` | same (macOS runner, for iOS) | `ci-mobile` check |
| `deploy-aws.yml` | automatically on merge to `develop` (dev); by hand for uat, production and rollback | a running, verified deployment and a deployment record |
| `release-mobile.yml` | by hand | an Android release on a Play track, or an iOS build in TestFlight |

## 3. From pull request to production

```mermaid
flowchart TD
  A[DEV opens PR from feature/TASK-###] --> B{Required checks<br/>ci-web · ci-api · ci-mobile}
  B -->|fail| A
  B -->|pass or skipped| C[REV review + authorized approver]
  C --> D[Merge to develop]
  D --> E[DEV environment - automatic<br/>build once · scan · SBOM · sign · deploy by digest]
  E --> F{Verified?<br/>rollout · health · smoke}
  F -->|no| X[Automatic rollback to the recorded revision · verified · incident]
  F -->|yes| G[ECR tag passed-dev]
  G --> H[OPS starts uat deploy with the image tag]
  H --> I{{Approval: QA or BA}}
  I --> J[UAT environment<br/>same digest · verified]
  J --> K[ECR tag passed-uat]
  K --> L[QA tests · SEC review · client UAT · release approvals recorded]
  L --> M[OPS starts production deploy with REL-x.y.z]
  M --> M2{BA and Client approval rows<br/>in APPROVALS_LOG?}
  M2 -->|no| Z[Refused before any change]
  M2 -->|yes| N{{Approval: authorized approvers}}
  N --> O[PRODUCTION<br/>same digest · never rebuilt · verified · observed]
  O -->|any failure| X
```

### 3.1 What CI checks on every pull request
| Check | web | api | mobile | Fails the PR when |
|---|---|---|---|---|
| Lint, type check | ✔ | ✔ | ktlint, detekt | any error |
| Unit tests + coverage | ✔ | ✔ | allTests + Kover | a test fails, or coverage on the code is below **80 % lines / 70 % branches** |
| Integration / end-to-end tests | Playwright (`test:e2e`) | `test:e2e` + `migration:check` against a throwaway database container | iOS tests on a simulator | a test or migration fails |
| Build | ✔ | ✔ | Android debug + iOS simulator | the build fails |
| Security scans (dependencies, image, code, SBOM, SonarCloud) | ✔ | ✔ | Semgrep, SonarCloud | as set in the [scan table](cicd-validation-checklists.md#1-security-scans-and-blocking-thresholds-single-source) — **Critical and High block** |
| Test reports | JUnit, coverage, Playwright report | JUnit, coverage | Gradle results, Kover, Xcode results | never; kept 30 days |

A check whose app does not exist yet, or that the PR does not touch, is **skipped** — GitHub counts that as passing, so unrelated PRs are never blocked.

### 3.2 What happens in one deployment
| # | Step | Purpose |
|---|---|---|
| 1 | Plan | Decide which apps and environment; validate the inputs |
| 1a | **production only:** release approval check | `APPROVALS_LOG.md` must hold approval rows for the `release_version` by BA and Client |
| 2 | Sign in to AWS (OIDC) | Short-lived credentials for that environment only |
| 3 | Check ECR uses immutable tags | A tag can never be moved to a different image |
| 4 | Record what is running now | The rollback point |
| 5 | **dev only:** build → scan → SBOM → push → sign | The only time an image is built |
| 6 | Verify the signature and the signed SBOM attestation | An unsigned or tampered image, or one without its SBOM, is never deployed |
| 7 | **uat / production:** promotion check | The image must have passed the previous environment, with the **same digest** |
| 8 | Deploy by digest and wait | ECS runs exactly `image@sha256:…` |
| 9 | Verify the rollout | The new version is the one running, all tasks up (catches an automatic ECS rollback) |
| 10 | Health check, then smoke tests | The app answers and its key journeys work |
| 10a | Observation window (production default 15 min) | Health, revision, task count and CloudWatch alarms every minute |
| 11 | Mark as passed (dev, uat) | Allows promotion to the next environment — only after everything above passed |
| 11a | **On failure after the service changed:** automatic rollback | Back to the revision recorded in step 4; rollout and health verified; duration recorded; `INCIDENT` annotation |
| 12 | Deployment record | Summary + JSON record (release, commit, digest, revisions, approvers, rollback) and SBOM kept 90 days |

## 4. Environments and approvals
| Environment | How it is deployed | Who approves | Can deploy from |
|---|---|---|---|
| dev | automatically on merge to `develop` | nobody (automatic) | `develop` |
| uat | by OPS, giving the image tag that passed dev | **QA or BA** | `develop`, `release/*` |
| production | by OPS, giving the image tag that passed uat, after release approvals are recorded | **authorized approvers** in `TEAM.md` | `main`, `release/*` |
| mobile-testing | by OPS (Play internal/alpha/beta, iOS TestFlight) | nobody | `develop`, `main`, `release/*` |
| mobile-production | by OPS (Play production, staged rollout) | **authorized approvers** | `main`, `release/*` |

Nobody can approve a deployment they started themselves. Production has **two locks**: the release approvals recorded in `APPROVALS_LOG.md` (checked by the workflow, on the branch it runs from), and the environment's approvers in GitHub.

`uat` is the pre-production environment that Rule 02 and `deployment-validation` currently call "staging" (Q-011).

## 5. Security controls
| Control | What it means in practice |
|---|---|
| No stored AWS keys | GitHub proves its identity to AWS (OIDC); each environment has its own role, trusted only for that environment |
| Least privilege | Workflows can only read the repo; only the deploy job may request AWS credentials; production's role cannot push or tag images |
| Secrets | Only in GitHub environment secrets and AWS Secrets Manager; never in the repo, logs or PRs; app secrets never pass through GitHub |
| Pinned actions | Every third-party action is fixed to an exact commit, so a changed release cannot alter our pipeline |
| No script injection | User-supplied values never go straight into shell commands |
| Fork PRs | Run without secrets; never trigger deploys or releases |
| Image signing | Signed with a private AWS KMS key at build; the signature is checked before **every** deploy; nothing is published to a public log |
| SBOM | Every deployed image carries a signed list of its components |
| Scans | Trivy (images), Semgrep (code), npm audit (dependencies), SonarCloud once approved — **Critical and High block** (SEC policy); tools and thresholds in the [scan table](cicd-validation-checklists.md#1-security-scans-and-blocking-thresholds-single-source) |
| Mobile signing | Android upload-certificate fingerprint and iOS identity, profile and IPA checked before any upload |
| Approvals | uat and production deployments, and Play production releases, need a second person; production also needs BA + Client approvals recorded |
| Workflow changes | Pull request with REV review; CODEOWNERS for `.github/workflows/**` once `TEAM.md` exists (Q-020); action updates by Dependabot |

SEC owns the security policy and ratifies these tools (Q-012). OPS wires them and may not relax them.

## 6. Rollback
| Situation | What happens / what to do |
|---|---|
| Rollout, health, smoke or observation fails after the service changed | **Automatic**: the job rolls back to the revision running before, verifies it, records the time and raises an `INCIDENT` annotation. If the rollback cannot be verified, roll back by hand now |
| A problem is found later | Run `deploy-aws` with the previous good `image_tag` (goes through every check), or with `rollback_revision` to restore the exact earlier configuration too |
| A database change shipped with the release | Follow the [migration procedure](database-migration-procedure.md) first — an app rollback alone may not be enough |

Manual rollback to uat or production still needs that environment's approval. A rollback is rehearsed on uat before each release, and its duration recorded (`deployment-validation` item 7). Afterwards, inform the BA. Step by step: [runbook](runbook-deploy-and-rollback.md).

## 7. Mobile releases

```mermaid
flowchart LR
  P[OPS starts release-mobile<br/>platform · version · track] --> Q{Preflight<br/>ci-mobile passed?<br/>version valid?}
  Q -->|no| Z[Stops]
  Q -->|yes| A{Platform}
  A -->|Android| B[Signed AAB]
  B --> C[Play internal / alpha / beta]
  B --> D{{Approval}} --> E[Play production<br/>staged rollout, e.g. 10 %]
  A -->|iOS| F[Signed IPA] --> G[App Store Connect / TestFlight]
  G --> H[App Store review submission<br/>manual, after release approvals]
```

The build number is the run number plus a **per-platform** offset (`ANDROID_BUILD_NUMBER_OFFSET`, `IOS_BUILD_NUMBER_OFFSET`), so it always increases on each store even when builds were uploaded by hand. Before upload the workflow checks the Android upload-certificate fingerprint, and the iOS signing identity, profile (bundle ID, expiry) and the IPA's bundle ID, version and signature. Signing keys are held only as GitHub environment secrets and deleted from the runner after use. Steps: [mobile runbook](runbook-mobile-release.md).

## 8. Artifacts, retention and traceability
Retention periods are **proposals** until SEC and BA agree them (Q-014); a client's compliance needs override them.

| What | Where | Kept |
|---|---|---|
| Container images | ECR (shared by all environments) | untagged images expire after 14 days; images with a commit-SHA or `passed-*` tag, or used by a task definition still in retention, **never expire** (lifecycle policy — infrastructure task) |
| Signature and SBOM attestation | ECR, next to the image (`sha256-*` tags) | as long as the image |
| ECS task definition revisions | ECS | never deregistered while within the rollback window (at least the last 10 per family) |
| Deployment record (`deploy-record.json`) + SBOM | GitHub Actions artifact | 90 days |
| CI SBOM and test reports | GitHub Actions artifact | 30 days |
| Job logs and summaries | GitHub Actions | the repository's log retention setting (default 90 days) |
| Environment deployment history | GitHub environments | for the life of the repository |
| Application logs | CloudWatch Logs | proposal: dev 14 days, uat 30, production 90 ([monitoring](monitoring-and-incident-response.md)) |
| Release evidence | `docs/roles/ops/deployment/release-<version>.md` (template 12) — run URLs, digest, approvers | permanently, in the repo |

**Not kept today** (decide in Q-014): the signed AAB / IPA files themselves (the stores hold them), Trivy and Semgrep reports as files (only in job logs), CI logs beyond 90 days. Anything that must outlive 90 days is copied into the release document.

**Trace chain for one deployment** — every link is recorded:

```
TASK-### → commit SHA → CI run (ci-web/ci-api) → image digest (repo@sha256:…)
  → SBOM attestation + cosign signature (ECR) → deploy run (deploy-record.json)
  → passed-dev / passed-uat tags → production approver (GitHub environment) + release approval rows (APPROVALS_LOG)
  → REL-x.y.z release document
```

From a running task: ECS task definition → image digest → ECR tags give the commit SHA → `git log` gives the `TASK-###`. From a release: the release document gives the run URL → `deploy-record.json` gives digest, revisions and approvers.

## 9. What each role does
| Role | Responsibilities |
|---|---|
| **DEV** | Keep the PR checks green; meet the CI contract (scripts, Dockerfiles, `/health/ready`, mobile build settings) in the skill |
| **REV** | Review PRs, including workflow changes; reject any change that weakens a check |
| **QA** | Write the read-only `test:smoke` cases (Q-013) and e2e tests; approve uat deployments; run test cases on uat; set regression and flaky-test policy (Q-017) |
| **BA** | Approve uat deployments; record QA/SEC/release approvals in `APPROVALS_LOG.md`; confirm production may go ahead |
| **SEC** | Own scan policy and thresholds; ratify tools (Q-012); approve SonarCloud data sharing (Q-006); retention (Q-014); review signing and IAM |
| **SA** | Own the architecture decisions (Q-005), CI contract (Q-007, Q-016), migration architecture (Q-015) and monitoring thresholds (Q-018); document the topology in the HLD (Q-010) |
| **Authorized approvers** | Approve PR merges and production deployments — never their own |
| **OPS** | Maintain the workflows; set up AWS, environments, secrets and branch protection per project; run uat, production and mobile releases; run migrations; watch the release; roll back |

## 10. Setting up a new project (summary)
1. **CI setup:** required checks on `main`, `develop`, `release/*`; secret scanning with push protection; Dependabot; Actions restricted to pinned, approved actions; settings read back as evidence.
2. **SonarCloud** — only after SEC and BA approval is recorded.
3. **AWS** — under an infrastructure task: ECR (immutable tags, shared by all environments), ECS Fargate per environment with the circuit breaker, task definitions using Secrets Manager, GitHub OIDC roles per environment, KMS signing key, CloudWatch alarms ([IAM](aws-iam-oidc.md), [monitoring](monitoring-and-incident-response.md)).
4. **GitHub environments** — dev, uat, production, mobile-testing, mobile-production, with the approvers from `TEAM.md`.
5. **Prove it** — work through the [validation checklists](cicd-validation-checklists.md) with run links as evidence: test PR, negative tests, dev deploy, uat promotion, refused promotions, forced automatic rollback, rehearsed manual rollback.

The step-by-step procedure is in the [skill](../../../../.claude/skills/pipeline-setup/SKILL.md); exact names are in the [workflows README](../../../../.github/workflows/README.md).

## 11. Open decisions
| Q | Owner | Decision needed | Blocks |
|---|---|---|---|
| Q-002 | PM | Fill `TEAM.md` (names, handles, approvers) | environment approvers, CODEOWNERS |
| Q-005 | SA | ADRs for SonarCloud and ECS Fargate + ECR; DigitalOcean | pipeline sign-off |
| Q-006 | SEC + BA | May SonarCloud receive the source code? | SonarCloud |
| Q-007 | SA | Confirm the CI contract | app scaffolds |
| Q-012 | SEC | Ratify scanners, SBOM, signing, exceptions process | pipeline sign-off |
| Q-004, Q-008, Q-009, Q-011 | BA | New skill; `dev` vs `develop`; "no workflows yet"; uat vs "staging" | — |
| Q-010 | SA | Document the topology in the HLD | — |
| Q-013 | QA | Own the smoke tests | — |
| Q-014 | SEC + BA | Retention periods (section 8) | lifecycle policy, log retention |
| Q-015 | SA | Migration architecture (tool, how it runs in AWS, backups) | first schema change in uat |
| Q-016 | SA | CI database images; API contract-test tool | ci-api integration tests |
| Q-017 | QA | Regression scope, flaky-test policy, test data | e2e in CI |
| Q-018 | SA (+ BA, PM) | Alarm thresholds, observation window, alert ownership and channel | production alarms |
| Q-019 | BA | Automatic rollback in production; release approval row format | first production deploy |
| Q-020 | PM | CODEOWNERS for workflows and `.claude/` (after Q-002) | workflow-change protection |

OPS's recommended answers are in the description of PR #3. Each owner answers in their own session and records it in `QUERIES.md`.

## 12. Known gaps
- Not yet exercised on AWS or against real apps; the first PR run confirmed only that the CI jobs skip correctly.
- `actionlint` has not been run (installation not authorized in this session).
- Not covered: Firebase App Distribution, MobSF mobile scans, mobile dependency scanning beyond Dependabot, notifications outside GitHub, DAST (SEC's `security-review` runs ZAP outside the pipeline).
- Full list with severities: [gap report](cicd-gap-report.md).
