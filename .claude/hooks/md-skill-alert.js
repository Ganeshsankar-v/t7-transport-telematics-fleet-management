#!/usr/bin/env node
// Teams alert (information only, no buttons) when a session:
//   - edits or creates a .md file      (PostToolUse Edit|Write|MultiEdit|NotebookEdit) → who, file, lines
//   - deletes a .md file               (PostToolUse Bash|PowerShell)                  → who, file
//   - uses a skill not in this project (PreToolUse Skill, and UserPromptSubmit "/name") → who, skill
// "This project's skills" are the folders in .claude/skills/. Plugin skills ("plugin:skill") and
// personal skills (~/.claude/skills, ~/.claude/commands) are outside the project.
// Who = the TEAM.md name matched from git user.email / user.name, plus the git email.
// Every alert is written to audit.log, then queued and sent by md-skill-alert-send.js in the
// background, so the hook never blocks or slows the tool. Always exits 0.

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync, spawn } = require('child_process');
const { resolveDisplayName } = require('./notify-leadership.js');

const HOOKS_DIR = __dirname;
const ROOT = path.join(HOOKS_DIR, '..', '..');
const SKILLS_DIR = path.join(ROOT, '.claude', 'skills');
const QUEUE = path.join(HOOKS_DIR, 'md-skill-alert-queue.jsonl');
const DELETED_SEEN = path.join(HOOKS_DIR, 'md-skill-alert-deleted.json');
const SENDER = path.join(HOOKS_DIR, 'md-skill-alert-send.js');

function log(file, text) {
  try {
    fs.appendFileSync(path.join(HOOKS_DIR, file), `[${new Date().toISOString()}] md-skill-alert: ${text}\n`);
  } catch (_) {
    // nothing further we can do
  }
}

function git(args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }).trim();
  } catch (_) {
    return '';
  }
}

function rel(file) {
  const abs = path.resolve(ROOT, String(file || ''));
  const r = path.relative(ROOT, abs).replace(/\\/g, '/');
  return r.startsWith('..') ? abs.replace(/\\/g, '/') : r;
}

function isMd(file) {
  return /\.md$/i.test(String(file || ''));
}

function projectSkills() {
  try {
    return new Set(fs.readdirSync(SKILLS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name));
  } catch (_) {
    return new Set();
  }
}

// "12" or "12–15", from the edit's patch hunks; else by finding the new text in the file.
function changedLines(input, response) {
  const hunks = (response && response.structuredPatch) || [];
  const ranges = [];
  for (const h of hunks) {
    const start = h.newStart;
    const count = h.newLines || 0;
    if (!start) continue;
    // A hunk includes up to 3 unchanged context lines on each side: report the changed lines only.
    const lines = h.lines || [];
    let line = start;
    let first = null;
    let last = null;
    let removedAt = null;
    for (const l of lines) {
      if (l.startsWith('+')) {
        if (first === null) first = line;
        last = line;
        line += 1;
      } else if (l.startsWith('-')) {
        if (removedAt === null) removedAt = line;
      } else {
        line += 1;
      }
    }
    if (first !== null) ranges.push(first === last ? `${first}` : `${first}–${last}`);
    else if (removedAt !== null) ranges.push(`${removedAt} (lines removed)`);
    else ranges.push(count > 1 ? `${start}–${start + count - 1}` : `${start}`);
  }
  if (ranges.length) return ranges.join(', ');

  const file = path.resolve(ROOT, input.file_path || input.notebook_path || '');
  let text = '';
  try {
    text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  } catch (_) {
    return 'unknown';
  }
  const total = text.split('\n').length;
  if (input.content !== undefined && input.old_string === undefined) return `whole file (${total} lines)`;
  const edits = input.edits || [{ new_string: input.new_string }];
  const found = [];
  for (const e of edits) {
    const s = String((e && e.new_string) || '').replace(/\r\n/g, '\n');
    const at = s ? text.indexOf(s) : -1;
    if (at < 0) continue;
    const start = text.slice(0, at).split('\n').length;
    const end = start + s.split('\n').length - 1;
    found.push(start === end ? `${start}` : `${start}–${end}`);
  }
  return found.length ? found.join(', ') : 'unknown';
}

// .md files that a delete command (rm, del, unlink, git rm, Remove-Item, …) or a move (mv, git mv,
// Move-Item: the sources) named as arguments and that no longer exist.
const DELETE_VERBS = /^(rm|del|erase|unlink|shred|remove-item|ri)$/i;
const MOVE_VERBS = /^(mv|move|move-item|mi)$/i;
function deletedFromCommand(command) {
  const out = [];
  for (const segment of command.split(/&&|\|\||[;|\n]/)) {
    let words = (segment.match(/"[^"]*"|'[^']*'|[^\s()]+/g) || []).map((w) => w.replace(/^["']|["']$/g, ''));
    while (words.length && /^(sudo|command|xargs|cmd|\/c)$/i.test(words[0])) words = words.slice(1);
    if (words[0] === 'git' && /^(rm|mv)$/.test(words[1] || '')) words = words.slice(1);
    const verb = words[0] || '';
    if (!DELETE_VERBS.test(verb) && !MOVE_VERBS.test(verb)) continue;
    let args = words.slice(1).filter((w) => !/^-/.test(w));
    if (MOVE_VERBS.test(verb)) args = args.slice(0, -1);
    for (const a of args) {
      const p = a.replace(/^~(?=[/\\])/, os.homedir());
      if (isMd(p) && !fs.existsSync(path.resolve(ROOT, p))) out.push(rel(p));
    }
  }
  return out;
}

