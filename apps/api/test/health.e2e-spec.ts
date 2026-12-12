import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

/**
 * Boots the full app WITHOUT a database (no Postgres running) and hits /health,
 * using the SAME configureApp() that main.ts uses — so this test exercises the
 * real routing (global prefix + URI versioning) and would catch drift such as
 * /health accidentally becoming /v1/health.
 *
 * Proves three Phase-0 guarantees:
 *   1. the app boots even when the DB is unreachable;
 *   2. GET /health returns 200 { status:'ok', db:'down' } (unversioned);
 *   3. health is NOT served at the versioned /v1/health.
 */
describe('Health (e2e, no DB)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.DATABASE_URL = 'postgresql://sdlc:sdlc@127.0.0.1:59999/sdlc';
    process.env.JWT_SECRET = 'test-only-jwt-secret-value';
    process.env.SERVICE_TOKEN = 'test-only-service-token-value';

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

  it('GET /health -> 200 { status:ok, db:down } when no database is running', async () => {
    const res = await request(app.getHttpServer()).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.db).toBe('down');
  });

  it('health is unversioned: GET /v1/health is 404', async () => {
    const res = await request(app.getHttpServer()).get('/v1/health');
    expect(res.status).toBe(404);
  });
});
