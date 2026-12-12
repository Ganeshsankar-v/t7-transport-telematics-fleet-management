# OpenProject MCP setup — local dev

| Field | Value |
|---|---|
| Document | OpenProject MCP server setup (project + global) |
| Version | v0.2 (Draft) |
| Status | Draft |
| Author role | OPS (unassigned — written in a role-agnostic diagnostic session, needs an owner to review) |
| Reviewers | OPS |
| Source | Q-023 diagnostic session, 2026-12-05 |
| Approval reference | None — this is local dev tooling, not project scope. |

This explains how the two OpenProject MCP entries in this environment are wired up, and the dead ends hit along the way, so the setup can be reproduced or redone on another machine without repeating the same failures.

**Current, working approach: OAuth (`Authenticate` in the MCP panel), no static header.** This self-hosted OpenProject instance ships native OAuth/doorkeeper support for MCP (`app/models/mcp_configuration.rb`, `config/initializers/doorkeeper.rb` registering the `:mcp` optional scope), and the Claude Code client's built-in OAuth flow against it works once no static `Authorization` header is configured. The static-Bearer-token approach documented further below was tried first, looked correct in every individually-checked way (valid token, correct placeholder, live env var), and still failed — see [Why the static-token approach never worked](#why-the-static-token-approach-never-worked) for the full dead end, kept here so it isn't retried.

## Why two entries

| Entry | File | Scope | Purpose |
|---|---|---|---|
| `openproject` | `.mcp.json` (project root, committed) | Project — travels with the repo | Shared config every pod member gets when they open this project |
| `openproject-local` | `~/.claude.json` (global, per-machine, never committed) | User | This machine's personal connection, independent of which project is open |

## Current setup: OAuth, no static header

Both entries are configured with just a URL — no `--header`, no `${OPENPROJECT_TOKEN}`:

```json
"openproject": {
  "type": "http",
  "url": "${OPENPROJECT_URL:-http://localhost:8080}/mcp"
}
```

```powershell
claude mcp add openproject-local http://localhost:8080/mcp --transport http --scope user
```

With no static `Authorization` header, the Claude Code client's OAuth fallback is active instead of disabled. In the MCP servers panel, open the entry and click **Authenticate** — this opens a browser OAuth flow against OpenProject's doorkeeper endpoint. Approve it there; no manual token, no env var, no `setx` needed for this path.

**No OAuth client needs pre-registering in OpenProject.** The **My account → Access tokens → Client tokens** tab (for externally-issued OAuth clients) can stay empty — the flow worked directly against the **Authenticate** button with nothing registered there beforehand.

Each pod member authenticates with their own OpenProject login via the browser consent screen — this is a personal credential exchange, not a project-wide shared secret, same as the token approach would have been.

## Why the static-token approach never worked

This section is kept as a record of a dead end, not as instructions to follow. If OAuth above ever stops working and there's a temptation to fall back to a static Bearer token: don't, without first re-confirming in OpenProject's admin settings whether the MCP endpoint still requires OAuth specifically. On this instance it did, and no static personal-API-token header could satisfy it, however correctly configured.

The original (wrong) reasoning was: the OpenProject MCP endpoint doesn't support **dynamic client registration**, so `claude mcp add` with no `--header` fails fast with `Incompatible auth server: does not support dynamic client registration` — which looked like proof that OAuth wasn't viable here at all. That conclusion was wrong. The dynamic-registration failure is a specific, narrower thing than "OAuth doesn't work" — this instance's doorkeeper setup supports the **Authenticate**-button OAuth flow fine; it just doesn't support the client auto-registering itself with no prior setup. Adding a static `Authorization` header does disable OAuth fallback (as documented), but that only trades one failure for a different one: the header gets accepted and stored correctly, yet OpenProject's MCP endpoint still rejects the resulting personal API token with `401` / `invalid_token` — confirmed by direct JSON-RPC testing against `/mcp` (see [Diagnosing auth directly against the MCP endpoint](#diagnosing-auth-directly-against-the-mcp-endpoint-bypassing-the-claude-code-client) below), which returned a clean `200` using the very same token against the plain REST API. In other words: the token was valid, the header was stored correctly, and the MCP endpoint still said no — because it wanted an OAuth-issued token, not a personal API token, regardless of how well-formed the static header was.

Everything below this point documents that now-abandoned path and the mistakes made while pursuing it. Kept for the record and in case another OpenProject instance genuinely does require it (e.g., an instance without doorkeeper/MCP OAuth support configured).

