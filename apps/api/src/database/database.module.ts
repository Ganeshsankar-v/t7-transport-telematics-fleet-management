import {
  Global,
  Inject,
  Module,
  OnApplicationShutdown,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from './data-source';

/** DI token for the lazily-connected core DataSource. */
export const CORE_DATA_SOURCE = 'CORE_DATA_SOURCE';

/**
 * Lazy datasource provider.
 *
 * We deliberately do NOT use TypeOrmModule.forRootAsync here: that module
 * connects to Postgres during app.init() and throws ECONNREFUSED when the DB
 * is absent, which kills boot. Phase 0 must boot without a database so
 * GET /health can answer db:'down'.
 *
 * The factory builds options via buildDataSourceOptions() so DATABASE_URL is
 * read at construction time, and hands out an un-initialized DataSource.
 * Whoever needs the DB (migrations, health probe, repositories) calls
 * initialize() on demand. synchronize is off — schema changes go through
 * migrations only. On shutdown we destroy the connection if it was opened, so
 * a probed/connected DataSource does not leak an open handle.
 */
@Global()
@Module({
  providers: [
    {
      provide: CORE_DATA_SOURCE,
      useFactory: () => new DataSource(buildDataSourceOptions()),
    },
  ],
  exports: [CORE_DATA_SOURCE],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
  ) {}

  async onApplicationShutdown(): Promise<void> {
    if (this.dataSource.isInitialized) {
      await this.dataSource.destroy();
    }
  }
}
