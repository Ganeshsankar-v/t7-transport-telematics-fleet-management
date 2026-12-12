# Connecting your own accounts to the project MCP servers

| Field | Value |
|---|---|
| Document | MCP member setup guide |
| Version | v0.1 |
| Status | Draft |
| Author role | Release / DevOps Engineer (OPS) |
| Applies to | Every pod member, on Windows with Claude Code in VS Code |
| Related | [mcp/README.md](README.md) — approved servers, access rules and status |

This guide shows you how to connect **your own** accounts to the MCP servers this project uses. The servers themselves are already set up in the project's `.mcp.json` by OPS. You only approve them and sign in.

## Rules you must follow

1. **Use your own account only.** Never sign in with someone else's account, and never share yours.
2. **Never put a token or password in a file, a chat or a Claude prompt.** Tokens go only into your Windows environment variables, as shown below. If you paste a token anywhere by mistake, revoke it immediately and tell OPS.
3. **Connect only the servers your role needs** (see the table below). Fewer connections, less risk.
4. **Do not add, remove or change MCP servers yourself.** If you need a server that is not listed, raise a `Q-###` to OPS in `docs/governance/QUERIES.md`.
5. A server is safe to use only when its status in [mcp/README.md](README.md) is `Active`.

## Which servers do you need?

Based on the skills each role uses (from [mcp/README.md](README.md)):

| Server | Account needed | Roles that use it |
|---|---|---|
| Playwright | None | QA |
| GitHub | Your GitHub account (personal token) | PM, Code Reviewer, DevOps, Developer |
| Figma | Your Figma account | UI/UX Designer |
| Postman | Your Postman account | QA |
| Sentry | Your Sentry account | DevOps |
| PostgreSQL *or* MongoDB | Read-only database login issued by OPS | Solution Architect, Developer |
| Docker MCP Toolkit | None (Docker Desktop on your PC) | DevOps |
| Eraser | Your Eraser account | Solution Architect, Business Analyst (application flow) |
| Appium | None (Android SDK / emulator on your PC) | QA |

If you are unsure, ask OPS before connecting.

## Before you start

- Claude Code installed in VS Code, and the project cloned to your PC.
- **Node.js** installed (needed by Playwright).
- **Google Chrome** installed (needed by Playwright).
- **Docker Desktop 4.62 or later** installed and running — only if you need PostgreSQL or Docker MCP Toolkit.
- For Appium only: **Node.js 22.23.4+, 24.22.1+ or 26.12.1+**, a **JDK**, and the **Android SDK** with `adb` on PATH and an emulator created (Xcode on a Mac for iOS).
- Access granted by OPS to the project's GitHub repo, Figma team, Postman workspace, Sentry project or Eraser team, as your role needs.

---

## Step 1 — Approve the project servers

1. Open the project folder in VS Code.
2. Open the Claude panel, type `/mcp` and press Enter.
3. Servers shown as **Pending approval** come from the project's `.mcp.json`. Select each server **your role needs** and approve it.
4. Leave the others unapproved.

Your approval applies only to you, on this PC, for this project folder. If you approve something by mistake, run this in a terminal inside the project folder and approve again:

```
claude mcp reset-project-choices
```

## Step 2 — Connect your accounts

### GitHub (personal access token)

1. On github.com go to **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Fill in:
   - **Token name:** `<project code>-mcp`
   - **Expiration:** set one; do not choose "No expiration".
   - **Resource owner:** the pod's GitHub organization (not your personal account).
   - **Repository access:** *Only select repositories* → this project's repo only.
   - **Permissions:**

     | Permission | Access |
     |---|---|
     | Contents | Read and write |
     | Pull requests | Read and write |
     | Issues | Read and write |
     | Actions | Read-only |
     | Everything else | No access |
3. Click **Generate token** and copy it. If the organization requires approval, the token stays pending until an org admin approves it.
4. Store it as a Windows environment variable (this keeps it out of terminal history):
   1. Press **Start**, type **"Edit environment variables for your account"** and open it.
   2. Under **User variables**, click **New**.
   3. Variable name: `GITHUB_PERSONAL_ACCESS_TOKEN` — Variable value: paste the token.
   4. Click **OK** twice.
5. **Close VS Code completely and open it again.** A running VS Code does not see new variables.
6. In `/mcp`, `github` should now connect.

### Figma

1. In `/mcp`, select **figma** → **Authenticate**.
2. A browser opens. Sign in with **your own** Figma account and click **Allow**.
3. **Disable the "claude.ai Figma" connector** in `/mcp` for this project, if you see it. Only the project's `figma` server has the read-only protections.

