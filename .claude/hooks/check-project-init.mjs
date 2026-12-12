// SessionStart hook (WS39): tells the person when this repo is not yet a clean project of its own —
// a `git clone` of POD-Base, or a repo made from the template where base-sync init has not run.
// It runs `init --dry-run` automatically and shows the result, but never deletes or changes a file
// (Rule 05: destructive steps need the person's confirmation — the session runs the real init after
// they confirm). Always exits 0; prints nothing in an initialized project or for a base admin in POD-Base.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { readStdin, parseInput, projectDir, projectInitState } from './lib/hook-io.mjs';

const CMD = 'node scripts/base-sync/base-sync.mjs init';

export function messageFor(state) {
  if (state === 'clone') {
    return [
      'This repo is a git clone of POD-Base, not a project of its own. The queries, CRs, tasks, approvals and demo files in it belong to POD-Base.',
      'To turn it into a clean new project, create an empty GitHub repo for the project, then run:',
      `  ${CMD} --new-origin <new-project-repo-url> --dry-run`,
      `  ${CMD} --new-origin <new-project-repo-url>`,
      'It asks for the project details (client, project, code, database, environments, hosting, integration branch, delivery mode, team), fills CLAUDE.md, PROJECT_CONFIG.md, TEAM.md and PROJECT_STATE.md, removes the POD-Base-only files and clears POD-Base records from the governance logs.',
      'Do not start project work until it has run.',
    ].join('\n');
  }
  if (state === 'uninitialized') {
    return [
      'This project has not been initialized yet (.pod/base.json is missing), so it may still carry POD-Base records and details.',
      `Run on a work branch: ${CMD} --dry-run, then ${CMD}`,
      'It asks for the project details, fills CLAUDE.md, PROJECT_CONFIG.md, TEAM.md and PROJECT_STATE.md, and removes the POD-Base-only files and records. If pod-admin already filled the details, add --no-details.',
    ].join('\n');
  }
  return null;
}

// Runs `init --dry-run` (changes nothing) so the person sees at once what init will do.
// stdin is not a TTY here, so init previews without asking for the details or the repo URL.
export function runPreview(dir) {
  const r = spawnSync(process.execPath, [path.join(dir, 'scripts', 'base-sync', 'base-sync.mjs'), 'init', '--dry-run'], {
    cwd: dir, encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'pipe'],
  });
  const out = `${r.stdout || ''}${r.stderr || ''}`.trim();
  if (r.status !== 0 || !out) return null;
  const count = (re) => out.split('\n').filter((l) => re.test(l)).length;
  return {
    out,
    summary: `Preview (init --dry-run, nothing changed): would remove ${count(/would remove base-only file/)} POD-Base-only files, ` +
      `clear POD-Base records from ${count(/would clear this repo's records/)} governance logs and fill the project details.`,
  };
}

function main() {
  try {
    const input = parseInput(readStdin()) || {};
    const dir = projectDir(input);
    const state = projectInitState(dir);
    const text = messageFor(state);
    if (!text) return;
    const preview = runPreview(dir);
    const realCmd = state === 'clone' ? `${CMD} --new-origin <url>` : CMD;
    process.stdout.write(
      JSON.stringify({
        systemMessage: preview ? `${text}\n\n${preview.summary}` : text,
        hookSpecificOutput: {
          hookEventName: 'SessionStart',
          additionalContext: `${text}\n\n` +
            (preview ? `The init --dry-run already ran automatically at session start. Its output:\n${preview.out}\n\n` : '') +
            'Tell the person this before anything else, and offer to finish the setup now: ' +
            (state === 'clone' ? 'ask for the URL of the empty project repo, ' : '') +
            'ask for the project details (client, project, code, database, task tracker, environments, hosting, integration branch, delivery mode, team), ' +
            `write them to a project-setup.json outside the repo, show the plan, and run "${realCmd} --details <file>" only after they confirm (Rule 05: it deletes files).`,
        },
      }),
    );
  } catch {
    // inform only — never fail the session start
  }
}

if (process.argv[1] && /check-project-init\.mjs$/.test(process.argv[1].replace(/\\/g, '/'))) {
  main();
  process.exit(0);
}
