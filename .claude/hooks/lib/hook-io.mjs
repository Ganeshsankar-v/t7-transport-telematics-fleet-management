// Shared helpers for the role hooks (WS22). Node only, no dependencies, no jq.
// Contract for a role check module: `export default function check(ctx)` returning
//   null                 -> nothing to say
//   { block: message }   -> PreToolUse: deny the call. PostToolUse/Stop: feed the message back to Claude.
//   { ask: message }     -> PreToolUse only: show a permission prompt to the person.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

export function parseInput(raw) {
  try {
    const value = JSON.parse(raw);
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}

export const toPosix = (p) => String(p).replace(/\\/g, '/');

export function projectDir(input) {
  const fromEnv = process.env.CLAUDE_PROJECT_DIR;
  if (fromEnv) return toPosix(fromEnv).replace(/\/$/, '');
  const cwd = input?.cwd || process.cwd();
  try {
    return toPosix(execFileSync('git', ['-C', cwd, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
  } catch {
    return toPosix(cwd);
  }
}

// Path of the tool's target file relative to the project, with forward slashes.
// Returns null when there is no file or it lies outside the project.
export function relPath(file, root) {
  if (!file) return null;
  const f = toPosix(file);
  const isAbs = /^[a-zA-Z]:\//.test(f) || f.startsWith('/');
  if (!isAbs) return f.replace(/^\.\//, '');
  const prefix = root.toLowerCase() + '/';
  if (f.toLowerCase().startsWith(prefix)) return f.slice(prefix.length);
  // Git Bash style (/d/foo) vs Windows style (d:/foo)
  const alt = f.replace(/^\/([a-zA-Z])\//, '$1:/');
  if (alt.toLowerCase().startsWith(prefix)) return alt.slice(prefix.length);
  return null;
}

// Minimal glob: ** = any depth, * = within one segment.
export function globToRegex(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      if (glob[i + 2] === '/') { re += '(?:.*/)?'; i += 2; } else { re += '.*'; i += 1; }
    } else if (c === '*') re += '[^/]*';
    else re += c.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + re + '$', 'i');
}

export const matchesAny = (rel, globs) => rel != null && globs.some((g) => globToRegex(g).test(rel));

export function currentBranch(root) {
  try {
    return execFileSync('git', ['-C', root, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

export function stateDir(root) {
  return process.env.POD_HOOK_STATE_DIR || path.join(root, '.claude', 'logs', '.session-state');
}

const safeId = (id) => String(id || 'unknown').replace(/[^A-Za-z0-9_-]/g, '_');

export function readRole(root, sessionId) {
  try {
    return fs.readFileSync(path.join(stateDir(root), `role-${safeId(sessionId)}`), 'utf8').trim() || null;
  } catch {
    return null;
  }
}

export function writeRole(root, sessionId, code) {
  const dir = stateDir(root);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `role-${safeId(sessionId)}`), code + '\n');
}

// Build the context object every check receives.
export function buildContext(event, input) {
  const root = projectDir(input);
  const ti = input.tool_input || {};
  const filePath = ti.file_path || ti.notebook_path || null;
  let branch;
  return {
    event,
    input,
    root,
    tool: input.tool_name || '',
    command: typeof ti.command === 'string' ? ti.command : '',
    rel: relPath(filePath, root),
    absFile: filePath ? toPosix(filePath) : null,
    get branch() {
      if (branch === undefined) branch = currentBranch(root);
      return branch;
    },
    readFile(rel) {
      try {
        return fs.readFileSync(path.join(root, rel), 'utf8');
      } catch {
        return null;
      }
    },
  };
}

// POD-Base repo mode (WS27): true only in the POD-Base template repo itself, never in a client project.
// Conditions: no .pod/base.json (written by base-sync init in every project) AND git origin is the
// manifest's baseRepo (base-sync init refuses to run when origin is POD-Base).
const normRepo = (url) =>
  String(url || '').trim().toLowerCase().replace(/\.git$/, '').replace(/\/$/, '').replace(/^git@([^:]+):/, 'https://$1/');

export function isPodBaseRepo(root) {
  try {
    if (fs.existsSync(path.join(root, '.pod', 'base.json'))) return false;
    const manifest = JSON.parse(fs.readFileSync(path.join(root, '.pod', 'base-manifest.json'), 'utf8'));
    if (!manifest.baseRepo) return false;
    const origin = execFileSync('git', ['-C', root, 'remote', 'get-url', 'origin'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return normRepo(origin) === normRepo(manifest.baseRepo);
  } catch {
    return false;
  }
}

// Project initialization state (WS39), used to tell a person when a repo still carries POD-Base's own
// files and records:
//   'initialized'   .pod/base.json exists (base-sync init ran)
//   'base-admin'    POD-Base repo itself, git user.email is in manifest.baseAdmins
//   'clone'         origin is POD-Base but the person is not a base admin: a `git clone` used as a project
//   'uninitialized' created from the template (origin is not POD-Base) but init has not run yet
//   'none'          no manifest — not a POD repo
export function projectInitState(root) {
  try {
    if (fs.existsSync(path.join(root, '.pod', 'base.json'))) return 'initialized';
    const manifestFile = path.join(root, '.pod', 'base-manifest.json');
    if (!fs.existsSync(manifestFile)) return 'none';
    if (!isPodBaseRepo(root)) return 'uninitialized';
    const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
    let email = '';
    try {
      email = execFileSync('git', ['-C', root, 'config', 'user.email'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().toLowerCase();
    } catch {
      // no user.email configured
    }
    const admins = (manifest.baseAdmins || []).map((a) => String(a.email || '').trim().toLowerCase()).filter(Boolean);
    return email && admins.includes(email) ? 'base-admin' : 'clone';
  } catch {
    return 'none';
  }
}

export const isEditTool = (ctx) => ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(ctx.tool);

// Delivery mode (WS30): read `delivery_mode: team | solo` from the single source of truth,
// docs/governance/PROJECT_CONFIG.md. Fail-safe to 'team' — the STRICTER mode — whenever the file
// is missing, unreadable or the value is anything other than `solo`. This is deliberately the
// OPPOSITE fail-safe direction from the backend's notification provider (which fail-safes to solo
// so a missing config never spams a channel): here a missing/garbled config must never silently
// drop separation of duties. Only an explicit `solo` relaxes the role guardrails.
export function readDeliveryMode(root) {
  try {
    const text = fs.readFileSync(path.join(root, 'docs', 'governance', 'PROJECT_CONFIG.md'), 'utf8');
    const m = text.match(/^\s*delivery_mode\s*:\s*([A-Za-z]+)/m);
    return m && m[1].toLowerCase() === 'solo' ? 'solo' : 'team';
  } catch {
    return 'team';
  }
}

// Markdown table rows of a section, as arrays of trimmed cells (header and separator rows skipped).
export function tableRows(text, firstCellPattern) {
  const rows = [];
  for (const line of String(text || '').split(/\r?\n/)) {
    if (!line.trim().startsWith('|')) continue;
    const cells = line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim());
    if (firstCellPattern.test(cells[0] || '')) rows.push(cells);
  }
  return rows;
}

export function commandAvailable(cmd) {
  try {
    execFileSync(process.platform === 'win32' ? 'where' : 'which', [cmd], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

// File content at HEAD (null when new or not in git). Post-checks use it to judge only what changed.
export function headText(root, rel) {
  try {
    return execFileSync('git', ['-C', root, 'show', `HEAD:${rel}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 32 * 1024 * 1024 });
  } catch {
    return null;
  }
}
