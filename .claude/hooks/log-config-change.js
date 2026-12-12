#!/usr/bin/env node
// Appends an audit line (time, git user email, what changed, file path) to .claude/hooks/audit.log for:
//   (a) ConfigChange events
//   (b) PostToolUse Edit|Write events where the touched file is under .claude/, .mcp.json or CLAUDE.md
// Local log only — no external posting. Must never block Claude: all failures are swallowed, exit 0 always.

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const HOOKS_DIR = __dirname;
const AUDIT_LOG = path.join(HOOKS_DIR, 'audit.log');
const ERROR_LOG = path.join(HOOKS_DIR, 'hook-errors.log');

function logError(context, err) {
  try {
    const line = `[${new Date().toISOString()}] log-config-change.js: ${context}: ${err && err.message ? err.message : err}\n`;
    fs.appendFileSync(ERROR_LOG, line);
  } catch (_) {
    // nothing further we can do
  }
}

function readStdin() {
  // fs.readFileSync(0, ...) is unreliable on Windows when stdin is a piped
  // handle rather than a redirected file (short/partial reads). Read the
  // stream fully and asynchronously instead, which works for both cases.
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

function gitUserEmail() {
  try {
    return execSync('git config user.email', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || 'unknown';
  } catch (err) {
    return 'unknown';
  }
}

function isTrackedConfigPath(filePath) {
  if (!filePath) return false;
  const normalized = filePath.replace(/\\/g, '/');
  return (
    normalized.includes('/.claude/') ||
    normalized.startsWith('.claude/') ||
    /(^|\/)\.mcp\.json$/.test(normalized) ||
    /(^|\/)CLAUDE\.md$/.test(normalized)
  );
}

function appendAudit(what, filePath) {
  const email = gitUserEmail();
  const line = `[${new Date().toISOString()}] user=${email} event=${what} file=${filePath || 'n/a'}\n`;
  fs.appendFileSync(AUDIT_LOG, line);
}

async function main() {
  let hookInput = {};
  try {
    const raw = await readStdin();
    hookInput = raw ? JSON.parse(raw) : {};
  } catch (err) {
    logError('parsing hook stdin JSON', err);
    process.exit(0);
  }

  const eventName = hookInput.hook_event_name || hookInput.event || '';

  try {
    if (eventName === 'ConfigChange') {
      appendAudit('ConfigChange', hookInput.file_path || hookInput.path || null);
      process.exit(0);
    }

    // PostToolUse Edit|Write
    const toolName = hookInput.tool_name || '';
    const filePath = hookInput.tool_input && hookInput.tool_input.file_path;

    if ((toolName === 'Edit' || toolName === 'Write') && isTrackedConfigPath(filePath)) {
      appendAudit(`PostToolUse:${toolName}`, filePath);
    }
  } catch (err) {
    logError('processing hook event', err);
  }

  process.exit(0);
}

main();
