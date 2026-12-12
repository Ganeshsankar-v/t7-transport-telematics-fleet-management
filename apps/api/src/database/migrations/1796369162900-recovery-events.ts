import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Failure-recovery orchestration — recovery_events table (ADR-003).
 *
 * One row per failure lifecycle. `event_id` is UNIQUE so ingress is idempotent
 * (a replayed CI callback or re-fired hook never starts a second recovery).
 * project_id is nullable (a CI failure may not resolve to a project) with an FK
 * when set. Follows the existing migration style: raw queryRunner.query,
 * gen_random_uuid() pk, explicit FK, named indexes, up + down.
 */
export class RecoveryEvents1796369162900 implements MigrationInterface {
  name = 'RecoveryEvents1796369162900';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "recovery_events" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "event_id" varchar(200) NOT NULL,
        "project_id" uuid,
        "source" varchar(20) NOT NULL,
        "failure_type" varchar(30) NOT NULL,
        "status" varchar(30) NOT NULL,
        "attempt" int NOT NULL DEFAULT 0,
        "max_attempts" int NOT NULL DEFAULT 3,
        "responsible_role" varchar(10),
        "ticket_ref" varchar(50),
        "branch_ref" varchar(200),
        "pr_ref" varchar(200),
        "summary" text,
        "detail" jsonb,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_recovery_events" PRIMARY KEY ("id"),
        CONSTRAINT "fk_recovery_events_project" FOREIGN KEY ("project_id") REFERENCES "projects"("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_recovery_events_event_id" ON "recovery_events" ("event_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_recovery_events_project" ON "recovery_events" ("project_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_recovery_events_status" ON "recovery_events" ("status")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "recovery_events"`);
  }
}
