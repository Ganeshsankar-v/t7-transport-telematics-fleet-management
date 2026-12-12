#!/usr/bin/env node
// Pulls query decisions from the TZ Workspace (OpenProject) into docs/governance/QUERIES.md
// through the workspace MCP server's `list_queries` tool.
//
// A QUERIES.md row is matched to a workspace query by its Q-### id (the query's source_ref,
// set when the row was mirrored with `raise_query`). For each match the Status cell takes the
// workspace status. The Answer cell is filled only while it is empty, so a local answer is
// never overwritten.
//
// Rows whose workspace query is still open stay plain "Open". With --listening (used by
// watch-queries.mjs and the session hook), a query just decided in the workspace first gets
// the Status "Open · 🟢 MCP listening (Rejected in workspace, updating…)", and the final
// status and answer are written on the next pass. Without it the final status is written at once.
//
// Usage:  node scripts/openproject-sync/sync-queries.mjs [--dry-run] [--listening]
// Env:    OPENPROJECT_TOKEN (required), OPENPROJECT_URL (default http://localhost:8080)

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const QUERIES = resolve(dirname(fileURLToPath(import.meta.url)), '../../docs/governance/QUERIES.md');
const MCP_URL = (process.env.OPENPROJECT_URL || 'http://localhost:8080').replace(/\/$/, '') + '/mcp';
const dryRun = process.argv.includes('--dry-run');
const listening = process.argv.includes('--listening');

const STATUS_COL = 8;
const ANSWER_COL = 9;
const VERB = {
  answered: 'Answered', approved: 'Approved', partially_approved: 'Partially approved', rejected: 'Rejected', closed: 'Closed',
};
const LISTENING = 'Open · 🟢 MCP listening';

let sessionId = null;
let nextId = 0;

async function rpc(method, params, { notify = false } = {}) {
  const body = { jsonrpc: '2.0', method, params };
  if (!notify) body.id = ++nextId;
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    Authorization: `Bearer ${process.env.OPENPROJECT_TOKEN}`,
  };
  if (sessionId) headers['Mcp-Session-Id'] = sessionId;

  const res = await fetch(MCP_URL, { method: 'POST', headers, body: JSON.stringify(body) });
  sessionId = res.headers.get('mcp-session-id') || sessionId;
  if (notify) return null;
  if (!res.ok) throw new Error(`${method}: HTTP ${res.status}`);

  const text = await res.text();
  const sse = text.match(/^data: (.*)$/m);
  const msg = JSON.parse(sse ? sse[1] : text);
  if (msg.error) throw new Error(`${method}: ${msg.error.message}`);
  return msg.result;
}

async function listQueries() {
  await rpc('initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'pod-queries-sync', version: '1.0.0' },
  });
  await rpc('notifications/initialized', {}, { notify: true });

  const result = await rpc('tools/call', { name: 'list_queries', arguments: {} });
  if (result.isError) throw new Error(`list_queries: ${result.content?.[0]?.text}`);
  return result.structuredContent?.items ?? JSON.parse(result.content[0].text).items;
}

function resolution(q) {
  const who = (q.decided_by || q.answered_by || '').trim() || 'unknown';
  const date = (q.decided_at || q.updated_at || '').slice(0, 10);
  const where = `${VERB[q.status]} by ${who} in TZ Workspace (query ${q.id}), ${date}`;
  // A query with points records each point's result: "1 ✅ 2 ✅ 3 ❌ (reason)".
  const text = (q.points_summary || q.answer || '').replace(/\r?\n/g, ' ').replace(/\|/g, '\\|').trim();
  return text ? `${text} (${where})` : `${where}.`;
}

async function main() {
  if (!process.env.OPENPROJECT_TOKEN) {
    console.error('OPENPROJECT_TOKEN is not set.');
    process.exit(1);
  }

  const bySourceRef = new Map();
  for (const q of await listQueries()) {
    if (q.source_ref && (VERB[q.status] || q.status === 'open')) bySourceRef.set(q.source_ref.trim(), q);
  }

  const lines = readFileSync(QUERIES, 'utf8').split('\n');
  const changes = [];
  const pending = [];
  let tagged = 0;

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\|\s*(Q-\d+)\s*\|/);
    if (!m || !bySourceRef.has(m[1])) continue;

    const q = bySourceRef.get(m[1]);
    const cells = lines[i].split('|');
    // cells[0] is the empty string before the leading pipe, so column n is cells[n + 1].
    const oldStatus = cells[STATUS_COL + 1].trim();
    const oldAnswer = cells[ANSWER_COL + 1].trim();

    if (q.status === 'open') {
      // Not decided yet: the row stays plain "Open" (clears a stale listening tag).
      if (/^open\b/i.test(oldStatus) && oldStatus !== 'Open') {
        cells[STATUS_COL + 1] = ' Open ';
        lines[i] = cells.join('|');
        tagged += 1;
      }
      continue;
    }

    const status = VERB[q.status];

    if (oldStatus === status && oldAnswer) continue;

    // Decided in the workspace: first pass shows the listening tag, the next pass writes it.
    if (listening && /^open\b/i.test(oldStatus) && !oldStatus.includes(LISTENING)) {
      cells[STATUS_COL + 1] = ` ${LISTENING} (${status} in workspace, updating…) `;
      lines[i] = cells.join('|');
      pending.push(`${m[1]}: ${status} in workspace (query ${q.id})`);
      continue;
    }

    cells[STATUS_COL + 1] = ` ${status} `;
    if (!oldAnswer) cells[ANSWER_COL + 1] = ` ${resolution(q)} `;
    lines[i] = cells.join('|');
    changes.push(`${m[1]}: ${oldStatus.split(' ·')[0]} -> ${status} (workspace query ${q.id})`);
  }

  if (changes.length === 0 && pending.length === 0 && tagged === 0) {
    console.log('QUERIES.md is already in sync with the workspace.');
    return;
  }
  if (!dryRun) writeFileSync(QUERIES, lines.join('\n'));
  if (changes.length) {
    console.log(`${dryRun ? '[dry run] would update' : 'Updated'} ${changes.length} row(s):`);
    for (const c of changes) console.log(`  ${c}`);
  }
  if (pending.length) {
    console.log(`${dryRun ? '[dry run] would mark' : 'Listening'}: ${pending.length} row(s) decided in the workspace, updating on the next pass:`);
    for (const p of pending) console.log(`  ${p}`);
  }
  if (tagged) console.log(`${dryRun ? '[dry run] would reset' : 'Reset'} ${tagged} open row(s) to "Open".`);
}

main().catch((e) => {
  console.error(`sync-queries failed: ${e.message}`);
  process.exit(1);
});
