# Pipelines — names reference

The single list of required checks, environments, secrets and variables used by the workflows in this folder. **Names only — never put a value in this file or anywhere in the repo.** How to set them up: [`.claude/skills/pipeline-setup/SKILL.md`](../../.claude/skills/pipeline-setup/SKILL.md). Update this file in the same PR as any change to them.

## Workflows
| File | Runs on | Purpose |
|---|---|---|
| `ci-web.yml` | PRs; push to `develop`, `main`, `release/*` | React CI (unit + Playwright e2e), Docker build, Trivy image scan, SBOM, Semgrep SAST, SonarCloud, test reports |
| `ci-api.yml` | same | NestJS CI (unit + e2e and migration check on a throwaway database), Docker build, Trivy image scan, SBOM, Semgrep SAST, SonarCloud, test reports |
| `ci-mobile.yml` | same (macOS runner) | KMP CI, Android build, iOS build and tests on a simulator, Semgrep SAST, SonarCloud, test reports |
| `deploy-aws.yml` | push to `develop` → dev; manual → dev / uat / production / rollback | Build once → scan → SBOM → sign → deploy **by digest** dev → uat → production; BA + Client release-approval check for production; rollout verified; health + smoke tests; observation window; automatic rollback on failure; deployment record with build / release notes; `vX.Y.Z` tag after production |
| `release-mobile.yml` | manual | Preflight (ci-mobile passed, per-platform build number) → signing checks → Google Play / App Store Connect (TestFlight) → build / release notes; `vX.Y.Z` tag after Play production |
| `../dependabot.yml` | weekly | Updates the pinned action SHAs (`github-actions`); add `npm` and `gradle` when the apps exist |

