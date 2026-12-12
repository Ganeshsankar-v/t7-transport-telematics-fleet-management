#!/usr/bin/env node
// PostToolUse hook (matcher: "Bash") — local failure emitter for the failure-recovery
// orchestrator (ADR-003, WS35; request §3 "detect failures" / §4 Stage-1 detection).
//
// SCOPE — what this hook may and may not do:
//   * It reports ONLY failures that happened in THIS local Claude Code session: a
//     Docker build, a compile/typecheck, a dependency install, a unit/integration
//     test or a local security scan the operator just ran via Bash. It observes the
//     tool result it is handed — nothing else.
//   * It does NOT, and cannot, monitor external systems (CI runners, deployments,
//     health checks). Those are reported by GitHub Actions instead
//     (.github/actions/report-recovery-failure + the ci-*/deploy report-failure jobs),
//     exactly as the request requires ("Do not assume Claude Code hooks can
//     independently monitor external systems").
//
// GUARANTEES:
//   * OPT-IN. No-op unless RECOVERY_INGEST_ENABLED=true AND RECOVERY_API_URL and
//     RECOVERY_SERVICE_TOKEN are set. The base template and ordinary dev sessions are
//     never affected.
//   * NEVER BLOCKS. Every path exits 0; a failed/unreachable callback is swallowed.
//     CI remains the authoritative gate — this is a convenience detector, not a check.
//   * IDEMPOTENT. eventId = local:<session>:<failureType>:<hash(command)>, so the same
//     broken command re-run in the same session dedupes on the backend's unique
//     event_id index — one recovery per distinct local failure, never a duplicate.
//   * NEVER LEAKS SECRETS. The command and its output tail are redacted before they
//     leave the machine or touch the audit log (request §7 / Rule 05 "never expose
//     secrets", "treat logs as untrusted").
//
// Detection is necessarily heuristic: a hook sees the tool's output text, not a
// guaranteed exit code. We act only on a recognized command class AND a positive
// failure signal (an explicit error field when the runtime provides one, else a
// strong, class-appropriate marker in the output), to keep false positives low.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AUDIT_LOG = path.join(path.dirname(fileURLToPath(import.meta.url)), 'audit.log');

// --- command classification -------------------------------------------------
// Ordered most-specific-first. The first match wins. Each maps to a FAILURE_TYPES
// value the backend understands (recovery.types.ts). Commands that match nothing
// are ignored — we only speak up for build/dependency/test/scan work.
const CLASSIFIERS = [
  { type: 'docker_build', re: /\bdocker(?:\s+compose)?\s+(?:buildx\s+)?build\b/i },
  { type: 'security', re: /\b(?:npm\s+audit|trivy|semgrep|snyk|grype)\b/i },
  { type: 'dependency', re: /\b(?:npm\s+(?:ci|install|i)\b|yarn\s+(?:install|add)\b|pnpm\s+(?:install|i|add)\b)/i },
  { type: 'integration', re: /\b(?:test:e2e|test:integration|e2e-spec|playwright\s+test)\b/i },
  { type: 'unit_test', re: /\b(?:jest|vitest|test:cov|test:unit|npm\s+(?:run\s+)?test\b|allTests|koverXmlReport|(?:\.\/)?gradlew\b[^\n]*\b(?:test|check)\b)/i },
  { type: 'compile', re: /\b(?:tsc\b|typecheck|nest\s+build|npm\s+run\s+build\b|(?:\.\/)?gradlew\b[^\n]*\b(?:build|assemble\w*)\b)/i },
];

export function classify(command) {
  if (typeof command !== 'string') return null;
  for (const { type, re } of CLASSIFIERS) if (re.test(command)) return type;
  return null;
}

// --- failure detection -------------------------------------------------------
// Strong, low-false-positive markers. Scanned only as a fallback, and only for an
// already-recognized command, so generic words like "error" alone never trigger.
const FAILURE_MARKERS = [
  /npm error\b/i, /npm ERR!/, /\bERESOLVE\b/, /gyp ERR!/, /could not resolve dependency/i,
  /error TS\d+/, /\bTSError\b/, /\bBUILD FAILED\b/i, /\bcompilation failed\b/i, /failed to compile/i,
  /failed to solve:/i, /executor failed running/i, /returned a non-zero code/i, /ERROR: failed to build/i,
  /Tests?:\s*[^\n]*\b\d+\s+failed/i, /\b\d+\s+failing\b/i, /\bFAIL\b\s+\S+\.(?:test|spec)\./i,
  /\b\d+\s+(?:tests?|examples?)\b[^\n]*\bfailed/i, /\bvulnerabilit(?:y|ies)\b[^\n]*\b(?:high|critical)\b/i,
];

function hasFailureMarker(text) {
  return typeof text === 'string' && FAILURE_MARKERS.some((re) => re.test(text));
}

// Returns true (failed), false (succeeded / user-interrupted), or null (can't tell).
export function detectFailure(resp) {
  if (resp == null) return null;
  if (typeof resp === 'string') return hasFailureMarker(resp);
  if (typeof resp !== 'object') return null;
  if (resp.interrupted === true) return false; // operator aborted — not a build failure
  if (resp.success === false) return true;
  if (resp.success === true) return false;
  if (resp.is_error === true || resp.isError === true || resp.error === true) return true;
  for (const k of ['exitCode', 'exit_code', 'code', 'returnCode', 'status']) {
    if (typeof resp[k] === 'number') return resp[k] !== 0;
  }
  const text = ['stdout', 'stderr', 'output', 'content', 'result']
    .map((k) => resp[k])
    .filter((v) => typeof v === 'string')
    .join('\n');
  return text ? hasFailureMarker(text) : null;
}

