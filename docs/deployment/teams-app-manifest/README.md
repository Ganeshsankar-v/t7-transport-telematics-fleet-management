# Teams App Manifest — Package & Sideload

This folder holds the Microsoft Teams app package source for the AI SDLC Orchestrator bot:

| File | Status |
|---|---|
| `manifest.json` | Provided (manifest schema **1.17**). Contains `${...}` placeholders to fill. |
| `color.png` | **You add it.** 192×192 px full-color icon. |
| `outline.png` | **You add it.** 32×32 px transparent outline icon. |

The manifest is **valid JSON** as shipped; the `${...}` tokens are placeholders you replace before packaging.

---

## 1. Fill the placeholders

| Placeholder | Appears in | Replace with |
|---|---|---|
| `${TEAMS_APP_ID}` | `id`, `bots[0].botId`, `webApplicationInfo.id` | The Entra **Application (client) ID** (the same value as the backend's `TEAMS_APP_ID`). |
| `${PUBLIC_API_HOST}` | `validDomains[0]`, `webApplicationInfo.resource` | The public API host, e.g. `api.example.com` (host only in `validDomains`; `https://<host>` in `resource`). |

Also review and set for your tenant: `version` (bump on each manifest change), the `developer` block (`name`, `websiteUrl`, `privacyUrl`, `termsOfUseUrl`), `name`/`description`, and `accentColor`. These are shipped as placeholders.

> `id` and `bots[0].botId` are both the app/bot id — in this bot they are the same value (`${TEAMS_APP_ID}`). `scopes` are `personal`, `team`, `groupChat`; `supportsFiles` is `false`.

## 2. Add the two icons

Place two PNGs next to `manifest.json`:

- `color.png` — 192×192 px, full color.
- `outline.png` — 32×32 px, transparent background, single-color outline.

(Keep the filenames exactly as referenced in `manifest.json` → `icons.color` / `icons.outline`.)

## 3. Zip the package

The zip must contain the three files **at the root** (not inside a sub-folder):

```bash
cd docs/deployment/teams-app-manifest
zip -j teams-app.zip manifest.json color.png outline.png
```

(`-j` strips directory paths so the files sit at the zip root, as Teams requires.)

## 4. Sideload / upload to Teams

- **Sideload (dev):** Teams → **Apps → Manage your apps → Upload an app → Upload a custom app** → select `teams-app.zip`. (Custom-app upload must be enabled in the tenant's Teams admin settings.)
- **Org catalog (wider rollout):** Teams admin center → **Teams apps → Manage apps → Upload new app** → upload `teams-app.zip`, then publish/approve for the org.

After install, set the bot messaging endpoint and turn on real Teams in the backend — see `../teams-entra-setup.md`.
