#!/usr/bin/env node
// PostToolUse hook (matcher: "Edit|Write"): when docs/governance/QUERIES.md changes,
// scan its rows for ones with Status "Open" and notify the addressed role over Teams
// via notify-leadership.js, so the addressee doesn't have to check the file manually.
// Alert only — never blocks (always exit 0). All failures are swallowed and logged.
//
// "Already notified" state is tracked in .claude/hooks/notified-queries.json (an array
// of Q-IDs) so the same row doesn't re-notify on every subsequent edit to the file.
// A row only notifies once, when first observed as Open; if it's re-opened after being
// closed (same Q-ID reused — shouldn't normally happen, IDs are permanent per Rule 03)
// it will not re-notify, since the ID stays recorded here once seen.

const fs = require('fs');
const path = require('path');

const HOOKS_DIR = __dirname;
const REPO_ROOT = path.join(HOOKS_DIR, '..', '..');
const QUERIES_MD = path.join(REPO_ROOT, 'docs', 'governance', 'QUERIES.md');
const NOTIFIED_FILE = path.join(HOOKS_DIR, 'notified-queries.json');
const ERROR_LOG = path.join(HOOKS_DIR, 'hook-errors.log');
const AUDIT_LOG = path.join(HOOKS_DIR, 'audit.log');

const { notifyQuery } = require('./notify-leadership.js');

function logError(context, err) {
  try {
    const line = `[${new Date().toISOString()}] notify-new-query.js: ${context}: ${err && err.message ? err.message : err}\n`;
    fs.appendFileSync(ERROR_LOG, line);
  } catch (_) {
    // nothing further we can do
  }
}

function appendAudit(line) {
  try {
    fs.appendFileSync(AUDIT_LOG, `[${new Date().toISOString()}] ${line}\n`);
  } catch (err) {
    logError('appending to audit.log', err);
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

function isQueriesFile(filePath) {
  if (!filePath) return false;
  // Case-insensitive compare: Windows drive letters can come back as either
  // case (process.cwd() vs. a hook-supplied path), and path.resolve() does
  // not normalize that — confirmed by a direct test where identical paths
  // differing only in drive-letter case failed a case-sensitive match.
  const normalized = path.resolve(filePath).replace(/\\/g, '/').toLowerCase();
  return normalized === QUERIES_MD.replace(/\\/g, '/').toLowerCase();
}

function loadNotified() {
  try {
    const raw = fs.readFileSync(NOTIFIED_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed.notified) ? parsed.notified : []);
  } catch (_) {
    return new Set();
  }
}

function saveNotified(set) {
  try {
    fs.writeFileSync(NOTIFIED_FILE, JSON.stringify({ notified: Array.from(set) }, null, 2) + '\n');
  } catch (err) {
    logError('writing notified-queries.json', err);
  }
}

// Parses table rows of the form:
// | Q-### | date | From X | To Y | Type | Ref | Question | Blocking? | Status | Answer |
// Returns [{ id, to, type, status, raw }], best-effort — rows that don't match the
// expected column count are skipped rather than guessed at.
function parseRows(markdown) {
  const rows = [];
  for (const line of markdown.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    if (!/^\|\s*Q-\d+\s*\|/.test(trimmed)) continue; // skip header/separator rows

    const cells = trimmed.split('|').map((c) => c.trim());
    // cells[0] is '' before the leading pipe. Columns per the header:
    // Q | Date | From | To | Type | Ref | Question/request | Blocking? | Status | Answer
    const [, id, , from, to, type, ref, question, blocking, status] = cells;
    if (!id || !status) continue;

    rows.push({ id, from, to, type, ref, question, blocking, status, raw: trimmed });
  }
  return rows;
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

  try {
    const toolName = hookInput.tool_name || '';
    const filePath = hookInput.tool_input && hookInput.tool_input.file_path;

    if ((toolName !== 'Edit' && toolName !== 'Write') || !isQueriesFile(filePath)) {
      process.exit(0);
    }

    const markdown = fs.readFileSync(QUERIES_MD, 'utf8');
    const rows = parseRows(markdown);
    const notified = loadNotified();

    const newlyOpen = rows.filter((r) => /^open\b/i.test(r.status) && !notified.has(r.id));

    for (const row of newlyOpen) {
      try {
        const result = await notifyQuery({ ...row, question: (row.question || '').slice(0, 1000) });
        appendAudit(result === 'sent'
          ? `notify-new-query: notified for ${row.id} (To: ${row.to})`
          : `notify-new-query: ${row.id} ${result}`);
      } catch (err) {
        // A failed send. Log and continue — never block the tool call.
        appendAudit(`notify-new-query: failed to notify for ${row.id}: ${err.message}`);
      }
      notified.add(row.id);
    }

    if (newlyOpen.length > 0) {
      saveNotified(notified);
    }
  } catch (err) {
    logError('processing hook event', err);
  }

  process.exit(0);
}

main();
