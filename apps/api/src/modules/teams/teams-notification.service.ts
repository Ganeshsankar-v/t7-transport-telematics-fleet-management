import { randomUUID } from 'crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QueueService } from '../queue/queue.service';
import {
  buildCard,
  CardType,
  documentReviewCard,
  documentReviewLinkCard,
} from './cards';
import {
  TEAMS_DELIVERY_QUEUE,
  TEAMS_DELIVERY_RETRY,
  TeamsDeliveryJob,
} from './delivery/teams-delivery.types';
import { SendDocumentReviewDto } from './dto/send-document-review.dto';
import { SendNotificationDto } from './dto/send-notification.dto';
import { TeamsSendTarget } from './interfaces/teams-gateway';
import { TeamsApprovalReadService } from './teams-approval-read.service';
import { TEAMS_CARD_MODE, TeamsCardMode } from './teams-gateway.provider';
import { TeamsChannelService } from './teams-channel.service';
import { TeamsMessageService } from './teams-message.service';
import { TeamsNotificationLogService } from './teams-notification-log.service';

export interface SendResult {
  messageId: string;
  status: 'Queued';
}

/**
 * Public entrypoints for outbound Teams messaging.
 *
 * Each entrypoint: resolves routing, builds the card, persists a Queued
 * teams_messages row, writes a 'Queued' audit log row, and ENQUEUES a delivery
 * job (carrying a correlationId). It does NOT call Teams — that happens in the
 * delivery handler on the queue, so the HTTP call returns fast and delivery is
 * retried independently.
 */
@Injectable()
export class TeamsNotificationService {
  private readonly logger = new Logger(TeamsNotificationService.name);

  constructor(
    private readonly channels: TeamsChannelService,
    private readonly messages: TeamsMessageService,
    private readonly logs: TeamsNotificationLogService,
    private readonly queue: QueueService,
    /** 'link' on the webhook (no-bot) path, 'interactive' otherwise. */
    @Inject(TEAMS_CARD_MODE) private readonly cardMode: TeamsCardMode,
    private readonly config: ConfigService,
    private readonly approvalReads: TeamsApprovalReadService,
  ) {}

  /** Generic notification: route by (project, notificationType), build, queue. */
  async sendNotification(dto: SendNotificationDto): Promise<SendResult> {
    const target = await this.resolveTarget(
      dto.projectId,
      dto.notificationType,
      dto.channelId,
    );
    const card = buildCard(dto.notificationType as CardType, dto.payload);

    const message = await this.messages.create({
      projectId: dto.projectId,
      messageType: dto.notificationType,
      channelId: target.channelId ?? null,
    });

    return this.enqueueDelivery({
      messageId: message.id,
      notificationType: dto.notificationType,
      target,
      card,
      projectId: dto.projectId,
      recipient: target.channelId ?? target.teamsUserId ?? 'unknown',
    });
  }

