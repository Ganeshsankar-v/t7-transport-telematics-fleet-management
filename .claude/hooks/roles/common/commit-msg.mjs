// Rule 05: commit messages are `<type>(<area>): <summary> [TASK-###]` (DEF-### / CR-### for fixes and hotfixes).
// Base admins trace to a work stream instead: [WS##].
// The one-time project setup commit that base-sync init and pod-admin print uses [<CODE>-INIT] (any role).
// Only checks commits whose message is given with -m / --message (including a heredoc in -m).
const TYPES = '(feat|fix|refactor|test|docs|chore|ci)';
const INIT_ID = String.raw`[A-Z][A-Z0-9]{1,9}-INIT`;

export default function check(ctx) {
  const cmd = ctx.command;
  if (!/\bgit\s+(?:-C\s+\S+\s+)?commit\b/.test(cmd)) return null;
  const subject = commitSubject(cmd);
  if (subject == null) return null;
  const ids = String.raw`(?:TASK|DEF|CR)-\d+|${INIT_ID}` + (ctx.role === 'BADM' ? String.raw`|WS\d+` : '');
  const re = new RegExp(String.raw`^${TYPES}\([^)]+\): .+ \[(?:${ids})\]$`);
  if (re.test(subject.trim())) return null;
  return {
    block:
      `commit message "${subject.trim()}" does not follow Rule 05: ` +
      `<type>(<area>): <summary> [${ctx.role === 'BADM' ? 'WS##' : 'TASK-###'}], ` +
      'type one of feat, fix, refactor, test, docs, chore, ci. Example: feat(auth): add OTP login [TASK-012]',
  };
}

// First line of the commit message, or null when there is no -m.
export function commitSubject(cmd) {
  // heredoc: -m "$(cat <<'EOF' ... EOF )"
  const here = cmd.match(/(?:-m|--message)[=\s]+"?\$\(cat\s+<<-?\s*['"]?(\w+)['"]?\s*\r?\n([\s\S]*?)\r?\n\s*\1/);
  if (here) return firstLine(here[2]);
  const dq = cmd.match(/(?:-m|--message)[=\s]+"((?:[^"\\]|\\.)*)"/);
  if (dq) return firstLine(dq[1].replace(/\\"/g, '"'));
  const sq = cmd.match(/(?:-m|--message)[=\s]+'([^']*)'/);
  if (sq) return firstLine(sq[1]);
  const bare = cmd.match(/(?:-m|--message)[=\s]+([^\s"'-]\S*)/);
  if (bare) return bare[1];
  return null;
}

const firstLine = (s) => s.split(/\r?\n/).find((l) => l.trim() !== '') ?? '';
