# CI/CD validation checklists (quality and security)

| Field | Value |
|---|---|
| Project | TZ AI Pod — Base Setup (copied into every client project) |
| Version | v0.1 |
| Status | Draft — thresholds pending SEC ratification (Q-012) |
| Author (role) | OPS |
| Reviewers (roles) | SEC, REV, QA, SA |
| Approval ref | Pending — review on PR #3 |
| Change reason | First version — WS10; the single home of the scan and threshold table |
| Template | None matches |

> Owner: OPS · Use at initialization (proving the pipelines in a new project), after any workflow change, and before each release. Tick an item only with evidence (command or run URL). Names: [workflows README](../../../../.github/workflows/README.md).

## 1. Security scans and blocking thresholds (single source)
Base policy from `role-security-engineer`: **Critical and High block**; Medium needs written BA + SEC acceptance; Low is tracked.

| Area | Tool | Where it runs | Fails the job when | Evidence kept |
|---|---|---|---|---|
| SAST | Semgrep OSS 1.188.0 (`p/typescript`, `p/owasp-top-ten`, `p/secrets`, `p/react` / `p/nodejs`, `p/kotlin`), metrics off, no code uploaded | ci-web, ci-api, ci-mobile | any ERROR-severity finding | job log |
| SAST + quality | SonarCloud | ci-web, ci-api, ci-mobile | quality gate fails — **off until SEC + BA approval (Q-006)** | SonarCloud |
| Dependencies (npm) | `npm audit --audit-level=high` | ci-web, ci-api | High or Critical | job log |
| Dependencies (all) | Dependabot alerts (repository setting) | GitHub | Critical/High alerts reviewed weekly by SEC | GitHub security tab |
| Dependencies (mobile) | Dependabot (Gradle, once the app exists) | GitHub | — (MobSF / more: Q-012) | — |
| Container image | Trivy v0.77.0, vulnerabilities + secrets, unfixed included | ci-web, ci-api; deploy-aws before push | High or Critical; any secret | job log |
| Container image (registry) | ECR scan on push | AWS | reviewed by SEC; Critical/High on a running image → Sev 2 | ECR |
| Secrets in the repo | GitHub secret scanning + **push protection** (repository setting) | GitHub | a push containing a secret is blocked | GitHub security tab |
| SBOM | Trivy → CycloneDX | ci-web, ci-api (artifact); deploy-aws (signed attestation in ECR) | — | artifact; ECR attestation |
| Image signature | cosign v2.6.6 + AWS KMS, no public log | deploy-aws: sign and attest the SBOM at build; verify both before every deploy | unsigned, signature mismatch, or no SBOM attestation signed with the key | job log + summary |
| Mobile binaries | MobSF | **not wired** — SEC decision (Q-012) | — | — |

**Exceptions** (proposal, Q-012): only through `.trivyignore` / `# nosemgrep` with a `SEC-###` reference and an expiry date, approved by SEC in the PR. Never by lowering the severity, removing a rule set or skipping a step.

## 2. CI/CD quality checklist
**CI**
- [ ] YAML parses and `actionlint` passes on every workflow (quote command and output).
- [ ] Every third-party action pinned to a full commit SHA with a version comment; Dependabot updates them.
- [ ] Workflow-level `permissions: contents: read`; any job-level extra is justified in a comment.
- [ ] No `${{ }}` expression inside a `run:` script.
- [ ] Every job has `timeout-minutes`; CI uses `concurrency` with cancel-in-progress; deploys never cancel in progress.
- [ ] Caching only for dependencies (npm, Gradle) — never for build outputs that are deployed.
- [ ] A test PR shows each check green or skipped with the reason.
- [ ] Negative tests on a throwaway branch: a failing unit test, coverage below 80 % lines / 70 % branches, a lint error, a Semgrep ERROR, a High image vulnerability — **each** turns its job red.
- [ ] Test reports (JUnit, coverage, Playwright, Xcode results) are attached to the run.
- [ ] API: the throwaway database starts; `migration:check` and `test:e2e` run against it.

**Deployment**
- [ ] dev deploy: digest recorded, signature verified, rollout verified, health + smoke passed, `passed-dev` tag present.
- [ ] uat: approval requested from QA/BA; refused for an unsigned image, an image without `passed-dev`, and a digest mismatch.
- [ ] production: refused without `release_version`, and without BA and Client approval rows.
- [ ] A deliberately failing smoke test on dev triggers the **automatic rollback**, verified, with its duration in the summary.
- [ ] Manual rollback by `rollback_revision` exercised on uat; time recorded.
- [ ] Deployment record shows release, commit, run, digest, revisions, approver and actor.

**Mobile**
- [ ] Preflight refuses a commit whose `ci-mobile` did not pass.
- [ ] Android: wrong upload certificate is refused; internal track upload works.
- [ ] iOS: an expired or wrong-bundle profile is refused; IPA checks pass; build appears in TestFlight.

## 3. Security validation checklist
- [ ] Branch protection on `main`, `develop`, `release/*`: PR, authorized approver, required checks, up to date, no force push, no deletion, stale approvals dismissed — **read back**.
- [ ] CODEOWNERS covers `.github/workflows/**`, `.github/dependabot.yml` and `.claude/**`, with "Require review from Code Owners" on (needs `TEAM.md`, Q-020).
- [ ] Secret scanning with push protection, Dependabot alerts and security updates on.
- [ ] Actions settings: only selected actions allowed; workflow default permissions read-only; "Allow GitHub Actions to create and approve pull requests" off; fork PR workflows require approval for outside collaborators.
- [ ] Environments: required reviewers set from `TEAM.md`, prevent self-review on, deployment branch rules as in the README — read back with `gh api repos/<org>/<repo>/environments`.
- [ ] No workflow uses `pull_request_target`, `workflow_run` with untrusted artifacts, or self-hosted runners for PRs.
- [ ] OIDC roles: trust pinned to `repo:<org>/<repo>:environment:<env>`; production role cannot `ecr:PutImage` (simulate and keep output) — see [IAM](aws-iam-oidc.md#9-validation-keep-the-output-as-evidence).
- [ ] ECR immutable; KMS signing key policy as documented; no AWS access keys exist for the pipeline.
- [ ] Task definitions take secrets from Secrets Manager / SSM only; images run as non-root.
- [ ] SonarCloud variable unset until the SEC + BA approval row exists.

## 4. Dockerfile checklist (DEV writes, REV and OPS check)
- [ ] Multi-stage: build stage with dev dependencies; final stage with production dependencies and build output only.
- [ ] Base image pinned by digest, minimal (distroless / slim / alpine as the ADR allows); updated by Dependabot.
- [ ] Runs as a non-root `USER`; no shell tools needed at runtime where avoidable.
- [ ] `.dockerignore` excludes `.git`, `node_modules`, tests, `.env*`, coverage.
- [ ] No secrets in `ARG`, `ENV` or layers (Trivy secret scan proves it).
- [ ] `HEALTHCHECK` or ECS container health check pointing at `/health/ready` (api) / the web root.
- [ ] Image size recorded at first build; growth above 20 % explained in the PR.
- [ ] Builds from the repo root context: `docker build -f apps/<app>/Dockerfile .`
