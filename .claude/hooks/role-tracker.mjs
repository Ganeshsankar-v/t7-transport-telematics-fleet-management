// UserPromptSubmit hook (WS22): records which /role-* skill this session loaded, so
// role-dispatch.mjs can run that role's hooks. Role skills have disable-model-invocation: true,
// so a user prompt is the only way they load.
// Rule 00: one role per session. Loading a different role later is blocked; start a new session.
// Rule 00: a restricted work skill (SKILL_OWNERS in roles/registry.mjs) typed by any other role is blocked.
import { readStdin, parseInput, projectDir, readRole, writeRole, readDeliveryMode } from './lib/hook-io.mjs';
import { ROLE_SKILLS, SKILL_OWNERS } from './roles/registry.mjs';

const skillName = (raw) => String(raw || '').trim().replace(/^\//, '').split(':').pop().toLowerCase();
function ownerBlock(skill, role) {
  const owners = SKILL_OWNERS[skill];
  if (!owners || owners.includes(role)) return null;
  const ownerSkill = Object.keys(ROLE_SKILLS).find((k) => ROLE_SKILLS[k] === owners[0]) || 'role-…';
  return `/${skill} is a ${owners.join('/')} skill. ${role ? `This session acts as ${role}. ` : 'No role is loaded in this session. '}Rule 00: only the owning role may use it. Open a session with /${ownerSkill} instead.`;
}

const input = parseInput(readStdin());
if (!input) process.exit(0); // nothing to record; the dispatcher reports a missing role on the first edit

const prompt = String(input.prompt || '');
const root = projectDir(input);
// Solo mode (WS30): the single operator holds every role, so skill-ownership and the one-role-per-session
// rule do not apply. Team mode (default / fail-safe) keeps both in force.
const soloMode = readDeliveryMode(root) === 'solo';

// WS23: a typed /<skill> that is restricted to an owning role (SKILL_OWNERS) is blocked here,
// because a user-typed skill does not go through the Skill tool's PreToolUse hook. Solo mode skips this.
const typed =
  prompt.match(/^\s*\/([a-z0-9:-]+)/i) ||
  prompt.match(/<command-name>\s*\/?([a-z0-9:-]+)\s*<\/command-name>/i);
if (typed && !soloMode) {
  const msg = ownerBlock(skillName(typed[1]), readRole(root, input.session_id));
  if (msg) {
    process.stderr.write(`Blocked: ${msg}\n`);
    process.exit(2);
  }
}

const m =
  prompt.match(/^\s*\/(role-[a-z-]+)\b/) ||
  prompt.match(/<command-name>\s*\/?(role-[a-z-]+)\s*<\/command-name>/);
if (!m) process.exit(0);

const code = ROLE_SKILLS[m[1]];
if (!code) process.exit(0);

const current = readRole(root, input.session_id);

// Team mode: Rule 00 allows exactly one role per session — a different role is blocked.
// Solo mode: the operator switches roles freely; record the latest so its playbook/checks apply.
if (current && current !== code && !soloMode) {
  process.stderr.write(
    `Blocked: this session already acts as ${current}. Rule 00 allows exactly one role per session. ` +
      `Start a new Claude Code session and load /${m[1]} there.\n`,
  );
  process.exit(2);
}

writeRole(root, input.session_id, code);
process.exit(0);
