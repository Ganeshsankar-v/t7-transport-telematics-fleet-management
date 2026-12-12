---
name: pipeline-setup
description: Owned by Release/DevOps. Sets up and changes the project's GitHub Actions pipelines — CI per app (web, API, mobile) with SAST, dependency and container scans, SBOM and the SonarCloud quality gate; images built once, signed and deployed by digest to Amazon ECS Fargate (dev automatic, uat and production each behind an approval gate, rollout verified, health and smoke tests, rollback by image or task definition revision); Android (Play Store) and iOS (App Store Connect / TestFlight) releases — plus required checks, GitHub environments, OIDC to AWS, and secret and variable names. Use when wiring pipelines after Web Sign-off, changing a workflow, or adding a secret, environment, scan or required check.
---

# Skill: Pipeline setup (GitHub Actions → SonarCloud → AWS ECR / ECS Fargate, Play Store, App Store)

**Owner:** OPS · **When:** after **Web Sign-off** (CI and required checks, with the PM, before engineering build starts), before the first dev deploy (AWS, signing key, environments), and for any later pipeline change under a `TASK-*` or `CR-*` · **Output:** `.github/workflows/*.yml`, GitHub environments, secrets and variables (names only in the repo), branch protection read back · **Traces to:** the approved `TASK-*` or `CR-*` for the pipeline change (scans — SEC owns the policy)

**Status: Draft** — beyond the deck's sixteen skills, pending BA + SA approval. Where a query answer or an approved ADR differs from this skill, the answer wins and this skill is updated through a PR.

**Where things live (do not copy them here):** names → [workflows README](../../../.github/workflows/README.md) · scan thresholds and checklists → [`cicd-validation-checklists.md`](../../../docs/roles/ops/deployment/cicd-validation-checklists.md) · IAM, OIDC, KMS, ECR → [`aws-iam-oidc.md`](../../../docs/roles/ops/deployment/aws-iam-oidc.md) · runbooks → [deploy and rollback](../../../docs/roles/ops/deployment/runbook-deploy-and-rollback.md), [mobile](../../../docs/roles/ops/deployment/runbook-mobile-release.md), [migrations](../../../docs/roles/ops/deployment/database-migration-procedure.md), [monitoring](../../../docs/roles/ops/deployment/monitoring-and-incident-response.md) · overview → [guide](../../../docs/roles/ops/deployment/ci-cd-pipeline-guide.md).

## Pre-flight — stop if any fails
- The active role is **OPS**. Any other role → decline (Type D). DEV and QA may read this skill to meet the CI contract; they do not change workflows.
- The change traces to an assigned `TASK-*` or an approved `CR-*`. Paid AWS resources, new environments, KMS keys and store listings need that task or CR.
- Hosting in `CLAUDE.md` is **AWS** and the HLD deployment topology names ECS Fargate. If the HLD differs, the HLD wins — raise a `Q-###` to the SA; do not adapt the workflows silently.
- Security thresholds come from SEC (base policy in `role-security-engineer`: Critical and High block). OPS wires them; OPS does not relax them.
- SonarCloud stays **off** (`SONARCLOUD_ENABLED` unset) until SEC and the BA have recorded in `APPROVALS_LOG.md` that the source code may be sent to it (Rule 05).

## The workflows (`.github/workflows/`)
| File | Trigger | Job / required check | What it does |
|---|---|---|---|
| `ci-web.yml` | PR; push to the integration branch (`develop` in these workflows), `main`, `release/*` | `ci-web` | install → lint → typecheck → test:cov → build → Playwright e2e → test reports → npm audit → Docker build → Trivy image scan → SBOM → Semgrep → SonarCloud |
| `ci-api.yml` | same | `ci-api` | install → lint → typecheck → test:cov → build → throwaway database → migration:check → test:e2e → test reports → then as web |
| `ci-mobile.yml` | same (macOS) | `ci-mobile` | ktlint, detekt → allTests + Kover → Android debug build → iOS build and tests on a simulator (unsigned) → test reports → Semgrep → SonarCloud |
| `deploy-aws.yml` | push to the integration branch → dev; manual → dev, uat, production, rollback | `deploy (<app>, <env>)` | see Procedure 4 |
| `release-mobile.yml` | manual | `preflight`, `android`, `ios` | see Procedure 5 |

A CI job whose app is absent or untouched is **skipped**, which GitHub counts as passing. Check, environment, secret and variable names live only in `.github/workflows/README.md`.

## CI contract — what each app must provide (DEV and QA build it; REV checks it)
The workflows call these and nothing else. A different command means changing this contract (PR approved by the SA) and the workflow together. Assumption until the SA confirms.

**Repo root** — npm workspaces (`apps/web`, `apps/api`, `packages/*`) with **one** `package-lock.json`; `.nvmrc` holds the Node version (never hard-coded in a workflow).

