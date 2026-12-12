import 'reflect-metadata';

/**
 * Env MUST be set at MODULE SCOPE, before the imports below run.
 *
 * ts-jest hoists ESM imports to the top of the file, so importing AppModule
 * evaluates its `@Module` decorator — including `ConfigModule.forRoot({validate})`
 * and the webhook controller's `@Throttle(...)` decorator — at import time,
 * BEFORE any `beforeAll`. Both read process.env then, so setting these in a
 * beforeAll would be too late (the health e2e only gets away with it because it
 * depends on values that have dev defaults). Hence the module-scope assignment.
 *
 *   - TEAMS_ENABLED=true + dummy app id/tenant => the provider selects the
 *     SdkActivityVerifier, which FAILS CLOSED (no JWT validator is wired for
 *     this SDK version), so the public webhook returns 401 for every inbound
 *     activity — no tenant, network or crypto needed. This is the honest
 *     "verifier rejects" path.
 *   - WEBHOOK_THROTTLE_LIMIT is pinned tiny so the strict webhook 429 is reached
 *     in a handful of same-client requests, with no timing dependence (the TTL
 *     window is long relative to the test). The global THROTTLE_LIMIT is left
 *     high so the other single-request assertions never trip it.
 */
const WEBHOOK_LIMIT = 3;
process.env.DATABASE_URL = 'postgresql://sdlc:sdlc@127.0.0.1:59999/sdlc';
process.env.JWT_SECRET = 'test-only-jwt-secret-value';
process.env.SERVICE_TOKEN = 'test-only-service-token-value';
process.env.TEAMS_ENABLED = 'true';
process.env.TEAMS_APP_ID = 'dummy-app-id';
process.env.TEAMS_TENANT_ID = 'dummy-tenant-id';
process.env.THROTTLE_LIMIT = '1000';
process.env.WEBHOOK_THROTTLE_LIMIT = String(WEBHOOK_LIMIT);
process.env.WEBHOOK_THROTTLE_TTL_MS = '60000';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../app.setup';

/**
 * Cross-cutting security hardening tests (Phase 7).
 *
 * DB-free: booted exactly like the health e2e (no Postgres; the DB sits on a
 * dead port and health reports db:'down'). These assertions exercise the
 * security properties that only hold over real HTTP — helmet headers, the auth
 * guards (service token / JWT), the inbound verifier fail-closed path, and the
 * throttler's 429 — none of which a direct controller unit test can observe.
 */
describe('Security hardening (e2e, no DB)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  }, 30000);

  afterAll(async () => {
    await app?.close();
  });

  describe('Security headers (helmet)', () => {
    it('sets hardening headers on a response', async () => {
      const res = await request(app.getHttpServer()).get('/health');
      expect(res.status).toBe(200);
      // A couple of headers helmet sets by default.
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
      expect(res.headers['content-security-policy']).toBeDefined();
      // helmet removes the framework fingerprint.
      expect(res.headers['x-powered-by']).toBeUndefined();
    });
  });

  describe('Service-token guard (POST /teams/notifications)', () => {
    it('401 without x-service-token', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/teams/notifications')
        .send({});
      expect(res.status).toBe(401);
    });

    it('401 with a wrong x-service-token', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/teams/notifications')
        .set('x-service-token', 'not-the-token')
        .send({});
      expect(res.status).toBe(401);
    });
  });

  describe('JWT guard (GET /teams/messages)', () => {
    it('401 without a bearer token', async () => {
      const res = await request(app.getHttpServer()).get(
        '/api/v1/teams/messages',
      );
      expect(res.status).toBe(401);
    });

    it('401 with a malformed bearer token', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/teams/messages')
        .set('authorization', 'Bearer not-a-real-jwt');
      expect(res.status).toBe(401);
    });
  });

  describe('Inbound verifier fail-closed (POST /teams/activities)', () => {
    // TEAMS_ENABLED=true + dummy creds -> SdkActivityVerifier, which fails
    // closed because no JWT validator is available for this SDK version. So the
    // endpoint rejects every inbound activity with 401, proving the webhook is
    // verifier-authed and does not silently accept when Teams is "on".
    it('401 when no Authorization header is present', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/teams/activities')
        .send({ type: 'message', text: 'HELP' });
      expect(res.status).toBe(401);
    });

    it('401 even with a (bogus) bearer — validator is not wired, fail closed', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/teams/activities')
        .set('authorization', 'Bearer bogus')
        .send({ type: 'message', text: 'HELP' });
      expect(res.status).toBe(401);
    });
  });

  describe('Rate limiting (throttler)', () => {
    it('returns 429 once the strict webhook limit is exceeded', async () => {
      const path = '/api/v1/teams/activities';
      const body = { type: 'message', text: 'HELP' };
      const statuses: number[] = [];
      // Fire limit + a couple extra from the same client (same socket/IP).
      for (let i = 0; i < WEBHOOK_LIMIT + 2; i++) {
        const res = await request(app.getHttpServer()).post(path).send(body);
        statuses.push(res.status);
      }
      // At least one request past the limit must be throttled.
      expect(statuses).toContain(429);
      // The first request (within the limit) must NOT be a 429 — it reaches the
      // verifier and is rejected as 401 (fail-closed), proving the throttle
      // fires only after the window is exhausted, not before.
      expect(statuses[0]).toBe(401);
    });
  });
});
