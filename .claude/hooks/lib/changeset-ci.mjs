// CI-side changeset (WS42). Builds the same shape as changeset-hook.mjs from `git diff base...head`:
//   { source: 'ci', files: [{ path, status: 'A'|'M'|'D', content: string|null }], command: '' }
// `content` is the file at `head` (null for a deleted file). Git is run with execFile (no shell), so a
// ref name or path can never be interpreted as a command. Throws on a git failure: the CI runner turns
// that into a failed check (fail closed), never a pass.
import { execFileSync } from 'node:child_process';

const REF = /^[A-Za-z0-9._\/@{}~^-]+$/;
const MAX = 16 * 1024 * 1024;

function git(root, args) {
  return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: MAX });
}

export function fromGitDiff(ectx, base, head) {
  for (const ref of [base, head]) {
    if (typeof ref !== 'string' || !REF.test(ref) || ref.startsWith('-')) throw new Error(`invalid git ref: ${JSON.stringify(ref)}`);
  }
  const out = git(ectx.root, ['diff', '--name-status', '--no-renames', '-z', `${base}...${head}`]);
  const parts = out.split('\0').filter(Boolean);
  const files = [];
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const code = parts[i][0];
    const rel = ectx.normalizePath(parts[i + 1]);
    if (!rel) continue;
    const status = code === 'A' ? 'A' : code === 'D' ? 'D' : 'M';
    let content = null;
    if (status !== 'D') {
      try {
        content = git(ectx.root, ['show', `${head}:${rel}`]);
      } catch {
        content = null;
      }
    }
    files.push({ path: rel, status, content });
  }
  files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return { source: 'ci', files, command: '' };
}
