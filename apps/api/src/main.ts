import { writeFileSync } from 'fs';
import { join } from 'path';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp, setupSwagger } from './app.setup';
import { startTeamsWorker } from './worker/teams-worker';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: false });
  const logger = new Logger('Bootstrap');

  configureApp(app);
  const spec = setupSwagger(app);

  // Optionally emit the OpenAPI spec to disk (e.g. in CI builds).
  if (process.env.OPENAPI_EMIT === 'true') {
    const out = join(process.cwd(), 'openapi.json');
    writeFileSync(out, JSON.stringify(spec, null, 2));
    logger.log(`OpenAPI spec written to ${out}`);
  }

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  logger.log(`API listening on :${port} (prefix /api/v1, health at /health)`);
  logger.log('Swagger UI at /api/docs');

  // Start the queue worker AFTER listening — it drains the Teams delivery queue
  // and schedules the reminder sweep (both need pg-boss). This is deliberately
  // the ONLY place the worker starts: it is kept out of the DI init path so
  // tests (app.init with the DB on a dead port) never spin up pg-boss. Default
  // on; set WORKER_ENABLED=false to run an API instance that does not process
  // the queue.
  const workerEnabled =
    (process.env.WORKER_ENABLED ?? 'true').toLowerCase() !== 'false' &&
    process.env.WORKER_ENABLED !== '0';
  if (workerEnabled) {
    try {
      await startTeamsWorker(app);
    } catch (err) {
      logger.error(
        `Failed to start Teams worker: ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }
  } else {
    logger.log('Teams worker disabled (WORKER_ENABLED=false)');
  }
}

void bootstrap();
