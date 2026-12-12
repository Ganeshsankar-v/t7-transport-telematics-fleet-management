import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import { ALL_ENTITIES } from './entities';

/**
 * TypeORM CLI datasource (used by `npm run migration:run` etc.).
 * Reads DATABASE_URL from the environment; falls back to the local
 * docker-compose Postgres so dev migrations work with zero setup.
 */
/**
 * Builds datasource options, reading DATABASE_URL **at call time** (not module
 * import time). The lazy module factory calls this during app init, so the URL
 * honours the environment as it is then — e.g. a test that sets DATABASE_URL in
 * beforeAll, or a process that loads env after this module is first imported.
 */
export function buildDataSourceOptions(): DataSourceOptions {
  return {
    type: 'postgres',
    url:
      process.env.DATABASE_URL ??
      'postgresql://sdlc:sdlc_dev_password@localhost:5432/sdlc',
    entities: ALL_ENTITIES,
    migrations: [__dirname + '/migrations/*{.ts,.js}'],
    // Schema changes go through versioned migrations only — never auto-sync.
    synchronize: false,
    // Fail fast when the database is unreachable (health reports db:'down').
    extra: { connectionTimeoutMillis: 2000 },
  };
}

/** Static options for the TypeORM CLI (migrations run with env already set). */
export const dataSourceOptions: DataSourceOptions = buildDataSourceOptions();

export default new DataSource(dataSourceOptions);
