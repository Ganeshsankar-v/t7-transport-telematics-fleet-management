// Scope check for a workspace work package, used by task.js before a developer starts or completes a task.
// The task comes from the TZ Workspace (OpenProject), not docs/sprint/TASK_BOARD.md. It is in scope when:
//   - Web Sign-off is valid (validate-web-signoff.mjs), and
//   - the work package belongs to the Workspace project named in docs/governance/TEAM.md
//     ("| Workspace project | <name or identifier> |"; case, spaces and punctuation ignored), and
//   - it is assigned to the current workspace user (the OPENPROJECT_TOKEN owner), and
//   - its status is Ready for Dev or Dev In Progress (ELIGIBLE). No other status is accepted.
// `request` is task.js's REST helper: request(method, apiPath) → parsed JSON.

const fs = require('fs');
const path = require('path');
const { validateWebSignoff } = require('./validate-web-signoff.mjs');

const ROOT = path.join(__dirname, '..', '..');
const TEAM = 'docs/governance/TEAM.md';
const ELIGIBLE = { 26: 'Ready for Dev', 16: 'Dev In Progress' };

function cells(line) {
  return line.split('|').slice(1, -1).map((c) => c.trim());
}

// The TEAM.md "Workspace project" value; null when absent or a placeholder.
function workspaceProject(root = ROOT) {
  const file = path.join(root, TEAM);
  if (!fs.existsSync(file)) return null;
  const line = fs.readFileSync(file, 'utf8').split(/\r?\n/).find((l) => /^\|\s*Workspace project\s*\|/i.test(l));
  const value = line ? cells(line)[1] || '' : '';
  return !value || /\{\{|_\(pending\)_/.test(value) ? null : value;
}

// "POD base", "podbase" and "POD-BASE" compare equal.
function norm(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function idOf(link) {
  return link && link.href ? link.href.split('/').pop() : '';
}

async function checkScope(wpId, request) {
  const result = { inScope: false, title: '', reasons: [], basis: '' };
  const signoff = validateWebSignoff(ROOT);
  if (!signoff.valid) return { ...result, reasons: signoff.errors.map((e) => `Web Sign-off: ${e}`) };

  const project = workspaceProject();
  if (!project) return { ...result, reasons: [`no "Workspace project" row in ${TEAM}`] };
  if (!process.env.OPENPROJECT_TOKEN) return { ...result, reasons: ['OPENPROJECT_TOKEN is not set, so the task cannot be read from the workspace'] };

  let wp, wpProject, me;
  try {
    wp = await request('GET', `/api/v3/work_packages/${wpId}`);
    [wpProject, me] = await Promise.all([request('GET', wp._links.project.href), request('GET', '/api/v3/users/me')]);
  } catch (err) {
    return { ...result, reasons: [`could not read #${wpId} from the workspace (${err.message.split('\n')[0]})`] };
  }
  result.title = wp.subject || '';

  if (![wpProject.name, wpProject.identifier].some((v) => norm(v) === norm(project))) {
    result.reasons.push(`#${wpId} is in project "${wpProject.name}" (${wpProject.identifier}), not the ${TEAM} Workspace project "${project}"`);
  }
  const assignee = wp._links.assignee || {};
  if (!assignee.href) result.reasons.push(`#${wpId} has no assignee`);
  else if (idOf(assignee) !== String(me.id)) result.reasons.push(`#${wpId} is assigned to ${assignee.title}, not to you (${me.name})`);
  const statusId = parseInt(idOf(wp._links.status), 10);
  if (!ELIGIBLE[statusId]) {
    result.reasons.push(`#${wpId} is ${wp._links.status.title}; eligible statuses are ${Object.values(ELIGIBLE).join(', ')}`);
  }
  if (result.reasons.length) return result;
  result.basis = `in Workspace project ${wpProject.name}, assigned to ${me.name}, status ${wp._links.status.title}`;
  return { ...result, inScope: true };
}

function report(wpId, r, action = 'completed') {
  const name = r.title ? `#${wpId} ${r.title}` : `#${wpId}`;
  if (r.inScope) return `In scope: ${name} — ${r.basis}.`;
  return [`NOT IN SCOPE — ${name} cannot be ${action}.`, ...r.reasons.map((x) => `  - ${x}`)].join('\n');
}

module.exports = { checkScope, report, workspaceProject, ELIGIBLE };
