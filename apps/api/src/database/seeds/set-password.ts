import 'reflect-metadata';
import { hash } from 'bcryptjs';
import { User } from '../../modules/users/entities/user.entity';
import dataSource from '../data-source';

/** bcrypt cost factor — matches AuthService. */
const BCRYPT_COST = 10;

/**
 * CLI bootstrap for dashboard login:
 *
 *   npm run set-password -w apps/api -- <email> <password>
 *
 * Sets users.password_hash for an EXISTING user (it never creates one) using
 * the same CLI datasource as the migrations (DATABASE_URL, local-compose
 * fallback). Prints ok / not-found. The password itself is never printed or
 * logged.
 */
async function main(): Promise<void> {
  const [email, password] = process.argv.slice(2);
  if (!email || !password) {
    console.error('Usage: npm run set-password -w apps/api -- <email> <password>');
    process.exitCode = 1;
    return;
  }

  await dataSource.initialize();
  try {
    const users = dataSource.getRepository(User);
    const normalized = email.trim().toLowerCase();
    const user = await users.findOne({ where: { email: normalized } });
    if (!user) {
      console.error(`not-found: no user with email ${normalized}`);
      process.exitCode = 1;
      return;
    }
    const passwordHash = await hash(password, BCRYPT_COST);
    await users.update({ id: user.id }, { passwordHash });
    console.log(`ok: password set for ${normalized}`);
  } finally {
    await dataSource.destroy();
  }
}

void main();
