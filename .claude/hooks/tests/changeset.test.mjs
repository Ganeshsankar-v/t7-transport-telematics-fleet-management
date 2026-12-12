import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fromHook } from '../lib/changeset-hook.mjs';
import { fromGitDiff } from '../lib/changeset-ci.mjs';
import { evaluate } from '../lib/engine.mjs';
import { makeFinding } from '../lib/engine.mjs';

process.env.POD_HOOK_STATE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ws42-state-'));
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8' });
const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'ws42-cs-'));
git(repo, 'init', '-q');
git(repo, 'config', 'user.email', 't@example.invalid');
git(repo, 'config', 'user.name', 't');
fs.writeFileSync(path.join(repo, 'a.txt'), 'one\ntwo\n');
git(repo, 'add', '.');
git(repo, 'commit', '-qm', 'base');
const base = git(repo, 'rev-parse', 'HEAD').trim();
fs.writeFileSync(path.join(repo, 'a.txt'), 'one\nTWO\n');
fs.writeFileSync(path.join(repo, 'b.txt'), 'new\n');
git(repo, 'add', '.');
git(repo, 'commit', '-qm', 'head');
const head = git(repo, 'rev-parse', 'HEAD').trim();
const ectx = (event) => ({ event, root: repo.replace(/\\/g, '/'), mode: 'team', gate: null, role: null, normalizePath: (p) => p == null ? null : path.relative(repo, path.resolve(repo, p)).replace(/\\/g, '/') });

test('CI changeset lists files with status and head content, sorted', () => {
  const c = fromGitDiff(ectx('CI'), base, head);
  assert.deepEqual(c.files.map((f) => [f.path, f.status, f.content]), [['a.txt', 'M', 'one\nTWO\n'], ['b.txt', 'A', 'new\n']]);
});

test('CI changeset rejects a malformed ref and a failing git call', () => {
  assert.throws(() => fromGitDiff(ectx('CI'), '--output=x', head));
  assert.throws(() => fromGitDiff(ectx('CI'), 'nosuchref', head));
});

test('hook Write changeset carries the new content; Edit applies to disk content; Bash has no files', () => {
  const w = fromHook({ tool_name: 'Write', tool_input: { file_path: path.join(repo, 'c.txt'), content: 'hi' } }, ectx('PreToolUse'));
  assert.deepEqual(w.files.map((f) => [f.path, f.status, f.content]), [['c.txt', 'A', 'hi']]);
  const e = fromHook({ tool_name: 'Edit', tool_input: { file_path: path.join(repo, 'a.txt'), old_string: 'TWO', new_string: 'two' } }, ectx('PreToolUse'));
  assert.equal(e.files[0].content, 'one\ntwo\n');
  assert.equal(e.files[0].status, 'M');
  const b = fromHook({ tool_name: 'Bash', tool_input: { command: 'ls' } }, ectx('PreToolUse'));
  assert.equal(b.files.length, 0);
  assert.equal(b.command, 'ls');
});

test('hook Edit whose old_string is absent yields null content, never a guess', () => {
  const e = fromHook({ tool_name: 'Edit', tool_input: { file_path: path.join(repo, 'a.txt'), old_string: 'zzz', new_string: 'y' } }, ectx('PreToolUse'));
  assert.equal(e.files[0].content, null);
});

test('parity: the same file content gives equivalent findings from hook and CI inputs', () => {
  const v = { id: 'has-TWO', run: (_c, cs) => cs.files.filter((f) => typeof f.content === 'string' && f.content.includes('TWO')).map((f) => makeFinding('has-TWO', 'T', 'block', 'contains TWO', { path: f.path })) };
  const ci = evaluate(ectx('CI'), fromGitDiff(ectx('CI'), base, head), [v]);
  const hook = evaluate(ectx('PreToolUse'), fromHook({ tool_name: 'Write', tool_input: { file_path: path.join(repo, 'a.txt'), content: 'one\nTWO\n' } }, ectx('PreToolUse')), [v]);
  const key = (r) => r.findings.map((f) => `${f.validator}|${f.code}|${f.severity}|${f.path}|${f.message}`);
  assert.deepEqual(key(hook), key(ci));
  assert.equal(hook.action, ci.action);
});
