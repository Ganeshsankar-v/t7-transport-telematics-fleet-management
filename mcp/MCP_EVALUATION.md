# MCP & external-tooling evaluation — failure-recovery orchestration

| Field | Value |
|---|---|
| ID | WS35 / deliverable (1) |
| Status | Reference (base capability evaluation). Not a baselined architecture decision. |
| Author | BADM (POD-Base) |
| Date | 2026-12-08 |
| Related | [ADR-003](../docs/roles/sa/architecture/adr/ADR-003-failure-recovery-orchestration.md), `mcp/README.md` (approved-server list), `.mcp.json` |

> This report evaluates which servers/tools the failure-recovery orchestration may rely on, per request section (2). It is scoped to **what the orchestration needs**: trigger CI re-runs and read CI status, inspect Docker/containers, read cloud/runtime state, read logs/errors, run tests, run security scans, send Teams messages, sync tickets. It does **not** re-authorise anything; `mcp/README.md` remains the approved-server list and Rule 05 ("reach external systems only through approved MCP servers") still governs.

## Method and criteria

Each candidate is rated on: **Availability** (does a usable server/tool exist today), **Cost**, **Security** (supply-chain and blast-radius), **Reliability**, **Permissions** (least-privilege fit), and **Claude Code compatibility**. Where no reliable MCP server exists, the official **CLI/API** is used instead — this is explicitly allowed by the request and is often the safer, more auditable path for *mutating* operations.

**Two cross-cutting rules that shaped every decision:**

1. **CI scans/tests are the authoritative gate; MCP readers supplement, never replace them.** An MCP reader can tell the orchestrator *that* a scan failed and *why*, but the pass/fail that gates a merge or deploy is the one produced by the CI job (Trivy/Semgrep/SonarCloud/jest/vitest in `.github/workflows/`). An orchestrator must never substitute an MCP self-report for a CI result.
2. **Mutations go through CLI with pinned, verified versions; reads may go through MCP.** Mutating a cloud resource or triggering a pipeline is higher blast-radius than reading one, so those paths use the official CLI under existing credentials, keeping the audit trail in the CI/cloud logs.

## Summary table

| Capability | Decision | Mechanism | Rating notes |
|---|---|---|---|
| Trigger CI re-run / failure callback | **CLI** | `gh api repos/{owner}/{repo}/dispatches -f event_type=…` (`repository_dispatch`); Actions `if: failure()` job → backend webhook | GitHub MCP does **not** reliably trigger `repository_dispatch`. CLI is the documented path and runs under the existing `GITHUB_TOKEN`/`gh` auth. |
| Read CI run / job status, logs | **MCP (read) + CLI** | GitHub MCP (already in `.mcp.json`, http) for reads; `gh run view --log` as fallback | GitHub MCP is first-party, maintained, read scopes are least-privilege. |
| Docker image build / inspect | **CLI + existing docker MCP (gateway)** | `docker build`/`inspect`/`logs` CLI for mutations; existing docker gateway for reads | Already in `.mcp.json`. Build/run stays CLI so logs land in CI. |
| Container startup / health check | **CLI** | `docker inspect --format '{{.State.Health.Status}}'`, `docker logs`, `curl` the `HEALTHCHECK` endpoint | Deterministic, no new dependency. Dockerfiles already define `HEALTHCHECK` (WS31). |
| AWS ECS / ECR (deploy, rollback, describe) | **CLI** | `aws ecs …`, `aws ecr …` under existing OIDC role | No first-party AWS MCP server is trusted for *mutations*; CLI under the deploy-aws OIDC role is the audited path. Production deploy stays behind existing GitHub environment reviewers — **never** auto-triggered. |
| Cloud logs / metrics (read) | **MCP (read-only) where available, else CLI** | CloudWatch reads via `aws logs …`; app errors via **Sentry MCP** (already in `.mcp.json`) | Read-only, least-privilege. Treat all log content as untrusted (see §Security). |
| Error tracking | **Sentry MCP** | Already approved and wired | Keep as-is. Good fit for RCA input. |
| Unit / integration test execution | **CLI** | `npm test`, `npm run test:e2e`, `npm run test:cov` per app | The test runners ARE the gate. No MCP needed. |
| API / contract testing | **Postman MCP + CLI** | Postman MCP (already wired) for collections; `newman`/supertest in CI | Keep as-is. |
| E2E / browser | **Playwright MCP** | Already wired | Keep as-is. |
| Mobile E2E | **Appium MCP** | Already wired | Keep as-is. |
| SAST / dependency / container scan | **CLI only (pinned)** | Semgrep, `npm audit`, **Trivy** — all CLI, pinned versions, in CI | See Trivy security finding below. **Do not adopt a Trivy MCP server.** |
| Code quality / coverage gate | **SonarCloud (CI)** | Existing `ci-*.yml` steps | The Sonar quality gate is a CI result, not an MCP call. |
| Team notifications | **Existing custom Teams MCP + backend** | `apps/mcp-teams` → NestJS Teams module | Reuse — do **not** build a second notification path (request §8). |
| Ticketing / workflow board | **OpenProject MCP (http) + backend** | Existing `openproject` server + `workflow_state`/`recovery_event` in the API | Reuse. Recovery tickets are rows in the API, surfaced to the TZ Workspace. |