**`apps/web`, `apps/api`**
- Scripts: `lint`, `typecheck`, `build`; `test:cov` (fails below **80 % lines / 70 % branches**, writes `coverage/lcov.info`); JUnit results written to `apps/<app>/reports/`.
- `test:e2e` — web: Playwright (Chromium) against the built app, report in `playwright-report/`; api: integration, database and API contract tests against `DATABASE_URL` (the CI throwaway database, synthetic data only).
- `apps/api` only: `migration:check` — runs every migration up, down and up again on the empty database at `DATABASE_URL`.
- `test:smoke` — **read-only** P1 checks against `SMOKE_BASE_URL`, written by QA from the approved P1 test cases. No data creation, no real personal data; safe to run in production. Web smoke tests use Playwright (Chromium).
- `apps/<app>/Dockerfile`, built from the repo root (`docker build -f apps/<app>/Dockerfile .`), meeting the [Dockerfile checklist](../../../docs/roles/ops/deployment/cicd-validation-checklists.md#4-dockerfile-checklist-dev-writes-rev-and-ops-check). No secrets baked in — runtime config and secrets come from the ECS task definition.
- `apps/api` exposes `/health/ready` (nestjs-coding-standards).

**`apps/mobile`**
- `gradlew`; `.java-version`; tasks `ktlintCheck`, `detekt`, `allTests`, `koverXmlReport` (writes `build/reports/kover/report.xml`), `:androidApp:assembleDebug`, `:androidApp:bundleRelease`.
- Android reads signing from `ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, and `versionName` / `versionCode` from `VERSION_NAME` / `VERSION_CODE`.
- `iosApp/iosApp.xcodeproj` with the scheme in `IOS_SCHEME` and a test target, building and testing unsigned on the simulator in `IOS_TEST_DESTINATION` (`CODE_SIGNING_ALLOWED=NO`) and signed for release with `iosApp/ExportOptions.plist` (method `app-store-connect`, manual signing, no secrets). Version from `MARKETING_VERSION` / `CURRENT_PROJECT_VERSION` on the `xcodebuild` command line.

## Security controls
Tools and blocking thresholds: [scan table](../../../docs/roles/ops/deployment/cicd-validation-checklists.md#1-security-scans-and-blocking-thresholds-single-source) (SEC owns the policy). Pipeline hardening wired in every workflow: actions pinned by SHA (Dependabot updates them); `permissions: contents: read`, with `id-token: write` only on the deploy job and `checks: read` only on mobile preflight; no `${{ }}` inside `run:`; `pull_request` only, fork PRs without secrets or SonarCloud; OIDC per environment, no AWS keys; secrets only via `env:` from environment secrets; images signed with KMS and verified by digest before every deploy; approval gates plus the BA + Client release-approval check for production.

## Procedure

### 1. CI and required checks (post Web Sign-off / before build starts)
1. Open a test PR and run the negative tests in the [quality checklist](../../../docs/roles/ops/deployment/cicd-validation-checklists.md#2-cicd-quality-checklist); quote the run URLs.
2. Branch protection on `main`, the integration branch, `release/*`: required checks `ci-web`, `ci-api`, `ci-mobile`; branches up to date; PR, authorized-approver review, no force push, no deletion, dismiss stale approvals.
3. Repository security settings: secret scanning **with push protection**, Dependabot alerts, Dependabot version updates for `github-actions`, `npm` and `gradle`. Actions settings: allow only actions pinned by SHA from GitHub, verified creators and the publishers used here; "Require approval for all outside collaborators" for fork PR workflows.
4. **Read everything back** (`gh api repos/<org>/<repo>/branches/<branch>/protection`, `…/actions/permissions`) and keep the output as evidence.

### 2. SonarCloud (only after the SEC + BA approval is recorded)
1. One SonarCloud project per app; Automatic Analysis **off**.
2. Quality gate: no new Blocker/Critical issues, no unreviewed hotspots, new-code coverage ≥ 80 %. Branch coverage ≥ 70 % is enforced by `test:cov`.
3. Set `SONARCLOUD_ENABLED=true`, `SONAR_ORGANIZATION`, the three project keys and `SONAR_TOKEN`.
4. Prove a failing gate fails the job.

### 3. AWS operational readiness (under an infrastructure task — this skill creates nothing paid)
Environments `dev`, `uat`, `production` — separate accounts preferred, separate clusters at minimum (`uat` is what Rule 02 calls "staging"). Set up and check, keeping the CLI output as evidence, everything in [`aws-iam-oidc.md`](../../../docs/roles/ops/deployment/aws-iam-oidc.md): OIDC trust per environment, the per-environment permission policies (production cannot push or tag images; only dev may `kms:Sign`; verification needs only `kms:GetPublicKey`), ECR (immutable tags, scan on push, lifecycle policy per [guide §8](../../../docs/roles/ops/deployment/ci-cd-pipeline-guide.md#8-artifacts-retention-and-traceability)), the KMS signing key, ECS services with the deployment circuit breaker and rollback, task definitions by digest with secrets from Secrets Manager / SSM (metadata checks only — **never** `get-secret-value`), and the CloudWatch alarms in [monitoring](../../../docs/roles/ops/deployment/monitoring-and-incident-response.md).

Then the GitHub **environments**, with branches and reviewers exactly as in the [README](../../../.github/workflows/README.md#environments) (reviewers from `TEAM.md`, prevent self-review on), and read them back.

### 4. Deploying, verifying and rolling back
Steps per environment: [deploy and rollback runbook](../../../docs/roles/ops/deployment/runbook-deploy-and-rollback.md). What `deploy-aws.yml` guarantees, per app:
1. **Plan** — validates inputs; uat and production need a 40-character `image_tag`; production needs `release_version` and the **BA and Client approval rows** in `APPROVALS_LOG.md` on the branch it runs from (not needed for `rollback_revision`).
2. **Sign in** (OIDC) → **check ECR immutability** → **record the revision running now** (the rollback point).
3. **Build once (dev only):** build → Trivy → SBOM → push → digest → cosign sign + SBOM attestation. uat and production never build.
4. **Verify the signature and the SBOM attestation** by digest; **promotion gate**: `passed-<previous env>-<sha>` must point to the same digest.
5. **Deploy by digest** → **verify the rollout** (new revision primary, `COMPLETED`, running = desired) → **health** → **smoke tests** → **observation window** (`OBSERVATION_MINUTES`; production default 15).
6. **Mark** `passed-<env>-<sha>` (dev, uat) — only after all of the above.
7. **On failure after the service changed: automatic rollback** to the recorded revision, verified (rollout, tasks, health) and timed; `INCIDENT` annotation. If it cannot be verified, the job says so — roll back by hand at once.
8. **Record:** job summary + `deploy-record.json` (release, commit, digest, revisions, approvers, rollback) and SBOM, 90 days.
9. **Notes:** after a successful deploy, build notes (dev, uat) or release notes (production) from [`scripts/release-notes/`](../../../scripts/release-notes/README.md), in the job summary and the same artifact. The step is `continue-on-error` so it can never trigger a rollback, and needs `fetch-depth: 0` on the checkout.
10. **Tag:** after a successful production deploy of `REL-x.y.z` (not a rollback), the `tag-release` job (only job with `contents: write`) creates the annotated tag `vX.Y.Z` on the `main` commit that merged the release. It fails safely — no tag — if the release is not merged into `main` yet, and never moves an existing tag. One-time setup: add the repository's GitHub Actions identity as a bypass actor for **creation only** on the `v*` tag ruleset, and read it back.

Rules:
- **Database migrations** are never run by this pipeline: [migration procedure](../../../docs/roles/ops/deployment/database-migration-procedure.md).
- **Notifications:** GitHub only (job summaries, annotations, GitHub's failure e-mails). An external channel needs approval first (Rule 05).
- Rehearse a manual rollback on uat before each release and record the time (deployment-validation item 7).

### 5. Mobile releases (`release-mobile.yml`)
Steps and one-time store setup: [mobile runbook](../../../docs/roles/ops/deployment/runbook-mobile-release.md). The workflow guarantees: the commit's **`ci-mobile` passed** (or was skipped); version `x.y.z`; build number = run number + the **platform's** offset; Android signer fingerprint = `ANDROID_UPLOAD_CERT_SHA256`; iOS distribution identity present, profile matches the bundle ID and is not expired, IPA bundle ID / version / build number and signature verified; Play production only through `mobile-production` approval with a staged rollout; **App Store review submission stays manual**, after production release approvals; build notes on every upload, release notes and the `vX.Y.Z` tag (same `tag-release` rules) after a Play production upload. Not wired: Firebase App Distribution; MobSF.

## Never
- Put a secret value in a workflow, commit, log or PR; `echo` a secret; read a secret's value to "check" it.
- Use `pull_request_target`, or grant more `permissions` than a job needs.
- Reference a third-party action by tag or branch.
- Rebuild an image for uat or production, deploy by tag instead of digest, or deploy an image whose signature does not verify.
- Disable, skip or weaken a check, scan threshold, quality gate, coverage threshold, signature check or environment reviewer (Rule 05). A wrong check → `Q-###`.
- Deploy to production, or upload to the Play production track, without the production release approvals recorded.

## Quality checklist
Work through the [CI/CD checklists](../../../docs/roles/ops/deployment/cicd-validation-checklists.md); tick each item only with evidence (command output or run URL). For every pipeline change also:
- [ ] README updated in the same PR as any new secret, variable, input, environment, scan or check
- [ ] Guide, runbooks and this skill still agree with the workflows (no fact copied into a second place)

## Handoff
`Review request` to REV (workflow PR) and SEC (scanners, thresholds, signing, IAM, secret handling, SonarCloud data flow), listing open questions and gaps. After merge, record the evidence (run URLs, read-backs) and append the OPS repo setup sign-off to `APPROVALS_LOG.md` before engineering build starts (Rule 02).
