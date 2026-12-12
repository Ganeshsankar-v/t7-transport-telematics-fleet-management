#!/usr/bin/env node
// Pushes docs/sprint/TASK_BOARD.md to the TZ Workspace (OpenProject) through the workspace
// MCP server. The board is written first; the workspace follows it.
//
// - New row: a row whose Tracker cell is "OpenProject (<project name>)" (no #id yet) is
//   created as a work package: Type Task, subject "TASK-###: <Title>", Assignee and
//   Accountable from the Assignee cell ("<name> (Accountable: <name>[, role])"), always in
//   Backlog. The Tracker cell is then rewritten to "OpenProject #<id> (<project name>)".
// - Status change: for a row with "OpenProject #<id>", when the board Status differs from the
//   last status this script pushed, only the workspace status is updated (STATUS_MAP).
//   A row seen for the first time is recorded, not pushed, so a status the workspace moved on
//   by itself (task.js start, QA) is not pulled back.
// Rows with any other Tracker value are left alone.
//
// Assignee and Accountable must be members of the project. When one is not, the row is not
// created: the script reports who is missing so the session asks the person whether to add
// them. On a yes, run again with --add-members TASK-### (comma-separated for several): the
// missing people are added to the project with the Member role (MEMBER_ROLE_ID, the role
// that may be assigned / accountable), without a notification email, and the task is created.
//
// Last pushed statuses live in .claude/hooks/task-board-sync.json (git-ignored).
//
// Usage:  node scripts/openproject-sync/sync-tasks.mjs [--dry-run] [--add-members TASK-###[,TASK-###]]
// Env:    OPENPROJECT_TOKEN (required), OPENPROJECT_URL (default http://localhost:8080)

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const BOARD = resolve(ROOT, 'docs/sprint/TASK_BOARD.md');
const STATE = resolve(ROOT, '.claude/hooks/task-board-sync.json');
const MCP_URL = (process.env.OPENPROJECT_URL || 'http://localhost:8080').replace(/\/$/, '') + '/mcp';
const API_URL = (process.env.OPENPROJECT_URL || 'http://localhost:8080').replace(/\/$/, '') + '/api/v3';
const dryRun = process.argv.includes('--dry-run');
const addMembersArg = process.argv.indexOf('--add-members');
const addMembersFor = new Set(addMembersArg > -1 ? (process.argv[addMembersArg + 1] || '').split(',').map((t) => t.trim()) : []);
const MEMBER_ROLE_ID = 4; // "Member": has work_package_assigned, so it can be Assignee / Accountable

// Board status → workspace status id. Withdrawn has no workspace status and is not pushed.
const STATUS_MAP = {
  Proposed: 1, // Backlog
  Approved: 2, // To Do
  Assigned: 2, // To Do
  'In progress': 16, // Dev In Progress
  'In review': 17, // Dev completed
  Merged: 18, // Ready for QA
  Verified: 20, // Done
  Blocked: 22, // On Hold
  Reopened: 19, // Reopened
};
const BACKLOG = 1;
const COL = { task: 0, title: 1, reqAc: 3, inputs: 4, owner: 5, assignee: 6, estimate: 7, depends: 8, status: 9, tracker: 11 };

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

let connected = false;
async function tool(name, args) {
  if (!connected) {
    await rpc('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'pod-task-board-sync', version: '1.0.0' },
    });
    await rpc('notifications/initialized', {}, { notify: true });
    connected = true;
  }
  const result = await rpc('tools/call', { name, arguments: args });
  if (result.isError) throw new Error(`${name}: ${result.content?.[0]?.text}`);
  return result.structuredContent ?? JSON.parse(result.content[0].text);
}

// One exact (trimmed, case-insensitive) match, or an error naming the candidates.
async function findOne(kind, wanted, items, label) {
  const hits = items.filter((i) => label(i).trim().toLowerCase() === wanted.trim().toLowerCase());
  if (hits.length === 1) return hits[0];
  const seen = items.map((i) => label(i).trim()).join(', ') || 'none';
  throw new Error(`${kind} "${wanted}" ${hits.length ? 'is ambiguous' : 'not found'} (candidates: ${seen})`);
}

