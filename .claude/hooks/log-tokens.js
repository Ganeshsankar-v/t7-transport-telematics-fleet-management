#!/usr/bin/env node
// Stop hook: sum session token usage from the transcript. When the active work
// package (.claude/current-task) has been marked done (.claude/current-task-done),
// move it to the status chosen with task.js done --status (never Done) and post one comment with the task details and the
// token table, via the OpenProject REST API.
// Must never block Claude: every failure is caught and written to hook-errors.log, exit 0 always.

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const HOOKS_DIR = __dirname;
const ERROR_LOG = path.join(HOOKS_DIR, 'hook-errors.log');
const CURRENT_TASK_FILE = path.join(HOOKS_DIR, '..', 'current-task');

function logError(context, err) {
  try {
    const line = `[${new Date().toISOString()}] log-tokens.js: ${context}: ${err && err.message ? err.message : err}\n`;
    fs.appendFileSync(ERROR_LOG, line);
  } catch (_) {
    // Nothing further we can do; never throw from here.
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

function sumTranscriptTokens(transcriptPath) {
  const totals = { input: 0, output: 0, cacheRead: 0, cacheCreation: 0 };
  if (!transcriptPath) {
    logError('sumTranscriptTokens', 'no transcript_path provided in hook input');
    return totals;
  }
  if (!fs.existsSync(transcriptPath)) {
    logError('sumTranscriptTokens', `transcript_path does not exist: ${transcriptPath}`);
    return totals;
  }

  const raw = fs.readFileSync(transcriptPath, 'utf8');
  const lines = raw.split('\n').filter(Boolean);

  for (const line of lines) {
    let entry;
    try {
      entry = JSON.parse(line);
    } catch (_) {
      continue; // skip malformed JSONL lines rather than aborting the whole sum
    }
    const usage =
      (entry && entry.message && entry.message.usage) ||
      (entry && entry.usage) ||
      null;
    if (!usage) continue;

    totals.input += usage.input_tokens || 0;
    totals.output += usage.output_tokens || 0;
    totals.cacheRead += usage.cache_read_input_tokens || 0;
    totals.cacheCreation += usage.cache_creation_input_tokens || 0;
  }

  return totals;
}

function readCurrentTaskId() {
  try {
    if (!fs.existsSync(CURRENT_TASK_FILE)) return null;
    const content = fs.readFileSync(CURRENT_TASK_FILE, 'utf8').trim();
    if (!content) return null;
    const id = parseInt(content, 10);
    return Number.isFinite(id) ? id : null;
  } catch (err) {
    logError('reading current-task file', err);
    return null;
  }
}

function request(method, baseUrl, token, apiPath, payload) {
  return new Promise((resolve, reject) => {
    try {
      const url = new URL(`${baseUrl}${apiPath}`);
      const body = payload !== undefined ? JSON.stringify(payload) : null;
      const client = url.protocol === 'https:' ? https : http;

      const req = client.request(
        {
          hostname: url.hostname,
          port: url.port || (url.protocol === 'https:' ? 443 : 80),
          path: url.pathname + url.search,
          method,
          headers: Object.assign(
            { Authorization: `Bearer ${token}` },
            body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } : {}
          ),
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

      req.on('timeout', () => {
        req.destroy(new Error('request timed out'));
      });
      req.on('error', reject);
      if (body) req.write(body);
      req.end();
    } catch (err) {
      reject(err);
    }
  });
}

function postWorkPackageComment(baseUrl, token, workPackageId, commentText) {
  return request('POST', baseUrl, token, `/api/v3/work_packages/${workPackageId}/activities`, {
    comment: { raw: commentText },
  });
}

// The status the person chose when completing (task.js done --status, stored in the done marker).
// Falls back to "Dev completed" for an older marker without one. Never "Done": only QA marks a task
// Done, after testing passes.
const DEV_COMPLETED_STATUS_ID = 17;
const DONE_STATUS_ID = 20;

function chosenStatusId(markerPath) {
  try {
    const marker = JSON.parse(fs.readFileSync(markerPath, 'utf8'));
    if (Number.isInteger(marker.status_id)) return marker.status_id;
  } catch (_) {
    // older plain-timestamp marker
  }
  return DEV_COMPLETED_STATUS_ID;
}

function linkId(link) {
  const m = link && link.href ? link.href.match(/\/(\d+)$/) : null;
  return m ? parseInt(m[1], 10) : null;
}

function fmt(n) {
  return Number(n || 0).toLocaleString('en-US');
}

async function setStatus(baseUrl, token, current, statusId) {
  if (statusId === DONE_STATUS_ID) return { skipped: true, reason: 'Done is set only by QA' };
  if (linkId(current._links.status) === statusId) return { skipped: true, reason: 'already in that status' };
  const updated = await request('PATCH', baseUrl, token, `/api/v3/work_packages/${current.id}`, {
    lockVersion: current.lockVersion,
    _links: { status: { href: `/api/v3/statuses/${statusId}` } },
  });
  return { skipped: false, updated: JSON.parse(updated) };
}

function completionComment(wp, before, after, totals, total) {
  const title = (link) => (link && link.title) || 'Not set';
  return [
    `**Task completed — #${wp.id} ${wp.subject}**`,
    '',
    '| Field | Value |',
    '|---|---|',
    `| Work package | #${wp.id} ${wp.subject} |`,
    `| Project | ${title(wp._links.project)} |`,
    `| Type | ${title(wp._links.type)} |`,
    `| Assignee | ${title(wp._links.assignee)} |`,
    `| Accountable | ${title(wp._links.responsible)} |`,
    `| Status | ${before === after ? after : `${before} → ${after}`} |`,
    `| Completed at | ${new Date().toISOString()} |`,
    '',
    '**Token usage (this session, from the transcript)**',
    '',
    '| Type | Tokens |',
    '|---|---|',
    `| Input | ${fmt(totals.input)} |`,
    `| Output | ${fmt(totals.output)} |`,
    `| Cache read | ${fmt(totals.cacheRead)} |`,
    `| Cache creation | ${fmt(totals.cacheCreation)} |`,
    `| **Total** | **${fmt(total)}** |`,
    '',
    after === 'Dev completed' ? 'Dev work finished; awaiting QA testing before Done.' : `Status set to ${after}, as chosen by the person completing the task.`,
  ].join('\n');
}

async function main() {
  let hookInput = {};
  try {
    const raw = await readStdin();
    hookInput = raw ? JSON.parse(raw) : {};
  } catch (err) {
    logError('parsing hook stdin JSON', err);
  }

  const transcriptPath = hookInput.transcript_path;
  const totals = sumTranscriptTokens(transcriptPath);
  const total = totals.input + totals.output + totals.cacheRead + totals.cacheCreation;

  const summaryLine =
    `[${new Date().toISOString()}] session token usage — ` +
    `input: ${totals.input}, output: ${totals.output}, ` +
    `cache_read: ${totals.cacheRead}, cache_creation: ${totals.cacheCreation}, total: ${total}`;

  try {
    fs.appendFileSync(path.join(HOOKS_DIR, 'audit.log'), summaryLine + '\n');
  } catch (err) {
    logError('appending token summary to audit.log', err);
  }

  // The workspace is updated only when the developer has said the task's dev
  // work is finished (.claude/current-task-done, written by task.js done --status), not
  // on every Stop — a session can end mid-task. It moves the task to the status
  // the person chose (never Done: only QA marks a task Done, after testing passes).
  const taskDoneMarkerPath = path.join(HOOKS_DIR, '..', 'current-task-done');
  const workPackageId = readCurrentTaskId();
  if (workPackageId == null || !fs.existsSync(taskDoneMarkerPath)) {
    process.exit(0);
  }

  const baseUrl = (process.env.OPENPROJECT_URL || 'http://localhost:8080').replace(/\/$/, '');
  const token = process.env.OPENPROJECT_TOKEN;

  if (!token) {
    logError('completing work package', 'OPENPROJECT_TOKEN is not set — leaving the done marker for the next Stop');
    process.exit(0);
  }

  try {
    const current = JSON.parse(await request('GET', baseUrl, token, `/api/v3/work_packages/${workPackageId}`));
    const before = (current._links.status && current._links.status.title) || 'n/a';
    const result = await setStatus(baseUrl, token, current, chosenStatusId(taskDoneMarkerPath));
    const wp = result.skipped ? current : result.updated;
    const after = (wp._links.status && wp._links.status.title) || before;
    await postWorkPackageComment(baseUrl, token, workPackageId, completionComment(wp, before, after, totals, total));
    fs.unlinkSync(taskDoneMarkerPath);
    fs.unlinkSync(CURRENT_TASK_FILE);
  } catch (err) {
    logError(`completing work package ${workPackageId}`, err);
  }

  process.exit(0);
}

main().catch((err) => {
  logError('unhandled error in main', err);
  process.exit(0);
});
