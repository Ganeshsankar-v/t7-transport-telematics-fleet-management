import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Core schema — the 7 foundation tables for the AI SDLC Orchestrator.
 * document_versions and audit_logs are append-only by convention (the API
 * exposes no update/delete path); the comments below record that intent.
 */
export class CoreSchema1796369162300 implements MigrationInterface {
  name = 'CoreSchema1796369162300';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // pgcrypto provides gen_random_uuid() for uuid primary keys.
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "email" varchar(320) NOT NULL,
        "display_name" varchar(200) NOT NULL,
        "github_handle" varchar(100),
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_users" PRIMARY KEY ("id"),
        CONSTRAINT "uq_users_email" UNIQUE ("email")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "projects" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" varchar(50) NOT NULL,
        "name" varchar(200) NOT NULL,
        "status" varchar(50) NOT NULL DEFAULT 'Active',
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_projects" PRIMARY KEY ("id"),
        CONSTRAINT "uq_projects_code" UNIQUE ("code")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "project_roles" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "role" varchar(50) NOT NULL,
        "is_approver" boolean NOT NULL DEFAULT false,
        CONSTRAINT "pk_project_roles" PRIMARY KEY ("id"),
        CONSTRAINT "uq_project_roles_project_user_role" UNIQUE ("project_id", "user_id", "role"),
        CONSTRAINT "fk_project_roles_project" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE,
        CONSTRAINT "fk_project_roles_user" FOREIGN KEY ("user_id") REFERENCES "users"("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_project_roles_project" ON "project_roles" ("project_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_project_roles_user" ON "project_roles" ("user_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE "documents" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "doc_key" varchar(50) NOT NULL,
        "title" varchar(300) NOT NULL,
        "doc_type" varchar(50) NOT NULL,
        "current_status" varchar(50) NOT NULL DEFAULT 'Draft',
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_documents" PRIMARY KEY ("id"),
        CONSTRAINT "uq_documents_doc_key" UNIQUE ("doc_key"),
        CONSTRAINT "fk_documents_project" FOREIGN KEY ("project_id") REFERENCES "projects"("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_documents_project" ON "documents" ("project_id")`,
    );

    // Append-only: new content is a new version row; rows are never updated.
    await queryRunner.query(`
      CREATE TABLE "document_versions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "document_id" uuid NOT NULL,
        "version" varchar(20) NOT NULL,
        "filename" varchar(300) NOT NULL,
        "storage_path" varchar(1000) NOT NULL,
        "content_hash" varchar(128) NOT NULL,
        "summary" text,
        "created_by" uuid NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_document_versions" PRIMARY KEY ("id"),
        CONSTRAINT "uq_document_versions_document_version" UNIQUE ("document_id", "version"),
        CONSTRAINT "fk_document_versions_document" FOREIGN KEY ("document_id") REFERENCES "documents"("id"),
        CONSTRAINT "fk_document_versions_created_by" FOREIGN KEY ("created_by") REFERENCES "users"("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_document_versions_document" ON "document_versions" ("document_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE "approval_requests" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "request_key" varchar(50) NOT NULL,
        "document_version_id" uuid NOT NULL,
        "project_id" uuid NOT NULL,
        "assigned_to" uuid NOT NULL,
        "status" varchar(50) NOT NULL DEFAULT 'Pending Review',
        "decided_by" uuid,
        "decided_at" timestamptz,
        "decision_comment" text,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_approval_requests" PRIMARY KEY ("id"),
        CONSTRAINT "uq_approval_requests_request_key" UNIQUE ("request_key"),
        CONSTRAINT "chk_approval_requests_status" CHECK ("status" IN (
          'Pending Review','Approved','Rejected','Changes Requested',
          'Clarification Required','On Hold','Cancelled','Expired'
        )),
        CONSTRAINT "fk_approval_requests_document_version" FOREIGN KEY ("document_version_id") REFERENCES "document_versions"("id"),
        CONSTRAINT "fk_approval_requests_project" FOREIGN KEY ("project_id") REFERENCES "projects"("id"),
        CONSTRAINT "fk_approval_requests_assigned_to" FOREIGN KEY ("assigned_to") REFERENCES "users"("id"),
        CONSTRAINT "fk_approval_requests_decided_by" FOREIGN KEY ("decided_by") REFERENCES "users"("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_approval_requests_assigned_to" ON "approval_requests" ("assigned_to")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_approval_requests_project" ON "approval_requests" ("project_id")`,
    );

    // Append-only audit trail: insert only.
    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" bigserial NOT NULL,
        "actor_user_id" uuid,
        "actor_type" varchar(20) NOT NULL,
        "action" varchar(100) NOT NULL,
        "entity_type" varchar(100) NOT NULL,
        "entity_id" varchar(100) NOT NULL,
        "detail" jsonb,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_audit_logs" PRIMARY KEY ("id"),
        CONSTRAINT "chk_audit_logs_actor_type" CHECK ("actor_type" IN ('claude_skill','human','system')),
        CONSTRAINT "fk_audit_logs_actor_user" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_audit_logs_entity" ON "audit_logs" ("entity_type", "entity_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "audit_logs"`);
    await queryRunner.query(`DROP TABLE "approval_requests"`);
    await queryRunner.query(`DROP TABLE "document_versions"`);
    await queryRunner.query(`DROP TABLE "documents"`);
    await queryRunner.query(`DROP TABLE "project_roles"`);
    await queryRunner.query(`DROP TABLE "projects"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
