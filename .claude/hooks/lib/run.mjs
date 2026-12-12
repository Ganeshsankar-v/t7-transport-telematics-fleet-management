// Run project scripts for the DEV checks (npm scripts, Gradle). Output is trimmed to the tail for Claude.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const APPS = {
  web: { dir: 'apps/web', kind: 'npm' },
  api: { dir: 'apps/api', kind: 'npm' },
  mobile: { dir: 'apps/mobile', kind: 'gradle' },
};

export function appOf(rel) {
  const m = /^apps\/(web|api|mobile)\//i.exec(rel || '');
  return m ? m[1].toLowerCase() : null;
}

export function npmScripts(absDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(absDir, 'package.json'), 'utf8')).scripts || {};
  } catch {
    return null; // no package.json yet: the app is not scaffolded
  }
}

export const hasGradle = (absDir) => fs.existsSync(path.join(absDir, 'gradlew'));

// Returns { ok, output }.
export function run(cwd, cmd, args, timeoutMs = 300000) {
  const r = spawnSync(cmd, args, { cwd, shell: true, env: { ...process.env, CI: 'true' }, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 });
  const output = `${r.stdout || ''}${r.stderr || ''}`;
  return { ok: r.status === 0, output: tail(output) };
}

export const gradle = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';

const tail = (s, lines = 40) => s.trimEnd().split(/\r?\n/).slice(-lines).join('\n');
