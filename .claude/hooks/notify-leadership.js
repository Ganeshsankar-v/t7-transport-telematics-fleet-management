// Shared helper: resolve "who is running this session" from TEAM.md, and
// send a Teams notification via an incoming webhook. Never throws from the
// caller's point of view — all failures are caught and logged by the caller
// using its own logError, this module only returns booleans/strings.

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const { execSync } = require('child_process');

const TEAM_MD = path.join(__dirname, '..', '..', 'docs', 'governance', 'TEAM.md');

// The webhook URL from this process, or on Windows from the saved User/Machine
// variable, so a session started before the variable was saved still notifies.
function webhookUrlFromEnv() {
  const name = 'LEADERSHIP_TEAMS_WEBHOOK_URL';
  if (process.env[name]) return process.env[name];
  if (process.platform !== 'win32') return '';
  for (const key of ['HKCU\\Environment', 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment']) {
    try {
      const out = execSync(`reg query "${key}" /v ${name}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      const m = out.match(new RegExp(`${name}\\s+REG_(?:EXPAND_)?SZ\\s+(\\S+)`));
      if (m) return m[1].trim();
    } catch (_) {
      // not saved under this key
    }
  }
  return '';
}

function gitIdentity() {
  const identity = { email: null, name: null };
  try {
    identity.email = execSync('git config user.email', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
  } catch (_) {
    // leave null
  }
  try {
    identity.name = execSync('git config user.name', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
  } catch (_) {
    // leave null
  }
  return identity;
}

// TEAM.md rows look like: | Developer — web | DEV-WEB | Agilan, ganesh, ashraf | | No | |
// There is no email column today (by design, per the team's decision), so matching
// is done on name fragments against git email's local-part and git user.name.
function namesListedInTeamMd() {
  try {
    const raw = fs.readFileSync(TEAM_MD, 'utf8');
    const names = new Set();
    for (const line of raw.split('\n')) {
      if (!line.trim().startsWith('|')) continue;
      const cells = line.split('|').map((c) => c.trim());
      // cells[0] is '' before the first pipe; Name is the 4th cell (index 3) per the header.
      const nameCell = cells[3];
      if (!nameCell) continue;
      for (const part of nameCell.split(',')) {
        const n = part.trim();
        if (n && n !== '{{name}}') names.add(n);
      }
    }
    return Array.from(names);
  } catch (_) {
    return [];
  }
}

// Best-effort resolution: look for a TEAM.md name that appears in the git email's
// local-part or in git user.name (case-insensitive substring match either direction).
function resolveDisplayName() {
  const { email, name } = gitIdentity();
  const localPart = email ? email.split('@')[0].toLowerCase() : '';
  const gitName = (name || '').toLowerCase();
  const candidates = namesListedInTeamMd();

  for (const candidate of candidates) {
    const c = candidate.toLowerCase();
    if ((localPart && (localPart.includes(c) || c.includes(localPart))) ||
        (gitName && (gitName.includes(c) || c.includes(gitName)))) {
      return candidate;
    }
  }

  // No match in TEAM.md — fall back to whatever git identity we have.
  return name || email || 'unknown';
}

function postJson(url, payload) {
  return new Promise((resolve, reject) => {
    try {
      const parsed = new URL(url);
      const body = JSON.stringify(payload);
      const client = parsed.protocol === 'https:' ? https : http;

      const req = client.request(
        {
          hostname: parsed.hostname,
          port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
          path: parsed.pathname + parsed.search,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(body),
          },
          timeout: 5000,
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => (data += chunk));
          res.on('end', () => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
              resolve(data);
            } else {
              reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 500)}`));
            }
          });
        }
      );

      req.on('timeout', () => req.destroy(new Error('request timed out')));
      req.on('error', reject);
      req.write(body);
      req.end();
    } catch (err) {
      reject(err);
    }
  });
}

