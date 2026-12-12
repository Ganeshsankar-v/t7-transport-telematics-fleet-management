#!/usr/bin/env node
// Keeps docs/governance/QUERIES.md in step with the TZ Workspace without any prompt:
// runs sync-queries.mjs every --interval seconds (default 10), so a query answered,
// approved, rejected or closed in the workspace updates its QUERIES.md row on its own.
//
// It also keeps a one-line status banner under the QUERIES.md title (between the
// tz-workspace-sync markers) so readers can see the sync is listening, when it last
// changed a row, or that it is stopped / cannot reach the workspace. The banner is
// rewritten only when its text changes, never on every check, to keep diffs quiet.
//
// Usage:  node scripts/openproject-sync/watch-queries.mjs [--interval 10]
// Env:    OPENPROJECT_TOKEN (required), OPENPROJECT_URL (default http://localhost:8080)
// Stop with Ctrl+C. Only lines that change something are printed.

import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SYNC = join(HERE, 'sync-queries.mjs');
const QUERIES = join(HERE, '..', '..', 'docs', 'governance', 'QUERIES.md');
const START = '<!-- tz-workspace-sync:start (written by scripts/openproject-sync/watch-queries.mjs) -->';
const END = '<!-- tz-workspace-sync:end -->';
const i = process.argv.indexOf('--interval');
const FINALIZE_MS = 15000;
const intervalMs = Math.max(5, Number(i > -1 ? process.argv[i + 1] : 10) || 10) * 1000;

if (!process.env.OPENPROJECT_TOKEN) {
  console.error('OPENPROJECT_TOKEN is not set.');
  process.exit(1);
}

const pad = (n) => String(n).padStart(2, '0');
function localTime(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const since = localTime();
let lastChange = null;
let lastError = null;
let lastBanner = null;

function setBanner(text) {
  if (text === lastBanner) return;
  try {
    const raw = readFileSync(QUERIES, 'utf8');
    const block = `${START}\n> ${text}\n${END}`;
    const s = raw.indexOf(START);
    const e = raw.indexOf(END);
    let next;
    if (s > -1 && e > s) {
      next = raw.slice(0, s) + block + raw.slice(e + END.length);
    } else {
      const lines = raw.split('\n');
      const h1 = lines.findIndex((l) => l.startsWith('# '));
      lines.splice(h1 + 1, 0, '', block);
      next = lines.join('\n');
    }
    if (next !== raw) writeFileSync(QUERIES, next);
    lastBanner = text;
  } catch (err) {
    console.error(`[${new Date().toISOString()}] watch-queries: could not write status banner: ${err.message}`);
  }
}

// Put any row still showing the interim "MCP listening" tag back to plain "Open", so the
// next sync (next session) picks the decision up again.
function clearListening() {
  try {
    const raw = readFileSync(QUERIES, 'utf8');
    const next = raw.replace(/| Open · 🟢 MCP listening[^|]* |/g, '| Open |');
    if (next !== raw) writeFileSync(QUERIES, next);
  } catch (_) {
    // the next sync puts the row right
  }
}

function listening() {
  const change = lastChange ? ` Last update: ${lastChange}.` : '';
  return `🟢 **Live sync with TZ Workspace (MCP) — listening.** Checks every ${intervalMs / 1000}s; queries answered or closed in the workspace update here on their own. Listening since ${since}.${change}`;
}

function stop() {
  clearListening();
  setBanner(`⚪ **Live sync with TZ Workspace (MCP) — stopped** at ${localTime()}. It starts again with the next Claude Code session.`);
  process.exit(0);
}
for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) process.on(sig, stop);

function tick() {
  execFile(process.execPath, [SYNC, '--listening'], { timeout: 20000, windowsHide: true }, (err, stdout, stderr) => {
    const stamp = new Date().toISOString();
    if (err) {
      const msg = (stderr || err.message).trim().split('\n')[0];
      if (msg !== lastError) {
        console.error(`[${stamp}] watch-queries: ${msg}`);
        setBanner(`🔴 **Live sync with TZ Workspace (MCP) — workspace not reachable** since ${localTime()}; retrying every ${intervalMs / 1000}s.`);
      }
      lastError = msg;
    } else {
      const decided = /^Listening:/m.test(stdout);
      if (lastError) console.log(`[${stamp}] watch-queries: workspace reachable again`);
      lastError = null;
      if (decided || stdout.startsWith('Updated')) {
        console.log(`[${stamp}] watch-queries: ${stdout.trim().split('\n').map((l) => l.trim()).join(' ')}`);
        const changes = [...stdout.matchAll(/^\s*(Q-\d+): \S+ -> (\S+)/gm)].map((m) => `${m[1]} → ${m[2]}`);
        if (changes.length) lastChange = `${changes.join(', ')} at ${localTime()}`;
      }
      setBanner(listening());
      // A row was just marked "MCP listening": write its final status in a few seconds.
      if (decided) return setTimeout(tick, FINALIZE_MS);
    }
    setTimeout(tick, intervalMs);
  });
}

console.log(`[${new Date().toISOString()}] watch-queries: started (pid ${process.pid}, every ${intervalMs / 1000}s)`);
tick();
