// Hermetic tests for Web Sign-off validation and immutable BA-to-Design handover enforcement.
// Run: node --test ".claude/hooks/tests/web-signoff.test.mjs"
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateWebSignoff } from '../validate-web-signoff.mjs';

const HOOKS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dirs = [];
after(() => dirs.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

function write(repo, rel, text) {
  fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true });
  fs.writeFileSync(path.join(repo, rel), text);
}

function makeProject({
  signoffApproval = true,
  signoffDecision = 'Approved',
  signoffStatePassed = true,
  missingDoc = null,
  draftDoc = null,
  signoffJson = { signoffId: 'WSO-100', status: 'Approved', approvedBy: 'BA Lead', approvedAt: '2026-01-01T10:00:00Z' },
} = {}) {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wso-'));
  dirs.push(repo);
  const git = (...a) => execFileSync('git', ['-C', repo, ...a], { stdio: 'ignore' });
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'dev@example.invalid');
  git('config', 'user.name', 'Test');

  const docs = {
    'docs/roles/ba/scope/scope-document.md': '| Status | Approved |\n',
    'docs/roles/ra/requirements/brd.md': '| Status | Approved |\n',
    'docs/roles/ra/requirements/frd.md': '| Status | Approved |\n',
    'docs/roles/sa/architecture/srs.md': '| Status | Approved |\n',
    'docs/roles/sa/architecture/hld.md': '| Status | Approved |\n',
    'docs/roles/sa/architecture/lld.md': '| Status | Approved |\n',
    'docs/roles/sa/architecture/database-design.md': '| Status | Approved |\n',
    'docs/roles/sa/architecture/openapi.yaml': 'openapi: 3.1.0\npaths: {}\n',
    'docs/roles/sa/architecture/api-specification.md': '| Status | Approved |\n',
    'docs/roles/ux/ui-ux/design-specification.md': '| Status | Approved |\n',
    'docs/roles/qa/test-cases/rtm.md': '| Status | Approved |\n',
  };
  for (const [rel, body] of Object.entries(docs)) {
    if (rel === missingDoc) continue;
    write(repo, rel, rel === draftDoc ? '| Status | Draft |\n' : body);
  }
  if (signoffJson) write(repo, 'docs/governance/WEB_SIGNOFF.json', JSON.stringify(signoffJson));
  write(repo, 'apps/api/src/app.ts', 'export {};\n');
  write(repo, 'docs/sprint/TASK_BOARD.md', '| Task | Title |\n|---|---|\n');

  const appRows = [
    '| Date | Stage / artefact + version | Role | Name | Decision | Evidence / conditions |',
    '|---|---|---|---|---|---|',
  ];
  if (signoffApproval) {
    appRows.push(`| 2026-01-01 | Web Sign-off | BA | Alice | ${signoffDecision} | Streamlit handover WSO-100 |`);
  }
  write(repo, 'docs/governance/APPROVALS_LOG.md', appRows.join('\n') + '\n');

  const stageHeader = signoffStatePassed ? '**Plan approved**' : '**Web Sign-off: NOT YET PASSED**';
  const stageStatus = signoffStatePassed ? 'Approved' : 'Not started';
  write(
    repo,
    'docs/governance/PROJECT_STATE.md',
    `| Field | Value |\n|---|---|\n| Current stage | ${stageHeader} |\n\n` +
      `## Delivery readiness\n\n| Milestone | Status | Approved on | Approval ref |\n|---|---|---|---|\n` +
      `| Web Sign-off | ${stageStatus} | 2026-01-01 | WSO-100 |\n\n` +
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

  git('add', '-A');
  git('commit', '-q', '-m', 'init');
  return repo;
}

