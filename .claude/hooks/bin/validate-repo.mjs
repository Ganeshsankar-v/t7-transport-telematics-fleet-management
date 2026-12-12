#!/usr/bin/env node
// Shared CI runner (WS42, O-2 architecture only). NOT wired to any workflow: no workflow is created or enabled here.
// Runs the same engine and the same registered validators as the hooks, over a git range:
//   node .claude/hooks/bin/validate-repo.mjs --base <ref> --head <ref> [--root <dir>] [--mode team|solo|badm] [--json]
// Exit: 0 no blocking finding, 1 at least one blocking finding, 2 usage or engine error (fail closed).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildEngineContext } from '../lib/context.mjs';
import { fromGitDiff } from '../lib/changeset-ci.mjs';
import { evaluate } from '../lib/engine.mjs';
import { formatFinding } from '../lib/policy.mjs';
import { logEvent } from '../lib/log.mjs';
import { ENGINE_VALIDATORS, GD_STATUS } from '../roles/registry.mjs';

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const json = args.includes('--json');
const usage = () => { process.stderr.write('usage: validate-repo.mjs --base <ref> --head <ref> [--root <dir>] [--mode team|solo|badm] [--json]\n'); process.exit(2); };

const base = opt('--base');
const head = opt('--head');
const mode = opt('--mode');
if (!base || !head || (mode && !['team', 'solo', 'badm'].includes(mode))) usage();
const root = path.resolve(opt('--root') || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..'));

try {
  const ectx = buildEngineContext({ event: 'CI', root, mode });
  const changeset = fromGitDiff(ectx, base, head);
  const verdict = evaluate(ectx, changeset, ENGINE_VALIDATORS, { gdStatus: GD_STATUS });
  logEvent(root, 'ci', { action: verdict.action, files: changeset.files.length, blocks: verdict.blocks.length, asks: verdict.asks.length, alerts: verdict.alerts.length });
  if (json) {
    process.stdout.write(JSON.stringify({ action: verdict.action, mode: ectx.mode, files: changeset.files.map((f) => f.path), findings: verdict.findings, downgraded: verdict.downgraded, ran: verdict.ran }, null, 2) + '\n');
  } else {
    for (const f of verdict.findings) process.stdout.write(`${f.severity.toUpperCase()} ${formatFinding(f)}\n`);
    process.stdout.write(`validate-repo: ${verdict.action} (${changeset.files.length} files, ${verdict.ran} validators)\n`);
  }
  process.exit(verdict.action === 'block' ? 1 : 0);
} catch (err) {
  process.stderr.write(`validate-repo: engine error (${err.message}); failing closed.\n`);
  process.exit(2);
}
