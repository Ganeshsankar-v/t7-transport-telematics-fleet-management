// Before a DEV turn ends: build and test every app with uncommitted changes (Rule 05: tests ship with
// the code; Rule 06: loop until verified). Failures keep Claude working. Port of tests-before-done.sh,
// which ran the build only; this also runs the app's `test` script when it has one.
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { APPS, appOf, npmScripts, hasGradle, run, gradle } from '../../lib/run.mjs';

export default function check(ctx) {
  const changed = new Set(changedFiles(ctx.root).map(appOf).filter(Boolean));
  const failures = [];
  for (const app of changed) {
    const abs = path.join(ctx.root, APPS[app].dir);
    if (APPS[app].kind === 'npm') {
      const scripts = npmScripts(abs);
      if (!scripts) continue;
      for (const s of ['build', 'test']) {
        if (!scripts[s]) continue;
        const r = run(abs, 'npm', ['run', s], 600000);
        if (!r.ok) failures.push(`npm run ${s} failed in ${APPS[app].dir}:\n${r.output}`);
      }
    } else if (hasGradle(abs)) {
      const r = run(abs, gradle, ['build'], 600000);
      if (!r.ok) failures.push(`gradlew build failed in ${APPS[app].dir}:\n${r.output}`);
    }
  }
  return failures.length ? { block: `do not stop yet; fix these first:\n${failures.join('\n\n')}` } : null;
}

function changedFiles(root) {
  const git = (args) => {
    try {
      return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      return '';
    }
  };
  return (git(['diff', '--name-only', 'HEAD']) + git(['ls-files', '--others', '--exclude-standard'])).split(/\r?\n/).filter(Boolean);
}