Scan tools and blocking thresholds: [validation checklists §1](../../docs/roles/ops/deployment/cicd-validation-checklists.md#1-security-scans-and-blocking-thresholds-single-source) (single source).

## `deploy-aws.yml` manual inputs
| Input | Required | Notes |
|---|---|---|
| `environment` | yes | `dev`, `uat`, `production` |
| `app` | yes | `web`, `api` |
| `image_tag` | uat, production | full 40-character commit SHA that passed the previous environment |
| `release_version` | production (unless `rollback_revision`) | `REL-x.y.z`; the workflow requires `APPROVALS_LOG.md` approval rows matching `REL-x.y.z` by roles `BA` and `Client` with outcome `Approved…` |
| `rollback_revision` | no | task definition revision number of the same family; returns to that exact revision |

## Required status checks
Add these to branch protection on `main`, `develop` and `release/*`. A job that has nothing to check (app not scaffolded yet, or untouched by the PR) is skipped, which counts as passing.

| Check | Workflow |
|---|---|
| `ci-web` | `ci-web.yml` |
| `ci-api` | `ci-api.yml` |
| `ci-mobile` | `ci-mobile.yml` |

## Environments
| Environment | Deployment branches | Required reviewers | Used by |
|---|---|---|---|
| `dev` | `develop` | none (automatic) | `deploy-aws.yml` |
| `uat` | `develop`, `release/*` | QA and BA (either one); prevent self-review | `deploy-aws.yml` — image must carry `passed-dev-<sha>` |
| `production` | `main`, `release/*` | authorized approvers in `TEAM.md`; prevent self-review | `deploy-aws.yml` — image must carry `passed-uat-<sha>`; only after BA + Client release approvals are recorded |
| `mobile-testing` | `develop`, `main`, `release/*` | none | `release-mobile.yml` (Play internal/alpha/beta, iOS) |
| `mobile-production` | `main`, `release/*` | authorized approvers in `TEAM.md`; prevent self-review | `release-mobile.yml` (Play production) |

## Repository-level variables and secrets
| Name | Kind | Used by | Notes |
|---|---|---|---|
| `SONARCLOUD_ENABLED` | variable | CI | `true` only after SEC + BA approval is recorded (Q-006). Unset = SonarCloud step skipped |
| `SONAR_ORGANIZATION` | variable | CI | SonarCloud organization key |
| `SONAR_PROJECT_KEY_WEB`, `SONAR_PROJECT_KEY_API`, `SONAR_PROJECT_KEY_MOBILE` | variable | CI | One SonarCloud project per app |
| `SONAR_TOKEN` | secret | CI | Project analysis token |
| `ECR_REPOSITORY_WEB`, `ECR_REPOSITORY_API` | variable | deploy | ECR repository names (tag immutability required — the pipeline checks), shared by dev, uat and production so each environment deploys the exact digest that passed the one before. Promotion tags `passed-dev-<sha>` / `passed-uat-<sha>` are added by the pipeline |
| `COSIGN_KMS_KEY` | variable | deploy | cosign key reference, `awskms:///<key ARN or alias ARN>`. Not a secret: the private key never leaves KMS |
| `API_DATABASE` | variable | ci-api | `postgres` or `mongodb` — the project's one database (`CLAUDE.md`) |
| `CI_DB_IMAGE` | variable | ci-api | Database image for the throwaway CI database, pinned by digest, same major version as production (Q-016) |
| `IOS_SCHEME` | variable | ci-mobile, release-mobile | Xcode scheme in `apps/mobile/iosApp` |
| `IOS_TEST_DESTINATION` | variable | ci-mobile | `xcodebuild` simulator destination, e.g. `platform=iOS Simulator,name=<device>,OS=latest` |
| `ANDROID_BUILD_NUMBER_OFFSET` | variable | release-mobile | Optional whole number added to the run number for Android `versionCode`; set above the highest versionCode already in Play |
| `IOS_BUILD_NUMBER_OFFSET` | variable | release-mobile | Optional whole number added to the run number for iOS `CURRENT_PROJECT_VERSION`; set above the highest build already in App Store Connect |

## Environment-level variables and secrets (`dev`, `uat` and `production`)
| Name | Kind | Notes |
|---|---|---|
| `AWS_ROLE_ARN` | secret | IAM role GitHub assumes through OIDC, trusted only for this environment |
| `AWS_REGION` | variable | |
| `ECS_CLUSTER` | variable | |
| `ECS_SERVICE_WEB`, `ECS_SERVICE_API` | variable | |
| `ECS_TASK_FAMILY_WEB`, `ECS_TASK_FAMILY_API` | variable | Task definition family; the pipeline registers a new revision with the new image |
| `ECS_CONTAINER_WEB`, `ECS_CONTAINER_API` | variable | Container name inside the task definition |
| `WEB_HEALTH_URL` | variable | Web URL checked after deploy |
| `API_HEALTH_URL` | variable | API `/health/ready` URL checked after deploy |
| `WEB_BASE_URL`, `API_BASE_URL` | variable | Base URL the smoke tests run against (`SMOKE_BASE_URL`) |
| `OBSERVATION_MINUTES` | variable | Optional. Minutes to watch after a deploy before success (0–60). Unset: 15 in production, 0 elsewhere |
| `CLOUDWATCH_ALARM_PREFIX` | variable | Optional. Alarm name prefix for this environment (e.g. `<project>-production-`); any alarm with it in ALARM fails the observation window |

## Environment-level variables and secrets (`mobile-testing` and `mobile-production`)
| Name | Kind | Platform | Notes |
|---|---|---|---|
| `ANDROID_PACKAGE_NAME` | variable | Android | Application ID |
| `ANDROID_KEYSTORE_BASE64` | secret | Android | Upload keystore, base64 |
| `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` | secret | Android | |
| `ANDROID_UPLOAD_CERT_SHA256` | variable | Android | SHA-256 fingerprint of the upload certificate (`AA:BB:…`); the AAB's signer must match before upload |
| `PLAY_SERVICE_ACCOUNT_JSON` | secret | Android | Google Play service account with release rights for this app only |
| `IOS_BUNDLE_ID` | variable | iOS | |
| `IOS_DIST_CERT_P12_BASE64`, `IOS_DIST_CERT_PASSWORD` | secret | iOS | Apple Distribution certificate |
| `APPSTORE_ISSUER_ID`, `APPSTORE_API_KEY_ID`, `APPSTORE_API_PRIVATE_KEY` | secret | iOS | App Store Connect API key (App Manager role) |

`mobile-testing` and `mobile-production` hold the same names; production can hold a separate Play service account if the client requires it.

## Deployment history and notifications
- **History:** each GitHub environment lists its deployments; every deploy job writes a summary and keeps `deploy-record.json` + SBOM as an artifact for 90 days (fields and retention: [guide §8](../../docs/roles/ops/deployment/ci-cd-pipeline-guide.md#8-artifacts-retention-and-traceability)). ECR `passed-*` tags show which digest passed which environment.
- **Build and release notes:** after a successful deploy, `deploy-aws.yml` adds build notes (dev, uat) or release notes (production) to the job summary and the same artifact (`build-notes.md` / `release-notes.md`); `release-mobile.yml` does the same per upload (release notes for the Play production track). OPS commits them through a PR. Script, templates and paths: [scripts/release-notes](../../scripts/release-notes/README.md).
- **Release tag:** the `tag-release` job (in both workflows; the only job with `contents: write`) creates the annotated tag `vX.Y.Z` on the `main` commit that merged the release, after a successful production deploy or Play production upload. It needs the repository's GitHub Actions identity as a creation-only bypass actor on the `v*` tag ruleset. It never moves a tag; if the release is not merged yet it fails without tagging, and OPS re-runs it after the merge.
- **Notifications:** GitHub only for now (job summaries, failure annotations, GitHub's own workflow-failure e-mails). An external channel (Slack, Teams, e-mail relay) sends project data outside — add it only after approval (Rule 05).
