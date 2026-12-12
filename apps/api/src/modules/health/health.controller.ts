import { Controller, Get, Inject, Logger, VERSION_NEUTRAL } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CORE_DATA_SOURCE } from '../../database/database.module';

/**
 * GET /health — liveness + DB probe.
 *
 * Always returns HTTP 200 with { status:'ok', db:'up'|'down' } while the
 * process is alive. The DataSource is lazy (not connected at boot), so here we
 * connect on demand and run `SELECT 1`. Any failure — unreachable DB, timeout —
 * is caught and reported as db:'down' rather than failing the request. This is
 * what lets the app boot and answer health without a database.
 */
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
  ) {}

  @Get()
  async check(): Promise<{ status: 'ok'; db: 'up' | 'down' }> {
    const db = (await this.probeDatabase()) ? 'up' : 'down';
    return { status: 'ok', db };
  }

  private async probeDatabase(): Promise<boolean> {
    try {
      if (!this.dataSource.isInitialized) {
        await this.dataSource.initialize();
      }
      await this.dataSource.query('SELECT 1');
      return true;
    } catch (err) {
      this.logger.debug(
        `DB health probe failed: ${err instanceof Error ? err.message : String(err)}`,
      );
      return false;
    }
  }
}
