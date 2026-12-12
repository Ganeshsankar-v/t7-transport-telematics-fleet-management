#!/usr/bin/env node
// Release notes generator: build notes for QA (dev / uat deploys) and release notes for production.
//
//   node scripts/release-notes/generate-release-notes.mjs --type build   --to <sha> --env dev|uat --app web|api|mobile [options]
//   node scripts/release-notes/generate-release-notes.mjs --type release --to <sha> --env production --app <app> --version REL-x.y.z [options]
//
// Options:
//   --from <ref>        previous deployed commit or tag. Default: the nearest v* tag before --to; none = whole history.
//   --image-tag <tag>   image tag or mobile version/build number, as shown in the notes
//   --image-digest <d>  image digest
//   --build-id <id>     CI run number or mobile build number
//   --run-url <url>     CI run link
//   --board <file>      TASK_BOARD.md to read (default: docs/sprint/TASK_BOARD.md)
//   --approvals <file>  APPROVALS_LOG.md to read (default: docs/governance/APPROVALS_LOG.md)
//   --out <file>        write here (default: stdout)
//   --summary           print a short plain-text summary instead (used as the release tag message)
//
// Facts come only from git history, docs/sprint/TASK_BOARD.md, docs/governance/APPROVALS_LOG.md and CLAUDE.md
// in the checked-out tree. Anything it cannot find is written as "Not available" - never guessed.
// No dependencies. Node 18+. See scripts/release-notes/README.md.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const TEMPLATES = {
  build: 'docs/templates/ops/supporting/build-notes.md',
  release: 'docs/templates/ops/supporting/release-notes.md',
};
const TASK_BOARD = 'docs/sprint/TASK_BOARD.md';
const APPROVALS_LOG = 'docs/governance/APPROVALS_LOG.md';
const NA = 'Not available';
const ID_RE = /\b(TASK|DEF|CR)-\d+\b/g;
const MIGRATION_RE = /(^|\/)(migrations?|db\/migrate)\//i;

// ---------- helpers ----------
function git(args) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }).trimEnd();
}
function gitOk(args) {
  try { git(args); return true; } catch { return false; }
}
function die(msg) { console.error(`release-notes: ${msg}`); process.exit(1); }
function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) die(`unexpected argument "${a}"`);
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) out[key] = true;
    else { out[key] = next; i++; }
  }
  return out;
}
function readIfExists(file) { return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null; }
function cell(s) { return String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim(); }
function uniq(list) { return [...new Set(list)]; }
function idSort(a, b) {
  const [pa, na] = a.split('-'); const [pb, nb] = b.split('-');
  return pa === pb ? Number(na) - Number(nb) : pa.localeCompare(pb);
}

// Rows of the first markdown table whose header row contains `firstHeader` (exact text of the first column).
export function tableRows(markdown, firstHeader) {
  if (!markdown) return [];
  const lines = markdown.split(/\r?\n/);
  const rows = [];
  let header = null;
  for (const line of lines) {
    if (!line.trim().startsWith('|')) { if (header) break; continue; }
    const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim());
    if (!header) { if (cells[0] === firstHeader) header = cells; continue; }
    if (cells.every((c) => /^:?-{3,}:?$/.test(c) || c === '')) continue;
    const row = {};
    header.forEach((h, i) => { row[h] = cells[i] ?? ''; });
    rows.push(row);
  }
  return rows;
}

function projectField(claudeMd, label) {
  const row = tableRows(claudeMd, 'Field').find((r) => r.Field === label);
  const v = row?.Value ?? '';
  return !v || v.includes('{{') ? NA : v;
}

// ---------- git ----------
export function resolveFrom(from, to) {
  if (from) {
    if (!gitOk(['cat-file', '-e', `${from}^{commit}`])) die(`--from ${from} is not a commit in this clone (fetch-depth 0 needed?)`);
    return { ref: from, note: '' };
  }
  try {
    const tag = git(['describe', '--tags', '--abbrev=0', '--match', 'v[0-9]*', `${to}^`]);
    return { ref: tag, note: `previous deployment not known - changes since tag ${tag}` };
  } catch {
    return { ref: '', note: 'previous deployment not known and no v* tag yet - all commits up to this build' };
  }
}

