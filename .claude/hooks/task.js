#!/usr/bin/env node
// Marks the workspace work package this session is working on, for log-tokens.js.
//   node .claude/hooks/task.js start <id>  take the task: runs the scope check first (TEAM.md Workspace project,
//                                          assigned to you, status Ready for Dev or Dev In Progress); in scope →
//                                          writes .claude/current-task and moves Ready for Dev to Dev In Progress;
//                                          not in scope → says so, exits 1 and changes nothing
//   node .claude/hooks/task.js done [id] [--status <id or name>]
//                                          work finished: checks the task is in scope (scope-check.js: in the
//                                          TEAM.md Workspace project, assigned to you, Ready for Dev / Dev In Progress);
//                                          in scope, no --status → lists the statuses allowed from the current
//                                          one (never Done) so the person is asked, exits 2, changes nothing;
//                                          in scope with --status → at the end of this turn the Stop hook moves
//                                          the task to that status and comments the task details and token usage;
//                                          not in scope → says so, exits 1 and changes nothing
//   node .claude/hooks/task.js check <id>  scope check only
//   node .claude/hooks/task.js status      show the active task
// Needs OPENPROJECT_TOKEN (and OPENPROJECT_URL, default http://localhost:8080) for the scope check and status changes.

const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const { checkScope, report } = require('./scope-check.js');

const CLAUDE_DIR = path.join(__dirname, '..');
const CURRENT_TASK_FILE = path.join(CLAUDE_DIR, 'current-task');
const DONE_MARKER = path.join(CLAUDE_DIR, 'current-task-done');
const DEV_IN_PROGRESS_STATUS_ID = 16;
const DEV_COMPLETED_STATUS_ID = 17;
const DONE_STATUS_ID = 20; // only QA moves a task to Done
const READY_FOR_DEV_STATUS_ID = 26;

function request(method, apiPath, payload) {
  const url = new URL(`${(process.env.OPENPROJECT_URL || 'http://localhost:8080').replace(/\/$/, '')}${apiPath}`);
  const body = payload !== undefined ? JSON.stringify(payload) : null;
  const client = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const req = client.request(
      {
        hostname: url.hostname,
        port: url.port || (url.protocol === 'https:' ? 443 : 80),
        path: url.pathname + url.search,
        method,
        headers: Object.assign(
          { Authorization: `Bearer ${process.env.OPENPROJECT_TOKEN}` },
          body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } : {}
        ),
        timeout: 5000,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () =>
          res.statusCode >= 200 && res.statusCode < 300
            ? resolve(JSON.parse(data || '{}'))
            : reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 300)}`))
        );
      }
    );
    req.on('timeout', () => req.destroy(new Error('request timed out')));
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

function activeId() {
  return fs.existsSync(CURRENT_TASK_FILE) ? fs.readFileSync(CURRENT_TASK_FILE, 'utf8').trim() : '';
}

async function start(id) {
  if (!/^\d+$/.test(id || '')) throw new Error('usage: task.js start <work package id>');
  const result = await checkScope(id, request);
  if (!result.inScope) {
    console.log(report(id, result, 'started'));
    console.log('Nothing was changed: no active task was recorded and the status stays as it is.');
    process.exitCode = 1;
    return;
  }
  fs.writeFileSync(CURRENT_TASK_FILE, `${id}\n`);
  if (fs.existsSync(DONE_MARKER)) fs.unlinkSync(DONE_MARKER);
  const wp = await request('GET', `/api/v3/work_packages/${id}`);
  const statusId = parseInt(wp._links.status.href.split('/').pop(), 10);
  if (statusId === READY_FOR_DEV_STATUS_ID) {
    const updated = await request('PATCH', `/api/v3/work_packages/${id}`, {
      lockVersion: wp.lockVersion,
      _links: { status: { href: `/api/v3/statuses/${DEV_IN_PROGRESS_STATUS_ID}` } },
    });
    console.log(`Active task: #${id} ${wp.subject} (${wp._links.status.title} → ${updated._links.status.title}).`);
  } else {
    console.log(`Active task: #${id} ${wp.subject} (status stays ${wp._links.status.title}).`);
  }
}

async function check(id) {
  if (!/^\d+$/.test(id || '')) throw new Error('usage: task.js check <work package id>');
  const result = await checkScope(id, request);
  console.log(report(id, result, 'started or completed'));
  if (!result.inScope) process.exitCode = 1;
  return result.inScope;
}

// Statuses the workspace allows this work package to move to from its current status (except Done).
async function allowedStatuses(id) {
  const wp = await request('GET', `/api/v3/work_packages/${id}`);
  const form = await request('POST', `/api/v3/work_packages/${id}/form`, { lockVersion: wp.lockVersion });
  const values = (form._embedded.schema.status._embedded || {}).allowedValues || [];
  return { current: wp._links.status.title, statuses: values.filter((v) => v.id !== DONE_STATUS_ID).map((v) => ({ id: v.id, name: v.name })) };
}

async function done(given, statusArg) {
  const id = given || activeId();
  if (!id) throw new Error('no active task; run task.js start <id> first, or task.js done <id>');
  if (!(await check(id))) {
    console.log('Nothing was changed: the task stays in its current status and gets no comment.');
    return;
  }
  if (!process.env.OPENPROJECT_TOKEN) throw new Error('OPENPROJECT_TOKEN is not set, so the statuses cannot be read; nothing was changed.');
  const { current, statuses } = await allowedStatuses(id);
  if (!statusArg) {
    console.log(`Which status should #${id} move to? It is ${current} now. Allowed:`);
    for (const s of statuses) console.log(`  ${s.id}  ${s.name}${s.id === DEV_COMPLETED_STATUS_ID ? ' (usual for finished dev work)' : ''}`);
    console.log(`Ask the person, then run: node .claude/hooks/task.js done ${id} --status <id or name>. Nothing was changed yet.`);
    process.exitCode = 2;
    return;
  }
  const want = String(statusArg).trim().toLowerCase();
  const chosen = statuses.find((s) => String(s.id) === want || s.name.toLowerCase() === want);
  if (!chosen) {
    throw new Error(`"${statusArg}" is not an allowed status for #${id} (now ${current}). Allowed: ${statuses.map((s) => `${s.id} ${s.name}`).join(', ')}. Done is set only by QA. Nothing was changed.`);
  }
  if (id !== activeId()) fs.writeFileSync(CURRENT_TASK_FILE, `${id}
`);
  fs.writeFileSync(DONE_MARKER, `${JSON.stringify({ at: new Date().toISOString(), status_id: chosen.id, status_name: chosen.name })}
`);
  console.log(`Task #${id} marked done. At the end of this turn it moves ${current} → ${chosen.name} and gets the token usage comment.`);
}

async function main() {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'start') return start(arg);
  if (cmd === 'done') {
    const rest = process.argv.slice(3);
    const at = rest.indexOf('--status');
    const statusArg = at >= 0 ? rest.slice(at + 1).join(' ') : '';
    return done(rest[0] && rest[0] !== '--status' ? rest[0] : '', statusArg);
  }
  if (cmd === 'check') return check(arg);
  if (cmd === 'status') {
    const id = activeId();
    console.log(id ? `Active task: #${id}${fs.existsSync(DONE_MARKER) ? ' (done, waiting for the Stop hook)' : ''}` : 'No active task.');
    return;
  }
  throw new Error('usage: task.js start <id> | done [id] [--status <id or name>] | check <id> | status');
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
