# Approved MCP servers

Skills reach external systems **only** through these servers (Rule 05). Configuration is workstream 3 of the implementation plan; until a server is verified and listed as `Active` (connected + smoke call + access rule + OPS sign-off in `APPROVALS_LOG.md`), sessions must not treat it as `Active`. If an MCP server is unavailable or fails, record the server, time, and error, mark affected operations blocked where required, never fabricate results, and never silently switch QA execution modes. Pick **one** database server per project.

**Accounts:** every pod member signs in with **their own** account (OAuth) or their own token. Shared logins and shared tokens are not used. Access is limited at the source — the member's account permissions in Figma, GitHub, Postman and Sentry — not by the MCP server.

**Approval:** project servers in `.mcp.json` must be approved once per member, per project folder, with `/mcp` (or the prompt shown when `claude` starts). Reset with `claude mcp reset-project-choices`.

**Member setup:** step-by-step instructions for connecting your own accounts are in [MEMBER_SETUP.md](MEMBER_SETUP.md).

> **Note:** BA-to-Design MCP servers (`figma`, `eraser`) live in [`BA-TO-DESIGN/MCP-LIST.md`](../BA-TO-DESIGN/MCP-LIST.md) and [`BA-TO-DESIGN/.mcp.example.json`](../BA-TO-DESIGN/.mcp.example.json). This table covers servers retained for Development to Deployment in `POD-Base`.

