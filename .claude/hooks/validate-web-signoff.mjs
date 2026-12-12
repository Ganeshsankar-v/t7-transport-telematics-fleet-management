#!/usr/bin/env node
// Web Sign-off validator.
// Verifies that the approved project handover from the BA-to-Design Streamlit dashboard
// (Web Sign-off approval + required approved handover documents) is present and valid
// before allowing dependent engineering activities in POD-Base.
//
// Usage (CLI): node .claude/hooks/validate-web-signoff.mjs [project-root]
// Module API:  import { validateWebSignoff, isDependentEngineeringAction } from './validate-web-signoff.mjs'
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { tableRows } from './lib/hook-io.mjs';

const APPROVALS_REL = 'docs/governance/APPROVALS_LOG.md';
const STATE_REL = 'docs/governance/PROJECT_STATE.md';
const SIGN_OFF_JSON_REL = 'docs/governance/WEB_SIGNOFF.json';

// Handover artifacts expected from the BA-to-Design Streamlit dashboard (Section 8).
// Each entry lists regex patterns matching the row label in PROJECT_STATE.md "Approved baselines".
export const REQUIRED_HANDOVER_ARTIFACTS = [
  { key: 'final_scope', label: 'Final Scope', match: /^(?:final\s+scope|scope\s+document)$/i },
  { key: 'brd', label: 'BRD / Requirement register', match: /^(?:brd\b|requirement\s+register)/i },
  { key: 'frd', label: 'FRD / Understanding', match: /^(?:frd\b|understanding(?:\s+document)?)/i },
  { key: 'srs', label: 'SRS / User stories', match: /^(?:srs\b|user\s+stories)/i },
  { key: 'hld', label: 'HLD', match: /^hld\b/i },
  { key: 'lld', label: 'LLD', match: /^lld\b/i },
  { key: 'ui_ux', label: 'UI/UX design', match: /^ui\s*\/?\s*ux/i },
  { key: 'api_contracts', label: 'API contracts', match: /^api\s+contract/i },
  { key: 'database_design', label: 'Database design', match: /^database\s+design/i },
  { key: 'rtm', label: 'RTM / Test cases', match: /^rtm\b|requirements?\s+traceability\s+matrix|test\s+case/i },
  { key: 'acceptance_criteria', label: 'Acceptance criteria', match: /^(?:acceptance\s+criteria|user\s+stories)/i },
  { key: 'web_signoff', label: 'Web Sign-off', match: /^web\s+sign[\s-]*off/i },
];

// Work skills that depend on a valid Web Sign-off before running.
const DEPENDENT_SKILLS = new Set([
  'sprint-task-generation',
  'test-plan-generation',
  'test-case-generation',
  'test-case-review',
  'test-automation',
  'test-case-execution',
  'bug-reporting-tracking',
  'qa-reporting',
  'quality-gate',
  // WS35 (Proposed): every module's inputs (scope, AC, field rules, TCs, deployed build) are Web Sign-off handover artefacts.
  'test-data-management',
  'security-review',
  'pipeline-setup',
  'deployment-validation',
  'failure-recovery',
  'pr-review',
  'react-coding-standards',
  'nestjs-coding-standards',
  'kmp-coding-standards',
  'bulk-workpackage-import',
  'workspace-task',
]);

const DEPENDENT_PATHS = [
  /^apps\//i,
  /^packages\//i,
  /^infrastructure\//i,
  /^\.github\/workflows\//i,
  /^docs\/sprint\//i,
  /^docs\/roles\/(?:pm|qa|sec|ops)\//i,
];

function readText(root, rel) {
  try {
    return fs.readFileSync(path.join(root, rel), 'utf8');
  } catch {
    return null;
  }
}

function docHeaderStatus(text) {
  const head = String(text || '').slice(0, 4000);
  const m =
    head.match(/^\|\s*\**Version\s*\/\s*Status\**\s*\|[^|\n]*?·\s*([^|\n]+)\|/im) ||
    head.match(/^\|\s*\**Status\**\s*\|\s*([^|\n]+)\|/im) ||
    head.match(/^\**Status\**\s*:\s*(.+)$/im);
  return m ? m[1].replace(/\*\*/g, '').replace(/<!--[\s\S]*?-->/g, '').trim() : '';
}

function isApprovedDecision(value) {
  return /^Approved(?:\s+with\s+conditions)?$/i.test(String(value || '').trim());
}

