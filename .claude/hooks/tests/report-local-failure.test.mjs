// Hermetic tests for the local failure emitter (WS35). Run: node --test .claude/hooks/tests/
// Pure unit tests of the decision logic (no network), plus one spawn test that drives the
// hook as Claude Code would (JSON on stdin) in dry-run mode to confirm it never blocks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classify, detectFailure, redact, buildEvent, analyze } from '../report-local-failure.mjs';

const HOOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'report-local-failure.mjs');

const run = (payload, env = {}) => {
  const r = spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify(payload),
    env: { ...process.env, ...env },
    encoding: 'utf8',
  });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
};

// --- classify ----------------------------------------------------------------
test('classify maps recognized commands to failure types; ignores the rest', () => {
  assert.equal(classify('docker build --file apps/api/Dockerfile --tag api:ci .'), 'docker_build');
  assert.equal(classify('docker compose build web'), 'docker_build');
  assert.equal(classify('npm audit --audit-level=high --workspace apps/api'), 'security');
  assert.equal(classify('trivy image api:ci'), 'security');
  assert.equal(classify('npm ci'), 'dependency');
  assert.equal(classify('pnpm install'), 'dependency');
  assert.equal(classify('npm run test:e2e --workspace apps/api'), 'integration');
  assert.equal(classify('npx jest src/modules/recovery'), 'unit_test');
  assert.equal(classify('npm run test:cov --workspace apps/web'), 'unit_test');
  assert.equal(classify('./gradlew allTests koverXmlReport'), 'unit_test');
  assert.equal(classify('npx tsc --noEmit'), 'compile');
  assert.equal(classify('npm run build --workspace apps/api'), 'compile');
  assert.equal(classify('./gradlew :androidApp:assembleDebug'), 'compile');
  // not build/test/scan work -> ignored
  assert.equal(classify('git status'), null);
  assert.equal(classify('ls -la'), null);
  assert.equal(classify('npm run lint --workspace apps/api'), null);
});

// --- detectFailure -----------------------------------------------------------
test('detectFailure trusts explicit signals before text', () => {
  assert.equal(detectFailure({ success: false }), true);
  assert.equal(detectFailure({ isError: true }), true);
  assert.equal(detectFailure({ exitCode: 1 }), true);
  assert.equal(detectFailure({ exitCode: 0, stderr: 'npm ERR! boom' }), false); // exit 0 wins
  assert.equal(detectFailure({ interrupted: true }), false); // user aborted, not a failure
});

test('detectFailure falls back to strong text markers for known tools', () => {
  assert.equal(detectFailure({ stdout: 'Tests: 2 failed, 5 passed' }), true);
  assert.equal(detectFailure({ stderr: 'error TS2345: type mismatch' }), true);
  assert.equal(detectFailure({ stderr: 'ERROR: failed to solve: dockerfile parse error' }), true);
  assert.equal(detectFailure({ stdout: 'npm error code ERESOLVE' }), true);
  assert.equal(detectFailure({ stdout: 'Tests: 7 passed, 7 total\nDone' }), false);
  assert.equal(detectFailure(null), null); // can't tell
  assert.equal(detectFailure({}), null); // no fields -> indeterminate
});

// --- redact ------------------------------------------------------------------
test('redact masks secrets in commands and output', () => {
  assert.match(redact('DATABASE_URL=postgres://u:p4ss@host/db npm test'), /postgres:\/\/u:\*\*\*@host/);
  assert.match(redact('RECOVERY_SERVICE_TOKEN=abc123 npm ci'), /RECOVERY_SERVICE_TOKEN=\*\*\*/);
  assert.match(redact('curl -H "x-service-token: supersecret" ...'), /x-service-token: \*\*\*/i);
  assert.match(redact('token eyJhbGciOiJIUzI1Ni" .payload.sig_part'), /eyJ/); // only the full jwt form is masked
  assert.match(redact('GITHUB_TOKEN=ghp_0123456789abcdefghijABCDEF npm ci'), /GITHUB_TOKEN=\*\*\*/);
  assert.doesNotMatch(redact('GITHUB_TOKEN=ghp_0123456789abcdefghijABCDEF npm ci'), /ghp_0123456789/);
});

