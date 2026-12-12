// Rule 03: only the BA writes docs/governance/PROJECT_STATE.md.
export default function check(ctx) {
  if (ctx.role !== 'BA' && /^docs\/governance\/PROJECT_STATE\.md$/i.test(ctx.rel || '')) {
    return { block: 'PROJECT_STATE.md is written by the BA only (Rule 03). Ask the BA through a Q-### in QUERIES.md.' };
  }
  return null;
}