// --- secret redaction --------------------------------------------------------
// Defense in depth: a command line or its output may carry a token (e.g.
// `DATABASE_URL=... npm test`). Mask before anything leaves the machine.
export function redact(s) {
  if (typeof s !== 'string') return s;
  return s
    .replace(/(\b[a-z][a-z0-9+.-]*:\/\/[^\s:@/]+:)[^\s@/]+(@)/gi, '$1***$2')
    .replace(/\b([A-Z0-9_]*(?:TOKEN|SECRET|PASSWORD|PASSWD|PWD|APIKEY|API_KEY|ACCESS[_-]?KEY|PRIVATE[_-]?KEY|KEY)[A-Z0-9_]*)\s*=\s*(?:'[^']*'|"[^"]*"|\S+)/gi, '$1=***')
    .replace(/\b(authorization|x-service-token|x-api-key)(\s*[:=]\s*)\S+/gi, '$1$2***')
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\b/g, '***')
    .replace(/\bgh[pousr]_[A-Za-z0-9]{20,}\b/g, '***')
    .replace(/\bAKIA[0-9A-Z]{12,}\b/g, '***');
}

const tail = (s, lines = 40) =>
  typeof s === 'string' ? s.trimEnd().split(/\r?\n/).slice(-lines).join('\n') : '';

function outputText(resp) {
  if (typeof resp === 'string') return resp;
  if (resp && typeof resp === 'object') {
    return ['stdout', 'stderr', 'output', 'content', 'result']
      .map((k) => resp[k])
      .filter((v) => typeof v === 'string')
      .join('\n');
  }
  return '';
}

// --- event construction ------------------------------------------------------
export function buildEvent({ sessionId, command, cwd, failureType, projectId, output }) {
  const norm = redact(command.replace(/\s+/g, ' ').trim());
  const hash = createHash('sha1').update(`${command.replace(/\s+/g, ' ').trim()}\n${cwd || ''}`).digest('hex').slice(0, 12);
  const sid = String(sessionId || 'nosession').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 60);
  const event = {
    eventId: `local:${sid}:${failureType}:${hash}`,
    source: 'local',
    failureType,
    summary: `Local ${failureType} failure: ${norm}`.slice(0, 500),
    detail: {
      command: norm.slice(0, 1000),
      tail: redact(tail(output, 40)).slice(0, 4000),
    },
  };
  if (projectId) event.projectId = projectId;
  return event;
}

// Pure decision: given the hook input, return either { skip } or { payload }.
// Does NOT consult configuration — the caller decides whether to actually send.
export function analyze(input) {
  if (input?.tool_name !== 'Bash') return { skip: 'not-bash' };
  const command = input?.tool_input?.command;
  if (typeof command !== 'string' || !command.trim()) return { skip: 'no-command' };
  const failureType = classify(command);
  if (!failureType) return { skip: 'unrecognized-command' };
  const failed = detectFailure(input.tool_response);
  if (failed !== true) return { skip: failed === null ? 'indeterminate' : 'succeeded' };
  return {
    payload: buildEvent({
      sessionId: input.session_id,
      command,
      cwd: input.cwd,
      failureType,
      projectId: (process.env.RECOVERY_PROJECT_ID || '').trim() || undefined,
      output: outputText(input.tool_response),
    }),
  };
}

function audit(line) {
  try {
    fs.appendFileSync(AUDIT_LOG, `[${new Date().toISOString()}] report-local-failure: ${line}\n`);
  } catch {
    /* best-effort */
  }
}

function readStdin() {
  return new Promise((resolve) => {
    let data = '';
    try {
      process.stdin.setEncoding('utf8');
      process.stdin.on('data', (c) => { data += c; });
      process.stdin.on('end', () => resolve(data));
      process.stdin.on('error', () => resolve(data));
    } catch {
      resolve(data);
    }
  });
}

async function post(url, token, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${url.replace(/\/$/, '')}/api/v1/recovery/failures`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-service-token': token },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    return res.status;
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  let input;
  try {
    input = JSON.parse(await readStdin());
  } catch {
    process.exit(0); // unreadable input: never block
  }

  let decision;
  try {
    decision = analyze(input);
  } catch {
    process.exit(0);
  }
  if (!decision?.payload) process.exit(0);

  // Dry run (used by tests): print the payload, send nothing.
  if (process.env.POD_RECOVERY_DRY_RUN === '1') {
    process.stderr.write(`[report-local-failure] ${JSON.stringify(decision.payload)}\n`);
    process.exit(0);
  }

  const enabled = process.env.RECOVERY_INGEST_ENABLED === 'true';
  const url = (process.env.RECOVERY_API_URL || '').trim();
  const token = (process.env.RECOVERY_SERVICE_TOKEN || '').trim();
  if (!enabled || !url || !token) process.exit(0); // opt-in + configured only

  if (typeof fetch !== 'function') {
    audit('fetch unavailable in this node runtime; skipped');
    process.exit(0);
  }

  try {
    const code = await post(url, token, decision.payload);
    audit(`reported ${decision.payload.eventId} http ${code}`);
  } catch (err) {
    audit(`failed ${decision.payload.eventId}: ${err?.message || err}`);
  }
  process.exit(0);
}

// Run only when invoked directly (not when imported by the tests).
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}