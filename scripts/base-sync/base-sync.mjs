#!/usr/bin/env node
// POD base sync — keeps client projects independent of POD-Base while letting
// base admins pull base updates on demand.
//
//   node scripts/base-sync/base-sync.mjs init  [--details <project-setup.json> | --no-details]
//                                              [--new-origin <url>] [--integration-branch <dev|develop>] [--dry-run]
//        (no --details in a terminal: asks the project details; a git clone of POD-Base needs --new-origin)
//   node scripts/base-sync/base-sync.mjs sync  --to <X.Y.Z> --task <TASK-###> [--dry-run]
//   node scripts/base-sync/base-sync.mjs check --base <git-ref> --author <github-login>
//   node scripts/base-sync/base-sync.mjs codeowners [--write]
//   node scripts/base-sync/base-sync.mjs list-owned          (one baseOwned path per line, used by base-lock)
//
// No dependencies. Node 18+. See scripts/base-sync/README.md.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MANIFEST = '.pod/base-manifest.json';
const PROJECT_STATE = '.pod/base.json';
const SETUP_FILE = '.pod/project-setup.json';
const CODEOWNERS = '.github/CODEOWNERS';
const SETTINGS = '.claude/settings.json';
const LOCK_MARK = 'pod-base-lock';
const TMP_NEW = 'refs/pod-base/new';
const TMP_OLD = 'refs/pod-base/old';

// ---------- helpers ----------
function git(args, opts = {}) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trimEnd();
}
function gitOk(args) {
  try { git(args); return true; } catch { return false; }
}
function die(msg, code = 1) { console.error(`base-sync: ${msg}`); process.exit(code); }
function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) out[key] = true;
      else { out[key] = next; i++; }
    } else out._.push(a);
  }
  return out;
}
function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }
function writeJson(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(obj, null, 2) + '\n');
}
function today() { return new Date().toISOString().slice(0, 10); }

export function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        if (glob[i + 2] === '/') { re += '(?:.*/)?'; i += 2; } else { re += '.*'; i += 1; }
      } else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}
export function matchesAny(file, globs) {
  return globs.some((g) => globToRegExp(g).test(file));
}

// A governance-log record row: `| Q-001 |`, `| CR-002 |`, `| R-001 |`, `| TASK-001 |`, `| DEC-001 |` …,
// or an APPROVALS_LOG row that starts with its date. Headers, separators and other tables stay.
const LOG_RECORD_ROW = /^\|\s*(?:(?:Q|CR|R|A|I|D|DEC|TASK)-\d+|\d{4}-\d{2}-\d{2})\s*\|/;
export function clearLogRows(text) {
  return text.split('\n').filter((l) => !LOG_RECORD_ROW.test(l)).join('\n');
}

// ---------- project details (WS39) ----------
// Same fields and fill rules as pod-admin/app.js (keep them in step). pod-admin is POD-Base-only,
// so the fillers are copied here for projects created by `git clone` or without the page.
export const PROJECT_FILES = {
  claude: 'CLAUDE.md',
  config: 'docs/governance/PROJECT_CONFIG.md',
  team: 'docs/governance/TEAM.md',
  state: 'docs/governance/PROJECT_STATE.md',
};
export const TEAM_ROLES = [
  ['Client contact', 'CLIENT'], ['Business Analyst', 'BA'], ['Requirement Analyzer', 'RA'],
  ['Solution Architect', 'SA'], ['UI / UX Designer', 'UX'], ['Project Manager', 'PM'], ['QA Engineer', 'QA'],
  ['Developer — web', 'DEV-WEB'], ['Developer — API', 'DEV-API'], ['Developer — mobile', 'DEV-MOB'],
  ['Code Reviewer', 'REV'], ['Security / VAPT', 'SEC'], ['Release / DevOps', 'OPS'],
];
export const CLIENT_APPROVER = '— (business/scope approver)';
export const DETAIL_DEFAULTS = {
  database: 'PostgreSQL', tracker: 'docs/sprint/TASK_BOARD.md', environments: 'local, staging, production',
  hosting: 'AWS', integration: 'develop', deliveryMode: 'team',
};
const CODE_RE = /^[A-Z][A-Z0-9]{1,9}$/;