function dispatch(repo, roleSkill, tool, tool_input) {
  const state = path.join(repo, '.state');
  const sid = `g0-${roleSkill || 'none'}`;
  const env = { ...process.env, CLAUDE_PROJECT_DIR: repo, POD_HOOK_STATE_DIR: state, POD_QUERY_POPUP: '0' };
  if (roleSkill) {
    const t = spawnSync(process.execPath, [path.join(HOOKS, 'role-tracker.mjs')], {
      input: JSON.stringify({ session_id: sid, prompt: `/${roleSkill}` }),
      env,
      encoding: 'utf8',
    });
    assert.equal(t.status, 0, t.stderr);
  }
  return spawnSync(process.execPath, [path.join(HOOKS, 'role-dispatch.mjs'), 'PreToolUse'], {
    input: JSON.stringify({ session_id: sid, tool_name: tool, tool_input }),
    env,
    encoding: 'utf8',
  });
}

test('Web Sign-off passes when approval, state, and all approved handover documents exist', () => {
  const repo = makeProject();
  const res = validateWebSignoff(repo);
  assert.equal(res.valid, true, res.errors.join('; '));
  assert.equal(res.errors.length, 0);

  execFileSync('git', ['-C', repo, 'checkout', '-q', '-b', 'feature/TASK-001-init'], { stdio: 'ignore' });
  const devEdit = dispatch(repo, 'role-developer', 'Edit', { file_path: path.join(repo, 'apps/api/src/app.ts'), old_string: 'a', new_string: 'b' });
  assert.equal(devEdit.status, 0, devEdit.stderr);
  const skillRun = dispatch(repo, 'role-project-manager', 'Skill', { skill: 'sprint-task-generation' });
  assert.equal(skillRun.status, 0, skillRun.stderr);
});

test('Missing Web Sign-off approval blocks dependent engineering edits and skills', () => {
  const repo = makeProject({ signoffApproval: false });
  assert.equal(validateWebSignoff(repo).valid, false);

  execFileSync('git', ['-C', repo, 'checkout', '-q', '-b', 'feature/TASK-001-init'], { stdio: 'ignore' });
  const devEdit = dispatch(repo, 'role-developer', 'Edit', { file_path: path.join(repo, 'apps/api/src/app.ts'), old_string: 'a', new_string: 'b' });
  assert.equal(devEdit.status, 2);
  assert.match(devEdit.stderr, /Web Sign-off is missing or invalid/);

  const skillRun = dispatch(repo, 'role-project-manager', 'Skill', { skill: 'sprint-task-generation' });
  assert.equal(skillRun.status, 2);
  assert.match(skillRun.stderr, /Web Sign-off/);
});

test('Rejected or unpassed Web Sign-off blocks dependent engineering work', () => {
  const rejected = makeProject({ signoffDecision: 'Rejected' });
  assert.equal(validateWebSignoff(rejected).valid, false);
  const r = dispatch(rejected, 'role-qa-engineer', 'Skill', { skill: 'test-case-generation' });
  assert.equal(r.status, 2);

  const notPassed = makeProject({ signoffStatePassed: false });
  assert.equal(validateWebSignoff(notPassed).valid, false);
  const r2 = dispatch(notPassed, 'role-devops-engineer', 'Skill', { skill: 'pipeline-setup' });
  assert.equal(r2.status, 2);
});

test('Missing or Draft handover document blocks dependent engineering work', () => {
  const missing = makeProject({ missingDoc: 'docs/roles/sa/architecture/lld.md' });
  const resMissing = validateWebSignoff(missing);
  assert.equal(resMissing.valid, false);
  assert.ok(resMissing.missingArtifacts.includes('LLD'));
  assert.equal(dispatch(missing, 'role-project-manager', 'Edit', { file_path: path.join(missing, 'docs/sprint/TASK_BOARD.md'), old_string: 'a', new_string: 'b' }).status, 2);

  const draft = makeProject({ draftDoc: 'docs/roles/ba/scope/scope-document.md' });
  const resDraft = validateWebSignoff(draft);
  assert.equal(resDraft.valid, false);
  assert.equal(dispatch(draft, 'role-qa-engineer', 'Skill', { skill: 'test-plan-generation' }).status, 2);
});

