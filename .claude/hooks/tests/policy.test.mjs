import test from 'node:test';
import assert from 'node:assert/strict';
import { gdResolved, gdList, applicable, decide, formatFinding } from '../lib/policy.mjs';
import { makeFinding } from '../lib/engine.mjs';

test('gdResolved needs Approved status and a non-empty approvalRef', () => {
  assert.equal(gdResolved({}, 'GD-01'), false);
  assert.equal(gdResolved(null, 'GD-01'), false);
  assert.equal(gdResolved({ 'GD-01': { status: 'Approved', approvalRef: '  ' } }, 'GD-01'), false);
  assert.equal(gdResolved({ 'GD-01': { status: 'Approved', approvalRef: 'LOG#1' } }, 'GD-01'), true);
  assert.equal(gdResolved({ 'GD-01': { status: 'Recommended', approvalRef: 'LOG#1' } }, 'GD-01'), false);
});

test('gdList normalizes string, array, none', () => {
  assert.deepEqual(gdList({ gd: 'GD-1' }), ['GD-1']);
  assert.deepEqual(gdList({ gd: ['GD-1', 'GD-2'] }), ['GD-1', 'GD-2']);
  assert.deepEqual(gdList({}), []);
});

test('applicable: events and tools filters; tools ignored for CI', () => {
  const v = { id: 'x', events: ['PreToolUse', 'CI'], tools: /^Write$/ };
  assert.equal(applicable(v, { event: 'PostToolUse', mode: 'team' }, { tool: 'Write' }), false);
  assert.equal(applicable(v, { event: 'PreToolUse', mode: 'team' }, { tool: 'Edit' }), false);
  assert.equal(applicable(v, { event: 'PreToolUse', mode: 'team' }, { tool: 'Write' }), true);
  assert.equal(applicable(v, { event: 'CI', mode: 'team' }, { tool: '' }), true);
});

test('decide: severity by event', () => {
  const f = (s) => makeFinding('v', 'c', s, 'm');
  assert.equal(decide([f('block')], 'PostToolUse').action, 'block');
  assert.equal(decide([f('ask')], 'Stop').action, 'allow');
  assert.equal(decide([f('ask')], 'PreToolUse').action, 'ask');
  assert.equal(decide([f('alert')], 'PreToolUse').action, 'allow');
  assert.equal(decide([f('ask'), f('block')], 'PreToolUse').action, 'block');
});

test('formatFinding includes path and fix', () => {
  assert.match(formatFinding(makeFinding('v', 'c', 'block', 'msg', { path: 'p', fix: 'do x' })), /\[v\/c\] p: msg Fix: do x/);
});
