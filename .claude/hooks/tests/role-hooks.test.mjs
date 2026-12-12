// Hermetic tests for the WS22 role hooks. Run: node --test .claude/hooks/tests/
// Each test drives role-tracker.mjs / role-dispatch.mjs as Claude Code would (JSON on stdin)
// against a throwaway git repo, and checks the exit code and output.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { commitSubject } from '../roles/common/commit-msg.mjs';

const HOOKS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let repo;
let state;

const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const write = (rel, text) => {
  fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true });
  fs.writeFileSync(path.join(repo, rel), text);
};
const env = () => ({ ...process.env, CLAUDE_PROJECT_DIR: repo, POD_HOOK_STATE_DIR: state, POD_QUERY_POPUP: "0" });

function hook(script, payload, arg) {
  const raw = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const r = spawnSync(process.execPath, [path.join(HOOKS, script), ...(arg ? [arg] : [])], { input: raw, env: env(), encoding: 'utf8' });
  let decision = null;
  try {
    decision = JSON.parse(r.stdout).hookSpecificOutput?.permissionDecision ?? null;
  } catch {}
  return { code: r.status, stderr: r.stderr, stdout: r.stdout, decision };
}

let n = 0;
function session(role) {
  const id = `s${++n}`;
  if (role) assert.equal(hook('role-tracker.mjs', { session_id: id, prompt: `/${role}` }).code, 0);
  return id;
}
const pre = (sid, tool, tool_input) => hook('role-dispatch.mjs', { session_id: sid, tool_name: tool, tool_input }, 'PreToolUse');
const postEv = (sid, tool, tool_input) => hook('role-dispatch.mjs', { session_id: sid, tool_name: tool, tool_input }, 'PostToolUse');
const edit = (sid, rel, old_string = 'a', new_string = 'b') => pre(sid, 'Edit', { file_path: path.join(repo, rel), old_string, new_string });
const bash = (sid, command) => pre(sid, 'Bash', { command });

before(() => {
  repo = fs.mkdtempSync(path.join(os.tmpdir(), 'ws22-'));
  state = path.join(repo, '.state');
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 't@example.invalid');
  git('config', 'user.name', 'Test');
  write('.gitignore', '.state/\n');
  const handoverFiles = [
    'docs/governance/WEB_SIGNOFF.json',
    'docs/roles/ba/scope/scope-document.md',
    'docs/roles/ra/requirements/brd.md',
    'docs/roles/ra/requirements/frd.md',
    'docs/roles/sa/architecture/srs.md',
    'docs/roles/sa/architecture/hld.md',
    'docs/roles/sa/architecture/lld.md',
    'docs/roles/sa/architecture/database-design.md',
    'docs/roles/sa/architecture/openapi.yaml',
    'docs/roles/sa/architecture/api-specification.md',
    'docs/roles/sa/architecture/application-flow.md',
    'docs/roles/ux/ui-ux/design-specification.md',
    'docs/roles/qa/test-cases/rtm.md',
  ];
  for (const f of handoverFiles) {
    if (f.endsWith('.json')) {
      write(f, JSON.stringify({ signoffId: 'WSO-001', status: 'Approved', approvedBy: 'BA', approvedAt: '2026-01-02T00:00:00Z' }));
    } else if (f.endsWith('.yaml')) {
      write(f, 'openapi: 3.1.0\npaths: {}\n');
    } else {
      write(f, '| Status | Approved |\n');
    }
  }
  write(
    'docs/governance/APPROVALS_LOG.md',
    '| Date | Milestone | Role | Name | Decision | Evidence |\n|---|---|---|---|---|---|\n' +
      '| 2026-01-01 | Web Sign-off | BA | A | Approved | Streamlit handover WSO-001 |\n' +
      '| 2026-01-02 | Requirements v1.0 | BA | A | Approved | email 2026-01-02 |\n',
  );
  write(
    'docs/governance/PROJECT_STATE.md',
    '| Field | Value |\n|---|---|\n| Current stage | **Build authorized** |\n\n' +
      '## Delivery readiness\n\n| Milestone | Status | Approved on | Approval ref |\n|---|---|---|---|\n' +
      '| Web Sign-off | Approved | 2026-01-01 | WSO-001 |\n\n' +
      '## Approved baselines\n\n| Artefact | Path | Version | Status | Approved on |\n|---|---|---|---|---|\n' +
      '| Web Sign-off | docs/governance/WEB_SIGNOFF.json | v1.0 | Approved | 2026-01-01 |\n' +
      '| Final Scope | docs/roles/ba/scope/scope-document.md | v1.0 | Approved | 2026-01-01 |\n' +
      '| Acceptance criteria | docs/roles/ba/scope/scope-document.md | v1.0 | Approved | 2026-01-01 |\n' +
      '| BRD | docs/roles/ra/requirements/brd.md | v1.0 | Approved | 2026-01-01 |\n' +
      '| FRD | docs/roles/ra/requirements/frd.md | v1.0 | Approved | 2026-01-01 |\n' +
      '| SRS | docs/roles/sa/architecture/srs.md | v1.0 | Approved | 2026-01-01 |\n' +
      '| HLD | docs/roles/sa/architecture/hld.md | v1.0 | Approved | 2026-01-01 |\n' +
      '| LLD | docs/roles/sa/architecture/lld.md | v1.0 | Approved | 2026-01-01 |\n' +
      '| Database design | docs/roles/sa/architecture/database-design.md | v1.0 | Approved | 2026-01-01 |\n' +
      '| API contract | docs/roles/sa/architecture/openapi.yaml + api-specification.md | v1.0 | Approved | 2026-01-01 |\n' +
      '| UI/UX design spec | docs/roles/ux/ui-ux/design-specification.md | v1.0 | Approved | 2026-01-01 |\n' +
      '| RTM | docs/roles/qa/test-cases/rtm.md | v1.0 | Approved | 2026-01-01 |\n',
  );
  write('docs/sprint/TASK_BOARD.md', '| Task | Title | Inc | REQ / AC | Inputs | Owner | Assignee | Est | Dep | Status | PR | Tracker |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n| TASK-001 | Login | I1 | REQ-FR-001 | | DEV | x | 4 | | Assigned | | |\n');
  write('apps/api/src/x.ts', 'export {};\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'init');
});
after(() => fs.rmSync(repo, { recursive: true, force: true }));

