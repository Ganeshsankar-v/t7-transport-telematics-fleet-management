// After a DEV edit under apps/web|api|mobile: lint (auto-fix), then lint and typecheck again.
// Failures are fed back to Claude to fix (Rule 06: loop until verified). Skips apps not scaffolded yet.
// Port of the former global format-and-check.sh.
import path from 'node:path';
import { APPS, appOf, npmScripts, hasGradle, run, gradle } from '../../lib/run.mjs';

export default function check(ctx) {
  const app = appOf(ctx.rel);
  if (!app) return null;
  const abs = path.join(ctx.root, APPS[app].dir);
  const failures = [];
  if (APPS[app].kind === 'npm') {
    const scripts = npmScripts(abs);
    if (!scripts) return null;
    if (scripts.lint) {
      run(abs, 'npm', ['run', 'lint', '--', '--fix']);
      const r = run(abs, 'npm', ['run', 'lint']);
      if (!r.ok) failures.push(`npm run lint (${APPS[app].dir}):\n${r.output}`);
    }
    if (scripts.typecheck) {
      const r = run(abs, 'npm', ['run', 'typecheck']);
      if (!r.ok) failures.push(`npm run typecheck (${APPS[app].dir}):\n${r.output}`);
    }
  } else if (hasGradle(abs)) {
    run(abs, gradle, ['ktlintFormat']);
    const r = run(abs, gradle, ['ktlintCheck']);
    if (!r.ok) failures.push(`gradlew ktlintCheck (${APPS[app].dir}):\n${r.output}`);
  }
  return failures.length ? { block: `fix these before continuing:\n${failures.join('\n\n')}` } : null;
}
