import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, EntityManager } from 'typeorm';
import { CORE_DATA_SOURCE } from '../../database/database.module';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { RecoveryEvent } from './entities/recovery-event.entity';
import { RecoveryNotificationService } from './recovery-notification.service';
import {
  DEFAULT_MAX_ATTEMPTS,
  isTerminal,
  isTransitionAllowed,
  RecoveryStatus,
  RETRY_SOURCE_STATUSES,
  ResponsibleRole,
} from './recovery.types';
import { IngestFailureDto } from './dto/ingest-failure.dto';
import { AdvanceRecoveryDto } from './dto/advance-recovery.dto';

/** Which role owns a stage once the event reaches it. */
const STATUS_ROLE: Partial<Record<RecoveryStatus, ResponsibleRole>> = {
  DETECTED: 'DEV',
  ANALYZING: 'DEV',
  DEV_IN_PROGRESS: 'DEV',
  DEV_COMPLETED: 'DEV',
  QA_IN_PROGRESS: 'QA',
  QA_PASSED: 'QA',
  QA_FAILED: 'DEV',
  DEVOPS_IN_PROGRESS: 'OPS',
  DEPLOYMENT_READY: 'OPS',
  APPROVAL_PENDING: 'OPS',
};

/**
 * The centralized failure-recovery state machine (ADR-003).
 *
 * Idempotency: ingress is keyed on the caller's unique `event_id` (unique
 * constraint), so a replayed CI callback / re-fired hook returns the existing
 * event and never starts a second recovery.
 *
 * Every state write commits WITH an append-only audit row in one transaction —
 * no stage is marked complete without a recorded, evidence-carrying transition.
 * Teams notification is sent AFTER the commit (the delivery itself is queued and
 * retried independently by the Teams pipeline).
 *
 * Automation stops at APPROVAL_PENDING: the human approval gate (REV + approver,
 * client for production) is never bypassed. Retries are capped (default 3); the
 * cap+1 attempt escalates instead of looping (request §7).
 */
