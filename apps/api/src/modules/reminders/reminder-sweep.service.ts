import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { CORE_DATA_SOURCE } from '../../database/database.module';
import { ApprovalRequest } from '../approvals/entities/approval-request.entity';
import { TeamsChannel } from '../teams/entities/teams-channel.entity';
import { TeamsChannelService } from '../teams/teams-channel.service';
import { TeamsNotificationService } from '../teams/teams-notification.service';
import {
  ApprovalReminder,
  ReminderStage,
} from './entities/approval-reminder.entity';
import { ReminderPolicy } from './reminder-policy';

/** Postgres unique-violation SQLSTATE — a concurrent sweep already inserted. */
const UNIQUE_VIOLATION = '23505';

/** One stage sent during a sweep (returned for logging / tests). */
export interface SweptReminder {
  approvalRequestId: string;
  stage: ReminderStage;
}

/**
 * Periodic sweep: for each still-pending approval request, works out the
 * highest reminder stage now due from its age, sends that stage's card at most
 * once (deduped through approval_reminders), and returns what it sent.
 *
 * Plain and unit-testable: sweep(now) takes the clock, every dependency is
 * injected, and no pg-boss / network is touched directly (sending goes through
 * TeamsNotificationService, which enqueues). Only 'Pending Review' requests are
 * selected, so a decided request naturally stops receiving reminders.
 */
@Injectable()
export class ReminderSweepService {
  private readonly logger = new Logger(ReminderSweepService.name);

  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
    private readonly policy: ReminderPolicy,
    private readonly channels: TeamsChannelService,
    private readonly notifications: TeamsNotificationService,
  ) {}

  private approvals(): Repository<ApprovalRequest> {
    return this.dataSource.getRepository(ApprovalRequest);
  }

  private reminders(): Repository<ApprovalReminder> {
    return this.dataSource.getRepository(ApprovalReminder);
  }

  /** Minutes elapsed between created_at and now (floored, never negative). */
  private ageMinutes(createdAt: Date, now: Date): number {
    const ms = now.getTime() - new Date(createdAt).getTime();
    return Math.max(0, Math.floor(ms / 60000));
  }

  /**
   * Highest stage due for a given age, or null when nothing is due yet.
   * Escalation/overdue (whichever threshold is lower) wins over reminders.
   */
  private dueStage(age: number): ReminderStage | null {
    if (
      age >= this.policy.escalationMinutes ||
      age >= this.policy.overdueMinutes
    ) {
      return 'escalation';
    }
    if (age >= this.policy.secondMinutes) return 'reminder_2';
    if (age >= this.policy.firstMinutes) return 'reminder_1';
    return null;
  }

  async sweep(now: Date): Promise<{ sent: SweptReminder[] }> {
    const pending = await this.approvals().find({
      where: { status: 'Pending Review' },
    });

    const sent: SweptReminder[] = [];

    for (const request of pending) {
      const age = this.ageMinutes(request.createdAt, now);
      const stage = this.dueStage(age);
      if (!stage) continue;

      // Dedupe: skip if this (request, stage) has already been recorded.
      const already = await this.reminders().findOne({
        where: { approvalRequestId: request.id, stage },
      });
      if (already) continue;

      // Resolve the destination before claiming the stage, so a send we cannot
      // route does not burn the dedupe slot. On no route: log and skip.
      const channel = await this.resolveTarget(request, stage);
      if (!channel) continue;

      // Claim the stage. A concurrent sweep may have inserted it first — treat
      // the unique-violation as a no-op and move on without re-sending.
      const claimed = await this.claim(request.id, stage, channel.channelId);
      if (!claimed) continue;

      // When escalating past the overdue threshold, also mark 'overdue' (best
      // effort — a failure here does not block the escalation that was sent).
      if (
        stage === 'escalation' &&
        age >= this.policy.overdueMinutes
      ) {
        await this.claim(request.id, 'overdue', channel.channelId);
      }

      await this.send(request, stage, channel);
      sent.push({ approvalRequestId: request.id, stage });
    }

    if (sent.length > 0) {
      this.logger.log(`Reminder sweep sent ${sent.length} card(s)`);
    }
    return { sent };
  }

  /**
   * Routing: reminders go to the project's 'reminder' channel, falling back to
   * 'documentReview'; escalations go to 'escalation', falling back to
   * 'management' then 'general'. Returns null (log + skip, never throw) when no
   * channel is mapped.
   */
  private async resolveTarget(
    request: ApprovalRequest,
    stage: ReminderStage,
  ): Promise<TeamsChannel | null> {
    const candidates =
      stage === 'escalation'
        ? ['escalation', 'management', 'general']
        : ['reminder', 'documentReview'];

    for (const type of candidates) {
      try {
        return await this.channels.resolveChannel(request.projectId, type);
      } catch (err) {
        if (err instanceof NotFoundException) continue;
        throw err;
      }
    }

    this.logger.warn(
      `No Teams channel for ${stage} on project ${request.projectId} ` +
        `(tried ${candidates.join(', ')}); skipping request ${request.requestKey}`,
    );
    return null;
  }

  /**
   * Inserts the dedupe row. Returns true when this call claimed the stage,
   * false when a concurrent sweep had already inserted it (23505).
   */
  private async claim(
    approvalRequestId: string,
    stage: ReminderStage,
    recipient: string,
  ): Promise<boolean> {
    try {
      await this.reminders().insert({ approvalRequestId, stage, recipient });
      return true;
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === UNIQUE_VIOLATION) return false;
      throw err;
    }
  }

  /** Builds the reminder / escalation payload and enqueues it for delivery. */
  private async send(
    request: ApprovalRequest,
    stage: ReminderStage,
    channel: TeamsChannel,
  ): Promise<void> {
    if (stage === 'escalation') {
      await this.notifications.sendNotification({
        projectId: request.projectId,
        notificationType: 'escalation',
        channelId: channel.channelId,
        payload: {
          title: 'Approval overdue — escalation',
          subject: `${request.requestKey} is awaiting a decision`,
          severity: 'High',
          escalatedTo: channel.channelName,
          detail: `Request ${request.requestKey} has had no decision past the escalation threshold.`,
        },
      });
      return;
    }

    await this.notifications.sendNotification({
      projectId: request.projectId,
      notificationType: 'reminder',
      channelId: channel.channelId,
      payload: {
        title: 'Approval reminder',
        subject: `${request.requestKey} is still awaiting your review`,
      },
    });
  }
}
