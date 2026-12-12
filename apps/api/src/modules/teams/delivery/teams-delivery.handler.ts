import { Inject, Injectable, Logger } from '@nestjs/common';
import { redact } from '../../../common/redaction';
import {
  TEAMS_GATEWAY,
  TeamsGateway,
} from '../interfaces/teams-gateway';
import { TeamsMessageService } from '../teams-message.service';
import { TeamsNotificationLogService } from '../teams-notification-log.service';
import {
  TEAMS_DELIVERY_RETRY,
  TeamsDeliveryJob,
} from './teams-delivery.types';

/**
 * pg-boss job handler for Teams delivery. The core logic lives in handle() — a
 * plain method taking the job and its current retry count — so it is unit
 * testable WITHOUT pg-boss. A thin worker (Phase 3 / worker bootstrap) wires
 * handle() to boss.work() and passes job.retryCount through.
 *
 * On success: gateway.sendMessage -> message Sent (+ teamsMessageId, sentAt),
 * log 'Delivered'. On error: log 'Failed' with the incremented retry count and
 * RETHROW so pg-boss retries (exponential backoff, retryLimit). When the limit
 * is reached, a dead-letter 'DeadLettered' row is written and the error is
 * still rethrown so pg-boss moves the job to its dead-letter state.
 */
@Injectable()
export class TeamsDeliveryHandler {
  private readonly logger = new Logger(TeamsDeliveryHandler.name);

  constructor(
    @Inject(TEAMS_GATEWAY) private readonly gateway: TeamsGateway,
    private readonly messages: TeamsMessageService,
    private readonly logs: TeamsNotificationLogService,
  ) {}

  /**
   * @param job      the delivery payload
   * @param retryCount pg-boss retry count for this attempt (0 on first try)
   */
  async handle(job: TeamsDeliveryJob, retryCount = 0): Promise<void> {
    const recipient =
      job.target.channelId ?? job.target.teamsUserId ?? 'unknown';
    try {
      const result = await this.gateway.sendMessage(job.target, job.card);
      await this.messages.markSent(
        job.messageId,
        result.teamsMessageId,
        result.conversationId,
      );
      await this.logs.record({
        projectId: job.projectId,
        notificationType: job.notificationType,
        recipient,
        deliveryStatus: 'Delivered',
        correlationId: job.correlationId,
        retryCount,
      });
      this.logger.log(
        `Delivered message=${job.messageId} teamsMessageId=${result.teamsMessageId}`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const exhausted = retryCount >= TEAMS_DELIVERY_RETRY.retryLimit;
      const status = exhausted ? 'DeadLettered' : 'Failed';

      if (exhausted) {
        // Terminal: stop re-queuing attempts from succeeding silently.
        await this.messages.markFailed(job.messageId);
      }

      await this.logs.record({
        projectId: job.projectId,
        notificationType: job.notificationType,
        recipient,
        deliveryStatus: status,
        correlationId: job.correlationId,
        retryCount: retryCount + 1,
        errorMessage: message,
      });

      this.logger.warn(
        `${status} message=${job.messageId} attempt=${retryCount + 1} ` +
          `target=${JSON.stringify(redact(job.target))}: ${message}`,
      );

      // Rethrow so pg-boss retries (or dead-letters once the limit is hit).
      throw err;
    }
  }
}
