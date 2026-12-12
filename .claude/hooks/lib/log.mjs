// Structured engine log (WS42). One JSON line per engine event, appended to
// <state dir>/engine-log.jsonl (state dir = lib/hook-io.mjs stateDir, POD_HOOK_STATE_DIR in tests).
// Logs finding metadata only: never file content, commands, tokens or secrets. Never throws: a logging
// failure must not change a hook decision.
import fs from 'node:fs';
import path from 'node:path';
import { stateDir } from './hook-io.mjs';

const MAX_MESSAGE = 300;
const clip = (s) => (typeof s === 'string' && s.length > MAX_MESSAGE ? `${s.slice(0, MAX_MESSAGE)}…` : s);

export function logEvent(root, kind, fields = {}) {
  try {
    const dir = stateDir(root);
    fs.mkdirSync(dir, { recursive: true });
    const entry = { ts: new Date().toISOString(), kind };
    for (const [k, v] of Object.entries(fields)) entry[k] = typeof v === 'string' ? clip(v) : v;
    fs.appendFileSync(path.join(dir, 'engine-log.jsonl'), JSON.stringify(entry) + '\n');
    return true;
  } catch {
    return false;
  }
}
