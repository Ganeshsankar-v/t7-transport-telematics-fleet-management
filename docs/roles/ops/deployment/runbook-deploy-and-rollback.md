# Runbook — Deploy and roll back (web and API on ECS Fargate)

| Field | Value |
|---|---|
| Project | TZ AI Pod — Base Setup (copied into every client project) |
| Version | v0.1 |
| Status | Draft |
| Author (role) | OPS |
| Reviewers (roles) | REV, SEC, BA |
| Approval ref | Pending — review on PR #3 |
| Change reason | First version — WS10 |
| Template | None matches (template 12 records one release; this runbook is how every release is executed) |

> Owner: OPS · Workflow: `deploy-aws.yml` · Names: [workflows README](../../../../.github/workflows/README.md) · Release gate: [`deployment-validation`](../../../../.claude/skills/deployment-validation/SKILL.md) · Overview: [guide](ci-cd-pipeline-guide.md)

## 1. Before any manual deploy
- [ ] You hold the OPS role and the deploy traces to an approved release or task.
- [ ] The image tag is the **full commit SHA** shown in the previous environment's deployment record.
- [ ] For production: QA & SEC verification accepted, the `deployment-validation` checklist complete, and **BA and Client release approval rows** recorded in `APPROVALS_LOG.md` on the branch you run from (`main` or `release/x.y.z`) — the workflow checks this and stops otherwise.
- [ ] Migrations, if any, follow the [database migration procedure](database-migration-procedure.md) **before** the deploy (expand step).
- [ ] The approvers for the target environment are available.

## 2. Deploy to dev (automatic)
Merge to `develop`. Each changed app is built once, scanned, signed and deployed. Check the run's job summary: digest, revision after, verification, smoke tests, `passed-dev` tag. Nothing to approve.

## 3. Promote to uat
1. Actions → **deploy-aws** → Run workflow from `develop` (or `release/x.y.z`): `environment=uat`, `app`, `image_tag=<SHA that passed dev>`.
2. QA or BA approves the pending deployment in GitHub.
3. The job verifies the signature and that `passed-dev-<SHA>` points to the same digest, deploys by digest, verifies rollout, health, smoke tests, and tags `passed-uat-<SHA>`.
4. QA runs the test cases on uat; SEC runs its review; the client does UAT.
5. Keep the run URL and job summary as release evidence (template 12, section "Staging deploy").

## 4. Promote to production
1. Run from `main` or `release/x.y.z`: `environment=production`, `app`, `image_tag=<SHA that passed uat>`, `release_version=REL-x.y.z`.
2. The job checks the release approval rows, then waits for an **authorized approver** (not you) to approve.
3. Deploy by digest → rollout verified → health → smoke → **observation window** (default 15 minutes; health, tasks and CloudWatch alarms every minute).
4. Record the run URL, digest and approver in the release document; inform the BA.
5. Continue the post-release monitoring in the [monitoring procedure](monitoring-and-incident-response.md#5-post-release-observation).

Deploy web and API separately (two runs). If both change, deploy the API first unless the release notes say otherwise.

## 5. What happens when something fails
| Failure | Where | What the pipeline does | What you do |
|---|---|---|---|
| Input, signature, promotion or release approval check | before deploy | stops; service untouched | fix the cause (right tag, record release approvals, …) and rerun |
| ECS rollout fails / circuit breaker | deploy step | ECS restores the old tasks; the job **also** rolls back to the recorded revision and verifies it | read the job summary; raise a defect |
| Service reports stable but **another revision is running** | rollout verification | fails, then automatic rollback | as above |
| **Smoke tests fail after ECS reported stable** | smoke step | fails, then **automatic rollback** to the recorded revision, verified (rollout, tasks, health) and timed | treat as an incident (section 7) |
| Health / alarms fail during the observation window | observation | fails, then automatic rollback | incident |
| Automatic rollback **not verified** | rollback step | job ends with `INCIDENT … NOT verified` | roll back by hand now (section 6), then incident |

The `passed-<env>` tag is only added after every check succeeds, so a failed image can never be promoted.

## 6. Manual rollback
| Situation | Input to use | Effect |
|---|---|---|
| Return to the previous **image**, keeping the current configuration | `image_tag=<previous good SHA>` (+ `release_version` in production) | goes through every check; re-renders the current task definition with the old digest |
| Return to an exact earlier **image and configuration** | `rollback_revision=<n>` (shown as "Running before" in the failed run's summary) | `update-service` to `<family>:<n>`; rollout and health verified; no release-approval check (it restores an already-released state) |
| Database changed in the release | — | follow the migration procedure's **failure handling** first; application rollback alone may not be enough |

Both still need the environment's approvers. After a rollback: the deployment record shows the before/after revisions; inform the BA; raise a `DEF-###` or incident.

## 7. Incident steps (summary)
1. Confirm the service is on a known-good revision (job summary or `aws ecs describe-services`).
2. Tell the BA (client communication) and PM (schedule).
3. Follow the [incident procedure](monitoring-and-incident-response.md#6-incident-response).

## 8. Rollback rehearsal (every release)
On uat, before the production deploy: deploy the release, then roll back with `rollback_revision`, then redeploy. Record both run URLs and the rollback time from the job summary in the release document (`deployment-validation` item 7).

## 9. Evidence kept per deployment
Job summary and `deploy-record.json` (release, commit, workflow run, digest, revision before/after, automatic rollback and its duration, approvers, actor) — artifact for 90 days; GitHub environment deployment history; ECR `passed-*` tags; signed SBOM attestation in ECR. Copy the run URL into the release document for anything that must outlive 90 days (see [retention](ci-cd-pipeline-guide.md#8-artifacts-retention-and-traceability)).
