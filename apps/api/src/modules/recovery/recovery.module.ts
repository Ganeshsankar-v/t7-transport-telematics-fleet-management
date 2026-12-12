import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { TeamsModule } from '../teams/teams.module';
import { RecoveryController } from './recovery.controller';
import { RecoveryNotificationService } from './recovery-notification.service';
import { RecoveryService } from './recovery.service';

/**
 * Failure-recovery orchestration (ADR-003). Extends the existing platform
 * rather than duplicating it:
 *  - durable state is the `recovery_events` row (no new pg-boss queue; Teams
 *    delivery is enqueued inside TeamsNotificationService);
 *  - notifications reuse the EXISTING Teams pipeline via TeamsModule's exported
 *    TeamsNotificationService;
 *  - route auth reuses AuthModule's ServiceTokenGuard (service-to-service only).
 *
 * The global DatabaseModule supplies CORE_DATA_SOURCE for the repository/txn
 * access in RecoveryService.
 */
@Module({
  imports: [AuthModule, TeamsModule],
  controllers: [RecoveryController],
  providers: [RecoveryService, RecoveryNotificationService],
  exports: [RecoveryService],
})
export class RecoveryModule {}
