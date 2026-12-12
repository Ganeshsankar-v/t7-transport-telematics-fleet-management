// Rule 03: every approval row is
// | YYYY-MM-DD | <Gate or artefact + version> | <Role> | <Name> | Approved / Approved with conditions / Rejected | <evidence> |
import { tableRows, headText } from '../../lib/hook-io.mjs';

const FILE = /^docs\/governance\/APPROVALS_LOG\.md$/i;
const DECISIONS = /^(Approved|Approved with conditions|Rejected)$/i;

export default function check(ctx) {
  if (!FILE.test(ctx.rel || '')) return null;
  const text = ctx.readFile(ctx.rel);
  if (text == null) return null;
  const problems = [];
  const before = new Set(tableRows(headText(ctx.root, ctx.rel) || '', /^\d/).map((c) => c.join('|')));
  for (const cells of tableRows(text, /^\d/)) {
    if (before.has(cells.join('|'))) continue; // only judge rows added since the last commit
    const row = `| ${cells.join(' | ')} |`;
    if (cells.length !== 6) problems.push(`${row} -> needs 6 cells, has ${cells.length}`);
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(cells[0])) problems.push(`${row} -> date must be YYYY-MM-DD`);
    else if (!DECISIONS.test(cells[4])) problems.push(`${row} -> decision must be Approved, Approved with conditions or Rejected`);
    else if (!cells[1] || !cells[2] || !cells[3] || !cells[5]) problems.push(`${row} -> every cell must be filled (evidence is required)`);
  }
  if (!problems.length) return null;
  return { block: `APPROVALS_LOG.md rows do not match the Rule 03 format. Fix the row(s) you added by appending a correction, not by editing old rows:\n  ${problems.join('\n  ')}` };
}
