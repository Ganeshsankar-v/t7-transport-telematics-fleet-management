import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { CORE_DATA_SOURCE } from '../../database/database.module';
import { ApprovalRequest } from '../approvals/entities/approval-request.entity';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { DocumentVersion } from '../documents/entities/document-version.entity';
import { Document as DocumentEntity } from '../documents/entities/document.entity';
import { ProjectRole } from '../projects/entities/project-role.entity';
import { User } from '../users/entities/user.entity';
import { WorkflowState } from './entities/workflow-state.entity';
import { TeamsChannelService } from './teams-channel.service';
import { TeamsNotificationService } from './teams-notification.service';
import { ProjectDeliveryModeProvider } from './workflow/project-delivery-mode.provider';
import { StageRoleProvider } from './workflow/stage-role.provider';

/** Which stage an approval unlocks. Anything unmapped unlocks nothing ('—'). */
const NEXT_STAGE: Record<string, string> = {
  SCOPE: 'BRD',
  BRD: 'FRD',
  FRD: 'SRS',
  SRS: 'HLD/LLD',
};

export interface WorkflowDecisionOutcome {
  /** false when the event was skipped (idempotent replay or missing data). */
  processed: boolean;
}

/**
 * Event-driven side of an approval decision. onDecision() runs on the
 * `workflow.decision` pg-boss queue (enqueued by TeamsApprovalService.decide
 * AFTER its transaction commits, for both the dashboard and bot paths) so no
 * one has to poll approval statuses manually.
 *
 * Per event it: loads the approval + its document, computes the outcome,
 * announces it on Teams (generalNotification card), then checkpoints
 * workflow_state (one row per project) and writes a 'system' audit row.
 *
 * Ordering and idempotency: the notification is sent BEFORE the checkpoint is
 * written, so a failed notify throws, pg-boss retries the job, and the retry
 * still passes the idempotency check. Once workflow_state records this
 * approval_request_id + status the event is complete and any replay (duplicate
 * enqueue, re-run) is skipped — no duplicate Teams event. A notify failure
 * never rolls back the decision itself: the decision committed before the job
 * was ever enqueued.
 */
