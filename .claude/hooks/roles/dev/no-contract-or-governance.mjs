// Rules 03 and 05: DEV follows the approved contract and does not write governance records.
// Contract gaps go to the SA as a Q-### (QUERIES.md is the one governance file DEV appends to).
export default function check(ctx) {
  const rel = ctx.rel || '';
  if (/(^|\/)openapi\.ya?ml$/i.test(rel) || /^docs\/roles\/sa\//i.test(rel)) {
    return { block: `${rel} is owned by the SA (Rule 05). If the contract is wrong or incomplete, raise a Q-### to the SA in docs/governance/QUERIES.md.` };
  }
  if (/^docs\/governance\//i.test(rel) && !/^docs\/governance\/QUERIES\.md$/i.test(rel)) {
    return { block: `${rel} is not written by DEV (Rule 03). Route the change through a Q-### in docs/governance/QUERIES.md.` };
  }
  return null;
}
