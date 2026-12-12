import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { validateEnv } from './config/env.validation';
import { RequestIdMiddleware } from './common/request-id.middleware';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { QueueModule } from './modules/queue/queue.module';
import { RecoveryModule } from './modules/recovery/recovery.module';
import { RemindersModule } from './modules/reminders/reminders.module';
import { TeamsModule } from './modules/teams/teams.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    // Global rate limiting. Applied via the APP_GUARD below, so it only runs on
    // real HTTP requests — unit tests that call controllers directly are
    // unaffected. The default (100 req / 60s per client) is deliberately high
    // enough that the e2e health check (a couple of requests) never trips it.
    // THROTTLE_TTL_MS / THROTTLE_LIMIT let a test pin a tiny limit for a
    // deterministic 429 assertion. The strict per-route limit on the public
    // webhook is set with @Throttle on its controller.
    ThrottlerModule.forRoot([
      {
        ttl: Number(process.env.THROTTLE_TTL_MS ?? 60_000),
        limit: Number(process.env.THROTTLE_LIMIT ?? 100),
      },
    ]),
    // Lazy DataSource — see DatabaseModule. We do not auto-connect at boot, so
    // the app starts even when Postgres is unreachable (health reports db:'down').
    DatabaseModule,
    AuthModule,
    HealthModule,
    QueueModule,
    TeamsModule,
    RemindersModule,
    RecoveryModule,
  ],
  providers: [
    // Register ThrottlerGuard globally. It only triggers over HTTP, so direct
    // controller unit tests are not affected.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