@Injectable()
export class TeamsWorkflowService {
  private readonly logger = new Logger(TeamsWorkflowService.name);

  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
    private readonly notifications: TeamsNotificationService,
    private readonly channels: TeamsChannelService,
    private readonly deliveryMode: ProjectDeliveryModeProvider,
    private readonly stageRoles: StageRoleProvider,
  ) {}

  /** The per-project checkpoint row, or 404 — the restart resume point. */
  async getState(projectId: string): Promise<WorkflowState> {
    const state = await this.dataSource
      .getRepository(WorkflowState)
      .findOne({ where: { projectId } });
    if (!state) {
      throw new NotFoundException(
        `No workflow state recorded for project ${projectId}`,
      );
    }
    return state;
  }

  async onDecision(approvalRequestId: string): Promise<WorkflowDecisionOutcome> {
    const approval = await this.dataSource
      .getRepository(ApprovalRequest)
      .findOne({ where: { id: approvalRequestId } });
    if (!approval) {
      this.logger.warn(
        `workflow.decision for unknown approval ${approvalRequestId} — skipped`,
      );
      return { processed: false };
    }
    if (approval.status === 'Pending Review') {
      this.logger.warn(
        `workflow.decision for undecided approval ${approvalRequestId} — skipped`,
      );
      return { processed: false };
    }

    // Idempotency: once the checkpoint records this decision, the event has
    // already been sent — a replayed job must not produce a duplicate.
    const states = this.dataSource.getRepository(WorkflowState);
    const existing = await states.findOne({
      where: { projectId: approval.projectId },
    });
    if (
      existing &&
      existing.approvalRequestId === approval.id &&
      existing.stageStatus === approval.status
    ) {
      this.logger.log(
        `workflow.decision for ${approvalRequestId} already recorded — skipped`,
      );
      return { processed: false };
    }

    const doc = await this.loadDocument(approval.documentVersionId);
    const stage = (doc?.docType ?? 'UNKNOWN').toUpperCase();
    const docLabel = doc?.docKey ?? approval.requestKey;
    const reviewer = await this.reviewerLabel(approval.decidedById);
    const outcome = this.outcomeText(approval.status, stage);
    const text = `DECISION: ${docLabel} ${approval.status} by ${reviewer} — ${outcome}`;

    // Teams event first — a failure here throws, pg-boss retries the job, and
    // the checkpoint below has not been written yet so the retry is not
    // skipped by the idempotency check.
    await this.notifications.sendNotification({
      projectId: approval.projectId,
      notificationType: 'generalNotification',
      payload: { title: `DECISION: ${docLabel} ${approval.status}`, text },
    });

    // ADR-002: additional Team-Mode handover notification (additive; no new
    // gate; sent in the same pre-checkpoint pass so the idempotency check above
    // dedups it on any replay).
    await this.maybeSendHandover(approval, stage, docLabel);

    // Checkpoint + system audit row commit together.
    await this.dataSource.transaction(async (manager: EntityManager) => {
      const state =
        existing ??
        manager.create(WorkflowState, { projectId: approval.projectId });
      state.currentStage = stage;
      state.stageStatus = approval.status;
      state.approvalRequestId = approval.id;
      await manager.save(WorkflowState, state);

      const audit = manager.create(AuditLog, {
        actorUserId: null,
        actorType: 'system',
        action: 'workflow.stage-decided',
        entityType: 'approval_request',
        entityId: approval.id,
        detail: {
          projectId: approval.projectId,
          stage,
          stageStatus: approval.status,
          document: docLabel,
          outcome,
        },
      });
      await manager.save(AuditLog, audit);
    });

    this.logger.log(text);
    return { processed: true };
  }

  /** Approved unlocks the next stage; Rejected halts; anything else corrects. */
  private outcomeText(status: string, stage: string): string {
    if (status === 'Approved') {
      return `next stage ${NEXT_STAGE[stage] ?? '—'} unlocked`;
    }
    if (status === 'Rejected') {
      return 'halted';
    }
    return 'correction required';
  }

  /**
   * ADR-002 — additive Team-Mode handover notification. After the existing
   * DECISION event, when an APPROVAL advances the stage to one owned by a
   * DIFFERENT role AND the project runs in Team Mode, send one extra handover
   * notification naming the incoming role's configured member. Solo Mode, a
   * non-approval decision, and same-role transitions produce NO extra
   * notification (existing workflow only).
   *
   * Sent in the same pre-checkpoint pass as the DECISION event, so the
   * workflow_state idempotency check in onDecision skips the whole event (both
   * notifications) on any replay — no duplicate handover. Any failure here is
   * swallowed: a handover problem must never fail the job, because a retry would
   * re-send the DECISION notification. The approval and workflow engine are
   * untouched.
   */
  private async maybeSendHandover(
    approval: ApprovalRequest,
    stage: string,
    docLabel: string,
  ): Promise<void> {
    try {
      // A role change only happens when an approval unlocks the next stage.
      if (approval.status !== 'Approved') {
        return;
      }
      const nextStage = NEXT_STAGE[stage];
      if (!nextStage) {
        return;
      }

      const currentRole = this.stageRoles.roleForStage(stage);
      const nextRole = this.stageRoles.roleForStage(nextStage);
      // Unmapped stage — cannot tell whose work this is: fail safe, send nothing.
      if (!currentRole || !nextRole) {
        return;
      }
      // Same role — existing workflow only, no extra notification.
      if (currentRole === nextRole) {
        return;
      }

      // Team Mode only. The provider fail-safes to 'solo' when unresolved.
      const mode = await this.deliveryMode.resolveMode(approval.projectId);
      if (mode !== 'team') {
        return;
      }

      const member = await this.resolveIncomingMember(
        approval.projectId,
        nextRole,
      );
      if (!member) {
        this.logger.warn(
          `Team-Mode handover ${stage}->${nextStage} ` +
            `(${currentRole}->${nextRole}) for project ${approval.projectId}: ` +
            `no Teams-mapped member for role ${nextRole} — handover skipped`,
        );
        return;
      }

      const text =
        `HANDOVER: ${docLabel} approved — ${stage} (${currentRole}) handed ` +
        `over to ${nextStage} (${nextRole}). Next reviewer: ${member}.`;
      await this.notifications.sendNotification({
        projectId: approval.projectId,
        notificationType: 'generalNotification',
        payload: { title: `HANDOVER: ${nextStage} → ${nextRole}`, text },
      });
      this.logger.log(text);
    } catch (err) {
      // Never let a handover problem fail the job (which would re-send the
      // DECISION notification on retry). Log and carry on.
      this.logger.warn(
        `Team-Mode handover for approval ${approval.id} failed — DECISION ` +
          `flow unaffected. ${(err as Error).message}`,
      );
    }
  }

  /**
   * The incoming role's configured member as a display label, or null when no
   * holder of that role on the project has an active Teams mapping. Reuses
   * ProjectRole (who holds the role) and TeamsUserMapping via resolveReviewer
   * (is that holder reachable on Teams) — no new identity storage. Approver
   * holders are preferred.
   */
  private async resolveIncomingMember(
    projectId: string,
    roleCode: string,
  ): Promise<string | null> {
    const holders = await this.dataSource.getRepository(ProjectRole).find({
      where: { projectId, role: roleCode },
      order: { isApprover: 'DESC' },
    });
    for (const holder of holders) {
      try {
        await this.channels.resolveReviewer(holder.userId);
      } catch {
        continue; // no active Teams mapping for this holder; try the next.
      }
      return this.reviewerLabel(holder.userId);
    }
    return null;
  }

  private async loadDocument(
    documentVersionId: string,
  ): Promise<DocumentEntity | null> {
    const version = await this.dataSource
      .getRepository(DocumentVersion)
      .findOne({ where: { id: documentVersionId } });
    if (!version) {
      return null;
    }
    return this.dataSource
      .getRepository(DocumentEntity)
      .findOne({ where: { id: version.documentId } });
  }

  private async reviewerLabel(decidedById: string | null): Promise<string> {
    if (!decidedById) {
      return 'reviewer';
    }
    const user = await this.dataSource
      .getRepository(User)
      .findOne({ where: { id: decidedById } });
    return user?.displayName ?? user?.email ?? 'reviewer';
  }
}
