# Microsoft Teams / Entra Go-Live Setup

| Field | Value |
|---|---|
| Document | Teams / Entra ID registration and go-live wiring |
| Project | AI Software Delivery Orchestrator (SDLC) |
| Status | Phase 8 — Documentation & handover. **Phase 1 (tenant/Entra) is tenant-gated and NOT done** — this is the runbook to perform it. |
| Companions | `operations-guide.md`, `teams-app-manifest/`, the architecture doc `docs/architecture/teams-integration-architecture.md` |

This document explains how to connect the backend to a real Microsoft tenant. Until these steps are done, the app runs in **stub** mode (`TEAMS_ENABLED=false`) and never calls Microsoft.

> **Status note (read first).** The inbound SDK JWT verifier (`SdkActivityVerifier`) is **implemented**: full Bot Framework token validation on node:crypto — RS256 signature against Microsoft's published JWKS (`login.botframework.com` OpenID metadata), issuer `api.botframework.com`, audience = your app id, expiry/not-before, serviceUrl binding, and a tenant guard — unit-tested with locally-signed tokens and **fail-closed on any doubt** (invalid/missing tokens still get `401`, asserted by the hardening tests). The one remaining step is **live confirmation against real Microsoft-issued tokens** once the Entra app + Azure Bot below exist.

---

## 1. What you need before you start

(From the architecture doc §11.)

1. A **Microsoft tenant** — the tenant id and an account able to register an Entra app and upload a custom Teams app (admin consent).
2. A **dev team/channel** where test cards land (or install to a personal scope first via the manifest).
3. An **AWS account** for Secrets Manager (dev can start with `.env`, which is git-ignored).
4. A **public HTTPS endpoint** for the bot messaging endpoint (or a dev tunnel for local — see §3).

---

## 2. Register the Entra app / Azure Bot

1. In the **Azure portal → Microsoft Entra ID → App registrations → New registration**, create an app. Note the **Application (client) ID** → this becomes `TEAMS_APP_ID`.
2. Under **Certificates & secrets**, create a **client secret** → this becomes `TEAMS_APP_PASSWORD` (store it in AWS Secrets Manager immediately; never commit it).
3. Note the **Directory (tenant) ID** → this becomes `TEAMS_TENANT_ID`.
4. Create an **Azure Bot** resource (or a Bot Framework registration) bound to the app id above, and add the **Microsoft Teams** channel to it.

### 2.1 Set the bot messaging endpoint

Point the bot's messaging endpoint at the backend's inbound route (the global prefix `/api/v1` applies — confirmed from `teams-webhook.controller.ts` + `app.setup.ts`):

```
https://<PUBLIC_API_HOST>/api/v1/teams/activities
```

Replace `<PUBLIC_API_HOST>` with the deployed API host (e.g. the AWS ALB / API Gateway hostname).

---

## 3. Dev tunnel option (local testing)

For a local backend (default `http://localhost:3000`), expose it over HTTPS with a dev tunnel and point the bot endpoint at the tunnel URL:

```bash
# Microsoft dev tunnels (example):
devtunnel host -p 3000 --allow-anonymous
# then set the bot messaging endpoint to:
#   https://<your-tunnel-id>.devtunnels.ms/api/v1/teams/activities
```

(`ngrok http 3000` works equivalently — use the resulting `https://…/api/v1/teams/activities`.)

---

## 4. Least-privilege permission matrix

Reused verbatim from the architecture doc §4. **The core approval loop requires ZERO Microsoft Graph permissions** — bot activities already carry the authenticated tenant and AAD user id. Graph is an opt-in convenience layer; enable optional rows per tenant only when the convenience is wanted, each with its own admin consent.

| Permission | Type | Needed for | Admin consent | Lower-privilege alternative (chosen default) |
|---|---|---|---|---|
| Bot registration (Entra app + Teams channel) | App credential | The bot endpoint itself (send/receive activities) | Yes (app registration) | — (foundation) |
| *(none)* | — | **Core card approval loop** | — | Bot activities carry authenticated tenant + AAD user id |
| `User.Read.All` | Application | Optional: directory lookup to pre-map reviewers | Yes | **Manual** user mapping in the dashboard (default) |
| `Team.ReadBasic.All` + `Channel.ReadBasic.All` | Application | Optional: channel picker in the config UI | Yes | Admin **pastes** team/channel IDs (default) |
| `TeamsAppInstallation.ReadWriteForTeam.All` | Application | Optional: programmatic bot install | Yes | **Manual** install from the Teams admin center (default) |

**Default posture: ship with no Graph permissions.** No tenant-wide `ChannelMessage.Read.All` ever — text commands work only where the bot is natively addressed (DM or @mention).

---

## 5. Admin consent

For the **default posture** (no Graph scopes), the only consent required is the app registration / bot channel itself. If you opt into any optional Graph row above:

1. In **App registrations → API permissions → Add a permission → Microsoft Graph → Application permissions**, add the specific scope(s).
2. Click **Grant admin consent for `<tenant>`**.
3. Verify each permission shows **Granted** before relying on it.

---

## 6. Turn on real Teams in the backend

Once the app is registered and the bot endpoint is set, provide the three credentials (via AWS Secrets Manager in staging/prod; via git-ignored `.env` in dev) and flip the switch:

```bash
TEAMS_ENABLED=true
TEAMS_APP_ID=<Application (client) ID>
TEAMS_TENANT_ID=<Directory (tenant) ID>
TEAMS_APP_PASSWORD=<client secret>   # secret — from Secrets Manager, never committed
```

Behaviour (from `apps/api/README.md` and the gateway/verifier wiring):

- **Outbound:** `SdkTeamsGateway` (`@microsoft/teams.api`, lazy-loaded) is selected only when `TEAMS_ENABLED=true` **and all three** `TEAMS_*` credentials are present. If any is missing, the app silently stays on the stub gateway.
- **Inbound:** `SdkActivityVerifier` is selected when `TEAMS_ENABLED=true` with app id + tenant present. Validation is implemented (see the status note at the top) and fails closed on any doubt; plan a one-time live confirmation with a real card click as part of go-live.

---

## 7. Install the Teams app

Build and upload the Teams app package (manifest + two icons) from `teams-app-manifest/`. See `teams-app-manifest/README.md` for how to fill placeholders, zip the package and sideload/upload it. The `bots.botId` and `webApplicationInfo.id` both use `TEAMS_APP_ID`.

---

## 8. Map channels and reviewers

After the bot is installed and reachable, configure routing in the dashboard (JWT-guarded admin routes, no DB access needed):

- `PUT /api/v1/teams/config/channels` — project → channel mapping (or paste team/channel IDs: zero Graph).
- `PUT /api/v1/teams/config/reviewers` — app-user → Teams-user mapping and roles.
- `GET /api/v1/teams/config/integration` — tenant connection status.

---

## 9. Verify

1. `GET /health` → `{ "status": "ok", "db": "up" }`.
2. Send a review card from a service-token caller (or MCP tool) — it should land in the mapped dev channel.
3. **Inbound round-trip** (tap Approve in Teams → decision persisted) will only work once the `SdkActivityVerifier` JWT wiring is complete. Until then it is tenant-gated and returns `401`.
