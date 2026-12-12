import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Dashboard login — adds users.password_hash (bcrypt, cost 10).
 *
 * NULLABLE by design: existing users (and bot-only identities) have no
 * password until one is set via the `npm run set-password` seed script or
 * POST /api/v1/auth/set-password. A user with a NULL hash simply cannot log
 * in — login returns the same 401 as a wrong password (no enumeration).
 * Follows the core-schema migration style: raw queryRunner.query, append-only.
 */
export class UserPasswords1796369162700 implements MigrationInterface {
  name = 'UserPasswords1796369162700';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "password_hash" varchar(100)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "password_hash"`,
    );
  }
}