## Getting a workspace (API) token from OpenProject (dead end — see above)

The token is generated per-user, from the OpenProject web UI — it is never created or derived from anything in this repo:

1. Log into the OpenProject workspace (`http://localhost:8080` for local dev).
2. Click your avatar (top right) → **My account**.
3. Open the **Access tokens** tab.
4. Under **API**, click **Generate** (or **Reset** if one already exists — resetting immediately invalidates the old value).
5. OpenProject shows the new token **once**. Copy it immediately; it cannot be viewed again after leaving the page.
6. Store it only via the `setx` command below. Do not paste it into chat, a commit, a PR description, or any file in this repo — not even temporarily.

Each pod member who wants their own `openproject-local` connection generates their own token under their own OpenProject account. The token is a personal credential, scoped to whatever that account can access in the workspace — it is not a project-wide shared secret.

If a token is ever pasted into a chat session, a commit, or any other place it could be logged or persisted outside your own machine, treat it as compromised immediately: go back to **My account → Access tokens → API** and **Reset** it, then update the `setx` value to the new one.

## The env var: `OPENPROJECT_TOKEN` (dead end — see above)

Set once, permanently, at the Windows user level with `setx`:

```powershell
setx OPENPROJECT_TOKEN "<the real token value>"
```

Mapping from that variable to where it's consumed:

| Where | How it's referenced |
|---|---|
| `.mcp.json` → `mcpServers.openproject.headers.Authorization` | `"Bearer ${OPENPROJECT_TOKEN}"` |
| `~/.claude.json` → `mcpServers.openproject-local.headers.Authorization` | `"Bearer ${OPENPROJECT_TOKEN}"` |
| `.mcp.json` → `mcpServers.openproject.url` | `"${OPENPROJECT_URL:-http://localhost:8080}/mcp"` (optional override, defaults to localhost) |

**`setx` only affects processes started after it runs.** It writes to the registry, not the current process's environment. VSCode / Claude Code must be **fully closed and reopened** (not reloaded) before the new value is visible to the MCP client. A window reload is not enough.

## `.mcp.json` (project-scoped) — static-token version (dead end — see above)

```json
"openproject": {
  "type": "http",
  "url": "${OPENPROJECT_URL:-http://localhost:8080}/mcp",
  "headers": {
    "Authorization": "Bearer ${OPENPROJECT_TOKEN}"
  }
}
```

This file is committed, so it must never contain the literal token — only the `${OPENPROJECT_TOKEN}` placeholder, substituted at connection time from the environment. This matches the pattern already used for `GITHUB_PERSONAL_ACCESS_TOKEN` and `DATABASE_URI` elsewhere in the same file.

## `~/.claude.json` (global, user scope) — static-token version (dead end — see above)

This file is never hand-edited. The entry was created with:

```powershell
claude mcp add openproject-local http://localhost:8080/mcp --transport http --header 'Authorization: Bearer ${OPENPROJECT_TOKEN}' --scope user
```

### Mistake #1 — wrong scope

Omitting `--scope` defaults to `local` (project-specific), which put the entry in the wrong place for something meant to be machine-wide. Fix: always pass `--scope user` for this entry.

### Mistake #2 — PowerShell double quotes swallow the placeholder

The first attempt used double quotes:

```powershell
--header "Authorization: Bearer ${OPENPROJECT_TOKEN}"
```

PowerShell interpolates `${Name}` inside double-quoted strings as a **PowerShell variable** reference — not an environment variable (that would need `$env:OPENPROJECT_TOKEN`). No PowerShell variable named `OPENPROJECT_TOKEN` exists, so `${OPENPROJECT_TOKEN}` silently evaluated to an empty string before `claude mcp add` ever saw it. The CLI then wrote the literal text `"Authorization": "Bearer"` into `~/.claude.json` — no placeholder, no token, just the word "Bearer" with nothing after it. This reproduced the same 401 failure even after a full restart, because restarting doesn't fix a value that was already stored wrong.

**Fix: use single quotes.** PowerShell single-quoted strings are fully literal — no variable interpolation at all — so the literal text `${OPENPROJECT_TOKEN}` survives into the argument the CLI receives, and gets written verbatim into the JSON for the MCP client to substitute later:

```powershell
--header 'Authorization: Bearer ${OPENPROJECT_TOKEN}'
```

### Redoing the entry from scratch