// --- tracker and dispatcher ---
test('tracker records the role and blocks a second, different role (Rule 00)', () => {
  const sid = session('role-developer');
  assert.equal(fs.readFileSync(path.join(state, `role-${sid}`), 'utf8').trim(), 'DEV');
  assert.equal(hook('role-tracker.mjs', { session_id: sid, prompt: '/role-developer' }).code, 0);
  const r = hook('role-tracker.mjs', { session_id: sid, prompt: '/role-qa-engineer' });
  assert.equal(r.code, 2);
  assert.match(r.stderr, /one role per session/);
});

test('tracker understands the <command-name> form', () => {
  const sid = `cn${++n}`;
  hook('role-tracker.mjs', { session_id: sid, prompt: '<command-message>x</command-message>\n<command-name>/role-code-reviewer</command-name>' });
  assert.equal(fs.readFileSync(path.join(state, `role-${sid}`), 'utf8').trim(), 'REV');
});

test('no role loaded: edits ask, Bash passes', () => {
  const sid = session(null);
  assert.equal(edit(sid, 'docs/a.md').decision, 'ask');
  assert.equal(bash(sid, 'ls').code, 0);
});

test('unreadable input fails closed on PreToolUse only', () => {
  assert.equal(hook('role-dispatch.mjs', 'not json', 'PreToolUse').code, 2);
  assert.equal(hook('role-dispatch.mjs', 'not json', 'PostToolUse').code, 0);
});

