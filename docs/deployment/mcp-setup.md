# Teams MCP Server Setup (Claude Code skill sessions)

| Field | Value |
|---|---|
| Document | Wiring the Teams MCP server into a Claude Code session |
| Server | `@pod/mcp-teams` (`apps/mcp-teams`) |
| Source of truth | `apps/mcp-teams/src/config.ts`, `src/tools.ts`, `apps/mcp-teams/README.md`, `.mcp.json`, `mcp/README.md` |

The Teams MCP server is a thin stdio MCP server that exposes **nine** controlled tools over the project's NestJS Teams backend. Skills use these tools to notify humans in Microsoft Teams and to wait on a human decision.

> **The NestJS backend is the source of truth.** The MCP server never talks to Microsoft Teams or Graph directly — it only forwards validated calls to `/api/v1/teams/*`, carrying a single scoped service token. **Skills never hold Microsoft credentials.** All routing, card building, delivery, retries and the approval state machine live in the backend.

---

## 1. `.mcp.json` entry (as it exists)

The repo `.mcp.json` registers the server as the `teams` stdio server:

```json
"teams": {
  "type": "stdio",
  "command": "node",
  "args": [
    "apps/mcp-teams/dist/index.js"
  ],
  "env": {
    "TEAMS_API_URL": "${TEAMS_API_URL}",
    "TEAMS_SERVICE_TOKEN": "${TEAMS_SERVICE_TOKEN}"
  }
}
```

## 2. Required environment

Both vars are read from the shell environment (interpolated into `.mcp.json` as `${…}`), never written to a file:

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `TEAMS_API_URL` | no | `http://localhost:3000` | Base URL of the NestJS Teams backend. Trailing slashes stripped. |
| `TEAMS_SERVICE_TOKEN` | for real calls | `''` (empty) | Sent as the `x-service-token` header. **Must equal the backend's `SERVICE_TOKEN`.** Keep it only in the shell environment — never commit it; the server never prints it or includes it in errors. |

```bash
export TEAMS_API_URL="http://localhost:3000"
export TEAMS_SERVICE_TOKEN="<same value as the API's SERVICE_TOKEN>"
```

The server starts without throwing even when these are unset — the token is only required when a tool actually calls the backend.

## 3. Build the server

Claude Code launches `node apps/mcp-teams/dist/index.js`, so build it first:

```bash
npm install                        # repo root (npm workspaces)
npm run build -w apps/mcp-teams    # tsc -> apps/mcp-teams/dist/index.js
```

(For local dev without a build step: `npm run dev -w apps/mcp-teams`, which runs `tsx src/index.ts`.)

## 4. The nine tools

From `apps/mcp-teams/src/tools.ts`:

| Tool | Backend route | Purpose |
|---|---|---|
| `send_notification` | `POST /api/v1/teams/notifications` | Send any notification card by `notificationType` + `payload`. |
| `send_document_review_request` | `POST /api/v1/teams/review-requests` | Send a document-review card (carries document, version, content hash). |
| `send_approval_request` | `POST /api/v1/teams/review-requests` | Approval-gated review card — alias of the above (same route and payload). |
| `send_status_update` | `POST /api/v1/teams/notifications` | `generalNotification` card (title, status, optional detail). |
| `send_error_notification` | `POST /api/v1/teams/notifications` | `errorNotification` card (title, message, optional context / correlationId). |
| `get_approval_status` | `GET /api/v1/teams/approvals/:key` | Current status of an approval request by its key (e.g. `AR-001`). |
| `get_pending_human_response` | `GET /api/v1/teams/pending` | List requests awaiting a human (optional `projectId` filter). |
| `request_human_clarification` | `POST /api/v1/teams/notifications` | `clarification` card asking a human a question. |
| `get_clarification_response` | `GET /api/v1/teams/approvals/:key` | Report whether a clarification is still open. |

**Documented simplifications** (from the tool source): `request_human_clarification` sends a clarification **card** — threaded tracking of follow-up replies is a later phase; `get_clarification_response` reuses the approval read API and treats status `Clarification Required` as the still-open question (no dedicated clarification store).

## 5. Example call

`send_document_review_request` (required inputs from the tool's zod schema):

```json
{
  "projectId": "11111111-1111-1111-1111-111111111111",
  "documentId": "BRD-001",
  "version": "1.0",
  "contentHash": "sha256:abc123…",
  "skill": "scope-document-generation",
  "stage": "Scope Approval",
  "assignee": "business-owner",
  "status": "Pending Review",
  "documentUrl": "https://example.com/docs/BRD-001",
  "approvalRequestId": "AR-001"
}
```

The tool POSTs this to `/api/v1/teams/review-requests` with the `x-service-token` header, and returns the backend's JSON summary (e.g. a queued message id) as text content. On a validation or backend error it returns an MCP error result (`isError: true`) with a safe message that never contains the token.

> Real Teams delivery happens asynchronously in the backend's delivery pipeline and requires the backend running with a connected Teams tenant (`TEAMS_ENABLED=true`). In stub mode the backend returns a deterministic id without contacting Microsoft.
