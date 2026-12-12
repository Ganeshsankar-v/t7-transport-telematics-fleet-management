import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phase 6 — reminder / escalation dedupe ledger.
 *
 * approval_reminders records, at most once per (approval_request, stage), that
 * a reminder or escalation card has been sent. The UNIQUE(approval_request_id,
 * stage) constraint makes the sweep idempotent: a concurrent or repeated sweep
 * trips a 23505 unique-violation on insert and treats it as a no-op, so a stage
 * is never sent twice. Follows the outbound/inbound migration style: raw
 * queryRunner.query, gen_random_uuid() pk, explicit FK and index.
 */
export class ApprovalReminders1796369162600 implements MigrationInterface {
  name = 'ApprovalReminders1796369162600';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "approval_reminders" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "approval_request_id" uuid NOT NULL,
        "stage" varchar(20) NOT NULL,
        "recipient" varchar(200),
        "sent_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_approval_reminders" PRIMARY KEY ("id"),
        CONSTRAINT "uq_approval_reminders_request_stage" UNIQUE ("approval_request_id", "stage"),
        CONSTRAINT "chk_approval_reminders_stage" CHECK ("stage" IN (
          'reminder_1','reminder_2','escalation','overdue'
        )),
        CONSTRAINT "fk_approval_reminders_request" FOREIGN KEY ("approval_request_id") REFERENCES "approval_requests"("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_approval_reminders_request" ON "approval_reminders" ("approval_request_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "approval_reminders"`);
  }
}