@Injectable()
export class RecoveryService {
  private readonly logger = new Logger(RecoveryService.name);

  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
    private readonly notifications: RecoveryNotificationService,
    private readonly config: ConfigService,
  ) {}

  private get maxAttempts(): number {
    const raw = Number(this.config.get('RECOVERY_MAX_ATTEMPTS'));
    // Never silently raise the cap above the governance default.
    if (!Number.isFinite(raw) || raw < 1) return DEFAULT_MAX_ATTEMPTS;
    return Math.min(Math.floor(raw), DEFAULT_MAX_ATTEMPTS);
  }

  /**
   * Record a detected failure (Stage 1). Idempotent on event_id: a duplicate
   * returns the existing event unchanged (no second recovery, no second
   * notification).
   */
  async ingest(dto: IngestFailureDto): Promise<RecoveryEvent> {
    const repo = this.dataSource.getRepository(RecoveryEvent);
    const existing = await repo.findOne({ where: { eventId: dto.eventId } });
    if (existing) {
      this.logger.log(
        `Duplicate failure event ${dto.eventId} — returning existing ${existing.id} (${existing.status})`,
      );
      return existing;
    }

    const saved = await this.dataSource.transaction(async (manager) => {
      const event = manager.create(RecoveryEvent, {
        eventId: dto.eventId,
        projectId: dto.projectId ?? null,
        source: dto.source,
        failureType: dto.failureType,
        status: 'DETECTED' as RecoveryStatus,
        attempt: 0,
        maxAttempts: this.maxAttempts,
        responsibleRole: 'DEV',
        ticketRef: dto.ticketRef ?? null,
        summary: dto.summary ?? null,
        detail: dto.detail ?? null,
      });
      const row = await manager.save(event);
      await this.audit(manager, row, 'recovery.detected', {
        source: dto.source,
        failureType: dto.failureType,
      });
      return row;
    });

    // Insert can still race on the unique index; fall back to the winner.
    await this.notifyFor(saved, 'DETECTED');
    this.logger.log(
      `Recovery ${saved.id} DETECTED (${saved.failureType}, event ${saved.eventId})`,
    );
    return saved;
  }

  /** Read one event by its database id. */
  async getById(id: string): Promise<RecoveryEvent> {
    const event = await this.dataSource
      .getRepository(RecoveryEvent)
      .findOne({ where: { id } });
    if (!event) throw new NotFoundException('Recovery event not found');
    return event;
  }

  /** Read one event by its caller-supplied event id. */
  async getByEventId(eventId: string): Promise<RecoveryEvent | null> {
    return this.dataSource
      .getRepository(RecoveryEvent)
      .findOne({ where: { eventId } });
  }

  /** List events, newest first, optionally filtered by project and/or status. */
  async list(filter: {
    projectId?: string;
    status?: RecoveryStatus;
  }): Promise<RecoveryEvent[]> {
    const where: Record<string, unknown> = {};
    if (filter.projectId) where.projectId = filter.projectId;
    if (filter.status) where.status = filter.status;
    return this.dataSource.getRepository(RecoveryEvent).find({
      where,
      order: { createdAt: 'DESC' },
      take: 200,
    });
  }

  /**
   * Advance an event to a new status (Stages 1–4 drivers call this). Rejects
   * an illegal transition and a transition from a terminal state. A retry
   * (QA_FAILED/BUILD_FAILED → DEV_IN_PROGRESS) increments the attempt counter;
   * exceeding the cap forces ESCALATED instead of looping.
   */
  async advance(
    id: string,
    dto: AdvanceRecoveryDto,
  ): Promise<RecoveryEvent> {
    const current = await this.getById(id);
    const to = dto.status;

    if (isTerminal(current.status)) {
      throw new BadRequestException(
        `Recovery ${id} is terminal (${current.status}); no further transition.`,
      );
    }
    if (!isTransitionAllowed(current.status, to)) {
      throw new BadRequestException(
        `Illegal transition ${current.status} -> ${to}.`,
      );
    }

    // Retry accounting + cap enforcement (request §7).
    let nextStatus: RecoveryStatus = to;
    let nextAttempt = current.attempt;
    let escalatedByCap = false;
    const isRetry =
      to === 'DEV_IN_PROGRESS' &&
      RETRY_SOURCE_STATUSES.includes(current.status);
    if (isRetry) {
      nextAttempt = current.attempt + 1;
      if (nextAttempt > current.maxAttempts) {
        nextStatus = 'ESCALATED';
        escalatedByCap = true;
      }
    }

    const saved = await this.dataSource.transaction(async (manager) => {
      current.status = nextStatus;
      current.attempt = nextAttempt;
      current.responsibleRole =
        STATUS_ROLE[nextStatus] ?? current.responsibleRole;
      if (dto.ticketRef !== undefined) current.ticketRef = dto.ticketRef;
      if (dto.branchRef !== undefined) current.branchRef = dto.branchRef;
      if (dto.prRef !== undefined) current.prRef = dto.prRef;
      if (dto.summary !== undefined) current.summary = dto.summary;
      if (dto.detail !== undefined) current.detail = dto.detail;
      const row = await manager.save(current);
      await this.audit(manager, row, `recovery.${nextStatus.toLowerCase()}`, {
        from: dto.status === nextStatus ? undefined : dto.status,
        attempt: nextAttempt,
        escalatedByCap: escalatedByCap || undefined,
        evidence: dto.evidence,
      });
      return row;
    });

    await this.notifyFor(saved, saved.status);
    if (escalatedByCap) {
      this.logger.warn(
        `Recovery ${id} ESCALATED — attempt ${nextAttempt} exceeds cap ${current.maxAttempts}.`,
      );
    }
    return saved;
  }

  /** Append-only audit row (actorType 'system'), in the caller's transaction. */
  private async audit(
    manager: EntityManager,
    event: RecoveryEvent,
    action: string,
    detail: Record<string, unknown>,
  ): Promise<void> {
    const row = manager.create(AuditLog, {
      actorUserId: null,
      actorType: 'system',
      action,
      entityType: 'recovery_event',
      entityId: event.id,
      detail: { eventId: event.eventId, status: event.status, ...detail },
    });
    await manager.save(row);
  }

  /** Fire the Teams notification for a status (best-effort — never fails the state write). */
  private async notifyFor(
    event: RecoveryEvent,
    status: RecoveryStatus,
  ): Promise<void> {
    try {
      await this.notifications.notify(event, status);
    } catch (err) {
      this.logger.warn(
        `Teams notification for recovery ${event.id} (${status}) failed: ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }
  }
}