// action: short label, e.g. "Used unapproved skill", "Edited tracked file", "Deleted file"
// detail: e.g. skill name or file path
async function notifyLeadership(action, detail) {
  const webhookUrl = webhookUrlFromEnv();
  if (!webhookUrl) {
    throw new Error('LEADERSHIP_TEAMS_WEBHOOK_URL is not set — skipping Teams notification');
  }

  const who = resolveDisplayName();
  const when = new Date().toISOString();

  // Teams Workflows webhooks ("Post to a channel when a webhook request is
  // received") take a message activity carrying an Adaptive Card attachment —
  // the same shape apps/api's WebhookTeamsGateway sends. Legacy MessageCard
  // payloads are not rendered by Workflows.
  const payload = {
    type: 'message',
    attachments: [
      {
        contentType: 'application/vnd.microsoft.card.adaptive',
        contentUrl: null,
        content: {
          $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
          type: 'AdaptiveCard',
          version: '1.4',
          body: [
            { type: 'TextBlock', text: 'TZ AI Pod — guardrail alert', weight: 'Bolder', size: 'Medium', color: 'Attention' },
            { type: 'TextBlock', text: action, wrap: true },
            {
              type: 'FactSet',
              facts: [
                { title: 'Who', value: who },
                { title: 'Action', value: action },
                { title: 'Detail', value: detail || 'n/a' },
                { title: 'When', value: when },
              ],
            },
          ],
        },
      },
    ],
  };

  await postJson(webhookUrl, payload);
}

// Workspace (OpenProject) base URL for card buttons. Defaults to the local
// workspace; set POD_WORKSPACE_URL to the shared host so the button works for
// everyone in the channel.
function workspaceUrl() {
  return (process.env.POD_WORKSPACE_URL || 'http://localhost:8080').replace(/\/+$/, '');
}

// "Project" and "Project code" from the CLAUDE.md project table, for the card's
// Project fact (same as the approval card's "SmartShop (POD-TEST-001)").
function projectLabel() {
  try {
    const raw = fs.readFileSync(path.join(__dirname, '..', '..', 'CLAUDE.md'), 'utf8');
    const cell = (label) => {
      const row = raw.split('\n').find((l) => l.split('|')[1] && l.split('|')[1].trim() === label);
      const value = row ? row.split('|')[2].trim() : '';
      return value && !value.includes('{{') ? value : null;
    };
    const name = cell('Project');
    const code = cell('Project code (ID prefix)');
    if (name) return code ? `${name} (${code})` : name;
  } catch (_) {
    // fall through
  }
  return 'n/a';
}

// Open / Decided / Closed counts of the queries in the TZ Workspace, for the
// stats row (the approval card's Pending / Approved / Rejected). Read through the
// workspace MCP server's list_queries tool, so the card matches the workspace list
// rather than every historical row in QUERIES.md. `currentRef` is the query this
// card is about: if it is not mirrored into the workspace yet it is counted as open.
// Returns null when the workspace cannot be reached, and the card then leaves the
// stats row out instead of showing wrong numbers.
async function queryStats(currentRef) {
  const token = process.env.OPENPROJECT_TOKEN;
  if (!token) return null;
  const url = `${(process.env.OPENPROJECT_URL || 'http://localhost:8080').replace(/\/+$/, '')}/mcp`;
  let sessionId = null;
  let id = 0;
  const call = async (method, params, notify = false) => {
    const body = { jsonrpc: '2.0', method, params };
    if (!notify) body.id = ++id;
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      Authorization: `Bearer ${token}`,
    };
    if (sessionId) headers['Mcp-Session-Id'] = sessionId;
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) });
    sessionId = res.headers.get('mcp-session-id') || sessionId;
    if (notify) return null;
    if (!res.ok) throw new Error(`${method}: HTTP ${res.status}`);
    const text = await res.text();
    const sse = text.match(/^data: (.*)$/m);
    const msg = JSON.parse(sse ? sse[1] : text);
    if (msg.error) throw new Error(`${method}: ${msg.error.message}`);
    return msg.result;
  };
  try {
    await call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'pod-query-card', version: '1.0.0' } });
    await call('notifications/initialized', {}, true);
    const result = await call('tools/call', { name: 'list_queries', arguments: {} });
    if (result.isError) return null;
    const items = result.structuredContent?.items ?? JSON.parse(result.content[0].text).items;
    const stats = { open: 0, decided: 0, closed: 0 };
    for (const q of items) {
      if (q.status === 'open') stats.open += 1;
      else if (q.status === 'closed') stats.closed += 1;
      else stats.decided += 1; // approved, partially approved, rejected, answered
    }
    const current = currentRef ? items.find((q) => String(q.source_ref || '').trim() === currentRef) : null;
    if (currentRef && !current) stats.open += 1;
    Object.defineProperty(stats, 'current', { value: current || null, enumerable: false });
    return stats;
  } catch (_) {
    return null;
  }
}

