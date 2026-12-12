// Section 8 / Rule 14: BA-to-Design documents handed over at Web Sign-off are an immutable
// final baseline inside POD-Base. Do not regenerate or edit them in place.
// Out-of-scope or document-change requests must generate a Change Request and route back
// to the BA-to-Design team.
import { validateWebSignoff } from '../../validate-web-signoff.mjs';

const HANDOVER_DOC_PATTERNS = [
  /^docs\/roles\/ra\//i,
  /^docs\/roles\/ba\/scope\/scope-document.*\.md$/i,
  /^docs\/roles\/sa\/architecture\/(?:hld|lld|database-design|application-flow|api-specification).*\.md$/i,
  /^docs\/roles\/sa\/architecture\/openapi\.ya?ml$/i,
  /^docs\/roles\/ux\//i,
  /^docs\/scope\//i,
  /^docs\/requirements\//i,
];

const PLANNING_BASELINE_PATTERNS = [
  /^docs\/roles\/qa\/test-cases\/test-cases.*\.md$/i,
  /^docs\/roles\/pm\/sprint\/sprint-plan.*\.md$/i,
];

function isApprovedDoc(text) {
  if (!text) return false;
  const head = text.slice(0, 4000);
  return /^\|\s*\**Status\**\s*\|\s*Approved\b/im.test(head) ||
    /^\|\s*\**Version\s*\/\s*Status\**\s*\|[^|\n]*?·\s*Approved\b/im.test(head);
}

export default function check(ctx) {
  const rel = ctx.rel || '';
  if (!rel) return null;

  const existing = ctx.readFile(rel);
  if (PLANNING_BASELINE_PATTERNS.some((re) => re.test(rel))) {
    if (isApprovedDoc(existing)) {
      return {
        block:
          `${rel} is an Approved planning baseline handed over from the Management Base. Do not edit it in place ` +
          '(Rule 03 / §15E). Create a new version via an authorized CR or baseline-sync flow instead.',
      };
    }
    return null;
  }

  if (!HANDOVER_DOC_PATTERNS.some((re) => re.test(rel))) return null;

  const g0Passed = validateWebSignoff(ctx.root).valid;
  if (g0Passed || isApprovedDoc(existing)) {
    return {
      block:
        `${rel} is an approved BA-to-Design handover artifact (final baseline). POD-Base must not ` +
        'regenerate or modify approved BA-to-Design documents. Generate a Change Request (CR-### / ' +
        'CR candidate in docs/governance/QUERIES.md) and route it back to the BA-to-Design team.',
    };
  }
  return null;
}