const cell = (v) => String(v == null ? '' : v).replace(/\r?\n/g, ' ').replace(/\|/g, '\\|').trim();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Replace the value cell of a 2-column row `| <field> | ... |`. Throws if the row is missing. */
export function setRow(text, field, value) {
  const re = new RegExp('^\\| ' + escapeRe(field) + ' \\|.*\\|[ \\t]*$', 'm');
  if (!re.test(text)) throw new Error(`row "${field}" not found`);
  return text.replace(re, () => '| ' + field + ' | ' + cell(value) + ' |');
}
export function fillClaudeMd(text, c) {
  let t = text;
  t = setRow(t, 'Client', c.client);
  t = setRow(t, 'Project', c.project);
  t = setRow(t, 'Project code (ID prefix)', c.code);
  t = setRow(t, 'Database', c.database);
  t = setRow(t, 'Task tracker', c.tracker);
  t = setRow(t, 'Environments', c.environments);
  t = setRow(t, 'Hosting', c.hosting);
  t = setRow(t, 'Integration branch', c.integration);
  return t;
}
export function fillProjectConfig(text, c) {
  const re = /^delivery_mode:[ \t]*\w+/m;
  if (!re.test(text)) throw new Error('delivery_mode line not found');
  return text.replace(re, 'delivery_mode: ' + c.deliveryMode);
}
export function fillTeamMd(text, team) {
  const nl = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const head = lines.findIndex((l) => /^\| Role \| Code \|/.test(l));
  if (head < 0) throw new Error('TEAM.md table header not found');
  let end = head + 2;
  while (end < lines.length && lines[end].startsWith('|')) end++;
  const rows = team.map((m) =>
    '| ' + [m.role, m.code, m.name, m.handle || '_(pending)_', m.approver, m.backup].map(cell).join(' | ') + ' |');
  const out = lines.slice(0, head + 2).concat(rows, lines.slice(end));
  // Drop POD-Base's own "PROVISIONAL" note (and the blank line before it).
  const p = out.findIndex((l) => l.startsWith('> **PROVISIONAL'));
  if (p >= 0) {
    let q = p;
    while (q < out.length && out[q].startsWith('>')) q++;
    const from = p > 0 && out[p - 1].trim() === '' ? p - 1 : p;
    out.splice(from, q - from);
  }
  return out.join(nl);
}
export function fillProjectState(text, c, date = today()) {
  let t = setRow(text, 'Project', c.project + ' (' + c.code + ')');
  t = setRow(t, 'Last updated', date + ' by BA');
  return t;
}

/** Validates a project-setup object (the pod-admin form fields). Returns a list of errors. */
export function validateDetails(d) {
  const errors = [];
  if (!d || typeof d !== 'object') return ['details must be a JSON object'];
  for (const k of ['client', 'project', 'tracker', 'environments', 'hosting']) if (!String(d[k] || '').trim()) errors.push(`${k} is required`);
  if (!CODE_RE.test(String(d.code || ''))) errors.push('code: 2–10 uppercase letters/digits, starting with a letter');
  if (!['PostgreSQL', 'MongoDB'].includes(d.database)) errors.push('database: PostgreSQL or MongoDB');
  if (!['dev', 'develop'].includes(d.integration)) errors.push('integration: dev or develop');
  if (!['team', 'solo'].includes(d.deliveryMode)) errors.push('deliveryMode: team or solo');
  if (!Array.isArray(d.team)) errors.push('team must be a list of { role, code, name, handle, approver, backup }');
  else if (!d.team.some((m) => m && m.code === 'PM' && String(m.name || '').trim())) errors.push('team: the Project Manager (PM) name is required');
  return errors;
}

/** Fills the four project files in place (or reports in dry-run). Returns the paths that changed. */
export function applyDetails(details, dryRun) {
  const plan = [
    [PROJECT_FILES.claude, (t) => fillClaudeMd(t, details)],
    [PROJECT_FILES.config, (t) => fillProjectConfig(t, details)],
    [PROJECT_FILES.team, (t) => fillTeamMd(t, details.team)],
    [PROJECT_FILES.state, (t) => fillProjectState(t, details)],
  ];
  const changed = [];
  for (const [file, fill] of plan) {
    if (!fs.existsSync(file)) die(`${file} not found — cannot fill the project details`);
    const before = fs.readFileSync(file, 'utf8');
    let after;
    try { after = fill(before); } catch (e) { die(`${file}: ${e.message}`); }
    if (after === before) continue;
    changed.push(file);
    if (dryRun) console.log(`[dry-run] would fill project details in: ${file}`);
    else { fs.writeFileSync(file, after); git(['add', '--', file]); console.log(`filled project details in: ${file}`); }
  }
  return changed;
}