// Query alert — the same layout as the API's notify-only approval card
// (documentReviewLinkCard in apps/api/src/modules/teams/cards): header with
// status badge, stats row, emphasis block, FactSet, workflow line, footer and
// OpenUrl buttons. A webhook card cannot take actions, so the buttons open the
// workspace, where the user signs in and answers / approves the query.
// The question's numbered points ("1. ... 2. ..." on separate lines or <br>s,
// or inline in sequence), so the card lists them instead of one run-on line.
// Mirrors TzQuery.extract_points in the workspace. Fewer than 2 -> [].
function queryPoints(text) {
  const s = String(text || '').replace(/<br\s*\/?>/gi, '\n').replace(/\r\n/g, '\n').trim();
  const marker = /^\s*(?:\(?\d{1,2}[.)]|[-*\u2022])\s+/;
  const lines = s.split('\n');
  if (lines.filter((l) => marker.test(l)).length >= 2) {
    const items = [];
    for (const l of lines) {
      if (marker.test(l)) items.push(l.replace(marker, '').trim());
      else if (items.length && l.trim()) items[items.length - 1] += ` ${l.trim()}`;
    }
    return items.filter(Boolean);
  }
  const re = /(?:^|\s)\(?(\d{1,2})[.)]\s+/g;
  const starts = [];
  let expected = 1;
  let m;
  while ((m = re.exec(s)) !== null) {
    if (Number(m[1]) === expected) { starts.push([m.index, re.lastIndex]); expected += 1; }
  }
  if (starts.length < 2) return [];
  return starts
    .map((st, i) => s.slice(st[1], i + 1 < starts.length ? starts[i + 1][0] : s.length).trim())
    .filter(Boolean);
}