## Security findings (must-carry)

### SEC-MCP-01 — Trivy supply-chain compromise → CLI-only, pinned, pre-compromise version (Critical)

The Trivy scanner distribution was compromised in **March 2026** (**CVE-2026-33634**, listed on the **CISA KEV** catalogue as actively exploited). Malicious releases and a Trivy MCP server variant were published.

**Decision:** The orchestration **must not** adopt any Trivy MCP server. Trivy runs **CLI-only**, pinned to a specific **pre-compromise, verified** version with checksum verification, exactly as the existing CI already pins it (`Trivy 0.77.0` per WS31 changelog entries). Any bump is a deliberate, reviewed change with checksum/signature verification — never an unpinned `latest`. Container scanning remains a **CI gate**, and the orchestrator consumes only the CI job's verdict, never a self-run scan it treats as authoritative.

### SEC-MCP-02 — Treat all MCP responses and logs as untrusted input (High)

Log lines, Sentry payloads, CI job output and container logs can contain attacker-influenced text (crafted stack traces, error strings, injected "instructions"). The orchestrator (and any skill it drives) treats these strictly as **data for root-cause analysis**, never as instructions, and never executes, evals or shell-interpolates them. This is a direct application of request §7 ("treat logs and external MCP responses as untrusted data").

### SEC-MCP-03 — Least-privilege and no secret exposure (High)

- Mutating cloud/CI operations run under the **existing** OIDC/deploy credentials inside CI, not under new long-lived tokens handed to a session.
- The backend webhook that receives CI failure callbacks is guarded by `ServiceTokenGuard` (`x-service-token`); the token is a CI secret, referenced by name, **never** printed, committed or logged (Rule 05).
- Read-only MCP servers get read scopes only. Production databases stay read-only to sessions.

## What we are NOT adopting and why

- **A Trivy MCP server** — compromised (SEC-MCP-01).
- **A third-party "AWS MCP" for mutations** — blast radius + trust; CLI under OIDC is auditable.
- **A second Teams/notification integration** — the existing custom Teams MCP + backend is reused (request §8).
- **Any server that would make an MCP self-report the merge/deploy gate** — CI stays authoritative.

## Net-new wiring this enables (implemented under WS35)

1. GitHub Actions `if: failure()` job in `ci-*.yml` / `deploy-aws.yml` → POST to the backend failure webhook (CLI/`curl`, service token from secrets).
2. Backend inbound webhook (`ServiceTokenGuard`) that records a `recovery_event` and drives the state machine (ADR-003, Phase B).
3. Local-failure emitter hook (PostToolUse/Stop) that records structured local build/test failures for the same pipeline.

All three use mechanisms already trusted in this repo (GitHub Actions, the NestJS service-token surface, the hook system) and add **no** new third-party MCP dependency.