```powershell
claude mcp remove openproject-local --scope user
claude mcp add openproject-local http://localhost:8080/mcp --transport http --header 'Authorization: Bearer ${OPENPROJECT_TOKEN}' --scope user
```

Then fully restart VSCode / Claude Code (not reload) so the `setx` value is live in the new process.

## Verifying the header without pasting the whole file

`~/.claude.json` also holds a `projects` object, which in this environment has two keys for the same path differing only in drive-letter case (`c:/Users/DELL/AI-Pod-Native/POD-Base` vs `C:/Users/DELL/AI-Pod-Native/POD-Base`). PowerShell's `ConvertFrom-Json` treats object keys case-insensitively and throws `DuplicateKeysInJsonString` on this file as a result. `ConvertFrom-Json -AsHashtable` avoids this, since a hashtable keeps keys case-sensitive instead of coalescing them:

```powershell
(Get-Content "$env:USERPROFILE\.claude.json" -Raw | ConvertFrom-Json -AsHashtable).mcpServers.'openproject-local'.headers.Authorization
```

Expected output once fixed: `Bearer ${OPENPROJECT_TOKEN}` — the literal placeholder, not an empty value and not a real token (the real token is never supposed to appear in this file at rest; substitution happens only at connection time).

## Checklist to confirm both entries are live (current, OAuth-based)

1. `.mcp.json` → `openproject` entry has only a `url`, no `headers`/`Authorization` (confirmed — see above).
2. `~/.claude.json` → `openproject-local` entry has only a `url`, no `headers`/`Authorization` (`claude mcp add` run with no `--header`).
3. In the MCP servers panel, each entry has been opened and **Authenticate** clicked at least once, and the browser OAuth consent was approved.
4. Both MCP servers show as connected (`claude mcp list`, or check for `mcp__openproject__*` / `mcp__openproject-local__*` tools being available instead of a connection-failure notice).

No `OPENPROJECT_TOKEN` env var, `setx`, or VS Code restart is needed for this path — those were only ever needed for the abandoned static-token approach below.

## Historical troubleshooting (static-token dead end — kept for the record, not current guidance)

