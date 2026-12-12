// Policy layer (WS42). Decides what a Finding means for the current event and mode. Pure functions.
//
// Rules, in order:
//  1. Applicability: solo mode drops role-lane validators (lane 'role'); universal ones always run.
//     POD-Base repo mode (badm) runs no QA validators (domain 'qa'). A validator may limit itself to
//     certain events (CI included) and tools.
//  2. Governance: a validator that depends on a governance decision (descriptor `gd`) can never block
//     or ask until EVERY decision it names is recorded as Approved with an approval reference. Until
//     then its block/ask findings are downgraded to alert. This is how unresolved policy stays
//     advisory. WS42 reads no governance file and records no decision: the decision status is a plain
//     object passed in by the caller (default: nothing approved), e.g.
//       { 'GD-05': { status: 'Approved', approvalRef: 'APPROVALS_LOG 2026-12-20 #12' } }
//  3. Event: PreToolUse may block or ask. PostToolUse/Stop can only give feedback: block is fed back,
//     ask becomes an alert. CI cannot prompt: block fails the check, ask is reported as a notice.
export const SEVERITIES = ['block', 'ask', 'alert'];

export function gdResolved(gdStatus, id) {
  const e = gdStatus && Object.prototype.hasOwnProperty.call(gdStatus, id) ? gdStatus[id] : null;
  return !!e && e.status === 'Approved' && typeof e.approvalRef === 'string' && e.approvalRef.trim() !== '';
}

export const gdList = (v) => (Array.isArray(v?.gd) ? v.gd : v?.gd ? [v.gd] : []);

export function applicable(v, ctx, changeset) {
  if (ctx.mode === 'solo' && v.lane === 'role') return false;
  if (ctx.mode === 'badm' && v.domain === 'qa') return false;
  if (Array.isArray(v.events) && !v.events.includes(ctx.event)) return false;
  if (v.tools instanceof RegExp && ctx.event !== 'CI') {
    const tool = changeset?.tool || '';
    if (!v.tools.test(tool)) return false;
  }
  return true;
}

// Downgrade findings of validators whose governance decisions are not all Approved with a reference.
export function applyGovernance(findings, validators, gdStatus = {}) {
  const byId = new Map(validators.map((v) => [v.id, v]));
  const downgraded = [];
  const out = findings.map((f) => {
    if (f.severity === 'alert') return f;
    if (/^VALIDATOR_|^DESCRIPTOR_/.test(f.code)) return f; // an engine fault is never a policy question: it keeps its severity (fail closed)
    const unresolved = gdList(byId.get(f.validator)).filter((id) => !gdResolved(gdStatus, id));
    if (!unresolved.length) return f;
    downgraded.push({ validator: f.validator, code: f.code, from: f.severity, pending: unresolved });
    return { ...f, severity: 'alert' };
  });
  return { findings: out, downgraded };
}

export const formatFinding = (f) => `[${f.validator}/${f.code}]${f.path ? ` ${f.path}:` : ''} ${f.message}${f.fix ? ` Fix: ${f.fix}` : ''}`;

// -> { action: 'block'|'ask'|'allow', blocks: string[], asks: string[], alerts: Finding[] }
export function decide(findings, event) {
  const blocks = [];
  const asks = [];
  const alerts = [];
  for (const f of findings) {
    if (f.severity === 'block') blocks.push(formatFinding(f));
    else if (f.severity === 'ask' && (event === 'PreToolUse' || event === 'CI')) {
      if (event === 'PreToolUse') asks.push(formatFinding(f));
      else alerts.push(f); // CI cannot prompt: reported, does not fail the check
    } else alerts.push(f);
  }
  return { action: blocks.length ? 'block' : asks.length ? 'ask' : 'allow', blocks, asks, alerts };
}
