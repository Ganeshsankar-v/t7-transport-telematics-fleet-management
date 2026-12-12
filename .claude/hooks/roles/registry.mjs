// Role hook registry (WS22, updated for POD-Base Development-to-Deployment separation).
// Which checks run for which role, on which event and tool.
// Catalogue and rationale: .claude/hooks/README.md. Add a check here, not in settings.json.
import commitMsg from './common/commit-msg.mjs';
import noCodeEdits from './common/no-code-edits.mjs';
import projectStateBaOnly from './common/project-state-ba-only.mjs';
import approvalsAppendOnly from './common/approvals-append-only.mjs';
import approvalsFormat from './common/approvals-format.mjs';
import immutableHandoverDocs from './common/immutable-handover-docs.mjs';
import devWorkBranch from './dev/work-branch.mjs';
import devNoContractOrGovernance from './dev/no-contract-or-governance.mjs';
import devNewDependency from './dev/new-dependency.mjs';
import devLintTypecheck from './dev/lint-typecheck.mjs';
import devBuildBeforeStop from './dev/build-before-stop.mjs';
import revNoCommitPush from './rev/no-commit-push.mjs';
import qaTestPathsOnly from './qa/test-paths-only.mjs';
import saOpenapiCheck from './sa/openapi-check.mjs';
import pmIdIntegrity from './pm/id-integrity.mjs';
import opsProdDeployAsk from './ops/prod-deploy-ask.mjs';
import opsWorkflowLint from './ops/workflow-lint.mjs';
import badmJsonValid from './badm/json-valid.mjs';
import badmSkillFrontmatter from './badm/skill-frontmatter.mjs';

// /role-<skill> -> role code (BA-to-Design-exclusive roles RA and UX live in BA-TO-DESIGN/)
export const ROLE_SKILLS = {
  'role-business-analyst': 'BA',
  'role-solution-architect': 'SA',
  'role-project-manager': 'PM',
  'role-qa-engineer': 'QA',
  'role-developer': 'DEV',
  'role-code-reviewer': 'REV',
  'role-security-engineer': 'SEC',
  'role-devops-engineer': 'OPS',
  'role-base-admin': 'BADM',
};

// Work skills restricted to their owning role(s) (Rule 00).
export const SKILL_OWNERS = {};

const EDIT = /^(Edit|Write|MultiEdit|NotebookEdit)$/;
const BASH = /^Bash$/;
const ANY = /.*/;

const pre = (tools, check) => ({ event: 'PreToolUse', tools, check });
const post = (tools, check) => ({ event: 'PostToolUse', tools, check });
const stop = (check) => ({ event: 'Stop', tools: ANY, check });

// soft() marks a check as a separation-of-duties / role-lane restriction (WS30).
const soft = (hook) => ({ ...hook, soloRelaxed: true });

// Checks every pod delivery role gets (Rules 03, 05, and immutable BA-to-Design handover baseline).
export const DELIVERY_COMMON = [
  pre(BASH, commitMsg),
  soft(pre(EDIT, projectStateBaOnly)),
  pre(EDIT, approvalsAppendOnly),
  post(EDIT, approvalsFormat),
  pre(EDIT, immutableHandoverDocs),
];

// Checks that run in every session, before the role's own checks, even with no role loaded.
export const GLOBAL_HOOKS = [];

// Engine validators (WS42): descriptors for lib/engine.mjs, run by role-dispatch.mjs after the checks above.
// Empty in WS42: the engine ships with no validators, so hook behaviour is unchanged. A later workstream
// adds descriptors here. A validator that depends on a governance decision names it in `gd`.
export const ENGINE_VALIDATORS = [];

// Governance decision status the policy layer reads (lib/policy.mjs gdResolved). Intentionally empty: a
// decision counts as resolved only when marked Approved WITH an approval reference, and nothing is
// recorded here without separate authorization. Unresolved decisions keep their validators Alert-only.
export const GD_STATUS = {};

export const ROLE_HOOKS = {
  DEV: [
    ...DELIVERY_COMMON,
    pre(EDIT, devWorkBranch),
    soft(pre(EDIT, devNoContractOrGovernance)),
    pre(BASH, devNewDependency),
    post(EDIT, devLintTypecheck),
    stop(devBuildBeforeStop),
  ],
  REV: [...DELIVERY_COMMON, soft(pre(EDIT, noCodeEdits)), soft(pre(BASH, revNoCommitPush))],
  QA: [...DELIVERY_COMMON, soft(pre(EDIT, qaTestPathsOnly))],
  SA: [...DELIVERY_COMMON, soft(pre(EDIT, noCodeEdits)), post(EDIT, saOpenapiCheck)],
  BA: [...DELIVERY_COMMON, soft(pre(EDIT, noCodeEdits))],
  PM: [...DELIVERY_COMMON, soft(pre(EDIT, noCodeEdits)), post(EDIT, pmIdIntegrity)],
  SEC: [...DELIVERY_COMMON, soft(pre(EDIT, noCodeEdits))],
  OPS: [...DELIVERY_COMMON, pre(BASH, opsProdDeployAsk), post(EDIT, opsWorkflowLint)],
  BADM: [pre(BASH, commitMsg), post(EDIT, badmJsonValid), post(EDIT, badmSkillFrontmatter)],
};
