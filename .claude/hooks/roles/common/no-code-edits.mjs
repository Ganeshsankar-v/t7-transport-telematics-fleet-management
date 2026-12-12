// Rules 01 and 05: only DEV (and QA, for test code) change application code. Other roles route
// findings and suggested fixes through QUERIES.md or the PR review instead of editing apps/**.
export default function check(ctx) {
  if (ctx.rel && /^apps\//i.test(ctx.rel)) {
    return {
      block:
        `${ctx.role} does not change application code (${ctx.rel}). Rules 01/05: route the fix to DEV ` +
        'through a Q-### in docs/governance/QUERIES.md (or a PR review comment).',
    };
  }
  return null;
}