Figma access is read-only for design review. Claude is blocked from editing designs.

### Postman

1. In `/mcp`, select **postman** → **Authenticate**.
2. Sign in with **your own** Postman account and click **Allow**.
3. Use only the project's workspace and **staging** environments. Never point collections at production.

If your workspace is hosted in the EU region, tell OPS — it uses a different server address.

### Sentry

1. In `/mcp`, select **sentry** → **Authenticate**.
2. Sign in with **your own** Sentry account and click **Allow**.

Sentry access is read-only.

### Eraser

1. In `/mcp`, select **eraser** → **Authenticate**.
2. Sign in with **your own** Eraser account and click **Allow**. If you belong to several Eraser teams, work only in the project's team.
3. Keep diagrams private to the project team. Never turn on public link sharing.

Claude can create and update diagrams but is blocked from deleting them. The approved design is always the document in the repo. An Eraser diagram is only a working copy linked from it.

### Appium (QA only)

1. Check `node -v` meets the minimum above, and `adb devices` lists your emulator or test device.
2. Approving `appium` in Step 1 is enough. No account or token is needed.
3. Use only test builds on emulators, simulators or pod test devices. Never a production build, and never your personal phone.
4. Do not turn on AI vision, remote Appium servers, docs tools or telemetry in your environment. AI vision sends screenshots to an outside service.

Claude asks you each time before it installs or uninstalls an app, or prepares a real iOS device.

### PostgreSQL (only if the project uses PostgreSQL)

1. Make sure Docker Desktop is running.
2. Ask OPS for your **read-only** database connection string. OPS sends it through a secure channel — never through chat, email or the repo.
3. Add it as a Windows user environment variable, the same way as the GitHub token:
   - Variable name: `DATABASE_URI`
   - Value: the connection string from OPS.
   - If the database runs on your own PC, use `host.docker.internal` as the host instead of `localhost`.
4. Close and reopen VS Code. In `/mcp`, `postgres` should connect.

### MongoDB (only if the project uses MongoDB)

1. Ask OPS for your **read-only** connection string.
2. Add it as a Windows user environment variable named `MDB_MCP_CONNECTION_STRING`.
3. Close and reopen VS Code. In `/mcp`, `mongodb` should connect.

### Playwright

No account needed. Approving it in Step 1 is enough.

Playwright is for **local and staging only**. Never point it at production or a client's live system.

### Docker MCP Toolkit (DevOps only)

1. In Docker Desktop, open **Settings → Beta features**, turn on **Enable Docker MCP Toolkit** and click **Apply**.
2. In **MCP Toolkit**, create a profile named `tz-pod`.
3. Add **only** servers listed as approved in [mcp/README.md](README.md). Do not add anything else from the catalog.
4. In `/mcp`, `docker` should connect.

---

## Step 3 — Check that everything works

In a terminal inside the project folder, run:

```
claude mcp list
```

Every server you approved should show `✔ Connected`.

| What you see | What to do |
|---|---|
| `⏸ Pending approval` | Approve it in `/mcp` (Step 1). |
| `! Needs authentication` | Select it in `/mcp` → **Authenticate**. |
| `Missing environment variables: …` | Add the variable (Step 2), then close and reopen VS Code. |
| `✘ Failed to connect` on `postgres` or `docker` | Start Docker Desktop, then reconnect in `/mcp`. |
| `✘ Failed to connect` on `playwright` | Check Node.js is installed (`node -v`). |
| `✘ Failed to connect` on `appium` | Check `node -v` meets the Appium minimum (22.23.4+, 24.22.1+ or 26.12.1+). |
| Anything else | Raise a `Q-###` to OPS with the exact message. |

---

## When your token expires, or you leave the project

- **Token expired:** create a new one (Step 2, GitHub) and replace the value of `GITHUB_PERSONAL_ACCESS_TOKEN`. Then close and reopen VS Code.
- **Leaving the project or changing role:**
  1. Revoke your GitHub token on github.com (**Fine-grained tokens → your token → Delete**).
  2. In `/mcp`, clear the sign-in for Figma, Postman, Sentry and Eraser.
  3. Delete the `GITHUB_PERSONAL_ACCESS_TOKEN`, `DATABASE_URI` and `MDB_MCP_CONNECTION_STRING` variables from your Windows user variables.
  4. Tell OPS, who removes your access from the GitHub repo, Figma team, Postman workspace, Sentry project, Eraser team and database.
- **Lost PC or a token you think was exposed:** revoke the token immediately and tell OPS the same day.
