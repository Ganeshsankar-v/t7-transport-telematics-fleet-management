# @pod/mcp-teams — Teams MCP server

A stdio [Model Context Protocol](https://modelcontextprotocol.io) server that
exposes nine controlled tools over the project's NestJS **Teams backend**. Claude
Code skills use these tools to notify humans in Microsoft Teams and to wait on a
human decision.

**The backend is the source of truth.** This server never talks to Microsoft
Teams or Graph directly — it only forwards validated calls to
`/api/v1/teams/*`, carrying a single scoped service token. All routing, card
building, delivery, retries and the approval state machine live in the backend.

## Build and run

```bash
# from the repo root (npm workspaces)
npm install
npm run build -w apps/mcp-teams     # tsc -> apps/mcp-teams/dist
npm run lint  -w apps/mcp-teams
npm run test  -w apps/mcp-teams      # vitest (DB-free; backend mocked)

# run the server over stdio
node apps/mcp-teams/dist/index.js
# or, for local dev without a build step:
npm run dev -w apps/mcp-teams        # tsx src/index.ts
```

The server starts without throwing even when the environment is unset — the
service token is only required when a tool actually calls the backend.

It is registered in the repo `.mcp.json` as the `teams` stdio server
(`command: node`, `args: [apps/mcp-teams/dist/index.js]`), so build it before
launching Claude Code if you want the tools available.

## Environment variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `TEAMS_API_URL` | no | `http://localhost:3000` | Base URL of the NestJS Teams backend. |
| `TEAMS_SERVICE_TOKEN` | for real calls | — | Shared service token, sent as the `x-service-token` header. Keep it only in the shell environment — never commit it. The server never prints it or includes it in errors. |

## Tools

| Tool | Backend route | Purpose |
|---|---|---|
| `send_notification` | `POST /api/v1/teams/notifications` | Send any notification card by type + payload. |
| `send_document_review_request` | `POST /api/v1/teams/review-requests` | Send a document-review card to the reviewer. |
| `send_approval_request` | `POST /api/v1/teams/review-requests` | Approval-gated review card (alias of the above). |
| `send_status_update` | `POST /api/v1/teams/notifications` | `generalNotification` card (title, status, detail). |
| `send_error_notification` | `POST /api/v1/teams/notifications` | `errorNotification` card (title, message, context). |
| `get_approval_status` | `GET /api/v1/teams/approvals/:key` | Current status of an approval request. |
| `get_pending_human_response` | `GET /api/v1/teams/pending` | List requests awaiting a human (optional project filter). |
| `request_human_clarification` | `POST /api/v1/teams/notifications` | `clarification` card asking a question. |
| `get_clarification_response` | `GET /api/v1/teams/approvals/:key` | Report whether a clarification is still open. |

### Documented simplifications

- `request_human_clarification` sends a clarification **card**; threaded
  clarification tracking (follow-up replies tied to the original question) is a
  later phase.
- `get_clarification_response` reads the approval record and treats status
  `Clarification Required` as the still-open question. It reuses the approval
  read API rather than a dedicated clarification store.

## Notes

- **Real delivery requires the backend running and a connected Teams tenant.**
  Tools return whatever the backend returns (e.g. a queued message id); actual
  Teams delivery happens asynchronously in the backend's delivery pipeline.
- Each tool validates its input (zod) and returns a compact JSON summary as text
  content. On a backend or validation error it returns an MCP error result
  (`isError: true`) with a safe message that never contains the service token.

## Source layout

| File | Responsibility |
|---|---|
| `src/config.ts` | Reads `TEAMS_API_URL` / `TEAMS_SERVICE_TOKEN` from the environment. |
| `src/client.ts` | `BackendClient` — `fetch` wrapper, `{success,data}` envelope, safe errors. |
| `src/tools.ts` | The nine tool definitions (name, description, zod schema, handler). |
| `src/index.ts` | Builds the `McpServer`, registers the tools, connects over stdio. |
