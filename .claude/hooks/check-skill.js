#!/usr/bin/env node
// PreToolUse hook (matcher: "Skill"): alerts in audit.log when a skill not listed in
// .claude/approved-skills.json is invoked. Alert only — never blocks (always exit 0).
// The exact field name PreToolUse uses for the skill name isn't confirmed yet, so the
// full raw payload is logged once (first invocation only) to confirm the shape.

const fs = require('fs');
const path = require('path');

const HOOKS_DIR = __dirname;
const AUDIT_LOG = path.join(HOOKS_DIR, 'audit.log');
const ERROR_LOG = path.join(HOOKS_DIR, 'hook-errors.log');
const APPROVED_SKILLS_FILE = path.join(HOOKS_DIR, '..', 'approved-skills.json');
const PAYLOAD_LOGGED_MARKER = path.join(HOOKS_DIR, '.check-skill-payload-logged');

function logError(context, err) {
  try {
    const line = `[${new Date().toISOString()}] check-skill.js: ${context}: ${err && err.message ? err.message : err}\n`;
    fs.appendFileSync(ERROR_LOG, line);
  } catch (_) {
    // nothing further we can do
  }
}

function readStdin() {
  // fs.readFileSync(0, ...) is unreliable on Windows when stdin is a piped
  // handle rather than a redirected file (short/partial reads). Read the
  // stream fully and asynchronously instead, which works for both cases.
  return new Promise((resolve) => {
    let data = '';
    try {
      process.stdin.setEncoding('utf8');
      process.stdin.on('data', (chunk) => { data += chunk; });
      process.stdin.on('end', () => resolve(data));
      process.stdin.on('error', (err) => {
        logError('reading stdin', err);
        resolve(data);
      });
    } catch (err) {
      logError('reading stdin', err);
      resolve(data);
    }
  });
}

function appendAudit(line) {
  try {
    fs.appendFileSync(AUDIT_LOG, `[${new Date().toISOString()}] ${line}\n`);
  } catch (err) {
    logError('appending to audit.log', err);
  }
}

function loadApprovedSkills() {
  try {
    const raw = fs.readFileSync(APPROVED_SKILLS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.approvedSkills) ? parsed.approvedSkills : [];
  } catch (err) {
    logError('loading approved-skills.json', err);
    return [];
  }
}

// Best-effort extraction: try every field name a "Skill" PreToolUse payload might
// reasonably use, until the logged raw payload confirms the real one.
function extractSkillName(hookInput) {
  const candidates = [
    hookInput.tool_input && hookInput.tool_input.skill,
    hookInput.tool_input && hookInput.tool_input.name,
    hookInput.skill,
    hookInput.skill_name,
    hookInput.name,
  ];
  return candidates.find((v) => typeof v === 'string' && v.length > 0) || null;
}

async function main() {
  let hookInput = {};
  const raw = await readStdin();
  try {
    hookInput = raw ? JSON.parse(raw) : {};
  } catch (err) {
    logError('parsing hook stdin JSON', err);
    process.exit(0);
  }

  // Log the full raw payload once, so the real field name can be confirmed.
  if (!fs.existsSync(PAYLOAD_LOGGED_MARKER)) {
    try {
      fs.appendFileSync(AUDIT_LOG, `[${new Date().toISOString()}] check-skill.js RAW PAYLOAD (first-run capture): ${raw}\n`);
      fs.writeFileSync(PAYLOAD_LOGGED_MARKER, new Date().toISOString());
    } catch (err) {
      logError('writing one-time raw payload capture', err);
    }
  }

  const skillName = extractSkillName(hookInput);
  const approved = loadApprovedSkills();

  if (!skillName) {
    appendAudit('check-skill: could not determine skill name from payload — see raw capture above');
    process.exit(0);
  }

  if (!approved.includes(skillName)) {
    appendAudit(`ALERT: skill "${skillName}" is not in approved-skills.json`);
  }

  process.exit(0);
}

main();