function isApprovedBaselineStatus(value) {
  const clean = String(value || '').replace(/\*\*/g, '').trim();
  return /\bApproved\b/i.test(clean) && !/\b(?:not\s+approved|unapproved|rejected|draft|pending)\b/i.test(clean);
}

function isPlaceholderPath(p) {
  const clean = String(p || '').trim();
  return !clean || /^[—-]+$/.test(clean) || /\{\{/.test(clean);
}

function parseApprovalsLog(text) {
  const rows = tableRows(text, /^\d{4}-\d{2}-\d{2}$/);
  const signoffRows = rows
    .filter((c) => c.length >= 6 && /web[\s-]*sign[\s-]*off/i.test(c[1]))
    .map((c) => ({
      date: c[0].trim(),
      gate: c[1].trim(),
      role: c[2].trim(),
      name: c[3].trim(),
      decision: c[4].trim(),
      evidence: c[5].trim(),
    }));
  if (!signoffRows.length) return { valid: false, error: 'APPROVALS_LOG.md has no Web Sign-off row' };
  const latest = signoffRows[signoffRows.length - 1];
  if (!isApprovedDecision(latest.decision)) {
    return { valid: false, error: `Latest Web Sign-off decision in APPROVALS_LOG.md is "${latest.decision}", not Approved`, latest };
  }
  if (!latest.name || !latest.evidence || /^[—-]+$/.test(latest.evidence)) {
    return { valid: false, error: 'Web Sign-off row in APPROVALS_LOG.md is missing approver name or evidence', latest };
  }
  return { valid: true, latest };
}

function parseProjectState(root, text) {
  const errors = [];
  const missingArtifacts = [];

  const currentStageMatch = text.match(/^\|\s*Current\s+(?:stage|gate)\s*\|\s*([^|\n]+)\|/im);
  const currentStageText = currentStageMatch ? currentStageMatch[1].replace(/\*\*/g, '').trim() : '';
  if (!currentStageText) {
    errors.push('PROJECT_STATE.md is missing the Current stage row');
  } else if (/web[\s-]*sign[\s-]*off/i.test(currentStageText) && /(not\s+yet\s+passed|not\s+started|rejected|pending|blocked|failed)/i.test(currentStageText)) {
    errors.push(`PROJECT_STATE.md Current stage is "${currentStageText}" (Web Sign-off not passed)`);
  }

  const stageRows = tableRows(text, /^Web\s+Sign[\s-]*off\b/i);
  const wsoRow = stageRows[0];
  if (!wsoRow) {
    errors.push('PROJECT_STATE.md Delivery readiness table is missing the "Web Sign-off" row');
  } else {
    const status = String(wsoRow[1] || '').trim();
    if (!/^(Approved|Passed)\b/i.test(status)) {
      errors.push(`PROJECT_STATE.md Web Sign-off status is "${status || 'empty'}", expected Approved/Passed`);
    }
  }

  // Parse Approved baselines rows (5 columns: Artefact | Path | Version | Status | Approved on).
  const baselineRows = [];
  let inBaselines = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^##\s+Approved baselines/i.test(line.trim())) { inBaselines = true; continue; }
    if (inBaselines && /^##\s+/.test(line.trim())) break;
    if (!inBaselines || !line.trim().startsWith('|')) continue;
    const cells = line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim());
    if (cells.length < 4 || /^Artefact$/i.test(cells[0]) || /^[-:]+$/.test(cells[0])) continue;
    baselineRows.push({
      artefact: cells[0],
      path: cells[1] || '',
      version: cells[2] || '',
      status: cells[3] || '',
      approvedOn: cells[4] || '',
    });
  }

  for (const req of REQUIRED_HANDOVER_ARTIFACTS) {
    const row = baselineRows.find((r) => req.match.test(r.artefact));
    if (!row) {
      missingArtifacts.push(req.label);
      errors.push(`PROJECT_STATE.md Approved baselines is missing "${req.label}"`);
      continue;
    }
    if (!isApprovedBaselineStatus(row.status)) {
      missingArtifacts.push(req.label);
      errors.push(`Handover artifact "${row.artefact}" status is "${row.status || 'empty'}", expected Approved`);
      continue;
    }
    if (isPlaceholderPath(row.path)) {
      missingArtifacts.push(req.label);
      errors.push(`Handover artifact "${row.artefact}" has no valid file path in PROJECT_STATE.md`);
      continue;
    }
    // Path cell may contain multiple paths separated by "+" or "," (e.g. "openapi.yaml + api-specification.md").
    const rawPaths = row.path.split(/[+,]/).map((p) => p.trim()).filter(Boolean);
    const dirPrefix = path.posix.dirname(rawPaths[0]);
    for (let i = 0; i < rawPaths.length; i++) {
      const candidate = rawPaths[i].includes('/') || dirPrefix === '.' ? rawPaths[i] : `${dirPrefix}/${rawPaths[i]}`;
      const abs = path.join(root, candidate);
      if (!fs.existsSync(abs)) {
        missingArtifacts.push(req.label);
        errors.push(`Handover artifact file "${candidate}" (for "${row.artefact}") does not exist`);
        continue;
      }
      if (/\.md$/i.test(candidate)) {
        const content = readText(root, candidate);
        const hdrStatus = docHeaderStatus(content);
        if (hdrStatus && /\b(?:Draft|Rejected|In review)\b/i.test(hdrStatus)) {
          missingArtifacts.push(req.label);
          errors.push(`Handover document "${candidate}" has header status "${hdrStatus}", expected Approved`);
        }
      }
    }
  }

  return { errors, missingArtifacts, baselinesCount: baselineRows.length };
}

function checkSignOffMetadata(root) {
  const raw = readText(root, SIGN_OFF_JSON_REL);
  if (raw == null) return { present: false, errors: [] }; // optional structured manifest if PROJECT_STATE + APPROVALS_LOG carry the handover
  const errors = [];
  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    return { present: true, errors: [`${SIGN_OFF_JSON_REL} is invalid JSON: ${err.message}`] };
  }
  if (!data || typeof data !== 'object') {
    return { present: true, errors: [`${SIGN_OFF_JSON_REL} must be a JSON object`] };
  }
  if (!/^Approved(?:\s+with\s+conditions)?$/i.test(String(data.status || '').trim())) {
    errors.push(`${SIGN_OFF_JSON_REL} status is "${data.status || 'empty'}", expected Approved`);
  }
  if (!String(data.signoffId || data.id || '').trim()) errors.push(`${SIGN_OFF_JSON_REL} is missing signoffId`);
  if (!String(data.approvedBy || '').trim()) errors.push(`${SIGN_OFF_JSON_REL} is missing approvedBy`);
  if (!String(data.approvedAt || '').trim()) errors.push(`${SIGN_OFF_JSON_REL} is missing approvedAt`);
  return { present: true, errors, data };
}

