// pipeline-setup: a broken workflow blocks every PR. Uses actionlint when installed; otherwise basic checks.
import { commandAvailable } from '../../lib/hook-io.mjs';
import { run } from '../../lib/run.mjs';

export default function check(ctx) {
  if (!/^\.github\/workflows\/[^/]+\.ya?ml$/i.test(ctx.rel || '')) return null;
  if (commandAvailable('actionlint')) {
    const r = run(ctx.root, 'actionlint', [JSON.stringify(ctx.rel)], 120000);
    return r.ok ? null : { block: `actionlint ${ctx.rel} failed:\n${r.output}` };
  }
  const text = ctx.readFile(ctx.rel);
  if (text == null) return null;
  const problems = [];
  if (/\t/.test(text)) problems.push('contains tab characters (YAML needs spaces)');
  if (!/^(on|"on"|'on'):/m.test(text)) problems.push('missing top-level "on:"');
  if (!/^jobs:/m.test(text)) problems.push('missing top-level "jobs:"');
  if (!problems.length) return null;
  return { block: `${ctx.rel} (basic check; install actionlint for a full lint):\n  ${problems.join('\n  ')}` };
}