  /**
   * Document-review request: builds the review card and queues it. On the
   * webhook path (cardMode 'link') the card is notify-only — no Action.Execute,
   * just a deep link into the dashboard Approval Center where the decision is
   * made. Bot/stub modes keep the interactive card.
   */
  async sendDocumentReviewRequest(
    dto: SendDocumentReviewDto,
  ): Promise<SendResult> {
    const notificationType = 'documentReview';
    const target = await this.resolveTarget(dto.projectId, notificationType);

    const cardInput = {
      title: dto.title ?? 'Document ready for review',
      projectId: dto.projectId,
      projectName: dto.projectName,
      documentId: dto.documentId,
      documentTitle: dto.documentTitle,
      version: dto.version,
      contentHash: dto.contentHash,
      skill: dto.skill,
      stage: dto.stage,
      assignee: dto.assignee,
      status: dto.status,
      documentUrl: dto.documentUrl,
      approvalRequestId: dto.approvalRequestId,
    };
    const card =
      this.cardMode === 'link'
        ? documentReviewLinkCard({
            ...cardInput,
            dashboardUrl:
              this.config.get<string>('DASHBOARD_URL') ??
              'http://localhost:5173',
            // Optional: lead with a "decide in workspace" button.
            workspaceUrl: this.config.get<string>('WORKSPACE_URL') || undefined,
            // Deep-link by the human request key (AR-###) — the Approval
            // Center lists/filters by key, not internal id.
            dashboardKey:
              (await this.approvalReads.findRequestKeyById(
                dto.approvalRequestId,
              )) ?? undefined,
            stats: await this.approvalReads.countsForProject(dto.projectId),
            nextStage: dto.nextStage,
            documentKey:
              (await this.approvalReads.findDocKeyById(dto.documentId)) ??
              undefined,
          })
        : documentReviewCard(cardInput);

    const message = await this.messages.create({
      projectId: dto.projectId,
      messageType: notificationType,
      channelId: target.channelId ?? null,
      relatedDocumentId: dto.documentId,
      relatedApprovalId: dto.approvalRequestId,
    });

    return this.enqueueDelivery({
      messageId: message.id,
      notificationType,
      target,
      card,
      projectId: dto.projectId,
      recipient: target.channelId ?? 'unknown',
    });
  }

  /** Re-enqueues a message for another delivery attempt (used by retry). */
  async requeue(messageId: string): Promise<SendResult> {
    const message = await this.messages.requeue(messageId);
    const target: TeamsSendTarget = {
      channelId: message.channelId ?? undefined,
    };
    // The card is not persisted; a retry re-sends a minimal re-notification
    // pointing operators to the original. Phase 3 persists full payloads.
    const correlationId = randomUUID();
    const job: TeamsDeliveryJob = {
      messageId: message.id,
      notificationType: message.messageType,
      target,
      card: {
        type: 'AdaptiveCard',
        $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
        version: '1.5',
        body: [
          {
            type: 'TextBlock',
            text: `Re-delivery of message ${message.id}`,
            wrap: true,
          },
        ],
      },
      correlationId,
      projectId: message.projectId,
    };
    await this.queue.enqueue(TEAMS_DELIVERY_QUEUE, job, TEAMS_DELIVERY_RETRY);
    await this.logs.record({
      projectId: message.projectId,
      notificationType: message.messageType,
      recipient: message.channelId ?? 'unknown',
      deliveryStatus: 'Queued',
      correlationId,
    });
    return { messageId: message.id, status: 'Queued' };
  }

  private async resolveTarget(
    projectId: string,
    notificationType: string,
    channelIdOverride?: string,
  ): Promise<TeamsSendTarget> {
    if (channelIdOverride) {
      return { channelId: channelIdOverride };
    }
    const channel = await this.channels.resolveChannel(
      projectId,
      notificationType,
    );
    return {
      channelId: channel.channelId,
      teamId: channel.teamId,
    };
  }

  private async enqueueDelivery(args: {
    messageId: string;
    notificationType: string;
    target: TeamsSendTarget;
    card: Record<string, unknown>;
    projectId: string;
    recipient: string;
  }): Promise<SendResult> {
    const correlationId = randomUUID();
    const job: TeamsDeliveryJob = {
      messageId: args.messageId,
      notificationType: args.notificationType,
      target: args.target,
      card: args.card,
      correlationId,
      projectId: args.projectId,
    };

    await this.queue.enqueue(TEAMS_DELIVERY_QUEUE, job, TEAMS_DELIVERY_RETRY);

    await this.logs.record({
      projectId: args.projectId,
      notificationType: args.notificationType,
      recipient: args.recipient,
      deliveryStatus: 'Queued',
      correlationId,
    });

    this.logger.log(
      `Queued ${args.notificationType} message=${args.messageId} ` +
        `correlationId=${correlationId}`,
    );
    return { messageId: args.messageId, status: 'Queued' };
  }
}