/**
 * Validate Web Sign-off and approved BA-to-Design handover artifacts for a project root.
 * @returns {{ valid: boolean, errors: string[], missingArtifacts: string[], signoff: object | null }}
 */
export function validateWebSignoff(root) {
  const errors = [];
  let missingArtifacts = [];
  let signoff = null;

  const approvalsText = readText(root, APPROVALS_REL);
  if (approvalsText == null) {
    errors.push(`${APPROVALS_REL} not found`);
  } else {
    const app = parseApprovalsLog(approvalsText);
    if (!app.valid) errors.push(app.error);
    else signoff = app.latest;
  }

  const stateText = readText(root, STATE_REL);
  if (stateText == null) {
    errors.push(`${STATE_REL} not found`);
  } else {
    const st = parseProjectState(root, stateText);
    errors.push(...st.errors);
    missingArtifacts = st.missingArtifacts;
  }

  const meta = checkSignOffMetadata(root);
  errors.push(...meta.errors);

  return {
    valid: errors.length === 0,
    errors,
    missingArtifacts: [...new Set(missingArtifacts)],
    signoff,
  };
}

/**
 * Determine whether a tool call in POD-Base is a dependent engineering activity requiring Web Sign-off.
 */
export function isDependentEngineeringAction(ctx) {
  if (!ctx) return false;
  if (ctx.tool === 'Skill') {
    const skill = String(ctx.input?.tool_input?.skill || '').trim().replace(/^\//, '').split(':').pop().toLowerCase();
    return DEPENDENT_SKILLS.has(skill);
  }
  if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(ctx.tool)) {
    return Boolean(ctx.rel && DEPENDENT_PATHS.some((re) => re.test(ctx.rel)));
  }
  return false;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const targetRoot = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
  const result = validateWebSignoff(targetRoot);
  if (result.valid) {
    console.log(`Web Sign-off VALID (${result.signoff?.date || ''} by ${result.signoff?.name || 'BA'})`);
    process.exit(0);
  }
  console.error('Web Sign-off validation FAILED:');
  for (const err of result.errors) console.error(`  - ${err}`);
  process.exit(1);
}
