// Rule 05: code changes only on a work branch named for an assigned task (or a defect / hotfix CR),
// never on main, the integration branch or release/*.
const WORK = /^(?:(?:feature|refactor|test|chore|docs)\/TASK-\d+-|fix\/DEF-\d+-|hotfix\/CR-\d+-)/;

export default function check(ctx) {
  if (!ctx.rel || !/^apps\//i.test(ctx.rel)) return null;
  const branch = ctx.branch;
  if (WORK.test(branch)) return null;
  return {
    block:
      `code edits need a task branch; current branch is "${branch || 'unknown'}". Rule 05: create ` +
      'feature/TASK-###-<slug> (or fix/DEF-###-<slug>, hotfix/CR-###-<slug>) from the integration branch first.',
  };
}