export function collectCommits(from, to) {
  const range = from ? `${from}..${to}` : to;
  const SEP = '\x1e'; const FS = '\x1f';
  const raw = git(['log', '--no-color', `--format=%H${FS}%h${FS}%an${FS}%aI${FS}%s${FS}%b${SEP}`, range]);
  return raw.split(SEP).map((r) => r.replace(/^\s+/, '')).filter(Boolean).map((r) => {
    const [sha, short, author, date, subject, body = ''] = r.split(FS);
    // IDs from the subject (commit convention, PR title, merge branch name) and from [ID] in the body (squash merges).
    const bracketed = [...body.matchAll(/\[((?:TASK|DEF|CR)-\d+)\]/g)].map((m) => m[1]);
    const ids = uniq([...(subject.match(ID_RE) || []), ...bracketed]);
    return { sha, short, author, date: date.slice(0, 10), subject, ids };
  });
}

function changedFiles(from, to) {
  try {
    const out = from ? git(['diff', '--name-only', from, to]) : git(['ls-tree', '-r', '--name-only', to]);
    return out ? out.split('\n') : [];
  } catch { return []; }
}

// ---------- render ----------
export function build(opts) {
  const type = opts.type;
  const to = git(['rev-parse', `${opts.to}^{commit}`]);
  const { ref: from, note: fromNote } = resolveFrom(opts.from, to);
  const commits = collectCommits(from, to);
  const files = changedFiles(from, to);
  const migrations = files.filter((f) => MIGRATION_RE.test(f));

  const board = tableRows(readIfExists(opts.board || TASK_BOARD), 'Task');
  const boardById = new Map(board.map((r) => [r.Task, r]));
  const ids = uniq(commits.flatMap((c) => c.ids)).sort(idSort);
  const of = (prefix) => ids.filter((id) => id.startsWith(`${prefix}-`));
  const commitsFor = (id) => commits.filter((c) => c.ids.includes(id)).map((c) => c.short).join(', ');
  const untraced = commits.filter((c) => c.ids.length === 0);

  const tasks = of('TASK');
  const defs = of('DEF');
  const crs = of('CR');

  const taskRows = tasks.length
    ? tasks.map((id) => {
      const r = boardById.get(id);
      return r
        ? `| ${id} | ${cell(r.Title)} | ${cell(r['REQ / AC']) || NA} | ${cell(r['Owner role']) || NA} | ${cell(r.Status) || NA} | ${commitsFor(id)} |`
        : `| ${id} | Not on TASK_BOARD.md | ${NA} | ${NA} | ${NA} | ${commitsFor(id)} |`;
    }).join('\n')
    : '| None | | | | | |';
  const idRows = (list) => (list.length
    ? list.map((id) => `| ${id} | ${cell(commits.find((c) => c.ids.includes(id)).subject)} | ${commitsFor(id)} |`).join('\n')
    : '| None | | |');
  const reqs = uniq(tasks.flatMap((id) => (boardById.get(id)?.['REQ / AC'] || '').match(/\b(REQ-(?:FR|NFR)-\d+|AC-\d+)\b/g) || [])).sort();
  const untracedRows = untraced.length
    ? untraced.map((c) => `| ${c.short} | ${cell(c.subject)} | ${cell(c.author)} | ${c.date} |`).join('\n')
    : '| None | | | |';

  const approvals = type === 'release'
    ? tableRows(readIfExists(opts.approvals || APPROVALS_LOG), 'Date').filter((r) => {
      const words = Object.values(r)[1]?.split(/[\s,;:()/]+/) || [];
      return words.includes(opts.version);
    })
    : [];
  const approvalRows = approvals.length
    ? approvals.map((r) => `| ${Object.values(r).map(cell).join(' | ')} |`).join('\n')
    : `| ${NA} | | | | | |`;

  if (opts.summary) {
    const line = (label, list) => `${label}: ${list.length ? list.join(', ') : 'none'}`;
    return [
      `${type === 'release' ? opts.version : 'Build'} - ${opts.app} - ${to.slice(0, 12)}`,
      line('Tasks', tasks), line('Defects fixed', defs), line('Change requests', crs),
      `Commits: ${commits.length} (${untraced.length} without a TASK/DEF/CR ID)`,
      `Range: ${from || '(start of history)'}..${to.slice(0, 12)}`,
      opts['run-url'] ? `Run: ${opts['run-url']}` : '',
    ].filter(Boolean).join('\n') + '\n';
  }

  const claudeMd = readIfExists('CLAUDE.md');
  const values = {
    PROJECT: projectField(claudeMd, 'Project'),
    PROJECT_CODE: projectField(claudeMd, 'Project code (ID prefix)'),
    RELEASE: opts.version || NA,
    APP: opts.app,
    ENVIRONMENT: opts.env,
    COMMIT: to,
    COMMIT_SHORT: to.slice(0, 7),
    IMAGE_TAG: opts['image-tag'] || NA,
    IMAGE_DIGEST: opts['image-digest'] || NA,
    BUILD_ID: opts['build-id'] || NA,
    RUN_URL: opts['run-url'] || NA,
    GENERATED_AT: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
    FROM: from || '(start of history)',
    FROM_NOTE: fromNote ? ` (${fromNote})` : '',
    COMMIT_COUNT: String(commits.length),
    UNTRACED_COUNT: String(untraced.length),
    TASK_ROWS: taskRows,
    DEF_ROWS: idRows(defs),
    CR_ROWS: idRows(crs),
    REQ_LIST: reqs.length ? reqs.join(', ') : 'None found on TASK_BOARD.md for these tasks',
    MIGRATION_LIST: migrations.length ? migrations.map((f) => `- \`${f}\``).join('\n') : '- None in this range',
    UNTRACED_ROWS: untracedRows,
    APPROVAL_ROWS: approvalRows,
  };

  const template = readIfExists(TEMPLATES[type]);
  if (!template) die(`template ${TEMPLATES[type]} not found - run from the repository root`);
  // Only the generated body is filled: everything from the "<!-- generated -->" marker on.
  const body = template.split('<!-- generated -->')[1];
  if (body === undefined) die(`${TEMPLATES[type]} has no "<!-- generated -->" marker`);
  const missing = new Set();
  const out = body.replace(/%%([A-Z_]+)%%/g, (_, key) => {
    if (!(key in values)) { missing.add(key); return NA; }
    return values[key];
  });
  if (missing.size) console.error(`release-notes: unknown placeholders in template: ${[...missing].join(', ')}`);
  return out.replace(/^\s+/, '');
}

// ---------- main ----------
function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!['build', 'release'].includes(opts.type)) die('--type must be build or release');
  if (!opts.to || opts.to === true) die('--to <commit> is required');
  if (!['web', 'api', 'mobile'].includes(opts.app)) die('--app must be web, api or mobile');
  if (!['dev', 'uat', 'production', 'testing'].includes(opts.env)) die('--env must be dev, uat, production or testing');
  if (opts.type === 'release') {
    if (!/^REL-\d+\.\d+\.\d+$/.test(opts.version || '')) die('--version REL-x.y.z is required for --type release');
  } else if (opts.version && !/^REL-\d+\.\d+\.\d+$/.test(opts.version)) die('--version must look like REL-x.y.z');
  for (const k of ['from', 'board', 'approvals', 'out']) if (opts[k] === true) die(`--${k} needs a value`);

  const text = build(opts);
  if (opts.out && opts.out !== true) {
    fs.mkdirSync(path.dirname(opts.out), { recursive: true });
    fs.writeFileSync(opts.out, text);
    console.error(`release-notes: wrote ${opts.out}`);
  } else process.stdout.write(text);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