| Server | Reaches | Used by skills | Priority | Access rule | Status |
|---|---|---|---|---|---|
| GitHub MCP | Repos, branches, PRs, issues, Actions | project-initialization, sprint-task-generation, pr-review | Core | No merge, no protection changes except OPS at repo setup. Token: fine-grained, repo-scoped, contents / pull requests / issues read-write, actions read-only, no admin. Token only in the shell environment, never in a file (`.mcp.json` reads `${GITHUB_PERSONAL_ACCESS_TOKEN}`) | Configured in `.mcp.json` — waiting for token; merge/admin tool denies to be added once tools are listed |
| Playwright MCP | Browser e2e runs | test-case-generation, test-case-execution | Core | Staging and local only. Server pinned to `@playwright/mcp@0.0.86`, run with `--isolated` (no saved cookies or logins). `browser_run_code_unsafe` denied; `browser_file_upload` asks every time. The allowed URLs are a per-project step: add `--allowed-origins` once the staging URL exists. That flag is not a security boundary, so this rule is also a conduct rule: never point it at production or a client's live system. Uses the installed Google Chrome. | Configured — pending approval |
| PostgreSQL MCP (crystaldba/postgres-mcp) | Schema, migrations, queries | nestjs-coding-standards, project-initialization | Core* | Local/staging; production read-only with SEC+OPS approval. Always `--access-mode=restricted` outside local dev. | Configured in `.mcp.json` via Docker image `crystaldba/postgres-mcp:0.3.0` (Docker Hub digest `sha256:dbbd3468…6b6b`), `--access-mode=restricted`, reads `${DATABASE_URI}`. Not verified — Docker is not installed on the OPS machine. (The PyPI package cannot be used: 0.3.0 and 0.2.1 pin `pglast==7.2.0`, which is not on PyPI.) If the project uses MongoDB, remove this entry at project initialization. |
| MongoDB MCP | Collections, indexes | nestjs-coding-standards | Alt* | Same as above. Always `--readOnly`. | Ready per project — see per-project setup (verified: `mongodb-mcp-server@3.4.0 --readOnly` starts and lists tools) |
| Postman MCP | API collections, contract tests | test-case-generation, test-case-execution | Support | Staging only. Remote server `https://mcp.postman.com/minimal`, OAuth with the member's own account. EU workspaces use `https://mcp.eu.postman.com/minimal`. | Configured — pending approval and sign-in; write-tool denies to be decided once tools are listed |
| Docker MCP Toolkit | Local containers | deployment-validation | Optional | Local only. Runs `docker mcp gateway run --profile tz-pod`; needs Docker Desktop 4.62+ with **Beta features → Enable Docker MCP Toolkit**. Each member creates a profile named `tz-pod` containing **only** servers on this approved list. **Risk:** the profile is edited in each member's Docker Desktop, so it can expose catalog servers that are not approved here — needs SEC review before `Active`. | Configured in `.mcp.json` — not verified (Docker not installed on the OPS machine) |
| Sentry MCP | Errors, release health | deployment-validation | Optional | Read-only. Remote server `https://mcp.sentry.dev/mcp`, OAuth with the member's own account (member role, project's org only). | Configured — pending approval and sign-in; tools that change issues to be denied once tools are listed |
| Appium MCP | Mobile e2e runs (Android emulator/devices, iOS simulator) | test-case-execution, test-automation | Support | Official `appium-mcp` (appium/appium-mcp), pinned to `appium-mcp@2.1.4`, stdio, embedded local sessions only. Test builds on emulators, simulators and pod test devices only. Never a production build or a personal device holding real data. Do not set `remoteServerUrl`, `AI_VISION_ENABLED` (it sends screenshots to an outside vision API), `APPIUM_MCP_DOCS_ENABLED` or `APPIUM_MCP_OTEL_ENABLED`. `appium_app_lifecycle` (install/uninstall) and `appium_prepare_ios_real_device` ask every time. Needs Node 22.23.4+ / 24.22.1+ / 26.12.1+, JDK, and the Android SDK with `adb` on PATH (Xcode on macOS for iOS). Beware lookalike packages (`mcp-appium`, `@gavrix/appium-mcp`, PyPI `appium-mcp`): use only this one. | Configured in `.mcp.json` — partly verified 2026-12-05: starts over stdio and lists 32 tools. Both tools set to ask exist under those names. The OPS machine runs Node 24.12.0, below the supported minimum, and npm only warned (`EBADENGINE`). Not yet tested against a device or emulator. Pending approval. |
| OpenProject MCP | The project's OpenProject workspace (projects, work packages, users, versions, the `QUERIES.md` <-> workspace query/approval flow under CR-001) | project-initialization, sprint-task-generation, bulk-workpackage-import, role-business-analyst, role-developer | Support | Custom TZ-built MCP endpoint on a self-hosted OpenProject instance (`openproject-docker` / `openproject-source`, not an official Anthropic or OpenProject integration). Remote HTTP server, `${OPENPROJECT_URL:-http://localhost:8080}/mcp`, bearer token `${OPENPROJECT_TOKEN}` — local/dev use so far; nothing says this is approved for a staging or production workspace holding real client data. Mutating tools (create/update work package, project, user, version; approve/reject/close query) run as the authenticated caller, so OpenProject's own permissions are the real access boundary, not this server. Delete-type tools (work package, project, version, user) exist in the source but are deliberately not registered server-side — do not re-enable them here without a reviewed change. **Risk, not yet SEC-reviewed:** self-hosted and custom-built, so its security posture (token handling, audit logging, who can reach `localhost:8080`) has not had the same scrutiny as the vendor-hosted servers above; treat as higher risk until SEC signs off. | Configured in `.mcp.json` — read-only tools (`current_user`, `search_projects`, `search_work_packages`, etc.) verified working 2026-12-07 after fixing a deployment gap (three `mcp_tools/*.rb` files missing from `docker-compose.override.yml`'s bind mounts, logged as Q-030). Pending SEC review and OPS sign-off before `Active`. |
| Teams MCP (`@pod/mcp-teams`) | The project's own NestJS Teams backend (`/api/v1/teams/*`) — notifications, review/approval cards, approval status, pending list | All skills that notify humans or wait on a human decision | Core | Local in-repo stdio server. Reaches **only** the Teams backend, never Teams or Graph directly — the backend is the source of truth. Holds a single scoped `TEAMS_SERVICE_TOKEN` (service-to-service), sent as `x-service-token`; the token lives only in the shell environment (`.mcp.json` reads `${TEAMS_SERVICE_TOKEN}`), never in a file. No DB access. | Configured in `.mcp.json` |

\* PostgreSQL and MongoDB are alternatives — configure only the one the project uses.

**Not used:** Jira MCP — removed from the approved list on 2026-12-04 (OPS). Do not add it.

**Not used:** Filesystem MCP. OPS removed it from the approved list on 2026-12-05. Claude Code's built-in Read, Grep and Glob tools already cover files in the repo, and they are covered by the `.env` and key deny rules, which the server's read tools were not. Do not add it. Its write-tool deny rules stay in `.claude/settings.json` as a safety net in case a member's personal config defines a server named `filesystem`.

## Per-project setup (OPS at initialization)

The base `.mcp.json` ships with the PostgreSQL entry. At project initialization, keep it for a PostgreSQL project, or remove it and add the MongoDB block for a MongoDB project — never both. Credentials stay in each member's shell environment, never in a file.

### MongoDB (if the project uses MongoDB)
1. Create a **read-only** database user for each environment.
2. Each member sets `MDB_MCP_CONNECTION_STRING` in their own environment (Windows: `setx MDB_MCP_CONNECTION_STRING "<connection string>"`, then restart VS Code).
3. Add to `.mcp.json`:
   ```json
   "mongodb": {
     "type": "stdio",
     "command": "npx",
     "args": ["-y", "mongodb-mcp-server@3.4.0", "--readOnly"],
     "env": { "MDB_MCP_CONNECTION_STRING": "${MDB_MCP_CONNECTION_STRING}" }
   }
   ```
4. Approve in `/mcp`; smoke test with `list-databases`.

### PostgreSQL (if the project uses PostgreSQL — already in the base `.mcp.json`)
1. Install Docker Desktop (the server runs as the `crystaldba/postgres-mcp:0.3.0` image).
2. Create a **read-only** database role for each environment.
3. Each member sets `DATABASE_URI` in their own environment (Windows: `setx DATABASE_URI "<connection string>"`, then restart VS Code). For a database on the member's own machine, use host `host.docker.internal`, not `localhost`, because the server runs inside a container.
4. Approve in `/mcp`; smoke test by listing schemas.

### Playwright allowed origins
Once the staging URL exists, add `"--allowed-origins", "https://<staging-host>;http://localhost:<port>"` to the `playwright` args.

### Docker MCP Toolkit (optional — already in the base `.mcp.json`)
1. Install Docker Desktop 4.62 or later; in Settings turn on **Beta features → Enable Docker MCP Toolkit → Apply**.
2. In **MCP Toolkit**, create a profile named `tz-pod` and add only servers from the approved list above.
3. Approve `docker` in `/mcp`; `claude mcp list` should show it `✔ Connected`.
4. Local containers only.

## Verifying a server before marking it `Active`
1. `claude mcp list` shows `✔ Connected`.
2. One read-only smoke call succeeds; keep the output as evidence.
3. The access rule above is enforced (deny rules or read-only credential) and checked against the server's real tool names.
4. OPS sign-off appended to `docs/governance/APPROVALS_LOG.md`, then set the status here to `Active`.


## Teams MCP tools

The Teams MCP server (`apps/mcp-teams`, `@pod/mcp-teams`) exposes nine controlled
tools over the NestJS Teams backend. It never talks to Microsoft Teams or Graph
directly — **the backend is the source of truth**; the server only forwards
validated calls carrying a single scoped service token (`x-service-token`). Real
delivery still requires the backend running and a connected Teams tenant.

| Tool | Backend route | Purpose |
|---|---|---|
| `send_notification` | `POST /api/v1/teams/notifications` | Send any notification card by type + payload. |
| `send_document_review_request` | `POST /api/v1/teams/review-requests` | Send a document-review card to the reviewer. |
| `send_approval_request` | `POST /api/v1/teams/review-requests` | Approval-gated review card (alias of the above). |
| `send_status_update` | `POST /api/v1/teams/notifications` | `generalNotification` card (title, status, detail). |
| `send_error_notification` | `POST /api/v1/teams/notifications` | `errorNotification` card (title, message, context). |
| `get_approval_status` | `GET /api/v1/teams/approvals/:key` | Current status of an approval request. |
| `get_pending_human_response` | `GET /api/v1/teams/pending` | List requests awaiting a human (optional project filter). |
| `request_human_clarification` | `POST /api/v1/teams/notifications` | `clarification` card asking a question (simplified; threaded tracking is later). |
| `get_clarification_response` | `GET /api/v1/teams/approvals/:key` | Report whether a clarification is still open (simplified). |
