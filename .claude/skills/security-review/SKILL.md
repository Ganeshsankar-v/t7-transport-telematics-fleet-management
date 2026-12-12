---
name: security-review
description: Security review and VAPT skill, owned by the Security/VAPT Engineer. Performs OWASP-based review — authentication and authorization, input validation, secrets, dependency and container findings, SAST, DAST (OWASP ZAP) and mobile (MobSF) results — scores findings against the pod severity rules, and issues the release go/no-go in the VAPT report. Use when doing a security review or VAPT for a release.
---

# Skill: Security review

**Owner:** SEC · **Responsibilities:** NFR & HLD security sign-offs, release VAPT verdict · **Template:** `docs/templates/sec/11-vapt-report.md` · **Output:** `docs/roles/sec/security/vapt-report-<release>.md` (and sanitized reports under `reports/security/`), `SEC-###` findings, linked remediation tasks, and Workspace update (results, actual time, available token usage)

## Pre-flight — stop if any fails
- The active role is **SEC**. Any other role → decline (Type D).
- The target is inside the authorized scope: environments and applications listed in the scope or HLD, normally staging. **Never test production or third-party systems without written authorization recorded in `APPROVALS_LOG.md`.**
- The build or version under review is identified.

## Procedure (Release VAPT)
1. **Gather evidence.** Dependency scan, secret scan, SAST, container image scan (if used), ZAP DAST against staging (web and API), MobSF (APK/IPA). Use the reports CI produced, or run them with an agreed command. Quote the report paths.
2. **Manual review**, against OWASP Top 10, API Security Top 10, ASVS L2 (web/API) and MASVS (mobile):
   - AuthN: password and OTP policy, token lifetime, refresh and revocation, brute-force protection.
   - AuthZ: role checks on every operation in `openapi.yaml`; IDOR checks on resource IDs.
   - Input validation and output encoding; file upload; SSRF; mass assignment.
   - Secrets and config; transport security; security headers; CORS.
   - Logging: no sensitive data; auth events audited.
   - Mobile: secure storage, certificate handling, exported components, debug flags.
3. **Triage.** De-duplicate scanner output, mark false positives (with justification) and score each real finding with CVSS v3.1 → severity (the policy table in `role-security-engineer`).
4. **Findings.** `SEC-###`: title, location, evidence (sanitized — zero secrets), CVSS vector, severity, impact, remediation, status. Create linked remediation tasks (`TASK-###` / `Q-###` to BA/PM) for owners.
5. **Retest** corrected findings on the new build, and obtain authorized approval for any permitted risk exception.
6. **Verdict & reporting:**
   - **Go** — no open Critical, High or Medium.
   - **Go-with-accepted-risk** — only Medium or Low open, with each Medium's risk acceptance signed by BA + SEC and a fix date.
   - **No-go** — any Critical or High open.

   Record the verdict in `APPROVALS_LOG.md`, store sanitized reports under `docs/roles/sec/security/` / `reports/security/`, and update Workspace with results, actual time and available token usage (never fabricate). QA cites this verdict rather than replacing the security assessment.

## Never
Run destructive or DoS tests. Exfiltrate real data. Downgrade a severity without new evidence. Issue Go with open Critical or High findings.

## Teams approval integration

This skill's verification approval is enforced through the shared Teams approval flow. When the VAPT report is ready, set it **Pending Review** and raise the approval request with `send_approval_request` (reviewers: SEC — issues the Go / No-Go). Wait on `get_approval_status`, then follow the standard handling: **Approved** → hand off to the next stage; **Changes Requested** → revise to a new version (same id), preserve the previous one, and resubmit as **Pending Re-approval**; **Rejected** → stop; **Hold** → pause; unknown business behaviour → `request_human_clarification`. Report progress with `send_status_update` / `send_notification` and blockers with `send_error_notification`. **No approval, no next stage.** Full contract: [`docs/teams-approval-flow.md`](../../../docs/teams-approval-flow.md).