// row: { id, from, to, type, ref, question, blocking }
// Named holders of a role code from TEAM.md ("DEV" matches DEV-WEB / DEV-API / DEV-MOB).
// Emails are cut to their local part so the card carries no addresses.
function roleHolders(code) {
  const want = String(code || '').toUpperCase();
  if (!want) return '';
  const names = new Set();
  try {
    for (const line of fs.readFileSync(TEAM_MD, 'utf8').split('\n')) {
      const cells = line.split('|').map((c) => c.trim());
      const rowCode = String(cells[2] || '').toUpperCase();
      if (!(rowCode === want || rowCode.startsWith(`${want}-`))) continue;
      for (const part of String(cells[3] || '').split(',')) {
        const n = part.trim().replace(/@.*$/, '');
        if (n && !/^\{\{/.test(n)) names.add(n);
      }
    }
  } catch (_) {
    // no TEAM.md: show the role code only
  }
  return Array.from(names).join(', ');
}

// "Web Sign-off: NOT YET PASSED" from PROJECT_STATE.md, or ''.
function currentStage() {
  try {
    const raw = fs.readFileSync(path.join(__dirname, '..', '..', 'docs', 'governance', 'PROJECT_STATE.md'), 'utf8');
    const m = raw.match(/^\|\s*Current\s+(?:stage|gate)\s*\|\s*([^|]+)\|/im);
    return m ? m[1].replace(/\*\*/g, '').trim() : '';
  } catch (_) {
    return '';
  }
}

// Rule 04: unresolved after one working day -> escalate. Raised date + 1 weekday.
function decideBy(dateText) {
  const d = new Date(`${String(dateText || '').trim()}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  do d.setUTCDate(d.getUTCDate() + 1); while ([0, 6].includes(d.getUTCDay()));
  return d.toISOString().slice(0, 10);
}

// The Status cell of a repo doc's header block, read from the local checkout.
function docStatus(docPath) {
  if (!docPath || docPath.includes('..')) return '';
  try {
    const raw = fs.readFileSync(path.join(__dirname, '..', '..', docPath), 'utf8').slice(0, 4000);
    // Templates use "| Version / Status | v0.1 · Draft |"; other docs a plain Status row.
    const m = raw.match(/^\|\s*\**Version\s*\/\s*Status\**\s*\|[^|\n]*?·\s*([^|\n]+)\|/im)
      || raw.match(/^\|\s*\**Status\**\s*\|\s*([^|\n]+)\|/im) || raw.match(/^\**Status\**\s*:\s*(.+)$/im);
    return m ? m[1].replace(/\*\*/g, '').trim() : '';
  } catch (_) {
    return '';
  }
}

// The workspace posts the Teams card itself when a query is raised there (or
// mirrored with raise_query), using its own server-side webhook, so nobody sets
// anything up on their PC. This local card is an optional extra: it sends only
// when LEADERSHIP_TEAMS_WEBHOOK_URL is set, and it is what reaches the
// approvals channel. Returns 'sent' or a 'skipped: …' reason.
async function notifyQuery(row) {
  const webhookUrl = webhookUrlFromEnv();
  if (!webhookUrl) return 'skipped: the workspace sends the Teams card';

  const who = resolveDisplayName();
  const when = new Date().toISOString();
  const blocking = /^yes/i.test(String(row.blocking || '').trim());
  const stats = await queryStats(String(row.id || '').trim());
  const base = workspaceUrl();
  const plain = (t) => String(t || '').replace(/\*\*/g, '').replace(/`/g, '');
  const question = plain(row.question);
  // QUERIES.md cells carry "From BADM" / "To DEV"; the card's labels already say that.
  const roleName = (x) => String(x || '?').replace(/^(from|to)\s+/i, '').trim() || '?';
  const points = queryPoints(question);
  const MAX_POINTS = 5;
  const pointBlocks = points.slice(0, MAX_POINTS).map((p, i) => ({
    type: 'TextBlock',
    text: `${i + 1}. ${p.length > 160 ? `${p.slice(0, 157)}…` : p}`,
    wrap: true,
    spacing: 'Small',
  }));
  if (points.length > MAX_POINTS) {
    pointBlocks.push({ type: 'TextBlock', text: `+${points.length - MAX_POINTS} more point(s) in the workspace`, isSubtle: true, size: 'Small', spacing: 'Small' });
  }
  const toCode = roleName(row.to);
  const holders = roleHolders(toCode);
  const owner = holders ? `${holders} (${toCode})` : toCode;
  const stage = currentStage();
  const due = decideBy(row.date);
  const wq = stats && stats.current;
  const docPath = (wq && wq.doc_path) || (String(row.ref || '').match(/docs\/[\w./-]+\.md/) || [])[0] || '';
  const docLine = docPath
    ? [docPath.split('/').pop(), wq && wq.doc_version, docStatus(docPath)].filter(Boolean).join(' · ')
    : '';
  const pointCount = (wq && Array.isArray(wq.points) && wq.points.length) || points.length;
  const headline = points.length
    ? `${points.length} points to decide`
    : (question.length > 140 ? `${question.slice(0, 137)}…` : question);

  const statCol = (label, value, color) => ({
    type: 'Column',
    width: 'stretch',
    items: [
      { type: 'TextBlock', text: label, size: 'Small', isSubtle: true },
      { type: 'TextBlock', text: String(value), size: 'ExtraLarge', weight: 'Bolder', color, spacing: 'None' },
    ],
  });

  const payload = {
    type: 'message',
    attachments: [
      {
        contentType: 'application/vnd.microsoft.card.adaptive',
        contentUrl: null,
        content: {
          $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
          type: 'AdaptiveCard',
          version: '1.5',
          body: [
            {
              type: 'ColumnSet',
              columns: [
                {
                  type: 'Column',
                  width: 'stretch',
                  items: [
                    { type: 'TextBlock', text: 'POD Query Center', weight: 'Bolder', size: 'Large', wrap: true },
                    { type: 'TextBlock', text: 'Query raised for your answer', isSubtle: true, spacing: 'None', wrap: true },
                  ],
                },
                {
                  type: 'Column',
                  width: 'auto',
                  items: [{ type: 'TextBlock', text: 'Pending decision', weight: 'Bolder', color: 'Warning', wrap: false }],
                },
              ],
            },
            ...(stats ? [{
              type: 'ColumnSet',
              spacing: 'Medium',
              separator: true,
              columns: [
                statCol('Open', stats.open, 'Warning'),
                statCol('Decided', stats.decided, 'Good'),
                statCol('Closed', stats.closed, 'Attention'),
              ],
            }] : []),
            {
              type: 'Container',
              style: 'emphasis',
              spacing: 'Medium',
              separator: true,
              items: [
                { type: 'TextBlock', text: headline, weight: 'Bolder', wrap: true },
                ...pointBlocks,
                { type: 'TextBlock', text: `${row.id} · ${row.type || 'Query'}`, isSubtle: true, spacing: 'Small' },
                { type: 'TextBlock', text: `Raised ${String(row.date || '').trim() || 'today'} by ${roleName(row.from)} (${who})`, isSubtle: true, size: 'Small', spacing: 'None' },
              ],
            },
            {
              type: 'FactSet',
              spacing: 'Medium',
              facts: [
                { title: 'Project', value: projectLabel() },
                { title: 'Owner', value: owner },
                ...(due ? [{ title: 'Decide by', value: `${due} (escalates to BA after that)` }] : []),
                ...(pointCount ? [{ title: 'Points to decide', value: String(pointCount) }] : []),
                ...(docLine ? [{ title: 'Document', value: docLine }] : []),
                { title: 'Reference', value: plain(row.ref) || 'n/a' },
                ...(stage ? [{ title: 'Current stage', value: stage }] : []),
              ],
            },
            blocking
              ? { type: 'TextBlock', text: 'Workflow: Blocked — awaiting this answer', color: 'Attention', weight: 'Bolder', size: 'Small' }
              : { type: 'TextBlock', text: 'Workflow: Not blocked — answer when you can', color: 'Good', weight: 'Bolder', size: 'Small' },
            {
              type: 'TextBlock',
              text: `Add your answer when deciding in the workspace · ${when}`,
              size: 'Small',
              isSubtle: true,
              spacing: 'Medium',
              wrap: true,
            },
          ],
          actions: [
            // Opens this query's modal: the workspace resolves ?ref= to the synced query.
            { type: 'Action.OpenUrl', title: '✅ Answer / decide in workspace', url: `${base}/tz_queries?ref=${encodeURIComponent(row.id)}` },
            // The attached doc as its own page; needs the query mirrored into the workspace.
            ...(wq && wq.doc_path ? [{ type: 'Action.OpenUrl', title: '📄 View doc', url: `${base}/tz_queries/${wq.id}/doc` }] : []),
          ],
        },
      },
    ],
  };

  await postJson(webhookUrl, payload);
  return 'sent';
}

module.exports = { resolveDisplayName, notifyLeadership, notifyQuery, webhookUrlFromEnv, postJson };