The sections below document failures hit while pursuing the static-Bearer-token approach, before it was abandoned in favor of OAuth (see [Why the static-token approach never worked](#why-the-static-token-approach-never-worked)). They're kept because the PowerShell mistakes in them (quoting, encoding, BOMs) are generic enough to recur in unrelated contexts — not because the static-token approach itself should be retried on this instance.

### Troubleshooting: MCP still shows 401 even though curl against OpenProject returns 200

This is a different failure from Mistake #2 above, and it's easy to mistake for a stale-token problem when it isn't. Symptom:

- `curl.exe -s -o NUL -w "%{http_code}`n" -H "Authorization: Bearer $env:OPENPROJECT_TOKEN" http://localhost:8080/api/v3/users/me` returns `200` — so the token itself is valid and the live environment variable is correct.
- The `openproject-local` (or `openproject`) MCP entry still shows `AUTH_HEADER_REJECTED` / `invalid_token` (401) in Claude Code.

**Root cause:** the stored header in `~/.claude.json` (or `.mcp.json`) does not actually contain the placeholder `${OPENPROJECT_TOKEN}`. Instead it contains something shaped like:

```json
"Authorization": "Bearer ${<the real token value, pasted directly inside the braces>}"
```

This happens when the real token value gets typed *inside* the `${}` braces instead of the variable name `OPENPROJECT_TOKEN` — for example by pasting the token into a `--header` argument instead of the literal word `OPENPROJECT_TOKEN`. The text inside `${}` is not a recognized environment variable, so the MCP client cannot substitute it into anything OpenProject will accept, and the request is rejected at the HTTP layer before the token's actual validity is ever checked. A valid curl test against OpenProject's own API proves nothing about this, because curl in that command uses `$env:OPENPROJECT_TOKEN` directly — not whatever broken string is sitting in the JSON config.

**How to confirm this is what's wrong**, without pasting any secret into chat:

```powershell
(Get-Content "$env:USERPROFILE\.claude.json" -Raw | ConvertFrom-Json -AsHashtable).mcpServers.'openproject-local'.headers.Authorization
```

If the output is anything other than exactly `Bearer ${OPENPROJECT_TOKEN}` — in particular, if it contains any long token-shaped string instead of the bare variable name — this is the bug.

**Fix:**

```powershell
claude mcp remove openproject-local --scope user
claude mcp add openproject-local http://localhost:8080/mcp --transport http --header 'Authorization: Bearer ${OPENPROJECT_TOKEN}' --scope user
```

Single quotes around the `--header` value, and the literal text `OPENPROJECT_TOKEN` — never a real token — inside the `${}`. Re-run the `-AsHashtable` check above to confirm the fix landed, then reconnect the server (Reconnect button in the MCP servers panel, or a window reload — no process restart needed this time, since the environment variable itself was never the problem in this case).

If a real token was ever typed into the `--header` argument this way, treat it as exposed (it was written to `~/.claude.json` and likely appeared in terminal scrollback/history) and reset it in OpenProject (My account → Access tokens → API → Reset) even if `~/.claude.json` only shows `[REDACTED]` in command output.

### Diagnosing auth directly against the MCP endpoint (bypassing the Claude Code client)

If the header is confirmed correct (previous section) and a REST API curl with the same token returns `200`, but the MCP panel still shows `AUTH_HEADER_REJECTED` / `invalid_token`, the next step is to call the MCP endpoint itself with a raw JSON-RPC request — this isolates whether OpenProject's MCP server rejects the token for a reason the REST API never checks, or whether the Claude Code client is in a stale state. This is in fact exactly how the static-token approach was conclusively ruled out: this test returned a clean `200` with a valid `initialize` result, proving the token and endpoint were both fine, and that the real problem was the MCP endpoint requiring OAuth rather than a personal API token — see [Why the static-token approach never worked](#why-the-static-token-approach-never-worked).

The MCP endpoint only accepts `POST` with a JSON-RPC body (a bare `GET /mcp` returns `405 Not Allowed`). Send an `initialize` request:

**Write the payload to a file first** — do not pass JSON inline through `curl.exe -d '...'` in PowerShell. PowerShell's quoting/escaping of embedded double quotes inside single-quoted, backtick-continued commands is unreliable, and `Set-Content -Encoding utf8` makes it worse (see below), so this step avoids both problems:

```powershell
[System.IO.File]::WriteAllText("$env:TEMP\mcp_init_test.json", '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"diagnostic-curl","version":"1.0"}}}')
```

Use `[System.IO.File]::WriteAllText`, not `Set-Content -Encoding utf8` / `-Encoding utf8` generally. PowerShell's `utf8` encoding prepends a UTF-8 byte-order-mark (`EF BB BF`) — three invisible bytes before the `{`. That BOM is invisible in the terminal and in most editors, but OpenProject's Grape-based API framework parses the raw bytes strictly and rejects it with a `500` and `"message body does not match declared format"` / `grape.errors.messages.invalid_message_body.summary` — a body-format error, **not** an auth error, and easy to mistake for one mid-diagnosis. `WriteAllText` with no explicit encoding writes plain UTF-8 with no BOM. To confirm either way: `Format-Hex "$env:TEMP\mcp_init_test.json"` — the first three bytes must be `7B 22 6A ...` (`{"j`), not `EF BB BF 7B ...`.

**Then POST it with `--data-binary @<path>`**, which sends the file's bytes exactly as written, with no further shell interpretation:

```powershell
curl.exe -s -D - -o - -X POST http://localhost:8080/mcp `
  -H "Authorization: Bearer $env:OPENPROJECT_TOKEN" `
  -H "Content-Type: application/json" `
  -H "Accept: application/json, text/event-stream" `
  --data-binary "@$env:TEMP\mcp_init_test.json"
```

**Reading the result:**

| Result | Meaning |
|---|---|
| `500` + `message body does not match declared format` | Body-format problem (almost always the BOM above), not auth — fix the file encoding and retry before concluding anything about the token. |
| `401` / `invalid_token` in the JSON-RPC response | The MCP endpoint itself rejects this token for a reason the REST API doesn't check (different validation path, required scope, or an OpenProject admin-level MCP setting) — the token and the config header are not the problem; escalate to checking OpenProject's Administration settings for an MCP-specific section. |
| `200` with a `result` object containing `protocolVersion`, `capabilities`, `serverInfo` | Auth and the endpoint are both fine. The token, the header, and OpenProject are not the problem — a Claude Code MCP entry still showing `Failed` after this is a stale client-side connection state, not a credentials issue. Click **Reconnect** on the entry (not just view the panel) and report the fresh result; if it persists, fully restart VS Code again. |

## Security note

The token value must never be pasted into chat, committed to a file, or echoed in a command's visible output. If a token value was ever pasted into a chat session (including this one, earlier), treat it as compromised and rotate it in OpenProject before relying on it further.