/** Approver column per role, taken from the current TEAM.md (the template's role model). */
function currentApprovers() {
  const out = {};
  try {
    for (const l of fs.readFileSync(PROJECT_FILES.team, 'utf8').split(/\r?\n/)) {
      const c = l.split('|').map((s) => s.trim());
      if (c.length > 6 && TEAM_ROLES.some(([, code]) => code === c[2])) out[c[2]] = c[5];
    }
  } catch { /* defaults below */ }
  return out;
}

async function askDetails() {
  const { createInterface } = await import('node:readline/promises');
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = async (q, def, check) => {
    for (;;) {
      const a = (await rl.question(`${q}${def ? ` [${def}]` : ''}: `)).trim() || def || '';
      const err = check ? check(a) : (a ? null : 'required');
      if (!err) return a;
      console.log(`  ${err}`);
    }
  };
  const oneOf = (list) => (a) => (list.includes(a) ? null : `one of: ${list.join(', ')}`);
  try {
    console.log('Project details (Enter keeps the value in brackets). They fill CLAUDE.md, PROJECT_CONFIG.md, TEAM.md and PROJECT_STATE.md.');
    const d = {};
    d.client = await ask('Client');
    d.project = await ask('Project name');
    d.code = await ask('Project code (ID prefix, e.g. SHOP)', '', (a) => (CODE_RE.test(a) ? null : '2–10 uppercase letters/digits, starting with a letter'));
    d.database = await ask('Database (PostgreSQL|MongoDB)', DETAIL_DEFAULTS.database, oneOf(['PostgreSQL', 'MongoDB']));
    d.tracker = await ask('Task tracker', DETAIL_DEFAULTS.tracker);
    d.environments = await ask('Environments', DETAIL_DEFAULTS.environments);
    d.hosting = await ask('Hosting', DETAIL_DEFAULTS.hosting);
    d.integration = await ask('Integration branch (dev|develop)', DETAIL_DEFAULTS.integration, oneOf(['dev', 'develop']));
    d.deliveryMode = await ask('Delivery mode (team|solo)', DETAIL_DEFAULTS.deliveryMode, oneOf(['team', 'solo']));

    const approvers = currentApprovers();
    const person = async (label) => {
      const name = await ask(`${label} — name or email`, '', (a) => (a || !/\(PM\)/.test(label) ? null : 'required'));
      const handle = name ? (await rl.question(`${label} — GitHub handle (blank = pending): `)).trim().replace(/^@/, '') : '';
      return { name, handle };
    };
    d.team = [];
    if (d.deliveryMode === 'solo') {
      console.log('Solo mode: one operator holds every pod role.');
      const client = await person('Client contact (CLIENT)');
      const op = await person('Operator (all roles) (PM)');
      for (const [role, code] of TEAM_ROLES) {
        const m = code === 'CLIENT' ? client : op;
        d.team.push({ role, code, name: m.name, handle: m.handle, approver: code === 'CLIENT' ? CLIENT_APPROVER : 'Yes', backup: '' });
      }
    } else {
      console.log('Team: one line per role. Leave a name blank to fill it in later (PM is required).');
      for (const [role, code] of TEAM_ROLES) {
        const m = await person(`${role} (${code})`);
        d.team.push({ role, code, name: m.name, handle: m.handle, approver: approvers[code] || (code === 'CLIENT' ? CLIENT_APPROVER : 'No'), backup: '' });
      }
    }
    return d;
  } finally {
    rl.close();
  }
}

async function loadDetails(args) {
  if (args['no-details']) return null;
  let details;
  if (typeof args.details === 'string') {
    try { details = readJson(args.details); } catch (e) { die(`cannot read --details ${args.details}: ${e.message}`); }
    // Only the known fields: anything else in the file (e.g. a token) is never copied into the repo.
    const keys = ['client', 'project', 'code', ...Object.keys(DETAIL_DEFAULTS), 'team'];
    details = Object.fromEntries(keys.map((k) => [k, details?.[k] ?? DETAIL_DEFAULTS[k]]).filter(([, v]) => v !== undefined));
  } else if (args.details) {
    die('--details needs a file path (project-setup.json from the pod-admin page, or one you wrote)');
  } else if (process.stdin.isTTY) {
    details = await askDetails();
  } else if (args['dry-run']) {
    return undefined; // preview (e.g. the SessionStart hook): details are asked in the real run
  } else {
    die('no project details: pass --details <project-setup.json>, run in a terminal to be asked, or pass --no-details if they are already filled (pod-admin)');
  }
  const errors = validateDetails(details);
  if (errors.length) die(`project details are not valid:\n  - ${errors.join('\n  - ')}`);
  return details;
}