const cache = new Map();
async function lookup(kind, wanted) {
  const key = `${kind}:${wanted.toLowerCase()}`;
  if (!cache.has(key)) {
    let value;
    if (kind === 'user') {
      // search_users matches a first or last name, so search by the first word, then match the full name.
      const { items } = await tool('search_users', { search_term: wanted.trim().split(/\s+/)[0] });
      value = await findOne('User', wanted, items, (u) => u.name);
    } else if (kind === 'project') {
      const { items } = await tool('search_projects', { name: wanted });
      value = await findOne('Project', wanted, items, (p) => p.name);
    } else {
      // list_types returns an API v3 collection, not { items }.
      const types = await tool('list_types', {});
      value = await findOne('Type', wanted, types.items ?? types._embedded?.elements ?? [], (t) => t.name);
    }
    cache.set(key, value);
  }
  return cache.get(key);
}

function parsePeople(cell) {
  const m = cell.match(/^(.*?)\s*\(\s*Accountable:\s*([^,)]+)/i);
  if (!m || !m[1].trim()) throw new Error(`Assignee cell must read "<assignee> (Accountable: <name>)", got "${cell}"`);
  return { assignee: m[1].trim(), accountable: m[2].trim() };
}

function description(c) {
  const lines = [`Source: ${c[COL.reqAc]}.`];
  if (c[COL.inputs] && c[COL.inputs] !== '—') lines.push('', `Inputs: ${c[COL.inputs]}`);
  lines.push('', `Owner role: ${c[COL.owner]} · Estimate: ${c[COL.estimate]} h`);
  if (c[COL.depends] && c[COL.depends] !== '—') lines.push(`Depends on: ${c[COL.depends]}`);
  lines.push('', 'Created from docs/sprint/TASK_BOARD.md.');
  return lines.join('\n');
}

// No MCP tool covers memberships, so these two calls use the REST API with the same token.
async function api(method, path, payload) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.OPENPROJECT_TOKEN}`, 'Content-Type': 'application/json' },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path}: HTTP ${res.status} ${body.message || ''}`.trim());
  return body;
}

async function isMember(projectId, userId) {
  const filters = JSON.stringify([
    { project: { operator: '=', values: [String(projectId)] } },
    { principal: { operator: '=', values: [String(userId)] } },
  ]);
  const { total } = await api('GET', `/memberships?filters=${encodeURIComponent(filters)}`);
  return total > 0;
}

async function addMember(projectId, userId) {
  await api('POST', '/memberships', {
    _links: {
      project: { href: `/api/v3/projects/${projectId}` },
      principal: { href: `/api/v3/users/${userId}` },
      roles: [{ href: `/api/v3/roles/${MEMBER_ROLE_ID}` }],
    },
    _meta: { sendNotification: false },
  });
}

async function setStatus(wpId, statusId) {
  if (!dryRun) await tool('update_work_package', { id: wpId, status_id: statusId });
}

