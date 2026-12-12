# Database migration procedure

| Field | Value |
|---|---|
| Project | TZ AI Pod — Base Setup (copied into every client project) |
| Version | v0.1 |
| Status | Draft — the migration **architecture** is an SA decision (Q-015); this is the OPS execution procedure |
| Author (role) | OPS |
| Reviewers (roles) | SA, REV, BA |
| Approval ref | Pending — Q-015 |
| Change reason | First version — WS10; the deploy pipeline deliberately does not run migrations |
| Template | None matches |

> Owner: OPS (execution) · SA (architecture, ADR) · DEV-API (writes migrations, per `nestjs-coding-standards`) · Related: [deploy runbook](runbook-deploy-and-rollback.md)

## 1. Principles
- Migrations are **never run by the deploy pipeline** and never automatically in uat or production.
- Every schema change is a versioned, reviewed, reversible migration (nestjs-coding-standards). CI already checks each one runs **up, down and up** on an empty throwaway database (`migration:check`).
- **Expand and contract.** Schema and application must stay compatible across one release in both directions, so the application can be rolled back without rolling back the database:
  1. **Expand** (before the app deploy): add tables, nullable columns or new collections/indexes; never rename or drop.
  2. **Deploy** the application that writes both old and new shapes (or reads both).
  3. **Backfill** in batches, idempotent, resumable.
  4. **Contract** (a later release, after the old app version can no longer be rolled back to): drop or rename what is no longer used — treated as a **destructive** change.
- **Destructive changes** (drop, truncate, type narrowing, deleting data) need their own approval and a verified backup, and are never combined with other changes.
- Zero downtime: no long table locks in production (create indexes concurrently / in the background; add constraints as `NOT VALID` then validate; batch updates); test timings on a uat copy of production-sized synthetic data.

## 2. Procedure
| # | Step | Who | Evidence |
|---|---|---|---|
| 1 | **Review** the migration in the PR: reversible, expand-only unless approved as destructive, lock impact noted, matches `database-design.md` | REV (+ SA for schema) | PR approval |
| 2 | **Approve** for the environment: uat by OPS + QA; production by the authorized approver together with the release approvals. Destructive: SA + BA in `APPROVALS_LOG.md` | as listed | approvals |
| 3 | **Back up** immediately before: managed snapshot (RDS snapshot / provider snapshot) named `<project>-<env>-pre-<REL>`; note point-in-time-recovery window | OPS | snapshot ID |
| 4 | **Verify the backup**: snapshot status available; for production, restore it to a temporary instance at least once per release cycle and run a row-count / document-count check | OPS | restore check output |
| 5 | **Run** the migration with the release's image (one-off ECS task with the app's execution role, or the method the SA's ADR sets), never from a laptop against production | OPS | task ID, logs |
| 6 | **Validate**: migration table/collection shows the new version; app `/health/ready` passes; smoke tests pass; spot checks agreed with QA | OPS, QA | outputs |
| 7 | **Deploy** the application ([runbook](runbook-deploy-and-rollback.md)) | OPS | run URL |

## 3. Failure handling
| Situation | Action |
|---|---|
| Migration fails before any change (transactional engine) | nothing to undo; fix and re-review |
| Migration partly applied | run its **down** migration in uat first, then in the failed environment; validate |
| Down migration impossible or data damaged | **restore** from the step 3 snapshot (production restore = Sev 1, BA informed, client data impact assessed); application rolled back to the matching revision |
| App deploy fails after an expand migration | roll back the app only — expand migrations are backward compatible by design |

Restores replace data written after the backup: the BA must agree before a production restore.

## 4. Decisions needed from the SA (Q-015)
Migration tool per database (ORM migrations / migrate-mongo), how migrations run in AWS (one-off ECS task, separate image, or CI job with a restricted role), backup and point-in-time-recovery settings, how long the contract step waits, and whether a pre-production rehearsal on a production-like dataset is mandatory.
