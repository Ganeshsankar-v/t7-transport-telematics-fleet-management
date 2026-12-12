// Validation engine (WS42). One engine, pure validators, shared by the hook adapter (role-dispatch.mjs)
// and the CI runner (bin/validate-repo.mjs).
//
// A validator descriptor:
//   { id, run(ctx, changeset) -> Finding[], mandatory?: bool, lane?: 'universal'|'role',
//     domain?: 'common'|'qa', gd?: string|string[], events?: string[], tools?: RegExp }
// A Finding: { validator, code, severity: 'block'|'ask'|'alert', path: string|null, message,
//              gap: string|null, fix: string|null }
//
// Faults: a validator that throws, returns something that is not an array of valid findings, or runs
// longer than the budget produces an error finding instead of a silent pass. The error finding blocks
// (fail closed) when the validator is mandatory and the event is PreToolUse or CI; otherwise it is an
// alert and is logged (fail open, but never silent). Validators are synchronous; the budget is checked
// after the call, because a synchronous call cannot be pre-empted.
import { SEVERITIES, applicable, applyGovernance, decide } from './policy.mjs';
import { logEvent } from './log.mjs';

export const DEFAULT_BUDGET_MS = 2000;
const isStr = (s) => typeof s === 'string' && s.trim() !== '';
const strOrNull = (s) => s === null || typeof s === 'string';

// Returns an error string, or null when the finding is well formed.
export function validateFinding(f, validatorId) {
  if (!f || typeof f !== 'object' || Array.isArray(f)) return 'finding is not an object';
  if (!isStr(f.validator)) return 'validator missing';
  if (validatorId && f.validator !== validatorId) return `validator "${f.validator}" does not match "${validatorId}"`;
  if (!isStr(f.code)) return 'code missing';
  if (!SEVERITIES.includes(f.severity)) return `severity "${f.severity}" is not block, ask or alert`;
  if (!strOrNull(f.path)) return 'path must be a string or null';
  if (!isStr(f.message)) return 'message missing';
  if (!strOrNull(f.gap)) return 'gap must be a string or null';
  if (!strOrNull(f.fix)) return 'fix must be a string or null';
  return null;
}

export const makeFinding = (validator, code, severity, message, extra = {}) => ({
  validator,
  code,
  severity,
  path: extra.path ?? null,
  message,
  gap: extra.gap ?? null,
  fix: extra.fix ?? null,
});

const failsClosed = (v, event) => v.mandatory === true && (event === 'PreToolUse' || event === 'CI');
const errorFinding = (v, ctx, code, detail) =>
  makeFinding(v.id || 'engine', code, failsClosed(v, ctx.event) ? 'block' : 'alert', `validator fault: ${detail}`, {
    fix: 'Fix or remove the validator; the engine does not skip a failing check silently.',
  });

function freezeChangeset(cs) {
  for (const f of cs.files) Object.freeze(f);
  Object.freeze(cs.files);
  return Object.freeze(cs);
}

export function runValidators(ctx, changeset, validators, { budgetMs = DEFAULT_BUDGET_MS, now = Date.now } = {}) {
  const findings = [];
  const ran = [];
  const frozen = freezeChangeset({ ...changeset, files: [...changeset.files] });
  for (const v of validators) {
    if (!v || !isStr(v.id) || typeof v.run !== 'function') {
      findings.push(errorFinding({ id: v?.id, mandatory: true }, ctx, 'DESCRIPTOR_INVALID', 'validator descriptor needs an id and a run function'));
      continue;
    }
    if (!applicable(v, ctx, frozen)) continue;
    ran.push(v.id);
    const started = now();
    let out;
    try {
      out = v.run(ctx, frozen);
    } catch (err) {
      findings.push(errorFinding(v, ctx, 'VALIDATOR_THROW', `${v.id} threw: ${err?.message || err}`));
      continue;
    }
    if (now() - started > budgetMs) {
      findings.push(errorFinding(v, ctx, 'VALIDATOR_TIMEOUT', `${v.id} exceeded its ${budgetMs} ms budget`));
      continue;
    }
    if (!Array.isArray(out)) {
      findings.push(errorFinding(v, ctx, 'VALIDATOR_BAD_OUTPUT', `${v.id} did not return an array of findings`));
      continue;
    }
    for (const f of out) {
      const bad = validateFinding(f, v.id);
      if (bad) findings.push(errorFinding(v, ctx, 'VALIDATOR_BAD_FINDING', `${v.id} returned a malformed finding (${bad})`));
      else findings.push({ ...f });
    }
  }
  return { findings, ran };
}

// Run, apply governance status, decide, log. Never throws for a validator fault.
export function evaluate(ctx, changeset, validators, { gdStatus = {}, budgetMs } = {}) {
  const { findings: raw, ran } = runValidators(ctx, changeset, validators, { budgetMs });
  const { findings, downgraded } = applyGovernance(raw, validators, gdStatus);
  const decision = decide(findings, ctx.event);
  for (const f of findings) {
    if (f.severity === 'alert' || /^VALIDATOR_|^DESCRIPTOR_/.test(f.code)) logEvent(ctx.root, 'finding', { validator: f.validator, code: f.code, severity: f.severity, path: f.path, message: f.message, event: ctx.event, mode: ctx.mode });
  }
  for (const d of downgraded) logEvent(ctx.root, 'downgraded', { validator: d.validator, code: d.code, from: d.from, pending: d.pending.join(','), event: ctx.event });
  return { ...decision, findings, downgraded, ran };
}
