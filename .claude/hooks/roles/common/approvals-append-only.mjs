// Rule 03: APPROVALS_LOG.md is append-only. Edits must keep the old text and add after it.
import fs from 'node:fs';
import path from 'node:path';

const FILE = /^docs\/governance\/APPROVALS_LOG\.md$/i;

export default function check(ctx) {
  if (!FILE.test(ctx.rel || '')) return null;
  const ti = ctx.input.tool_input || {};
  const msg = 'APPROVALS_LOG.md is append-only (Rule 03): add new rows at the end, never change or remove existing ones.';
  if (ctx.tool === 'Write') {
    const current = ctx.readFile(ctx.rel);
    if (current == null) return null; // creating the file
    const next = String(ti.content ?? '');
    return next.replace(/\r\n/g, '\n').startsWith(current.replace(/\r\n/g, '\n').replace(/\n+$/, '')) ? null : { block: msg };
  }
  if (ctx.tool === 'Edit') {
    if (ti.replace_all) return { block: msg };
    const oldS = String(ti.old_string ?? '');
    const newS = String(ti.new_string ?? '');
    return newS.startsWith(oldS) ? null : { block: msg };
  }
  if (ctx.tool === 'MultiEdit') {
    const edits = Array.isArray(ti.edits) ? ti.edits : [];
    return edits.every((e) => !e.replace_all && String(e.new_string ?? '').startsWith(String(e.old_string ?? ''))) ? null : { block: msg };
  }
  return null;
}
