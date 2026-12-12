// WS42: dispatcher adapter + CI runner, driven as processes (direct invocation, not a live Claude Code event).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOOKS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let repo, state, copy;
const git = (...a) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const env = () => ({ ...process.env, CLAUDE_PROJECT_DIR: repo, POD_HOOK_STATE_DIR: state, POD_QUERY_POPUP: '0' });
const run = (hooksDir, script, payload, arg) =>
  spawnSync(process.execPath, [path.join(hooksDir, script), ...(arg ? [arg] : [])], { input: JSON.stringify(payload), env: env(), encoding: 'utf8' });
const write = (rel, t) => { fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true }); fs.writeFileSync(path.join(repo, rel), t); };
const PRE = (file) => ({ session_id: 's1', tool_name: 'Write', tool_input: { file_path: path.join(repo, file), content: 'BAD' } });

before(() => {
  repo = fs.mkdtempSync(path.join(os.tmpdir(), 'ws42-d-'));
  state = path.join(repo, '.state');
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 't@example.invalid');
  git('config', 'user.name', 'T');
  write('.gitignore', '.state/\n');
  write('docs/governance/PROJECT_CONFIG.md', 'delivery_mode: solo\n');
  write('a.txt', 'ok\n');
  git('add', '-A'); git('commit', '-qm', 'init');
  // copy of the hooks with a test validator registered
  copy = path.join(repo, '.hookscopy');
  fs.cpSync(HOOKS, copy, { recursive: true, filter: (s) => !/tests|\.session-state|logs/.test(path.relative(HOOKS, s)) });
  const reg = path.join(copy, 'roles', 'registry.mjs');
  fs.writeFileSync(reg, fs.readFileSync(reg, 'utf8').replace('export const ENGINE_VALIDATORS = [];',
    `export const ENGINE_VALIDATORS = [
  { id: 'T-bad', mandatory: true, run: (_c, cs) => cs.files.filter((f) => f.content === 'BAD').map((f) => ({ validator: 'T-bad', code: 'BAD', severity: 'block', path: f.path, message: 'bad content', gap: null, fix: null })) },
  { id: 'T-gd', gd: 'GD-99', run: (_c, cs) => cs.files.filter((f) => f.path === 'gd.txt').map((f) => ({ validator: 'T-gd', code: 'GD', severity: 'block', path: f.path, message: 'pending policy', gap: null, fix: null })) },
  { id: 'T-throw', mandatory: true, run: (_c, cs) => { if (cs.files.some((f) => f.path === 'throw.txt')) throw new Error('boom'); return []; } },
];`));
});
after(() => fs.rmSync(repo, { recursive: true, force: true }));

test('shipped registry has no engine validators and no approved GD: dispatcher behaviour is unchanged', () => {
  const r = run(HOOKS, 'role-dispatch.mjs', PRE('a.txt'), 'PreToolUse');
  assert.equal(r.status, 0, r.stderr);
});

test('registered validator blocks a PreToolUse write (exit 2) and passes clean content', () => {
  const bad = run(copy, 'role-dispatch.mjs', PRE('b.txt'), 'PreToolUse');
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /T-bad\/BAD/);
  const ok = run(copy, 'role-dispatch.mjs', { ...PRE('b.txt'), tool_input: { file_path: path.join(repo, 'b.txt'), content: 'fine' } }, 'PreToolUse');
  assert.equal(ok.status, 0, ok.stderr);
});

test('validator depending on a pending GD does not block', () => {
  const r = run(copy, 'role-dispatch.mjs', { ...PRE('gd.txt'), tool_input: { file_path: path.join(repo, 'gd.txt'), content: 'x' } }, 'PreToolUse');
  assert.equal(r.status, 0, r.stderr);
});

test('throwing mandatory validator fails closed at PreToolUse', () => {
  const r = run(copy, 'role-dispatch.mjs', { ...PRE('throw.txt'), tool_input: { file_path: path.join(repo, 'throw.txt'), content: 'x' } }, 'PreToolUse');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /VALIDATOR_THROW/);
});

test('validate-repo: usage error exits 2; clean range exits 0; blocking range exits 1 (shipped registry: 0)', () => {
  const cli = (...a) => spawnSync(process.execPath, [path.join(HOOKS, 'bin', 'validate-repo.mjs'), '--root', repo, ...a], { env: env(), encoding: 'utf8' });
  assert.equal(cli().status, 2);
  assert.equal(cli('--base', 'HEAD', '--head', 'nosuchref').status, 2);
  write('c.txt', 'BAD'); git('add', '-A'); git('commit', '-qm', 'c');
  const ok = cli('--base', 'HEAD~1', '--head', 'HEAD', '--json');
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(JSON.parse(ok.stdout).action, 'allow');
  const copyCli = spawnSync(process.execPath, [path.join(copy, 'bin', 'validate-repo.mjs'), '--root', repo, '--base', 'HEAD~1', '--head', 'HEAD'], { env: env(), encoding: 'utf8' });
  assert.equal(copyCli.status, 1);
});
