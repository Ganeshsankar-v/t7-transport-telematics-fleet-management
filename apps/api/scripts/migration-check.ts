// Migration dry-run for CI (ci-api "Migration check"): on an empty database, run
// every migration up, revert them all down, then run them up again. A migration
// whose down step fails or leaves objects behind breaks the second `up`.
// Usage: DATABASE_URL=postgresql://… npm run migration:check
import dataSource from '../src/database/data-source';

async function main(): Promise<void> {
  await dataSource.initialize();
  try {
    const up = await dataSource.runMigrations({ transaction: 'each' });
    if (up.length === 0) {
      throw new Error('no migrations ran: point DATABASE_URL at an empty database');
    }
    console.log(`up: ${up.length} migration(s) applied`);

    for (let i = 0; i < up.length; i += 1) {
      await dataSource.undoLastMigration({ transaction: 'each' });
    }
    if (await dataSource.query(`SELECT 1 FROM "migrations" LIMIT 1`).then((r) => r.length > 0)) {
      throw new Error('down: migrations table still has rows after reverting all');
    }
    console.log(`down: ${up.length} migration(s) reverted`);

    const again = await dataSource.runMigrations({ transaction: 'each' });
    if (again.length !== up.length) {
      throw new Error(`up again: ${again.length} applied, expected ${up.length}`);
    }
    console.log(`up again: ${again.length} migration(s) applied`);
  } finally {
    await dataSource.destroy();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
