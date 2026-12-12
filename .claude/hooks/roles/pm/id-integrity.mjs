// Rule 03: IDs are permanent, never reused or renumbered (withdrawn items stay, marked Withdrawn).
// TASK_BOARD.md: no duplicate TASK IDs, none removed since the last commit, every task cites a REQ.
// RAID_LOG.md: no duplicate R/A/I/D IDs, none removed since the last commit.
import { tableRows, headText } from '../../lib/hook-io.mjs';

const BOARD = /^docs\/sprint\/TASK_BOARD\.md$/i;
const RAID = /^docs\/governance\/RAID_LOG\.md$/i;

export default function check(ctx) {
  const rel = ctx.rel || '';
  const isBoard = BOARD.test(rel);
  if (!isBoard && !RAID.test(rel)) return null;
  const text = ctx.readFile(rel);
  if (text == null) return null;
  const idPattern = isBoard ? /^TASK-\d+$/ : /^[RAID]-\d+$/;
  const rows = tableRows(text, idPattern);
  const problems = [];

  const seen = new Set();
  for (const c of rows) {
    if (seen.has(c[0])) problems.push(`${c[0]} appears more than once`);
    seen.add(c[0]);
    if (isBoard && !/\bREQ-(FR|NFR)-\d+\b/.test(c[3] || '')) problems.push(`${c[0]} cites no REQ-* in "REQ / AC"`);
  }
  const before = tableRows(headText(ctx.root, rel) || '', idPattern).map((c) => c[0]);
  for (const id of new Set(before)) if (!seen.has(id)) problems.push(`${id} was removed or renumbered (mark it Withdrawn instead)`);

  if (!problems.length) return null;
  return { block: `${rel} breaks Rule 03 ID rules:\n  ${problems.join('\n  ')}` };
}