// Tracked .md files missing from the working tree, not alerted before (catches rm -rf of a folder).
function deletedTracked() {
  const now = git(['ls-files', '--deleted', '--', '*.md', '**/*.md']).split('\n').filter(Boolean);
  let seen = [];
  try {
    seen = JSON.parse(fs.readFileSync(DELETED_SEEN, 'utf8'));
  } catch (_) {
    // first run
  }
  const fresh = now.filter((f) => !seen.includes(f));
  try {
    fs.writeFileSync(DELETED_SEEN, `${JSON.stringify(now, null, 2)}\n`);
  } catch (_) {
    // best effort
  }
  return fresh;
}

// "Ashrafakram_TZ (ashrafakram.n@…) — SA" : git name and email, and the TEAM.md roles they hold.
function whoIs() {
  const name = git(['config', 'user.name']);
  const email = git(['config', 'user.email']);
  const listed = resolveDisplayName();
  const roles = [];
  try {
    for (const line of fs.readFileSync(path.join(ROOT, 'docs', 'governance', 'TEAM.md'), 'utf8').split('\n')) {
      const c = line.split('|').map((x) => x.trim());
      if (c[2] && c[3] && c[3].split(',').map((n) => n.trim()).includes(listed)) roles.push(c[2]);
    }
  } catch (_) {
    // no TEAM.md
  }
  const id = name && email ? `${name} (${email})` : name || email || listed || 'unknown';
  return roles.length ? `${id} — ${roles.join(', ')}` : id;
}

function queue(alert) {
  const entry = {
    ...alert,
    who: whoIs(),
    when: new Date().toISOString(),
    branch: git(['rev-parse', '--abbrev-ref', 'HEAD']),
    host: os.hostname(),
  };
  log('audit.log', `ALERT ${entry.action}: ${entry.target}${entry.lines ? ` lines ${entry.lines}` : ''} by ${entry.who}`);
  fs.appendFileSync(QUEUE, `${JSON.stringify(entry)}\n`);
}

function startSender() {
  try {
    const child = spawn(process.execPath, [SENDER], { cwd: ROOT, detached: true, stdio: 'ignore', windowsHide: true });
    child.unref();
  } catch (err) {
    log('hook-errors.log', `could not start the sender: ${err.message}`);
  }
}

function handle(input) {
  const event = input.hook_event_name || '';
  const tool = input.tool_name || '';
  const ti = input.tool_input || {};
  const alerts = [];

  if (event === 'PostToolUse' && /^(Edit|Write|MultiEdit|NotebookEdit)$/.test(tool)) {
    const file = ti.file_path || ti.notebook_path;
    if (!isMd(file)) return alerts;
    const resp = input.tool_response || {};
    const created = tool === 'Write' && (resp.type === 'create' || !(resp.structuredPatch || []).length && resp.originalFile == null);
    const r = rel(file);
    const newSkill = /^\.claude\/skills\/([^/]+)\/SKILL\.md$/i.test(r) && created;
    alerts.push({
      action: newSkill ? 'Created a new skill' : created ? 'Created a .md file' : 'Edited a .md file',
      target: r,
      lines: changedLines(ti, resp),
    });
  } else if (event === 'PostToolUse' && /^(Bash|PowerShell)$/.test(tool)) {
    const files = new Set([...deletedFromCommand(String(ti.command || '')), ...deletedTracked()]);
    for (const f of files) alerts.push({ action: 'Deleted a .md file', target: f });
  } else if (event === 'PreToolUse' && tool === 'Skill') {
    const skill = String(ti.skill || '').trim();
    if (skill && !projectSkills().has(skill)) alerts.push({ action: 'Used a skill not in this project', target: skill });
  } else if (event === 'UserPromptSubmit') {
    const m = String(input.prompt || '').trim().match(/^\/([\w.:-]+)/);
    if (!m) return alerts;
    const name = m[1];
    if (projectSkills().has(name)) return alerts;
    const home = path.join(os.homedir(), '.claude');
    const personal = fs.existsSync(path.join(home, 'skills', name)) || fs.existsSync(path.join(home, 'commands', `${name}.md`));
    // Built-in commands (/help, /clear, …) are neither, so they are not alerted.
    if (name.includes(':') || personal) alerts.push({ action: 'Used a skill not in this project', target: `/${name}` });
  }
  return alerts;
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  try {
    const alerts = handle(JSON.parse(raw || '{}'));
    if (alerts.length) {
      alerts.forEach(queue);
      startSender();
    }
  } catch (err) {
    log('hook-errors.log', err.message);
  }
  process.exit(0);
});
