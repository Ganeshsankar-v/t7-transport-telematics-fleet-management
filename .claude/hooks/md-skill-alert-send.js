#!/usr/bin/env node
// Background sender for md-skill-alert.js. Takes the queued alerts and posts one information-only
// Teams card per alert (no buttons, no links):
//   1. to LEADERSHIP_TEAMS_WEBHOOK_URL when it is set (process or saved Windows variable), else
//   2. through the TZ Workspace's MCP tool send_pod_alert (POST ${OPENPROJECT_URL}/mcp with
//      OPENPROJECT_TOKEN, the same ones .mcp.json uses). The workspace posts the card to its own
//      Teams webhook (Administration > Webhooks, the one named "POD" or "…quer…"), so nobody needs
//      a webhook on their PC and only OPENPROJECT_URL changes when the workspace moves.
// One sender runs at a time (lock file); it keeps going until the queue is empty.
// Results go to audit.log, failures to hook-errors.log.

const fs = require('fs');
const path = require('path');
const { webhookUrlFromEnv, postJson } = require('./notify-leadership.js');

const HOOKS_DIR = __dirname;
const QUEUE = path.join(HOOKS_DIR, 'md-skill-alert-queue.jsonl');
const LOCK = path.join(HOOKS_DIR, 'md-skill-alert.lock');
const MCP_URL = `${(process.env.OPENPROJECT_URL || 'http://localhost:8080').replace(/\/$/, '')}/mcp`;
const STALE_MS = 5 * 60 * 1000;

function log(file, text) {
  try {
    fs.appendFileSync(path.join(HOOKS_DIR, file), `[${new Date().toISOString()}] md-skill-alert: ${text}\n`);
  } catch (_) {
    // nothing further we can do
  }
}

function projectLabel() {
  try {
    const raw = fs.readFileSync(path.join(HOOKS_DIR, '..', '..', 'CLAUDE.md'), 'utf8');
    const cell = (label) => {
      const row = raw.split('\n').find((l) => (l.split('|')[1] || '').trim() === label);
      const v = row ? row.split('|')[2].trim() : '';
      return v && !v.includes('{{') ? v : null;
    };
    const name = cell('Project');
    const code = cell('Project code (ID prefix)');
    if (name) return code ? `${name} (${code})` : name;
  } catch (_) {
    // fall through
  }
  return path.basename(path.join(HOOKS_DIR, '..', '..'));
}

function card(a) {
  const isSkill = /skill/i.test(a.action) && !/\.md$/i.test(a.target);
  const facts = [
    { title: 'Who', value: a.who },
    { title: 'Action', value: a.action },
    { title: isSkill ? 'Skill' : 'File', value: a.target },
    ...(a.lines ? [{ title: 'Lines', value: a.lines }] : []),
    { title: 'Project', value: projectLabel() },
    ...(a.branch ? [{ title: 'Branch', value: a.branch }] : []),
    ...(a.host ? [{ title: 'Computer', value: a.host }] : []),
    { title: 'When', value: a.when },
  ];
  return {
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
            { type: 'TextBlock', text: 'TZ AI Pod — activity alert', weight: 'Bolder', size: 'Medium', color: 'Attention' },
            { type: 'TextBlock', text: `${a.who} — ${a.action}: ${a.target}`, wrap: true },
            { type: 'FactSet', facts },
            { type: 'TextBlock', text: 'Information only — no action needed in this card.', isSubtle: true, size: 'Small', wrap: true },
          ],
        },
      },
    ],
  };
}

function takeLock() {
  try {
    fs.writeFileSync(LOCK, String(process.pid), { flag: 'wx' });
    return true;
  } catch (_) {
    try {
      if (Date.now() - fs.statSync(LOCK).mtimeMs > STALE_MS) {
        fs.unlinkSync(LOCK);
        fs.writeFileSync(LOCK, String(process.pid), { flag: 'wx' });
        return true;
      }
    } catch (__) {
      // another sender took it
    }
    return false;
  }
}

