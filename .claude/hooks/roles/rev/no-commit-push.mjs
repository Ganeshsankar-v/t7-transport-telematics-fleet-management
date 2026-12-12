// Rule 05: REV reviews and suggests fixes; it never commits or pushes to the author's branch.
export default function check(ctx) {
  if (/\bgit\s+(?:-C\s+\S+\s+)?(commit|push)\b/.test(ctx.command)) {
    return { block: 'REV does not commit or push (Rule 05). Post the suggested fix as a PR review comment for the author.' };
  }
  return null;
}
