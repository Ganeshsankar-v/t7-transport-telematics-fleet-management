import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Event-driven approvals — workflow checkpoint table.
 *
 * workflow_state holds ONE row per project (UNIQUE project_id): the stage the
 * last human decision landed on and how it ended, plus the approval request
 * that decided it. The workflow worker upserts it on every decision event and
 * the orchestrator reads it back after a restart instead of polling approval
 * statuses. Follows the existing migration style: raw queryRunner.query,
 * gen_random_uuid() pk, explicit FKs and index.
 */
export class WorkflowState1796369162800 implements MigrationInterface {
  name = 'WorkflowState1796369162800';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "workflow_state" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "current_stage" varchar(50) NOT NULL,
        "stage_status" varchar(50) NOT NULL,
        "approval_request_id" uuid,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_workflow_state" PRIMARY KEY ("id"),
        CONSTRAINT "uq_workflow_state_project" UNIQUE ("project_id"),
        CONSTRAINT "fk_workflow_state_project" FOREIGN KEY ("project_id") REFERENCES "projects"("id"),
        CONSTRAINT "fk_workflow_state_approval" FOREIGN KEY ("approval_request_id") REFERENCES "approval_requests"("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_workflow_state_approval" ON "workflow_state" ("approval_request_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "workflow_state"`);
  }
}
