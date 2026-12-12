# Runbook — Mobile release (Google Play, App Store Connect / TestFlight)

| Field | Value |
|---|---|
| Project | TZ AI Pod — Base Setup (copied into every client project) |
| Version | v0.1 |
| Status | Draft |
| Author (role) | OPS |
| Reviewers (roles) | REV, SEC, BA |
| Approval ref | Pending — review on PR #3 |
| Change reason | First version — WS10 item 10 |
| Template | None matches; release details go in template 12 |

> Owner: OPS · Workflow: `release-mobile.yml` · Names: [workflows README](../../../../.github/workflows/README.md) · Overview: [guide](ci-cd-pipeline-guide.md#7-mobile-releases)

## 1. One-time setup per project
| Item | Android | iOS |
|---|---|---|
| Store app | Play Console app created; **first AAB uploaded by hand** once (Google requirement); Play App Signing on | App Store Connect app record with the bundle ID |
| Store access for CI | Service account with release rights for **this app only** → `PLAY_SERVICE_ACCOUNT_JSON` | App Store Connect API key, App Manager role → issuer ID, key ID, private key |
| Signing | Upload keystore → `ANDROID_KEYSTORE_BASE64` + passwords + alias; its SHA-256 certificate fingerprint → `ANDROID_UPLOAD_CERT_SHA256` | Apple Distribution certificate (.p12) → `IOS_DIST_CERT_P12_BASE64` + password; App Store provisioning profile for the bundle ID |
| Numbering | `ANDROID_BUILD_NUMBER_OFFSET` above the highest versionCode already in Play | `IOS_BUILD_NUMBER_OFFSET` above the highest build number already in App Store Connect |
| Environments | `mobile-testing` and `mobile-production` hold the secrets; production reviewers = authorized approvers | same |

Keystores, certificates and keys are created and stored by OPS under a task; the originals live in the company vault, not on laptops. Never commit them.

## 2. Release steps
1. Make sure the commit passed `ci-mobile` (the preflight refuses it otherwise).
2. Actions → **release-mobile** → Run workflow from `develop`, `main` or `release/x.y.z`: `platform`, `version` (x.y.z), and for Android `track` (+ `rollout_fraction` for production).
3. Production track only: an authorized approver approves the `mobile-production` deployment — after the production release approvals are recorded.
4. Check the job summary and record it in the release document.

## 3. What the workflow checks
| Step | Android | iOS |
|---|---|---|
| Preflight | `ci-mobile` passed for the commit; version `x.y.z`; rollout between 0 and 1; build number = run number + Android offset (≤ 2,100,000,000) | same, with the iOS offset |
| Build | `bundleRelease` signed with the upload key (decoded to the runner's temp folder, deleted after) | certificate imported; **Apple Distribution identity present**; profile downloaded; **profile matches the bundle ID and is not expired**; archive; export IPA |
| Validate | `jarsigner -verify -strict`; **certificate fingerprint = `ANDROID_UPLOAD_CERT_SHA256`** | **IPA bundle ID, version and build number** match; `codesign --verify --deep --strict` |
| Upload | internal / alpha / beta: completed; production: `inProgress` with staged rollout | App Store Connect → TestFlight processing |
| Not checked by the workflow | package name and versionCode inside the AAB (Google Play rejects a mismatch or a reused versionCode at upload) | — |

## 4. Production
- **Android:** staged rollout (default 10 %). Watch Play Console vitals (crash rate, ANRs) for the agreed window ([monitoring](monitoring-and-incident-response.md)), then increase the rollout in Play Console. To stop: **halt the rollout** in Play Console (there is no rollback of an installed version — fix forward with a higher versionCode).
- **iOS:** the build reaches TestFlight. **Submitting for App Store review is manual**, by the BA-approved release owner, after production release approvals. Phased release recommended. To stop: pause the phased release; fix forward with a new build.

## 5. Failure handling
| Failure | Action |
|---|---|
| Preflight refuses the commit | release a commit that passed `ci-mobile` |
| Signature / fingerprint / bundle ID mismatch | do not override; check the secrets and variables for the environment; ask SEC if the key may have changed |
| Profile expired | renew the profile in the Apple Developer portal (OPS, under a task), rerun |
| Upload rejected (duplicate build number) | raise the platform's offset, rerun |
| Problem found after release | halt / pause the rollout, inform the BA, raise a `DEF-###`, ship a fixed build |

## 6. Not covered yet
Firebase App Distribution (WS10-11); MobSF scan of the AAB/IPA and mobile dependency scanning beyond Dependabot — SEC to decide (Q-012).
