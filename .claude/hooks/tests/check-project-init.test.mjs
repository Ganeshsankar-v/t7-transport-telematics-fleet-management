// Hermetic tests for the WS39 project-init notice. Run: node --test .claude/hooks/tests/
// Builds throwaway git repos for each state and drives the SessionStart hooks as Claude Code would.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { projectInitState } from '../lib/hook-io.mjs';
import { messageFor, runPreview } from '../check-project-init.mjs';

const HOOKS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://github.com/Example/POD-Base.git';
const ADMIN = 'admin@example.test';
const dirs = [];
after(() => dirs.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

function makeRepo({ manifest = true, origin = BASE, email = 'dev@example.test', initialized = false } = {}) {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-init-'));
  dirs.push(repo);
  const git = (...a) => execFileSync('git', ['-C', repo, ...a], { stdio: 'ignore' });
  git('init', '-q');
  git('config', 'user.email', email);
  if (origin) git('remote', 'add', 'origin', origin);
  fs.mkdirSync(path.join(repo, '.pod'));
  if (manifest) {
    fs.writeFileSync(path.join(repo, '.pod', 'base-manifest.json'),
      JSON.stringify({ baseRepo: 'https://github.com/example/pod-base', baseAdmins: [{ name: 'A', email: ADMIN }] }));
  }
  if (initialized) fs.writeFileSync(path.join(repo, '.pod', 'base.json'), '{}');
  fs.mkdirSync(path.join(repo, 'docs', 'governance'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'docs', 'governance', 'QUERIES.md'),
    '| ID | Date | From | To | Type | Ref | Question | Blocking? | Status | Answer |\n|---|---|---|---|---|---|---|---|---|---|\n' +
    '| Q-001 | 2026-01-01 | From PM | To BA | Clarification | — | base query | No | Open | |\n');
  return repo;
}

function run(script, repo) {
  const r = spawnSync(process.execPath, [path.join(HOOKS, script)], {
    input: JSON.stringify({ hook_event_name: 'SessionStart', source: 'startup', cwd: repo }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: repo, POD_QUERY_POPUP: '0' },
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim() ? JSON.parse(r.stdout) : null;
}

test('state: initialized project', () => {
  assert.equal(projectInitState(makeRepo({ initialized: true })), 'initialized');
});
test('state: POD-Base itself for a base admin (any URL form)', () => {
  assert.equal(projectInitState(makeRepo({ email: ADMIN.toUpperCase() })), 'base-admin');
});
test('state: git clone of POD-Base by a non-admin', () => {
  assert.equal(projectInitState(makeRepo()), 'clone');
});
test('state: template repo before init', () => {
  assert.equal(projectInitState(makeRepo({ origin: 'https://github.com/acme/shop.git' })), 'uninitialized');
  assert.equal(projectInitState(makeRepo({ origin: null })), 'uninitialized');
});
test('state: not a POD repo', () => {
  assert.equal(projectInitState(makeRepo({ manifest: false })), 'none');
});

test('messageFor: clone mentions --new-origin; others are silent', () => {
  assert.match(messageFor('clone'), /--new-origin <new-project-repo-url> --dry-run/);
  assert.match(messageFor('uninitialized'), /init --dry-run/);
  assert.equal(messageFor('initialized'), null);
  assert.equal(messageFor('base-admin'), null);
  assert.equal(messageFor('none'), null);
});

test('hook: clone gets the notice as message and context', () => {
  const out = run('check-project-init.mjs', makeRepo());
  assert.match(out.systemMessage, /git clone of POD-Base/);
  assert.equal(out.hookSpecificOutput.hookEventName, 'SessionStart');
  assert.match(out.hookSpecificOutput.additionalContext, /only after they confirm/);
});
test('hook: silent for a base admin and an initialized project', () => {
  assert.equal(run('check-project-init.mjs', makeRepo({ email: ADMIN })), null);
  assert.equal(run('check-project-init.mjs', makeRepo({ initialized: true })), null);
});

test('runPreview: no base-sync script → null (hook still shows the notice)', () => {
  assert.equal(runPreview(makeRepo()), null);
  assert.ok(run('check-project-init.mjs', makeRepo()).systemMessage);
});

test('session-query-alert: hides POD-Base queries in a clone', () => {
  const out = run('session-query-alert.mjs', makeRepo());
  assert.match(out.systemMessage, /Queries hidden/);
  assert.doesNotMatch(JSON.stringify(out), /Q-001/);
});
