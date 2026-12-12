// Tests for the WS39 project-detail fillers in base-sync.mjs, run against this repo's real
// CLAUDE.md / PROJECT_CONFIG.md / TEAM.md / PROJECT_STATE.md. Run: node --test scripts/base-sync/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PROJECT_FILES, TEAM_ROLES, DETAIL_DEFAULTS, setRow, fillClaudeMd, fillProjectConfig, fillTeamMd, fillProjectState, validateDetails,
} from './base-sync.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const details = {
  ...DETAIL_DEFAULTS,
  client: 'Acme Retail', project: 'Shop | Online', code: 'SHOP', integration: 'dev', deliveryMode: 'solo',
  team: TEAM_ROLES.map(([role, code]) => ({ role, code, name: code === 'PM' ? 'Pat Example' : '', handle: code === 'PM' ? 'pat-ex' : '', approver: 'No', backup: '' })),
};

test('fillClaudeMd sets every project-table row and escapes pipes', () => {
  const out = fillClaudeMd(read(PROJECT_FILES.claude), details);
  assert.match(out, /^\| Client \| Acme Retail \|$/m);
  assert.match(out, /^\| Project \| Shop \\\| Online \|$/m);
  assert.match(out, /^\| Project code \(ID prefix\) \| SHOP \|$/m);
  assert.match(out, /^\| Database \| PostgreSQL \|$/m);
  assert.match(out, /^\| Integration branch \| dev \|$/m);
  assert.match(out, /^\| Environments \| local, staging, production \|$/m);
});

test('fillProjectConfig sets delivery_mode and keeps the comment', () => {
  const out = fillProjectConfig(read(PROJECT_FILES.config), details);
  assert.match(out, /^delivery_mode: solo[ \t]+# team \| solo/m);
  assert.equal((out.match(/^delivery_mode:/gm) || []).length, 1);
});

test('fillTeamMd writes one row per role and drops the PROVISIONAL note', () => {
  const before = read(PROJECT_FILES.team);
  const out = fillTeamMd(before, details.team);
  assert.match(out, /^\| Project Manager \| PM \| Pat Example \| pat-ex \| No \|  \|$/m);
  assert.match(out, /^\| Client contact \| CLIENT \|  \| _\(pending\)_ \|/m);
  assert.doesNotMatch(out, /PROVISIONAL/);
  const rows = out.split(/\r?\n/).filter((l) => TEAM_ROLES.some(([, c]) => l.startsWith('| ') && l.split('|')[2]?.trim() === c));
  assert.equal(rows.length, TEAM_ROLES.length);
  // text outside the table is untouched
  assert.equal(out.split(/\r?\n/)[0], before.split(/\r?\n/)[0]);
});

test('fillProjectState sets Project and Last updated', () => {
  const out = fillProjectState(read(PROJECT_FILES.state), details, '2026-12-08');
  assert.match(out, /^\| Project \| Shop \\\| Online \(SHOP\) \|$/m);
  assert.match(out, /^\| Last updated \| 2026-12-08 by BA \|$/m);
});

test('setRow throws on a missing row', () => {
  assert.throws(() => setRow('| A | b |\n', 'Missing', 'x'), /not found/);
});

test('validateDetails', () => {
  assert.deepEqual(validateDetails(details), []);
  const bad = validateDetails({ ...details, code: 'shop', integration: 'main', deliveryMode: 'x', client: '', team: [] });
  assert.equal(bad.length, 5);
  assert.ok(bad.some((e) => /PM/.test(e)));
});

// ---------- base-files-guard: the first init PR (WS39) ----------
import os from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { buildCodeowners, applySettingsLock } from './base-sync.mjs';

const SCRIPT = path.join(ROOT, 'scripts', 'base-sync', 'base-sync.mjs');
const MINI = {
  baseRepo: 'https://github.com/example/pod-base', baseVersion: '0.1.0',
  baseOwned: ['.claude/rules/**', '.claude/settings.json', '.github/CODEOWNERS'], baseOnly: [],
  baseAdmins: [{ name: 'A', email: 'a@example.test' }],
};

// develop = template state (no .pod/base.json); HEAD = a work branch with `change` applied on top of what init writes.
function guardRepo({ targetInitialized = false, change = () => {} } = {}) {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-guard-'));
  const g = (...a) => execFileSync('git', ['-C', repo, ...a], { stdio: 'ignore' });
  const put = (rel, text) => { fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true }); fs.writeFileSync(path.join(repo, rel), text); };
  g('init', '-q', '-b', 'develop'); g('config', 'user.email', 't@example.test'); g('config', 'user.name', 'T'); g('config', 'core.autocrlf', 'false');
  put('.pod/base-manifest.json', JSON.stringify(MINI, null, 2) + '\n');
  put('.claude/settings.json', JSON.stringify({ hooks: {} }, null, 2) + '\n');
  put('.claude/rules/00.md', 'rule\n');
  if (targetInitialized) put('.pod/base.json', '{}\n');
  g('add', '-A'); g('commit', '-qm', 'template');
  g('switch', '-qc', 'work');
  put('.github/CODEOWNERS', buildCodeowners(MINI));
  put('.claude/settings.json', JSON.stringify(applySettingsLock({ hooks: {} }, MINI), null, 2) + '\n');
  put('.pod/base.json', '{"baseVersion":"0.1.0"}\n');
  change(put);
  g('add', '-A'); g('commit', '-qm', 'init');
  return repo;
}
const guard = (repo) => {
  const r = spawnSync(process.execPath, [SCRIPT, 'check', '--base', 'develop', '--author', 'pm-not-admin'], { cwd: repo, encoding: 'utf8' });
  fs.rmSync(repo, { recursive: true, force: true });
  return r.status;
};

test('check: first init PR with exactly the generated CODEOWNERS and lock passes for a non-admin', () => {
  assert.equal(guard(guardRepo()), 0);
});
test('check: init PR with a hand-edited CODEOWNERS fails', () => {
  assert.equal(guard(guardRepo({ change: (put) => put('.github/CODEOWNERS', buildCodeowners(MINI) + '/apps/ @someone\n') })), 1);
});
test('check: init PR that also changes another base file fails', () => {
  assert.equal(guard(guardRepo({ change: (put) => put('.claude/rules/00.md', 'changed\n') })), 1);
});
test('check: generated files changed after the project is initialized fail', () => {
  assert.equal(guard(guardRepo({ targetInitialized: true })), 1);
});
