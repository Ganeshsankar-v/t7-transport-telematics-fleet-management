import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phase 3 — inbound Teams interaction + idempotency table.
 *
 * teams_interactions records every inbound card action / text command we
 * process. idempotency_key (the Teams activity id) carries a UNIQUE constraint:
 * a redelivered activity is caught on insert and its prior outcome replayed,
 * so an approval is never applied twice. Follows the outbound migration's
 * style: raw queryRunner.query, gen_random_uuid() for the uuid pk, explicit FKs
 * and indexes.
 */
export class TeamsInbound1796369162500 implements MigrationInterface {
  name = 'TeamsInbound1796369162500';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "teams_interactions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "teams_message_id" uuid,
        "teams_user_id" varchar(200) NOT NULL,
        "interaction_type" varchar(20) NOT NULL,
        "response_text" text,
        "approval_request_id" uuid,
        "processing_status" varchar(20) NOT NULL DEFAULT 'Processed',
        "idempotency_key" varchar(200) NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_teams_interactions" PRIMARY KEY ("id"),
        CONSTRAINT "uq_teams_interactions_idempotency_key" UNIQUE ("idempotency_key"),
        CONSTRAINT "chk_teams_interactions_type" CHECK ("interaction_type" IN (
          'approve','reject','changes','question','hold','status','command'
        )),
        CONSTRAINT "chk_teams_interactions_processing_status" CHECK ("processing_status" IN (
          'Processed','Duplicate','Rejected','Unauthorized','Error'
        )),
        CONSTRAINT "fk_teams_interactions_message" FOREIGN KEY ("teams_message_id") REFERENCES "teams_messages"("id"),
        CONSTRAINT "fk_teams_interactions_approval" FOREIGN KEY ("approval_request_id") REFERENCES "approval_requests"("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_teams_interactions_approval" ON "teams_interactions" ("approval_request_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "teams_interactions"`);
  }
}
