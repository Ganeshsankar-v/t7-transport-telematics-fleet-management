import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phase 2 — outbound Teams messaging schema (5 tables).
 *
 * teams_notification_logs is append-only by convention (delivery audit).
 * Follows the core migration's style: raw queryRunner.query, pgcrypto
 * gen_random_uuid() for uuid pks, explicit FKs and indexes.
 */
export class TeamsOutbound1796369162400 implements MigrationInterface {
  name = 'TeamsOutbound1796369162400';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "teams_integrations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "tenant_id" varchar(100) NOT NULL,
        "teams_app_id" varchar(100) NOT NULL,
        "connection_status" varchar(20) NOT NULL DEFAULT 'Disconnected',
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_teams_integrations" PRIMARY KEY ("id"),
        CONSTRAINT "chk_teams_integrations_status" CHECK ("connection_status" IN (
          'Disconnected','Connected','Error'
        ))
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "teams_channels" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "integration_id" uuid NOT NULL,
        "project_id" uuid NOT NULL,
        "team_id" varchar(100) NOT NULL,
        "channel_id" varchar(200) NOT NULL,
        "channel_name" varchar(200) NOT NULL,
        "notification_type" varchar(50) NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_teams_channels" PRIMARY KEY ("id"),
        CONSTRAINT "uq_teams_channels_project_type_channel" UNIQUE ("project_id", "notification_type", "channel_id"),
        CONSTRAINT "fk_teams_channels_integration" FOREIGN KEY ("integration_id") REFERENCES "teams_integrations"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_teams_channels_project" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_teams_channels_project" ON "teams_channels" ("project_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_teams_channels_integration" ON "teams_channels" ("integration_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE "teams_user_mappings" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "application_user_id" uuid NOT NULL,
        "teams_user_id" varchar(200) NOT NULL,
        "tenant_id" varchar(100) NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_teams_user_mappings" PRIMARY KEY ("id"),
        CONSTRAINT "uq_teams_user_mappings_tenant_teams_user" UNIQUE ("tenant_id", "teams_user_id"),
        CONSTRAINT "fk_teams_user_mappings_user" FOREIGN KEY ("application_user_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_teams_user_mappings_user" ON "teams_user_mappings" ("application_user_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE "teams_messages" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "message_type" varchar(50) NOT NULL,
        "teams_message_id" varchar(200),
        "conversation_id" varchar(200),
        "channel_id" varchar(200),
        "related_document_id" uuid,
        "related_approval_id" uuid,
        "message_status" varchar(20) NOT NULL DEFAULT 'Queued',
        "sent_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_teams_messages" PRIMARY KEY ("id"),
        CONSTRAINT "chk_teams_messages_status" CHECK ("message_status" IN (
          'Queued','Sent','Failed'
        )),
        CONSTRAINT "fk_teams_messages_project" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_teams_messages_document" FOREIGN KEY ("related_document_id") REFERENCES "documents"("id"),
        CONSTRAINT "fk_teams_messages_approval" FOREIGN KEY ("related_approval_id") REFERENCES "approval_requests"("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_teams_messages_project" ON "teams_messages" ("project_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_teams_messages_status" ON "teams_messages" ("message_status")`,
    );

    // Append-only delivery audit trail: insert only.
    await queryRunner.query(`
      CREATE TABLE "teams_notification_logs" (
        "id" bigserial NOT NULL,
        "project_id" uuid,
        "notification_type" varchar(50) NOT NULL,
        "recipient" varchar(200) NOT NULL,
        "delivery_status" varchar(30) NOT NULL,
        "retry_count" int NOT NULL DEFAULT 0,
        "error_message" text,
        "correlation_id" varchar(100) NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_teams_notification_logs" PRIMARY KEY ("id"),
        CONSTRAINT "fk_teams_notification_logs_project" FOREIGN KEY ("project_id") REFERENCES "projects"("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_teams_notification_logs_correlation" ON "teams_notification_logs" ("correlation_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "teams_notification_logs"`);
    await queryRunner.query(`DROP TABLE "teams_messages"`);
    await queryRunner.query(`DROP TABLE "teams_user_mappings"`);
    await queryRunner.query(`DROP TABLE "teams_channels"`);
    await queryRunner.query(`DROP TABLE "teams_integrations"`);
  }
}