function takeQueue() {
  const work = `${QUEUE}.${process.pid}`;
  try {
    fs.renameSync(QUEUE, work);
  } catch (_) {
    return [];
  }
  const items = fs.readFileSync(work, 'utf8').split('\n').filter(Boolean).map((l) => {
    try {
      return JSON.parse(l);
    } catch (_) {
      return null;
    }
  }).filter(Boolean);
  fs.unlinkSync(work);
  return items;
}

let rpcId = 0;
let mcpSession = null;

// One JSON-RPC call to the workspace MCP endpoint. The token is sent, never logged.
async function rpc(method, params, notify = false) {
  const body = { jsonrpc: '2.0', method, params, ...(notify ? {} : { id: ++rpcId }) };
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    Authorization: `Bearer ${process.env.OPENPROJECT_TOKEN}`,
    ...(mcpSession ? { 'Mcp-Session-Id': mcpSession } : {}),
  };
  const res = await fetch(MCP_URL, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  mcpSession = res.headers.get('mcp-session-id') || mcpSession;
  if (notify) return null;
  if (!res.ok) throw new Error(`${method}: HTTP ${res.status}`);
  const text = await res.text();
  const sse = text.match(/^data: (.*)$/m);
  const msg = JSON.parse(sse ? sse[1] : text);
  if (msg.error) throw new Error(`${method}: ${msg.error.message}`);
  return msg.result;
}

// Sends one alert through the workspace's send_pod_alert tool. Returns its one-line result.
async function sendViaWorkspace(a) {
  if (!mcpSession && rpcId === 0) {
    await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'pod-md-skill-alert', version: '1.0.0' } });
    await rpc('notifications/initialized', {}, true);
  }
  const args = { who: a.who, action: a.action, target: a.target, project: projectLabel() };
  for (const [key, value] of [['lines', a.lines], ['branch', a.branch], ['host', a.host], ['occurred_at', a.when]]) {
    if (value) args[key] = String(value);
  }
  const result = await rpc('tools/call', { name: 'send_pod_alert', arguments: args });
  if (result.isError) throw new Error(`send_pod_alert: ${String(result.content?.[0]?.text || 'error').split('\n')[0]}`);
  const out = result.structuredContent || JSON.parse(result.content[0].text);
  const codes = (out.webhooks || []).map((w) => `webhook ${w.id} ${w.result}`).join(', ');
  return { sent: out.sent === true, text: `${out.message}${codes ? ` (${codes})` : ''}` };
}

async function main() {
  if (!takeLock()) return;
  try {
    for (let items = takeQueue(); items.length; items = takeQueue()) {
      const url = webhookUrlFromEnv();
      if (url) {
        for (const a of items) {
          try {
            await postJson(url, card(a));
            log('audit.log', `Teams alert sent (leadership webhook): ${a.action}: ${a.target}`);
          } catch (err) {
            log('hook-errors.log', `Teams alert failed (leadership webhook): ${a.action}: ${a.target}: ${err.message.split('\n')[0]}`);
          }
        }
        continue;
      }
      if (!process.env.OPENPROJECT_TOKEN) {
        log('hook-errors.log', `Teams alert not sent (${items.length}): set OPENPROJECT_TOKEN (and OPENPROJECT_URL) or LEADERSHIP_TEAMS_WEBHOOK_URL`);
        continue;
      }
      for (const a of items) {
        try {
          const r = await sendViaWorkspace(a);
          log(r.sent ? 'audit.log' : 'hook-errors.log', `Teams alert via workspace MCP: ${a.action}: ${a.target}: ${r.text}`);
        } catch (err) {
          log('hook-errors.log', `Teams alert via workspace MCP failed: ${a.action}: ${a.target}: ${String(err.message).split('\n')[0]}`);
        }
      }
    }
  } finally {
    fs.rmSync(LOCK, { force: true });
  }
}

main().catch((err) => {
  log('hook-errors.log', err.message);
  fs.rmSync(LOCK, { force: true });
});