// "https://user@github.com/Owner/Repo.git/", "git@github.com:Owner/Repo", "ssh://git@github.com/Owner/Repo.git"
// all become "github.com/owner/repo".
export function normalizeRepoUrl(url) {
  return String(url).trim().toLowerCase()
    .replace(/^[a-z+]+:\/\//, '')
    .replace(/^[^@/]+@/, '')
    .replace(/^([^/:]+):(?!\d+\/)/, '$1/')
    .replace(/:\d+\//, '/')
    .replace(/\/+$/, '')
    .replace(/\.git$/, '');
}

function repoRoot() {
  try { return git(['rev-parse', '--show-toplevel']); } catch { die('not inside a git repository'); }
}
function isClean() { return git(['status', '--porcelain']) === ''; }
function currentBranch() { return git(['branch', '--show-current']); }
function isProtected(branch, integration) {
  return branch === 'main' || branch === integration || branch === 'dev' || branch === 'develop' || branch.startsWith('release/');
}

// ---------- generated files ----------
function ownerToken(admin) {
  if (admin.github) return `@${admin.github.replace(/^@/, '')}`;
  if (admin.email) return admin.email;
  return null;
}
export function buildCodeowners(manifest) {
  const owners = (manifest.baseAdmins || []).map(ownerToken).filter(Boolean);
  if (owners.length === 0) die(`${MANIFEST} has no baseAdmins`);
  const lines = [
    '# GENERATED by scripts/base-sync/base-sync.mjs from .pod/base-manifest.json — do not edit by hand.',
    '# Base-owned files: only base admins may approve changes. Change admins in POD-Base, then sync.',
    '',
  ];
  for (const p of manifest.baseOwned) {
    // CODEOWNERS uses gitignore-style patterns; anchor at repo root.
    const pattern = '/' + p.replace(/\/\*\*$/, '/').replace(/ /g, '\\ ');
    lines.push(`${pattern} ${owners.join(' ')}`);
  }
  return lines.join('\n') + '\n';
}

export function denyRulesFor(manifest) {
  // Edit(...) covers every built-in file-editing tool (Write, NotebookEdit, MultiEdit) and Bash
  // redirects; "/path" is anchored at the project root (Claude Code permissions docs).
  return manifest.baseOwned.map((p) => `Edit(/${p})`);
}
export function applySettingsLock(settings, manifest) {
  settings.permissions ??= {};
  settings.permissions.deny ??= [];
  const want = denyRulesFor(manifest);
  const deny = settings.permissions.deny.filter((r) => !want.includes(r));
  settings.permissions.deny = [...deny, ...want];
  settings[`$${LOCK_MARK}`] = `permissions.deny for base-owned files added by base-sync.mjs (base v${manifest.baseVersion}). Edit base files in POD-Base, not here.`;
  return settings;
}

function writeGenerated(manifest, dryRun) {
  const co = buildCodeowners(manifest);
  const settings = applySettingsLock(readJson(SETTINGS), manifest);
  if (dryRun) {
    console.log(`[dry-run] would write ${CODEOWNERS} (${manifest.baseOwned.length} rules) and add ${denyRulesFor(manifest).length} deny rules to ${SETTINGS}`);
    return;
  }
  fs.mkdirSync(path.dirname(CODEOWNERS), { recursive: true });
  fs.writeFileSync(CODEOWNERS, co);
  writeJson(SETTINGS, settings);
  console.log(`wrote ${CODEOWNERS} and the project lock in ${SETTINGS}`);
}

// ---------- commands ----------
async function cmdInit(args) {
  process.chdir(repoRoot());
  const dry = !!args['dry-run'];
  if (fs.existsSync(PROJECT_STATE)) die(`${PROJECT_STATE} already exists — this project is already initialized`);
  if (!fs.existsSync(MANIFEST)) die(`${MANIFEST} not found — is this repo created from POD-Base?`);
  const manifest = readJson(MANIFEST);
  const base = normalizeRepoUrl(manifest.baseRepo);

  // 1. Remotes: a `git clone` of POD-Base still points at POD-Base. Re-point it at the project's own repo.
  const newOrigin = args['new-origin'];
  if (newOrigin === true) die('--new-origin needs the URL of the new (empty) project repo');
  if (newOrigin && normalizeRepoUrl(newOrigin) === base) die(`--new-origin ${newOrigin} is POD-Base itself — give the new project's repo URL`);
  const remotes = git(['remote']).split('\n').filter(Boolean);
  const podRemotes = remotes.filter((r) => normalizeRepoUrl(git(['remote', 'get-url', r])) === base);
  // A --dry-run may preview without the URL or the details; the real run still needs both.
  const pendingOrigin = podRemotes.length > 0 && !newOrigin && dry;
  if (podRemotes.length && !newOrigin && !dry) {
    die(`this repo was cloned from POD-Base (remote "${podRemotes.join('", "')}" points at ${manifest.baseRepo}).\n` +
      'Create an empty GitHub repo for the project, then re-run with: --new-origin <new-project-repo-url>');
  }

  // 2. Project details: --details file, interactive prompts, or --no-details (pod-admin already filled them).
  const details = await loadDetails(args);
  const pendingDetails = details === undefined;
  if (details) {
    const approvers = currentApprovers();
    // Every role keeps a row (in the standard order); roles missing from the details stay pending.
    const given = new Map(details.team.map((m) => [m.code, m]));
    details.team = TEAM_ROLES.map(([role, code]) => given.get(code) || { role, code, name: '', handle: '' })
      .concat(details.team.filter((m) => !TEAM_ROLES.some(([, c]) => c === m.code)))
      .map((m) => ({ ...m, approver: m.approver ?? approvers[m.code] ?? '', backup: m.backup ?? '' }));
  }
  const flagIntegration = args['integration-branch'];
  if (flagIntegration && !['dev', 'develop'].includes(flagIntegration)) die('--integration-branch must be dev or develop');
  if (flagIntegration && details && flagIntegration !== details.integration) {
    die(`--integration-branch ${flagIntegration} differs from the details (integration: ${details.integration}) — use one value`);
  }
  const integration = flagIntegration || details?.integration || (pendingDetails ? '<dev|develop>' : null);
  if (!integration) die('--integration-branch dev|develop is required with --no-details');

  // 3. Branch: never change files on a protected branch. Create the init work branch instead.
  const branch = currentBranch();
  let workBranch = branch;
  if (isProtected(branch, integration)) {
    if (!details && !pendingDetails) die(`on protected branch "${branch}" — switch to a work branch first`);
    workBranch = `chore/${details ? details.code : '<CODE>'}-INIT-project-setup`;
    if (details && gitOk(['rev-parse', '--verify', '-q', `refs/heads/${workBranch}`])) die(`branch ${workBranch} already exists — switch to it, or delete it first`);
    if (dry) console.log(`[dry-run] would create and switch to branch ${workBranch} (now on protected "${branch}")`);
    else { git(['switch', '-q', '-c', workBranch]); console.log(`created and switched to branch ${workBranch}`); }
  }

  // 4. Remote change (after all checks, so a refused run leaves the remotes alone).
  if (newOrigin) {
    for (const r of podRemotes.filter((r) => r !== 'origin')) {
      if (dry) console.log(`[dry-run] would remove POD-Base remote "${r}"`);
      else { git(['remote', 'remove', r]); console.log(`removed POD-Base remote "${r}"`); }
    }
    const verb = remotes.includes('origin') ? 'set-url' : 'add';
    if (dry) console.log(`[dry-run] would ${verb === 'add' ? 'add' : 'set'} remote "origin" to ${newOrigin}`);
    else { git(['remote', verb, 'origin', newOrigin]); console.log(`remote "origin" is now ${newOrigin}`); }
  } else if (pendingOrigin) {
    console.log(`[dry-run] would replace the POD-Base remote(s) "${podRemotes.join('", "')}" with origin = <new-project-repo-url> (the real run needs --new-origin <url>)`);
  }

  // 5. Fill the project's own details and keep them on record.
  if (details) {
    applyDetails(details, dry);
    if (dry) console.log(`[dry-run] would write ${SETUP_FILE}`);
    else { writeJson(SETUP_FILE, details); git(['add', '--', SETUP_FILE]); console.log(`wrote ${SETUP_FILE}`); }
  } else if (pendingDetails) {
    console.log(`[dry-run] would fill ${Object.values(PROJECT_FILES).join(', ')} and write ${SETUP_FILE} from the project details (the real run asks for them, or reads --details <file>)`);
  } else {
    console.log('--no-details: CLAUDE.md, PROJECT_CONFIG.md, TEAM.md and PROJECT_STATE.md left as they are');
  }

  const baseOnly = git(['ls-files', '-z']).split('\0').filter((f) => f && matchesAny(f, manifest.baseOnly || []));
  for (let i = 0; i < baseOnly.length; i += 50) {
    const batch = baseOnly.slice(i, i + 50);
    if (!dry) git(['rm', '-q', '--', ...batch]);
    for (const f of batch) console.log(`${dry ? '[dry-run] would remove' : 'removed'} base-only file: ${f}`);
  }
  for (const f of manifest.clearOnInit || []) {
    if (!fs.existsSync(f)) continue;
    const before = fs.readFileSync(f, 'utf8');
    const after = clearLogRows(before);
    if (after === before) continue;
    if (dry) console.log(`[dry-run] would clear this repo's records from: ${f}`);
    else { fs.writeFileSync(f, after); git(['add', '--', f]); console.log(`cleared records from: ${f}`); }
  }
  writeGenerated(manifest, dry);
  const state = {
    baseRepo: manifest.baseRepo,
    baseVersion: manifest.baseVersion,
    integrationBranch: integration,
    createdAt: today(),
    lastSyncedAt: null,
  };
  if (dry) console.log(`[dry-run] would write ${PROJECT_STATE}: ${JSON.stringify(state)}`);
  else { writeJson(PROJECT_STATE, state); console.log(`wrote ${PROJECT_STATE}`); }

  const id = details ? `${details.code}-INIT` : pendingDetails ? '<CODE>-INIT' : 'TASK-###';
  console.log('\nNext (a person runs these — the script never commits or pushes):');
  console.log('  git status                     # review the changes');
  if (newOrigin || pendingOrigin) {
    console.log('  git push -u origin main');
    console.log(`  git show-ref -q --verify refs/heads/${integration} || git branch ${integration} main`);
    console.log(`  git push -u origin ${integration}`);
  }
  console.log(`  git add -A && git commit -m "chore(base): initialize project${details ? ' ' + details.code : ''} [${id}]"`);
  console.log(`  git push -u origin ${workBranch}`);
  console.log(`  gh pr create --base ${integration} --title "${id}: Initialize project${details ? ' ' + details.project : ''}"`);
  console.log('Then turn on "Require review from Code Owners" and the base-files-guard required check.');
  if (dry) console.log('\n[dry-run] nothing changed.');
}

function cmdSync(args) {
  process.chdir(repoRoot());
  const to = args.to;
  const task = args.task;
  const dry = !!args['dry-run'];
  if (!to || !/^\d+\.\d+\.\d+$/.test(to)) die('--to X.Y.Z is required');
  if (!task || !/^TASK-\d+$/.test(task)) die('--task TASK-### is required');
  if (!fs.existsSync(PROJECT_STATE)) die(`${PROJECT_STATE} not found — run "init" first (this looks like the base repo itself)`);
  const state = readJson(PROJECT_STATE);
  if (state.baseVersion === to) die(`already on base v${to}`);
  if (!isClean()) die('working tree is not clean — commit or stash first');

  const integration = state.integrationBranch;
  const newTag = `base-v${to}`;
  const oldTag = `base-v${state.baseVersion}`;
  console.log(`fetching ${newTag} and ${oldTag} from ${state.baseRepo} (no remote is added)`);
  try {
    git(['fetch', '--no-tags', '-q', state.baseRepo, `+refs/tags/${newTag}:${TMP_NEW}`, `+refs/tags/${oldTag}:${TMP_OLD}`], { stdio: ['ignore', 'pipe', 'inherit'] });
  } catch {
    die(`could not fetch ${newTag}/${oldTag}. You need read access to POD-Base (base admins only), and both tags must exist.`);
  }
  try {
    const newManifest = JSON.parse(git(['show', `${TMP_NEW}:${MANIFEST}`]));
    const oldFiles = git(['ls-tree', '-r', '--name-only', TMP_OLD]).split('\n').filter(Boolean);
    const newFiles = git(['ls-tree', '-r', '--name-only', TMP_NEW]).split('\n').filter(Boolean);
    const generated = Object.keys(newManifest.generated || {}).filter((f) => f !== SETTINGS);
    const owned = (f) => matchesAny(f, newManifest.baseOwned) && !generated.includes(f) && !matchesAny(f, newManifest.baseOnly || []);
    const toCopy = newFiles.filter(owned);
    const toDelete = oldFiles.filter((f) => owned(f) && !newFiles.includes(f) && fs.existsSync(f));
    const mergeFiles = newManifest.mergeOnSync.filter((f) => git(['diff', '--name-only', TMP_OLD, TMP_NEW, '--', f]) !== '');

    console.log(`\nbase v${state.baseVersion} -> v${to}`);
    console.log(`  base-owned files to replace: ${toCopy.length}`);
    console.log(`  base-owned files to delete:  ${toDelete.length}${toDelete.length ? '\n    ' + toDelete.join('\n    ') : ''}`);
    console.log(`  merge-on-sync files changed in base: ${mergeFiles.length}${mergeFiles.length ? '\n    ' + mergeFiles.join('\n    ') : ''}`);
    if (dry) {
      console.log('\n[dry-run] nothing changed.');
      return;
    }

    const branch = `chore/${task}-base-sync-v${to}`;
    if (!gitOk(['rev-parse', '--verify', '-q', `origin/${integration}`])) die(`origin/${integration} not found — git fetch origin first`);
    git(['switch', '-q', '-c', branch, `origin/${integration}`]);
    console.log(`\ncreated branch ${branch} from origin/${integration}`);

    if (toCopy.length) git(['checkout', TMP_NEW, '--', ...toCopy]);
    if (toDelete.length) git(['rm', '-q', '--', ...toDelete]);

    const patchDir = `.pod/sync/v${to}`;
    const conflicts = [];
    for (const f of mergeFiles) {
      const patch = git(['diff', '--binary', TMP_OLD, TMP_NEW, '--', f]) + '\n';
      const patchFile = path.join(patchDir, f.replace(/[\\/]/g, '__') + '.patch');
      fs.mkdirSync(patchDir, { recursive: true });
      fs.writeFileSync(patchFile, patch);
      try {
        execFileSync('git', ['apply', '--3way', '--index', patchFile], { stdio: 'pipe' });
        fs.rmSync(patchFile);
        console.log(`merged base change into ${f}`);
      } catch {
        conflicts.push({ f, patchFile });
      }
    }
    if (fs.existsSync(patchDir) && fs.readdirSync(patchDir).length === 0) fs.rmSync(patchDir, { recursive: true });

    writeGenerated(newManifest, false);
    writeJson(PROJECT_STATE, { ...state, baseVersion: to, lastSyncedAt: today() });
    git(['add', '-A', '--', ...new Set([...toCopy, CODEOWNERS, SETTINGS, PROJECT_STATE, '.pod/sync'].filter((f) => fs.existsSync(f)))]);

    if (conflicts.length) {
      console.log('\nMANUAL MERGE NEEDED — these files changed in the base and in this project:');
      for (const c of conflicts) console.log(`  ${c.f}   (base change: ${c.patchFile})`);
      console.log('Resolve them, delete the .patch files, then commit:');
      console.log(`  git commit -m "chore(base): sync POD base to v${to} [${task}]"`);
    } else {
      git(['commit', '-q', '-m', `chore(base): sync POD base to v${to} [${task}]`]);
      console.log(`\ncommitted: chore(base): sync POD base to v${to} [${task}]`);
    }
    const changelog = gitOk(['cat-file', '-e', `${TMP_NEW}:BASE_CHANGELOG.md`]) ? git(['show', `${TMP_NEW}:BASE_CHANGELOG.md`]) : '';
    const section = changelog.split(/^## /m).find((s) => s.startsWith(`v${to}`) || s.startsWith(`[${to}]`) || s.startsWith(to));
    if (section) console.log(`\n--- BASE_CHANGELOG v${to} ---\n## ${section.trim()}\n`);
    console.log('Next (a person runs these — the script never pushes or merges):');
    console.log(`  git push -u origin ${branch}`);
    console.log(`  gh pr create --base ${integration} --title "${task}: Sync POD base to v${to}"`);
  } finally {
    gitOk(['update-ref', '-d', TMP_NEW]);
    gitOk(['update-ref', '-d', TMP_OLD]);
  }
}

function cmdCheck(args) {
  process.chdir(repoRoot());
  const base = args.base;
  const author = String(args.author || '').replace(/^@/, '').toLowerCase();
  if (!base) die('--base <ref> is required');
  if (!fs.existsSync(PROJECT_STATE)) {
    console.log('base-files-guard: this is the POD-Base repo (no .pod/base.json). Base files are protected here by CODEOWNERS and branch protection. Pass.');
    return;
  }
  // Read the rules from the target branch, so a PR cannot unprotect itself by editing the manifest.
  let manifest;
  try { manifest = JSON.parse(git(['show', `${base}:${MANIFEST}`])); } catch { manifest = readJson(MANIFEST); }
  // --no-renames: a rename must list the old path too, or moving a base file out of a base folder would pass.
  const changed = git(['diff', '--name-only', '--no-renames', `${base}...HEAD`]).split('\n').filter(Boolean);
  // baseOnly paths are not shipped to projects (init removes them), so they are not base-owned there.
  const hits = changed.filter((f) => matchesAny(f, manifest.baseOwned) && !matchesAny(f, manifest.baseOnly || []));
  if (hits.length === 0) {
    console.log(`base-files-guard: ${changed.length} changed file(s), none base-owned. Pass.`);
    return;
  }
  const admins = (manifest.baseAdmins || []).map((a) => (a.github || '').replace(/^@/, '').toLowerCase()).filter(Boolean);
  if (author && admins.includes(author)) {
    console.log(`base-files-guard: ${hits.length} base-owned file(s) changed by base admin @${author}. Pass (code-owner review still required).`);
    return;
  }
  if (isGeneratedInitOnly(base, hits)) {
    console.log(`base-files-guard: project init PR — ${hits.join(', ')} match exactly what init generates from the target branch's manifest. Pass.`);
    return;
  }
  console.error('base-files-guard: FAIL — this PR changes base-owned files:');
  for (const f of hits) console.error(`  ${f}`);
  console.error(`PR author: ${author || '(unknown)'}. Only base admins may change these files (.pod/base-manifest.json → baseAdmins).`);
  if (admins.length < (manifest.baseAdmins || []).length) {
    console.error('Note: some baseAdmins have no "github" login set, so they cannot be recognised here. Fill it in POD-Base and sync.');
  }
  console.error('Fix the file in POD-Base instead and pull it in with a base sync, or ask a base admin.');
  process.exit(1);
}

// The first init PR (the target branch has no .pod/base.json yet) must write CODEOWNERS and the settings lock,
// and it is usually opened by the PM / OPS, not a base admin. Allow it only when those are the sole base-owned
// changes and their content is exactly what init generates from the TARGET branch's manifest and settings.
export function isGeneratedInitOnly(base, hits) {
  const show = (p) => { try { return git(['show', `${base}:${p}`]); } catch { return null; } };
  if (show(PROJECT_STATE) !== null) return false;
  if (!hits.every((f) => f === CODEOWNERS || f === SETTINGS)) return false;
  let manifest, targetSettings, headSettings;
  try {
    manifest = JSON.parse(show(MANIFEST));
    targetSettings = JSON.parse(show(SETTINGS) ?? '{}');
    headSettings = JSON.parse(git(['show', `HEAD:${SETTINGS}`]));
  } catch { return false; }
  if (!manifest || !Array.isArray(manifest.baseOwned)) return false;
  const lf = (s) => String(s).replace(/\r\n/g, '\n');
  if (hits.includes(CODEOWNERS)) {
    let head; try { head = git(['show', `HEAD:${CODEOWNERS}`]); } catch { return false; }
    if (lf(head).trimEnd() !== lf(buildCodeowners(manifest)).trimEnd()) return false;
  }
  if (hits.includes(SETTINGS)) {
    if (JSON.stringify(headSettings) !== JSON.stringify(applySettingsLock(targetSettings, manifest))) return false;
  }
  return true;
}

function cmdCodeowners(args) {
  process.chdir(repoRoot());
  const manifest = readJson(MANIFEST);
  const co = buildCodeowners(manifest);
  if (args.write) { fs.writeFileSync(CODEOWNERS, co); console.log(`wrote ${CODEOWNERS}`); }
  else process.stdout.write(co);
}

function cmdListOwned() {
  process.chdir(repoRoot());
  const manifest = readJson(MANIFEST);
  for (const p of manifest.baseOwned) console.log(p);
}

// ---------- main ----------
const isMain = process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  const commands = { init: cmdInit, sync: cmdSync, check: cmdCheck, codeowners: cmdCodeowners, 'list-owned': cmdListOwned };
  if (!commands[cmd]) {
    console.log('usage: base-sync.mjs <init|sync|check|codeowners|list-owned> [options] — see scripts/base-sync/README.md');
    process.exit(cmd ? 1 : 0);
  }
  Promise.resolve()
    .then(() => commands[cmd](args))
    .catch((e) => die(e?.message || String(e)));
}
