import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { evaluate, runValidators, validateFinding, makeFinding } from '../lib/engine.mjs';

process.env.POD_HOOK_STATE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ws42-state-'));
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws42-eng-'));
const mk = (event = 'PreToolUse', mode = 'team') => ({ event, root, mode, gate: 'G5', role: 'DEV', normalizePath: (p) => p });
const cs = { source: 'hook', tool: 'Write', files: [{ path: 'a.txt', status: 'A', content: 'x' }], command: '' };
const blockV = (extra = {}) => ({ id: 'V-block', run: () => [makeFinding('V-block', 'C1', 'block', 'nope', { path: 'a.txt' })], ...extra });

test('no validators: allow, nothing ran', () => {
  const r = evaluate(mk(), cs, []);
  assert.equal(r.action, 'allow');
  assert.equal(r.ran.length, 0);
});

test('block finding blocks at PreToolUse and CI', () => {
  assert.equal(evaluate(mk('PreToolUse'), cs, [blockV()]).action, 'block');
  assert.equal(evaluate(mk('CI'), cs, [blockV()]).action, 'block');
});

test('ask: prompts at PreToolUse, alert at PostToolUse, notice (no fail) at CI', () => {
  const v = { id: 'V-ask', run: () => [makeFinding('V-ask', 'A1', 'ask', 'confirm')] };
  assert.equal(evaluate(mk('PreToolUse'), cs, [v]).action, 'ask');
  assert.equal(evaluate(mk('PostToolUse'), cs, [v]).action, 'allow');
  const ci = evaluate(mk('CI'), cs, [v]);
  assert.equal(ci.action, 'allow');
  assert.equal(ci.alerts.length, 1);
});

test('fault: throwing mandatory validator fails closed at PreToolUse and CI, alert on PostToolUse', () => {
  const v = { id: 'V-throw', mandatory: true, run: () => { throw new Error('boom'); } };
  assert.equal(evaluate(mk('PreToolUse'), cs, [v]).action, 'block');
  assert.equal(evaluate(mk('CI'), cs, [v]).action, 'block');
  const post = evaluate(mk('PostToolUse'), cs, [v]);
  assert.equal(post.action, 'allow');
  assert.equal(post.alerts[0].code, 'VALIDATOR_THROW');
});

test('fault: non-mandatory throwing validator is an alert, never a silent pass', () => {
  const r = evaluate(mk('PreToolUse'), cs, [{ id: 'V-soft', run: () => { throw new Error('x'); } }]);
  assert.equal(r.action, 'allow');
  assert.equal(r.alerts[0].code, 'VALIDATOR_THROW');
});

test('fault: garbage output, invalid finding, bad descriptor', () => {
  const out = (v) => evaluate(mk('PreToolUse'), cs, [v]);
  assert.equal(out({ id: 'g1', mandatory: true, run: () => 'ok' }).blocks.length, 1);
  assert.equal(out({ id: 'g2', mandatory: true, run: () => [{ validator: 'g2', code: 'X', severity: 'fatal', message: 'm' }] }).blocks.length, 1);
  assert.equal(out({ id: 'g3', mandatory: true }).blocks.length, 1);
});

test('fault: timeout (post hoc) fails closed when mandatory', () => {
  let t = 0;
  const now = () => (t += 5000);
  const { findings } = runValidators(mk(), cs, [{ id: 'slow', mandatory: true, run: () => [] }], { budgetMs: 100, now });
  assert.equal(findings[0].code, 'VALIDATOR_TIMEOUT');
  assert.equal(findings[0].severity, 'block');
});

test('validator cannot mutate the changeset', () => {
  const v = { id: 'mut', mandatory: true, run: (c, s) => { s.files[0].content = 'hacked'; return []; } };
  const local = { ...cs, files: [{ ...cs.files[0] }] };
  evaluate(mk(), local, [v]);
  assert.equal(local.files[0].content, 'x');
});

test('pending GD: block/ask downgraded to alert; approved GD with reference restores it', () => {
  const v = blockV({ gd: ['GD-05'] });
  const pending = evaluate(mk(), cs, [v]);
  assert.equal(pending.action, 'allow');
  assert.equal(pending.downgraded[0].pending[0], 'GD-05');
  assert.equal(evaluate(mk(), cs, [v], { gdStatus: { 'GD-05': { status: 'Approved' } } }).action, 'allow'); // no approvalRef
  assert.equal(evaluate(mk(), cs, [v], { gdStatus: { 'GD-05': { status: 'Proposed', approvalRef: 'x' } } }).action, 'allow');
  assert.equal(evaluate(mk(), cs, [v], { gdStatus: { 'GD-05': { status: 'Approved', approvalRef: 'LOG#1' } } }).action, 'block');
});

test('fault findings of a GD-dependent mandatory validator are NOT downgraded', () => {
  const v = { id: 'gdthrow', mandatory: true, gd: 'GD-09', run: () => { throw new Error('x'); } };
  assert.equal(evaluate(mk(), cs, [v]).action, 'block');
});

test('mode matrix: solo drops role-lane, badm drops qa domain, team runs all', () => {
  const role = blockV({ id: 'r', lane: 'role', run: () => [makeFinding('r', 'C', 'block', 'm')] });
  const qa = blockV({ id: 'q', domain: 'qa', run: () => [makeFinding('q', 'C', 'block', 'm')] });
  assert.equal(evaluate(mk('PreToolUse', 'team'), cs, [role, qa]).blocks.length, 2);
  assert.equal(evaluate(mk('PreToolUse', 'solo'), cs, [role, qa]).blocks.length, 1);
  assert.equal(evaluate(mk('PreToolUse', 'badm'), cs, [role, qa]).blocks.length, 1);
});

test('validateFinding rejects malformed findings', () => {
  assert.ok(validateFinding(null));
  assert.ok(validateFinding({ validator: 'a', code: 'c', severity: 'x', message: 'm' }));
  assert.equal(validateFinding(makeFinding('a', 'c', 'alert', 'm'), 'a'), null);
});