// --- DEV ---
test('DEV: code edits need a task branch', () => {
  const sid = session('role-developer');
  assert.equal(edit(sid, 'apps/api/src/x.ts').code, 2);
  git('checkout', '-q', '-b', 'feature/TASK-001-login');
  try {
    assert.equal(edit(sid, 'apps/api/src/x.ts').code, 0);
    // Windows-style path to the same file
    assert.equal(pre(sid, 'Edit', { file_path: path.join(repo, 'apps/api/src/x.ts').replace(/\//g, '\\'), old_string: 'a', new_string: 'b' }).code, 0);
  } finally {
    git('checkout', '-q', 'main');
  }
});

test('DEV: contract and governance files are off limits, QUERIES.md is not', () => {
  const sid = session('role-developer');
  assert.equal(edit(sid, 'docs/roles/sa/architecture/openapi.yaml').code, 2);
  assert.equal(edit(sid, 'docs/governance/DECISIONS_LOG.md').code, 2);
  assert.equal(edit(sid, 'docs/governance/PROJECT_STATE.md').code, 2);
  assert.equal(edit(sid, 'docs/governance/QUERIES.md').code, 0);
});

test('DEV: commit message format (Rule 05)', () => {
  const sid = session('role-developer');
  assert.equal(bash(sid, 'git commit -m "fixed stuff"').code, 2);
  assert.equal(bash(sid, 'git commit -m "feat(auth): add OTP login [TASK-012]"').code, 0);
  assert.equal(bash(sid, "git commit -m 'fix(api): null check [DEF-003]'").code, 0);
  assert.equal(bash(sid, 'git commit -m "chore(base): x [WS22]"').code, 2);
  assert.equal(bash(sid, 'git commit -m "chore(base): initialize project CSHOP [CSHOP-INIT]"').code, 0);
  assert.equal(bash(sid, 'git commit -m "chore(base): x [cshop-INIT]"').code, 2);
  assert.equal(bash(sid, `git commit -m "$(cat <<'EOF'\nfeat(web): add page [TASK-002]\n\nbody\nEOF\n)"`).code, 0);
  assert.equal(bash(sid, 'git commit --amend --no-edit').code, 0);
});

test('DEV: adding a dependency asks; plain install does not', () => {
  const sid = session('role-developer');
  assert.equal(bash(sid, 'cd apps/web && npm install lodash').decision, 'ask');
  assert.equal(bash(sid, 'yarn add -D vitest').decision, 'ask');
  assert.equal(bash(sid, 'npm install').decision, null);
  assert.equal(bash(sid, 'npm ci').decision, null);
});

test('DEV: Stop with nothing changed passes; stop_hook_active never re-blocks', () => {
  const sid = session('role-developer');
  assert.equal(hook('role-dispatch.mjs', { session_id: sid }, 'Stop').code, 0);
  assert.equal(hook('role-dispatch.mjs', { session_id: sid, stop_hook_active: true }, 'Stop').code, 0);
});

// --- common ---
test('APPROVALS_LOG is append-only', () => {
  const sid = session('role-business-analyst');
  const row = '| 2026-01-02 | Requirements v1.0 | BA | A | Approved | email 2026-01-02 |\n';
  assert.equal(edit(sid, 'docs/governance/APPROVALS_LOG.md', row, row + '| 2026-02-01 | Scope v1.0 | BA | A | Approved | email |\n').code, 0);
  assert.equal(edit(sid, 'docs/governance/APPROVALS_LOG.md', row, row.replace('Approved', 'Rejected')).code, 2);
  assert.equal(pre(sid, 'Write', { file_path: path.join(repo, 'docs/governance/APPROVALS_LOG.md'), content: 'new' }).code, 2);
});

test('APPROVALS_LOG format checks only new rows', () => {
  const sid = session('role-business-analyst');
  const file = 'docs/governance/APPROVALS_LOG.md';
  const original = fs.readFileSync(path.join(repo, file), 'utf8');
  try {
    write(file, original + '| 2026-02-01 | Scope v1.0 | BA | A | Approved | email 2026-02-01 |\n');
    assert.equal(postEv(sid, 'Edit', { file_path: path.join(repo, file) }).code, 0);
    write(file, original + '| 01/02/2026 | Scope | BA | A | OK | |\n');
    const r = postEv(sid, 'Edit', { file_path: path.join(repo, file) });
    assert.equal(r.code, 2);
    assert.match(r.stderr, /YYYY-MM-DD/);
  } finally {
    write(file, original);
  }
});

test('PROJECT_STATE.md: BA only', () => {
  assert.equal(edit(session('role-business-analyst'), 'docs/governance/PROJECT_STATE.md').code, 0);
  assert.equal(edit(session('role-project-manager'), 'docs/governance/PROJECT_STATE.md').code, 2);
});

test('non-code roles cannot edit apps/**', () => {
  for (const r of ['role-business-analyst', 'role-solution-architect', 'role-project-manager', 'role-security-engineer', 'role-code-reviewer']) {
    assert.equal(edit(session(r), 'apps/web/src/a.tsx').code, 2, r);
  }
});

// --- REV / QA / SA / PM / RA / OPS / BADM ---
test('REV: no commit or push', () => {
  const sid = session('role-code-reviewer');
  assert.equal(bash(sid, 'git push origin feature/TASK-001-x').code, 2);
  assert.equal(bash(sid, 'git commit -m "fix(a): b [TASK-001]"').code, 2);
  assert.equal(bash(sid, 'git diff develop...HEAD').code, 0);
});

test('QA: only test code under apps/**', () => {
  const sid = session('role-qa-engineer');
  assert.equal(edit(sid, 'apps/web/src/a.tsx').code, 2);
  assert.equal(edit(sid, 'apps/web/e2e/login.spec.ts').code, 0);
  assert.equal(edit(sid, 'apps/api/test/auth.e2e-spec.ts').code, 0);
  assert.equal(edit(sid, 'docs/roles/qa/test-cases/test-cases-i1.md').code, 0);
  assert.equal(edit(sid, 'reports/qa/TASK-001/exec.md').code, 0);
});

test('SA: OpenAPI basic check', () => {
  const sid = session('role-solution-architect');
  const file = 'docs/roles/sa/architecture/openapi.yaml';
  write(file, 'openapi: 3.1.0\npaths:\n  /a:\n    get:\n      operationId: getA\n  /b:\n    post:\n      summary: x\n');
  const r = postEv(sid, 'Edit', { file_path: path.join(repo, file) });
  // redocly may be installed on this machine; either way an operation without operationId must fail
  assert.equal(r.code, 2);
});

test('PM: TASK IDs are permanent and cite a REQ', () => {
  const sid = session('role-project-manager');
  const file = 'docs/sprint/TASK_BOARD.md';
  const original = fs.readFileSync(path.join(repo, file), 'utf8');
  try {
    write(file, original + '| TASK-002 | Signup | I1 | REQ-FR-002 | | DEV | | 4 | | Proposed | | |\n');
    assert.equal(postEv(sid, 'Edit', { file_path: path.join(repo, file) }).code, 0);
    write(file, original.replace('TASK-001', 'TASK-005'));
    const r = postEv(sid, 'Edit', { file_path: path.join(repo, file) });
    assert.equal(r.code, 2);
    assert.match(r.stderr, /TASK-001 was removed/);
    write(file, original + '| TASK-002 | Signup | I1 | | | DEV | | 4 | | Proposed | | |\n');
    assert.match(postEv(sid, 'Edit', { file_path: path.join(repo, file) }).stderr, /TASK-002 cites no REQ/);
  } finally {
    write(file, original);
  }
});

test('OPS: production deploy asks', () => {
  const sid = session('role-devops-engineer');
  assert.equal(bash(sid, 'gh workflow run deploy-aws.yml -f environment=production').decision, 'ask');
  assert.equal(bash(sid, 'gh workflow run deploy-aws.yml -f environment=uat').decision, null);
});

test('BADM: WS## commits; JSON and skill frontmatter checks', () => {
  const sid = session('role-base-admin');
  assert.equal(bash(sid, 'git commit -m "chore(base): per-role hooks [WS22]"').code, 0);
  write('.claude/settings.json', '{ "a": 1, }');
  assert.equal(postEv(sid, 'Edit', { file_path: path.join(repo, '.claude/settings.json') }).code, 2);
  write('.claude/skills/foo/SKILL.md', '---\nname: bar\n---\nbody\n');
  const r = postEv(sid, 'Write', { file_path: path.join(repo, '.claude/skills/foo/SKILL.md') });
  assert.equal(r.code, 2);
  assert.match(r.stderr, /does not match the folder/);
  assert.match(r.stderr, /description/);
  // BADM is not a delivery role: base files are its work, no apps/ restriction
  assert.equal(edit(sid, '.claude/rules/00-operating-model.md').code, 0);
});

test('commitSubject parsing', () => {
  assert.equal(commitSubject('git commit -m "a b"'), 'a b');
  assert.equal(commitSubject("git commit -m 'x'"), 'x');
  assert.equal(commitSubject('git commit --message=one'), 'one');
  assert.equal(commitSubject('git commit'), null);
});

// --- WS27: POD-Base repo mode ---
test('POD-Base repo mode: no-role session runs as BADM, edits allowed without a prompt, secrets excluded', () => {
  const sid = session(null);
  // Not the base repo (no origin): unchanged behaviour.
  assert.equal(edit(sid, 'docs/a.md').decision, 'ask');
  write('.pod/base-manifest.json', JSON.stringify({ baseRepo: 'https://github.com/example/POD-Base.git' }));
  git('remote', 'add', 'origin', 'git@github.com:Example/pod-base.git');
  try {
    assert.equal(edit(sid, 'scripts/x.mjs').decision, 'allow');
    assert.equal(edit(sid, '.claude/settings.json').decision, 'allow');
    for (const s of ['.env', 'apps/api/.env.local', 'secrets/k.txt', 'certs/a.pem', '.claude/settings.local.json']) {
      assert.notEqual(edit(sid, s).decision, 'allow', s);
    }
    assert.equal(edit(sid, 'apps/api/.env.example').decision, 'allow');
    // BADM checks apply: Rule 05 commit format with WS##.
    assert.equal(bash(sid, 'git commit -m "chore(base): x [WS27]"').code, 0);
    assert.equal(bash(sid, 'git commit -m "wip"').code, 2);
    // A loaded delivery role keeps its own checks.
    const dev = session('role-developer');
    assert.equal(edit(dev, 'apps/api/src/x.ts').code, 2);
    // A client project (has .pod/base.json) never gets the mode, even if origin still points at the base.
    write('.pod/base.json', '{}');
    assert.equal(edit(sid, 'docs/a.md').decision, 'ask');
  } finally {
    git('remote', 'remove', 'origin');
    fs.rmSync(path.join(repo, '.pod'), { recursive: true, force: true });
  }
});

// --- WS28: session-start query alert ---
const startAlert = (payload = { hook_event_name: 'SessionStart', source: 'startup' }) => hook('session-query-alert.mjs', payload);

test('WS28: no QUERIES.md -> silent, exit 0; malformed stdin -> exit 0', () => {
  const r = startAlert();
  assert.equal(r.code, 0);
  assert.equal(r.stdout, '');
  assert.equal(startAlert('not json').code, 0);
});

test('WS28: alert counts pending (Open) and approved (Answered + Closed), groups by addressee, caps the list', () => {
  const head = '| Q | Date | From | To | Type | Ref | Question / request | Blocking? | Status | Answer / resolution |\n|---|---|---|---|---|---|---|---|---|---|\n';
  const rows = [];
  for (let i = 1; i <= 12; i++) rows.push(`| Q-${String(i).padStart(3, '0')} | 2026-01-01 | From DEV | To BA | Clarification | TASK-001 | open item ${i} | No | Open | |`);
  rows.push('| Q-013 | 2026-01-01 | From QA | To SA, PM | Blocker | TASK-001 | blocking item | Yes | Open | |');
  rows.push('| Q-014 | 2026-01-01 | From DEV | To PM | Clarification | TASK-001 | answered item | No | Answered | done |');
  rows.push('| Q-015 | 2026-01-01 | From DEV | To BA | Clarification | TASK-001 | closed item | No | Closed | done |');
  write('docs/governance/QUERIES.md', head + rows.join('\n') + '\n');
  try {
    const r = startAlert();
    assert.equal(r.code, 0);
    const out = JSON.parse(r.stdout);
    const msg = out.systemMessage;
    assert.equal(out.hookSpecificOutput.hookEventName, 'SessionStart');
    assert.match(out.hookSpecificOutput.additionalContext, /13 pending, 2 approved/);
    assert.match(msg, /13 pending, 2 approved/);
    assert.match(msg, /BA 12 · PM 1 · SA 1/);
    assert.match(msg, /Answered 1 · Closed 1/);
    // blocking row listed first, then newest; capped at 10 with a remainder line
    assert.match(msg, /Pending[^\n]*\n {2}Q-013 To SA, PM \[Blocker, blocking\] — blocking item/);
    assert.match(msg, /\+3 more pending/);
    assert.doesNotMatch(msg, /Q-001 /);
    assert.match(msg, /Q-015 To BA \[Closed\]/);
    assert.match(msg, /Q-014 To PM \[Answered\]/);
  } finally {
    fs.rmSync(path.join(repo, 'docs/governance/QUERIES.md'), { force: true });
  }
});