// --- buildEvent --------------------------------------------------------------
test('buildEvent produces a deterministic, idempotent, redacted event', () => {
  const a = buildEvent({ sessionId: 's1', command: 'npx jest  src', cwd: '/repo', failureType: 'unit_test', output: 'FAIL src/x.spec.ts' });
  const b = buildEvent({ sessionId: 's1', command: 'npx jest src', cwd: '/repo', failureType: 'unit_test', output: 'different output' });
  assert.equal(a.eventId, b.eventId, 'same session+command -> same eventId (dedupes on re-run)');
  assert.equal(a.source, 'local');
  assert.equal(a.failureType, 'unit_test');
  assert.match(a.eventId, /^local:s1:unit_test:[0-9a-f]{12}$/);

  const other = buildEvent({ sessionId: 's2', command: 'npx jest src', cwd: '/repo', failureType: 'unit_test', output: '' });
  assert.notEqual(a.eventId, other.eventId, 'different session -> different eventId');

  const withSecret = buildEvent({ sessionId: 's1', command: 'TOKEN=abc npm ci', cwd: '/r', failureType: 'dependency', output: 'TOKEN=abc npm ERR!' });
  assert.doesNotMatch(JSON.stringify(withSecret), /abc npm/, 'secrets never shipped in the event');
});

// --- analyze -----------------------------------------------------------------
test('analyze only emits for a recognized command that failed', () => {
  assert.equal(analyze({ tool_name: 'Edit' }).skip, 'not-bash');
  assert.equal(analyze({ tool_name: 'Bash', tool_input: {} }).skip, 'no-command');
  assert.equal(analyze({ tool_name: 'Bash', tool_input: { command: 'git status' }, tool_response: { success: false } }).skip, 'unrecognized-command');
  assert.equal(analyze({ tool_name: 'Bash', tool_input: { command: 'npm ci' }, tool_response: { success: true } }).skip, 'succeeded');
  assert.equal(analyze({ tool_name: 'Bash', tool_input: { command: 'npm ci' }, tool_response: {} }).skip, 'indeterminate');
  const emitted = analyze({ session_id: 's9', tool_name: 'Bash', tool_input: { command: 'npx jest' }, tool_response: { exitCode: 1, stderr: 'Tests: 1 failed' } });
  assert.ok(emitted.payload, 'a recognized failing command emits a payload');
  assert.equal(emitted.payload.failureType, 'unit_test');
});

// --- spawned hook: never blocks, honors opt-in -------------------------------
test('hook exits 0 and sends nothing when not configured', () => {
  const r = run({ session_id: 's1', tool_name: 'Bash', tool_input: { command: 'npx jest' }, tool_response: { exitCode: 1, stderr: 'Tests: 1 failed' } });
  assert.equal(r.code, 0);
  assert.equal(r.stderr.trim(), ''); // no payload printed without dry-run/config
});

test('hook dry-run prints the payload but still exits 0', () => {
  const r = run(
    { session_id: 's1', tool_name: 'Bash', tool_input: { command: 'docker build .' }, tool_response: { exitCode: 1, stderr: 'ERROR: failed to solve: boom' } },
    { POD_RECOVERY_DRY_RUN: '1' },
  );
  assert.equal(r.code, 0);
  assert.match(r.stderr, /report-local-failure/);
  assert.match(r.stderr, /"failureType":"docker_build"/);
  assert.match(r.stderr, /"source":"local"/);
});

test('hook exits 0 on a successful recognized command (dry-run emits nothing)', () => {
  const r = run(
    { session_id: 's1', tool_name: 'Bash', tool_input: { command: 'npm ci' }, tool_response: { exitCode: 0 } },
    { POD_RECOVERY_DRY_RUN: '1' },
  );
  assert.equal(r.code, 0);
  assert.equal(r.stderr.trim(), '');
});