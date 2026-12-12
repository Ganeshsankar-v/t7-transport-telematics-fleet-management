#!/usr/bin/env node
// SessionStart / UserPromptSubmit hook: keeps docs/governance/QUERIES.md in step with
// query decisions (answered, approved, rejected, closed) made in the TZ Workspace.
// - Starts scripts/openproject-sync/watch-queries.mjs as a detached background process
//   (one per repo checkout, tracked by a pid file in the OS temp dir). The watcher syncs
//   every 10s, so a query closed in the workspace reaches QUERIES.md with no prompt.
// - Also runs one sync straight away, so the file is current when the session starts.
// Alert only — never blocks (always exit 0). Skips quietly when OPENPROJECT_TOKEN is
// not set. Watcher updates go to audit.log, failures to hook-errors.log.

import { execFile, spawn } from 'node:child_process';
import { appendFileSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOOKS_DIR = dirname(fileURLToPath(import.meta.url));
const SYNC_DIR = resolve(HOOKS_DIR, '..', '..', 'scripts', 'openproject-sync');
const SYNC = join(SYNC_DIR, 'sync-queries.mjs');
const WATCH = join(SYNC_DIR, 'watch-queries.mjs');
const PID_FILE = join(tmpdir(), `pod-query-watcher-${createHash('sha1').update(SYNC_DIR.toLowerCase()).digest('hex').slice(0, 12)}.pid`);

function log(file, line) {
  try {
    appendFileSync(join(HOOKS_DIR, file), `[${new Date().toISOString()}] sync-queries-from-workspace: ${line}\n`);
  } catch (_) {
    // nothing further we can do
  }
}

function watcherRunning() {
  try {
    const pid = Number(readFileSync(PID_FILE, 'utf8').trim());
    if (!pid) return false;
    process.kill(pid, 0); // throws if no such process
    return true;
  } catch (_) {
    return false;
  }
}

function startWatcher() {
  if (watcherRunning()) return;
  try {
    const child = spawn(process.execPath, [WATCH], {
      detached: true,
      windowsHide: true,
      stdio: ['ignore', openSync(join(HOOKS_DIR, 'audit.log'), 'a'), openSync(join(HOOKS_DIR, 'hook-errors.log'), 'a')],
    });
    writeFileSync(PID_FILE, String(child.pid));
    child.unref();
  } catch (err) {
    log('hook-errors.log', `could not start watcher: ${err.message}`);
  }
}

if (!process.env.OPENPROJECT_TOKEN) process.exit(0);

startWatcher();

execFile(process.execPath, [SYNC, '--listening'], { timeout: 8000, windowsHide: true }, (err, stdout, stderr) => {
  if (err) {
    log('hook-errors.log', (stderr || err.message).trim().split('\n')[0]);
  } else if (stdout.startsWith('Updated')) {
    log('audit.log', stdout.trim().split('\n').map((l) => l.trim()).join(' '));
  }
  process.exit(0);
});
