#!/usr/bin/env node
// PostToolUse (Edit|Write) / UserPromptSubmit hook: pushes docs/sprint/TASK_BOARD.md to the
// TZ Workspace with scripts/openproject-sync/sync-tasks.mjs. The board is written first;
// a new row with Tracker "OpenProject (<project>)" is then created in the workspace, and a
// changed Status updates only the workspace status.
// - PostToolUse: runs only when the edited file is TASK_BOARD.md, and tells Claude the result.
// - UserPromptSubmit: runs every prompt, so a board edited by hand in the editor is pushed too
//   (no workspace call is made when nothing changed).
// Alert only — never blocks (always exit 0). Skips quietly when OPENPROJECT_TOKEN is not set or
// there is no TASK_BOARD.md.
// Results go to audit.log, failures to hook-errors.log.

import { execFile } from 'node:child_process';
import { appendFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOOKS_DIR = dirname(fileURLToPath(import.meta.url));
const SYNC = resolve(HOOKS_DIR, '..', '..', 'scripts', 'openproject-sync', 'sync-tasks.mjs');

function log(file, text) {
  try {
    appendFileSync(join(HOOKS_DIR, file), `[${new Date().toISOString()}] sync-tasks-to-workspace: ${text}\n`);
  } catch (_) {
    // nothing further we can do
  }
}

function readStdin() {
  return new Promise((done) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => (data += chunk));
    process.stdin.on('end', () => done(data));
    process.stdin.on('error', () => done(data));
  });
}

let input = {};
try {
  input = JSON.parse((await readStdin()) || '{}');
} catch (_) {
  // treat as no input
}

const event = input.hook_event_name || '';
const file = String(input.tool_input?.file_path || '').replace(/\\/g, '/');
if (event === 'PostToolUse' && !file.endsWith('docs/sprint/TASK_BOARD.md')) process.exit(0);
// No board (tasks live only in the workspace): nothing to push.
if (!existsSync(resolve(HOOKS_DIR, '..', '..', 'docs', 'sprint', 'TASK_BOARD.md'))) process.exit(0);
if (!process.env.OPENPROJECT_TOKEN) {
  if (event === 'PostToolUse') {
    console.log(JSON.stringify({ systemMessage: 'TASK_BOARD.md changed, but OPENPROJECT_TOKEN is not set, so the workspace was not updated.' }));
  }
  process.exit(0);
}

execFile(process.execPath, [SYNC], { timeout: 30000, windowsHide: true }, (err, stdout, stderr) => {
  const out = (stdout || '').trim();
  const errText = (stderr || (err && err.message) || '').trim();
  const changed = out.startsWith('Synced');
  if (changed) log('audit.log', out.split('\n').map((l) => l.trim()).join(' '));
  if (err) log('hook-errors.log', errText.split('\n').map((l) => l.trim()).join(' '));

  const message = [changed ? out : '', err ? errText : ''].filter(Boolean).join('\n');
  if (message) {
    const payload = { systemMessage: message };
    if (event === 'PostToolUse' || event === 'UserPromptSubmit') {
      // A missing project member is never added silently: Claude asks the person first.
      const ask = message.includes('needs members:')
        ? '\nAsk the person (AskUserQuestion) whether to add the listed user(s) to the project. Only on a yes, run the --add-members command shown; on a no, leave the row uncreated and say why.'
        : '';
      payload.hookSpecificOutput = { hookEventName: event, additionalContext: `Workspace task sync:\n${message}${ask}` };
    }
    console.log(JSON.stringify(payload));
  }
  process.exit(0);
});
