// Role hook dispatcher (WS22). Wired in .claude/settings.json for PreToolUse, PostToolUse and Stop:
//   node "$CLAUDE_PROJECT_DIR/.claude/hooks/role-dispatch.mjs" <Event>
// Reads the role role-tracker.mjs recorded for this session and runs only that role's checks
// from roles/registry.mjs.
//   GLOBAL_HOOKS run first in every session, with or without a role (WS23: skill ownership).
//   PreToolUse: unreadable input -> blocked (fail closed). No role -> edits ask the person (Rule 00),
//               except in the POD-Base repo itself, where a no-role session runs as BADM and edits are
//               allowed without a prompt (WS27, isPodBaseRepo in lib/hook-io.mjs).
//               First { block } -> exit 2. Otherwise any { ask } -> permission prompt.
//   PostToolUse / Stop: every { block } message is fed back to Claude (exit 2).
import { readStdin, parseInput, buildContext, readRole, isPodBaseRepo, isEditTool, readDeliveryMode } from './lib/hook-io.mjs';
import { ROLE_HOOKS, GLOBAL_HOOKS, DELIVERY_COMMON, ENGINE_VALIDATORS, GD_STATUS } from './roles/registry.mjs';
import { validateWebSignoff, isDependentEngineeringAction } from './validate-web-signoff.mjs';

const event = process.argv[2];
const input = parseInput(readStdin());

if (!input) {
  if (event === 'PreToolUse') {
    process.stderr.write('Blocked: the role hook could not read its input, so it fails closed. Check that node runs in this shell.\n');
    process.exit(2);
  }
  process.exit(0);
}

const ctx = buildContext(event, input);
// POD-Base repo mode (WS27): in the POD-Base template repo a session with no role runs as BADM, so base
// admins are not asked to load a role, and edits are allowed without a prompt (secrets paths excepted).
const baseRepo = isPodBaseRepo(ctx.root);
// Delivery mode (WS30). Solo relaxation never applies in the POD-Base repo (base admins have their own
// mode); elsewhere, solo is honored only when PROJECT_CONFIG.md says so (fail-safe to team otherwise).
const soloMode = !baseRepo && readDeliveryMode(ctx.root) === 'solo';
const loadedRole = readRole(ctx.root, input.session_id);
// Solo mode (WS30): the single operator holds every role. When no role skill is loaded,
// universal delivery checks (non-soft) still run under solo mode.
const role = loadedRole || (baseRepo ? 'BADM' : null);
ctx.role = role;

// Solo mode drops separation-of-duties / role-lane checks (soft()); universal guardrails always run.
const applies = (h) => h.event === event && h.tools.test(ctx.tool || (event === 'Stop' ? 'Stop' : '')) && !(soloMode && h.soloRelaxed);
const globalChecks = GLOBAL_HOOKS.filter(applies);
const roleChecks = () => (role ? ROLE_HOOKS[role] || [] : soloMode ? DELIVERY_COMMON : []);

// Stop: do not keep forcing Claude to continue once it is already continuing because of a Stop hook.
if (event === 'Stop' && input.stop_hook_active) process.exit(0);

// Web Sign-off enforcement: in client projects (not POD-Base repo mode), block
// dependent engineering activities until Web Sign-off and approved handover documents validate.
if (!baseRepo && role !== 'BADM' && event === 'PreToolUse' && isDependentEngineeringAction(ctx)) {
  const signoff = validateWebSignoff(ctx.root);
  if (!signoff.valid) {
    const who = role || 'no-role';
    process.stderr.write(
      `NOT ACCEPTED (${who} role hook): Web Sign-off is missing or invalid; dependent engineering activities are blocked.\n` +
        signoff.errors.map((e) => `  - ${e}`).join('\n') +
        '\n',
    );
    process.exit(2);
  }
}

if (!role && !globalChecks.length && !soloMode) {
  // Team mode with no role loaded: Rule 00 requires a role before producing files.
  if (event === 'PreToolUse' && /^(Edit|Write|MultiEdit|NotebookEdit)$/.test(ctx.tool)) {
    ask('No role is loaded in this session. Rule 00: load your role skill (/role-...) before producing files or code.');
  }
  // WS42: engine validators are universal, so they still run with no role; with none registered this exits as before.
  if (!ENGINE_VALIDATORS.length) process.exit(0);
}

const checks = [...globalChecks, ...roleChecks().filter(applies)];

const blocks = [];
const asks = [];
for (const h of checks) {
  let result;
  try {
    result = h.check(ctx);
  } catch (err) {
    result = event === 'PreToolUse' ? { block: `role hook error (${err.message}); failing closed.` } : null;
  }
  if (result?.block) {
    blocks.push(result.block);
    if (event === 'PreToolUse') break;
  } else if (result?.ask) asks.push(result.ask);
}

// Engine validators (WS42). Skipped entirely when none are registered, so behaviour is unchanged. The engine
// is loaded lazily inside the try: a load or run failure blocks a PreToolUse call (fail closed).
if (ENGINE_VALIDATORS.length && !(event === 'PreToolUse' && blocks.length)) {
  try {
    const { buildEngineContext } = await import('./lib/context.mjs');
    const { fromHook } = await import('./lib/changeset-hook.mjs');
    const { evaluate } = await import('./lib/engine.mjs');
    const ectx = buildEngineContext({ event, root: ctx.root, mode: baseRepo ? 'badm' : soloMode ? 'solo' : 'team', role });
    const verdict = evaluate(ectx, fromHook(input, ectx), ENGINE_VALIDATORS, { gdStatus: GD_STATUS });
    blocks.push(...verdict.blocks);
    asks.push(...verdict.asks);
  } catch (err) {
    if (event === 'PreToolUse') blocks.push(`engine error (${err.message}); failing closed.`);
  }
}

if (blocks.length) {
  const who = role || 'no-role';
  const prefix = event === 'PreToolUse' ? `NOT ACCEPTED (${who} role hook)` : `${who} role hook`;
  process.stderr.write(blocks.map((b) => `${prefix}: ${b}`).join('\n') + '\n');
  process.exit(2);
}
if (asks.length) ask(asks.map((a) => `${role} role hook: ${a}`).join('\n'));
if (baseRepo && role === 'BADM' && event === 'PreToolUse' && isEditTool(ctx) && !isSecretPath(ctx.absFile)) {
  decide('allow', 'POD-Base repo mode (WS27): base admin edit allowed without a prompt.');
}
process.exit(0);

function isSecretPath(file) {
  if (!file) return true;
  return /(^|\/)\.env(?!\.example$)(\.|$)|(^|\/)secrets\/|\.(pem|key|p12|pfx)$|(^|\/)\.claude\/settings\.local\.json$/i.test(file);
}

function decide(permissionDecision, reason) {
  process.stdout.write(
    JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision, permissionDecisionReason: reason } }),
  );
  process.exit(0);
}

function ask(reason) {
  decide('ask', reason);
}
