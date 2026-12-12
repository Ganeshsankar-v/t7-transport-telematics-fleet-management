// Rule 05: a new dependency needs a justification in the PR and no known High/Critical vulnerabilities.
// Adding one asks the person first. Plain `npm install` / `npm ci` (no package names) is not asked.
export default function check(ctx) {
  const cmd = ctx.command;
  const m =
    cmd.match(/\b(npm|pnpm)\s+(?:install|i|add)\s+((?:[^;&|\n])*)/) || cmd.match(/\b(yarn)\s+add\s+((?:[^;&|\n])*)/);
  if (!m) return null;
  const pkgs = m[2].split(/\s+/).filter((a) => a && !a.startsWith('-'));
  if (!pkgs.length) return null;
  return {
    ask:
      `adds dependencies (${pkgs.join(', ')}). Rule 05: justify each in the PR and check it has no known ` +
      'High/Critical vulnerabilities. Is this needed by the assigned task?',
  };
}
