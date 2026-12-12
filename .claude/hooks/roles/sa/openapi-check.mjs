// Rule 05: the OpenAPI contract is the source for API work, so it must stay valid.
// Uses Redocly CLI when installed; otherwise basic structural checks.
import { commandAvailable } from '../../lib/hook-io.mjs';
import { run } from '../../lib/run.mjs';

const METHODS = /^ {4}(get|put|post|delete|patch|options|head|trace):\s*$/;

export default function check(ctx) {
  if (!/(^|\/)openapi\.ya?ml$/i.test(ctx.rel || '')) return null;
  if (commandAvailable('redocly')) {
    const r = run(ctx.root, 'redocly', ['lint', JSON.stringify(ctx.rel)], 120000);
    return r.ok ? null : { block: `redocly lint ${ctx.rel} failed:\n${r.output}` };
  }
  const text = ctx.readFile(ctx.rel);
  if (text == null) return null;
  const problems = [];
  if (/\t/.test(text)) problems.push('contains tab characters (YAML needs spaces)');
  if (!/^openapi:\s*['"]?3\.\d/m.test(text)) problems.push('missing top-level "openapi: 3.x"');
  const lines = text.split(/\r?\n/);
  const ids = new Map();
  for (let i = 0; i < lines.length; i++) {
    if (!METHODS.test(lines[i])) continue;
    let opId = null;
    for (let j = i + 1; j < lines.length && (/^ {6,}/.test(lines[j]) || !lines[j].trim()); j++) {
      const m = lines[j].match(/^ {6}operationId:\s*['"]?([\w.-]+)/);
      if (m) { opId = m[1]; break; }
    }
    if (!opId) problems.push(`line ${i + 1}: operation "${lines[i].trim()}" has no operationId`);
    else if (ids.has(opId)) problems.push(`operationId "${opId}" is used twice (lines ${ids.get(opId)} and ${i + 1})`);
    else ids.set(opId, i + 1);
  }
  if (!problems.length) return null;
  return { block: `${ctx.rel} (basic check; install @redocly/cli for a full lint):\n  ${problems.join('\n  ')}` };
}