test('Invalid WEB_SIGNOFF.json fails validation', () => {
  const badMeta = makeProject({ signoffJson: { signoffId: 'WSO-100', status: 'Pending' } });
  const res = validateWebSignoff(badMeta);
  assert.equal(res.valid, false);
  assert.match(res.errors.join('\n'), /WEB_SIGNOFF\.json/);
});

test('BA-to-Design handover documents cannot be modified or regenerated in POD-Base', () => {
  const repo = makeProject();
  const r = dispatch(repo, 'role-solution-architect', 'Edit', {
    file_path: path.join(repo, 'docs/roles/sa/architecture/hld.md'),
    old_string: 'Approved',
    new_string: 'Modified',
  });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Change Request/);

  const rScope = dispatch(repo, 'role-business-analyst', 'Edit', {
    file_path: path.join(repo, 'docs/roles/ba/scope/scope-document.md'),
    old_string: 'Approved',
    new_string: 'Modified',
  });
  assert.equal(rScope.status, 2);
  assert.match(rScope.stderr, /immutable|final baseline/i);

  write(repo, 'docs/roles/qa/test-cases/test-cases.md', '| Status | Approved |\n');
  const rTc = dispatch(repo, 'role-qa-engineer', 'Edit', {
    file_path: path.join(repo, 'docs/roles/qa/test-cases/test-cases.md'),
    old_string: 'Approved',
    new_string: 'Edited',
  });
  assert.equal(rTc.status, 2);
  assert.match(rTc.stderr, /Approved planning baseline/);
});

test('Governance intake (PROJECT_STATE, APPROVALS_LOG, QUERIES) and project-initialization skill remain allowed before Web Sign-off passes', () => {
  const repo = makeProject({ signoffApproval: false, signoffStatePassed: false });
  assert.equal(dispatch(repo, 'role-project-manager', 'Skill', { skill: 'project-initialization' }).status, 0);
  assert.equal(dispatch(repo, 'role-business-analyst', 'Edit', {
    file_path: path.join(repo, 'docs/governance/PROJECT_STATE.md'),
    old_string: 'NOT YET PASSED',
    new_string: 'PASSED',
  }).status, 0);
});

// WS35: test-data-management (Proposed) is gated by Web Sign-off like its sibling QA skills; no extra criterion.
test('test-data-management runs once Web Sign-off validates', () => {
  const repo = makeProject();
  for (const skill of ['test-data-management', '/test-data-management']) {
    const r = dispatch(repo, 'role-qa-engineer', 'Skill', { skill });
    assert.equal(r.status, 0, `${skill}: ${r.stderr}`);
  }
});

test('test-data-management is blocked without a valid Web Sign-off or with a Draft handover input', () => {
  const missing = makeProject({ signoffApproval: false });
  const r = dispatch(missing, 'role-qa-engineer', 'Skill', { skill: 'test-data-management' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Web Sign-off is missing or invalid/);
  assert.equal(dispatch(missing, null, 'Skill', { skill: 'plugin:test-data-management' }).status, 2);

  const notPassed = makeProject({ signoffStatePassed: false });
  assert.equal(dispatch(notPassed, 'role-qa-engineer', 'Skill', { skill: 'test-data-management' }).status, 2);

  // Mapping depends on test cases; a Draft RTM / test-case baseline fails the handover.
  const draftRtm = makeProject({ draftDoc: 'docs/roles/qa/test-cases/rtm.md' });
  assert.equal(dispatch(draftRtm, 'role-qa-engineer', 'Skill', { skill: 'test-data-management' }).status, 2);

  // Non-dependent skills stay allowed before sign-off (no blanket restriction).
  assert.equal(dispatch(missing, 'role-project-manager', 'Skill', { skill: 'project-initialization' }).status, 0);
});
