import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { SERVICE_TOKEN_HEADER } from './modules/auth/service-token.guard';

/**
 * Shared HTTP app configuration applied by BOTH the production bootstrap
 * (main.ts) and the e2e tests. Keeping it in one place means tests exercise the
 * exact prefix / versioning / pipe setup that runs in production, so routing
 * drift (e.g. /health silently becoming /v1/health) cannot slip past green tests.
 *
 * Routing: everything is served under /api/v1/... via URI versioning, EXCEPT
 * /health — excluded from the global prefix and declared VERSION_NEUTRAL on its
 * controller — so it stays at a stable, unversioned /health for liveness probes.
 */
export function configureApp(app: INestApplication): void {
  // Security headers (helmet) applied here so BOTH the production bootstrap and
  // the e2e boot get identical hardening. Defaults set X-Content-Type-Options,
  // X-Frame-Options, a restrictive Content-Security-Policy, HSTS, etc. The CSP
  // is harmless for a JSON API and for Swagger UI (served same-origin); relax it
  // only if a future browser asset needs a cross-origin source.
  app.use(helmet());

  app.setGlobalPrefix('api', { exclude: ['health'] });
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // CORS for the React dashboard (a separate origin). Auth is a bearer header,
  // not cookies, so reflecting the request origin is safe in dev; set
  // CORS_ORIGINS (comma-separated) to an allow-list in staging/production.
  const corsOrigins = process.env.CORS_ORIGINS?.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  app.enableCors({
    origin: corsOrigins && corsOrigins.length > 0 ? corsOrigins : true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['content-type', 'authorization', SERVICE_TOKEN_HEADER],
  });
}

/**
 * Builds the OpenAPI document and mounts Swagger UI at /api/docs.
 * Returns the spec object so main.ts can optionally write it to disk.
 * Kept separate from configureApp so unit/e2e boot can skip it.
 */
export function setupSwagger(app: INestApplication): Record<string, unknown> {
  const config = new DocumentBuilder()
    .setTitle('AI SDLC Orchestrator API')
    .setDescription('Outbound Teams messaging and foundation endpoints.')
    .setVersion('1')
    .addBearerAuth()
    .addApiKey(
      { type: 'apiKey', in: 'header', name: SERVICE_TOKEN_HEADER },
      SERVICE_TOKEN_HEADER,
    )
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);
  return document as unknown as Record<string, unknown>;
}
