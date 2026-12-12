# Monitoring and incident response

| Field | Value |
|---|---|
| Project | TZ AI Pod — Base Setup (copied into every client project) |
| Version | v0.1 |
| Status | Draft — **all thresholds and windows below are proposals** |
| Author (role) | OPS |
| Reviewers (roles) | SA (thresholds vs NFRs), BA (client communication), PM (ownership, schedule), SEC (security alerts) |
| Approval ref | Pending — Q-018 |
| Change reason | First version — WS10 |
| Template | None matches |

> Owner: OPS · Related: [deploy and rollback runbook](runbook-deploy-and-rollback.md) · [IAM](aws-iam-oidc.md) · [guide](ci-cd-pipeline-guide.md)
>
> In a client project, thresholds come from the approved **non-functional requirements** (`REQ-NFR-*`) and the HLD. The numbers here are the base defaults to use only until those exist. Alarms are created by an infrastructure task, never by hand in the console.

## 1. What is monitored
| Signal | Source | Proposed alarm (production) | uat |
|---|---|---|---|
| Availability | ALB target health; `/health/ready` | any unhealthy target for 5 min | 10 min |
| HTTP 5xx | ALB `HTTPCode_Target_5XX_Count` ÷ `RequestCount` | > 1 % for 5 min | > 5 % for 10 min |
| Response time | ALB `TargetResponseTime` p95 | > the NFR value (default 1 s) for 10 min | report only |
| ECS task failures | ECS `RunningTaskCount` < desired; EventBridge task stopped with non-zero exit | 5 min below desired, or 3 stops in 15 min | same |
| CPU / memory | ECS service `CPUUtilization`, `MemoryUtilization` | > 80 % for 15 min | > 90 % for 15 min |
| Database connectivity | `/health/ready`; RDS `DatabaseConnections`, `CPUUtilization`, free storage (or the MongoDB provider's alerts) | readiness failing 5 min; storage < 15 % | same |
| Deployment failures | `deploy-aws` job failure; ECS deployment circuit-breaker event (EventBridge) | every occurrence | every occurrence |
| Automatic rollback | `deploy-aws` job summary `INCIDENT` annotation | every occurrence | every occurrence |
| Security | ECR scan findings (Critical/High) on running images; Dependabot and secret-scanning alerts; GuardDuty if the project enables it (paid — needs a task) | every Critical/High | same |
| Logs | CloudWatch Logs, one group per app per environment, structured JSON with `traceId` | — | — |

Log retention (proposal, Q-014): dev 14 days, uat 30 days, production 90 days unless the client's compliance needs more.

## 2. Alarm naming
`<project>-<environment>-<app>-<signal>` (for example `acme-production-api-5xx`). The pipeline's observation window fails if any alarm starting with `CLOUDWATCH_ALARM_PREFIX` (for example `acme-production-`) is in ALARM.

## 3. Who is notified
| Event | First receiver | Then | Channel |
|---|---|---|---|
| Production alarm | OPS | DEV of the area; BA if the client is affected | SNS → e-mail to the pod's team addresses (proposal, Q-018) |
| Deployment failure / automatic rollback | the person who ran the deploy (GitHub notification) | OPS, BA | GitHub notification + job summary |
| Security alert | SEC | OPS, BA | GitHub security alerts; SNS e-mail for ECR findings |
| uat alarm | OPS | DEV | e-mail, working hours |

No chat or paging service is connected: an external channel sends project data outside and needs approval first (Rule 05). Until on-call is agreed (Q-018), production alarms are handled in working hours plus the post-release window below.

## 4. Severity
| Severity | Meaning | Response target (proposal) |
|---|---|---|
| Sev 1 | production down or data at risk | start now; BA informed within 30 min |
| Sev 2 | major function degraded, workaround exists | same working day |
| Sev 3 | minor, no client impact | next sprint, as a `DEF-###` |

## 5. Post-release observation
| Phase | What | Who |
|---|---|---|
| Automated, in the deploy job | 15 min (production, `OBSERVATION_MINUTES`): health every minute, task count, revision unchanged, CloudWatch alarms; any failure → automatic rollback | pipeline |
| Watch period | first 24 h after a production release: OPS checks the dashboards at least at +1 h, +4 h and next morning; Play / App Store vitals for mobile | OPS |
| Mobile staged rollout | hold each stage at least 24 h with crash-free users ≥ 99 % before increasing | OPS with BA |

## 6. Incident response
1. **Detect** — alarm, failed deploy, automatic rollback or a report through the BA.
2. **Triage** — OPS sets severity; opens an incident note (time, symptoms, affected environment and version from the deployment record).
3. **Mitigate** — fastest safe action: roll back ([runbook §6](runbook-deploy-and-rollback.md#6-manual-rollback)), halt a mobile rollout, scale out. Do not change data by hand.
4. **Communicate** — BA informs the client (engineers do not contact the client directly); PM for schedule impact.
5. **Fix** — a `DEF-###` through the normal PR path; a Sev 1 production fix may use the expedited CR path (Rule 02) — review, CI and SEC checks still apply.
6. **Verify recovery** — section 7.
7. **Review** — within 2 working days: timeline, cause, what detected it, what to change; risks to the PM's RAID log.

## 7. Recovery verification
- [ ] Service on the intended revision; rollout `COMPLETED`; running = desired.
- [ ] `/health/ready` passing; smoke tests pass (rerun the deploy job's smoke tests or the QA checklist).
- [ ] 5xx and latency back under the alarm thresholds for 30 min; no alarms in ALARM.
- [ ] Database healthy; no failed migrations pending.
- [ ] BA informed of recovery; incident note closed with the deployment record and run URLs.
