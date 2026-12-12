#!/usr/bin/env node
// PreToolUse hook (matcher: "Skill"): when /role-developer is loaded, check the
// working tree for uncommitted changes and ask how to proceed, offering three
// explicit choices (push / push+PR / leave as is). Never runs git itself —
// only asks; the agent acts solely on what the user picks. Fires once per
// session (marker file keyed by session_id), same pattern as check-uncommitted.sh.

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const HOOKS_DIR = __dirname;
const STATE_DIR = path.join(HOOKS_DIR, '..', 'logs', '.session-state');
const ERROR_LOG = path.join(HOOKS_DIR, 'hook-errors.log');
const DEV_SKILL_NAME = 'role-developer';

function logError(context, err) {
  try {
    const line = `[${new Date().toISOString()}] check-dev-uncommitted.js: ${context}: ${err && err.message ? err.message : err}\n`;
    fs.appendFileSync(ERROR_LOG, line);
  } catch (_) {
    // nothing further we can do
  }
}

function readStdin() {
  return new Promise((resolve) => {
    let data = '';
    try {
      process.stdin.setEncoding('utf8');
      process.stdin.on('data', (chunk) => { data += chunk; });
      process.stdin.on('end', () => resolve(data));
      process.stdin.on('error', (err) => {
        logError('reading stdin', err);
        resolve(data);
      });
    } catch (err) {
      logError('reading stdin', err);
      resolve(data);
    }
  });
}

function allow() {
  process.exit(0);
}

function ask(reason) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'ask',
      permissionDecisionReason: reason,
    },
  }));
  process.exit(0);
}

async function main() {
  const raw = await readStdin();
  let hookInput = {};
  try {
    hookInput = raw ? JSON.parse(raw) : {};
  } catch (err) {
    logError('parsing hook stdin JSON', err);
    return allow();
  }

  const skillName = hookInput.tool_input && hookInput.tool_input.skill;
  if (skillName !== DEV_SKILL_NAME) return allow();

  const sessionId = hookInput.session_id || 'unknown';
  try {
    fs.mkdirSync(STATE_DIR, { recursive: true });
  } catch (err) {
    logError('creating state dir', err);
  }
  const marker = path.join(STATE_DIR, `dev-uncommitted-check-${sessionId}`);
  if (fs.existsSync(marker)) return allow();
  try {
    fs.writeFileSync(marker, new Date().toISOString());
  } catch (err) {
    logError('writing marker', err);
  }

  const cwd = hookInput.cwd || process.cwd();
  let dirty = '';
  try {
    dirty = execSync('git status --porcelain', { cwd, encoding: 'utf8' });
  } catch (err) {
    logError('running git status', err);
    return allow();
  }
  if (!dirty.trim()) return allow();

  const files = dirty.trim().split('\n').map((l) => `  - ${l.slice(3)}`).slice(0, 20);
  const count = dirty.trim().split('\n').length;

  const reason = `role-developer starting with ${count} uncommitted file(s) already in the working tree:\n${files.join('\n')}\n\n` +
    `How do you want to handle these before continuing?\n` +
    `  1. Commit and push them now\n` +
    `  2. Commit, push, and raise a PR\n` +
    `  3. Leave as is — continue without touching git\n` +
    `Tell me which (1/2/3) and I will act only on that choice — nothing is pushed or raised automatically.`;

  ask(reason);
}

main();
