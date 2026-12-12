// Engine context (WS42). Builds the one context object every engine validator receives, for both the
// local hook adapter and the CI runner, so the two see the same mode, role and normalised paths.
// Node built-ins only. Reuses lib/hook-io.mjs and roles/registry.mjs; adds no new source of truth.
import path from 'node:path';
import { toPosix, relPath, isPodBaseRepo, readDeliveryMode } from './hook-io.mjs';

// Normalise a path to a project-relative POSIX path, or null when it is empty or lies outside the root.
// Handles backslashes, drive-letter case, Git Bash (/d/foo) paths, "./" and ".." segments.
export function normalizePath(file, root) {
  if (!file || typeof file !== 'string') return null;
  const rel = relPath(file, toPosix(root));
  if (rel == null) return null;
  const clean = path.posix.normalize(rel);
  if (clean === '.' || clean === '..' || clean.startsWith('../') || path.posix.isAbsolute(clean) || /^[a-zA-Z]:\//.test(clean)) return null;
  return clean;
}

// mode: 'badm' (POD-Base repo itself) | 'solo' | 'team'. Same precedence as role-dispatch.mjs:
// solo never applies in the POD-Base repo; anything but an explicit `solo` is `team` (fail safe).
export function resolveMode(root) {
  if (isPodBaseRepo(root)) return 'badm';
  return readDeliveryMode(root) === 'solo' ? 'solo' : 'team';
}

// event: 'PreToolUse' | 'PostToolUse' | 'Stop' | 'CI'.
export function buildEngineContext({ event, root, mode, role = null }) {
  const r = toPosix(root).replace(/\/$/, '');
  const resolved = mode || resolveMode(r);
  return {
    event,
    root: r,
    mode: resolved,
    // Role comes only from the loaded role skill (stage-based lifecycle, 57ec5bb): no gate-based inference.
    role: role || (resolved === 'badm' ? 'BADM' : null),
    normalizePath: (p) => normalizePath(p, r),
  };
}
