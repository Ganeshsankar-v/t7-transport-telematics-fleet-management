// Hook-side changeset (WS42). Turns one Claude Code tool call into the engine's changeset shape:
//   { source: 'hook', tool, files: [{ path, status: 'A'|'M', content: string|null }], command: string }
// `content` is the file's full content AFTER the tool call (Write: the new content; Edit/MultiEdit: the
// current file with the edits applied; PostToolUse: the file on disk), so a validator sees the same
// input here as in changeset-ci.mjs for the same file. `null` means it could not be determined; a
// validator must then report it, never guess. Bash commands carry no files (command parsing is later work).
import fs from 'node:fs';
import path from 'node:path';

const readDisk = (root, rel) => {
  try {
    return fs.readFileSync(path.join(root, rel), 'utf8');
  } catch {
    return null;
  }
};

function applyEdit(text, e) {
  if (text == null || typeof e?.old_string !== 'string' || typeof e?.new_string !== 'string' || e.old_string === '') return null;
  if (!text.includes(e.old_string)) return null;
  return e.replace_all ? text.split(e.old_string).join(e.new_string) : text.replace(e.old_string, () => e.new_string);
}

function contentAfter(event, tool, ti, current) {
  if (event !== 'PreToolUse') return current; // the tool already ran: disk is the truth
  if (tool === 'Write') return typeof ti.content === 'string' ? ti.content : null;
  if (tool === 'Edit') return applyEdit(current, ti);
  if (tool === 'MultiEdit' && Array.isArray(ti.edits)) {
    let text = current;
    for (const e of ti.edits) {
      text = applyEdit(text, e);
      if (text == null) return null;
    }
    return text;
  }
  return null; // NotebookEdit and anything else: unknown
}

export function fromHook(input, ectx) {
  const ti = input?.tool_input || {};
  const tool = input?.tool_name || '';
  const command = typeof ti.command === 'string' ? ti.command : '';
  const files = [];
  const rel = ectx.normalizePath(ti.file_path || ti.notebook_path || null);
  if (rel && /^(Edit|Write|MultiEdit|NotebookEdit)$/.test(tool)) {
    const current = readDisk(ectx.root, rel);
    files.push({ path: rel, status: current == null && ectx.event === 'PreToolUse' ? 'A' : 'M', content: contentAfter(ectx.event, tool, ti, current) });
  }
  return { source: 'hook', tool, files, command };
}