async function main() {
  if (!process.env.OPENPROJECT_TOKEN) {
    console.error('OPENPROJECT_TOKEN is not set.');
    process.exit(1);
  }

  const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : {};
  const lines = readFileSync(BOARD, 'utf8').split('\n');
  const done = [];
  const failed = [];
  let boardChanged = false;
  let stateChanged = false;

  for (let i = 0; i < lines.length; i++) {
    if (!/^\|\s*TASK-\d+\s*\|/.test(lines[i])) continue;
    const parts = lines[i].split('|');
    // parts[0] is the empty string before the leading pipe, so column n is parts[n + 1].
    const c = parts.slice(1, -1).map((s) => s.trim());
    const task = c[COL.task];
    const status = c[COL.status];
    const tracker = c[COL.tracker] || '';

    try {
      const tracked = tracker.match(/OpenProject #(\d+)/);
      if (tracked) {
        const wpId = Number(tracked[1]);
        const last = state[task];
        if (!last || last.wp !== wpId) {
          state[task] = { wp: wpId, status }; // first sight: record, don't push
          stateChanged = true;
        } else if (last.status !== status) {
          if (!(status in STATUS_MAP)) throw new Error(`board status "${status}" has no workspace status; not pushed`);
          await setStatus(wpId, STATUS_MAP[status]);
          done.push(`${task}: status ${last.status} -> ${status} (#${wpId})`);
          state[task] = { wp: wpId, status };
          stateChanged = true;
        }
        continue;
      }

      const create = tracker.match(/^OpenProject \(([^)]+)\)$/);
      if (!create) continue;

      const projectName = create[1].trim();
      const { assignee, accountable } = parsePeople(c[COL.assignee]);
      const [project, type, assignedTo, responsible] = await Promise.all([
        lookup('project', projectName),
        lookup('type', 'Task'),
        lookup('user', assignee),
        lookup('user', accountable),
      ]);
      const people = [assignedTo, responsible].filter((u, n, all) => all.findIndex((x) => x.id === u.id) === n);
      const missing = [];
      for (const u of people) if (!(await isMember(project.id, u.id))) missing.push(u);
      if (missing.length && !addMembersFor.has(task)) {
        const names = missing.map((u) => u.name.trim()).join(' and ');
        throw new Error(
          `needs members: ${names} ${missing.length > 1 ? 'are' : 'is'} not a member of ${projectName}. ` +
            `Ask the person whether to add ${missing.length > 1 ? 'them' : 'this user'} to the project; on yes run ` +
            `node scripts/openproject-sync/sync-tasks.mjs --add-members ${task}`
        );
      }
      const subject = `${task}: ${c[COL.title]}`;
      if (dryRun) {
        for (const u of missing) done.push(`${task}: would add ${u.name.trim()} to ${projectName} as Member`);
        done.push(`${task}: would create "${subject}" in ${projectName} (Assignee ${assignedTo.name.trim()}, Accountable ${responsible.name.trim()})`);
        continue;
      }
      for (const u of missing) {
        await addMember(project.id, u.id);
        done.push(`${task}: added ${u.name.trim()} to ${projectName} as Member`);
      }
      const { item } = await tool('create_work_package', {
        project_id: project.id,
        type_id: type.id,
        subject,
        description: description(c),
        assigned_to_id: assignedTo.id,
        responsible_id: responsible.id,
      });
      parts[COL.tracker + 1] = ` OpenProject #${item.id} (${projectName}) `;
      lines[i] = parts.join('|');
      boardChanged = true;
      // Created in Backlog; a row added at a later board status is moved on straight away.
      const target = STATUS_MAP[status];
      if (target && target !== BACKLOG) await setStatus(item.id, target);
      state[task] = { wp: item.id, status };
      stateChanged = true;
      done.push(`${task}: created #${item.id} "${subject}" in ${projectName}${target && target !== BACKLOG ? `, status ${status}` : ''}`);
    } catch (err) {
      failed.push(`${task}: ${err.message}`);
    }
  }

  if (!dryRun && boardChanged) writeFileSync(BOARD, lines.join('\n'));
  if (!dryRun && stateChanged) writeFileSync(STATE, JSON.stringify(state, null, 2) + '\n');

  if (done.length) {
    console.log(`${dryRun ? '[dry run] ' : ''}Synced ${done.length} task(s) to the workspace:`);
    for (const d of done) console.log(`  ${d}`);
  } else if (!failed.length) {
    console.log('TASK_BOARD.md is already in sync with the workspace.');
  }
  if (failed.length) {
    console.error(`Not synced (${failed.length}):`);
    for (const f of failed) console.error(`  ${f}`);
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(`sync-tasks failed: ${e.message}`);
  process.exit(1);
});
