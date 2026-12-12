import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { CORE_DATA_SOURCE } from '../../database/database.module';
import {
  ApprovalRequest,
  ApprovalStatus,
} from '../approvals/entities/approval-request.entity';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { DocumentVersion } from '../documents/entities/document-version.entity';
import { QueueService } from '../queue/queue.service';
import {
  WORKFLOW_DECISION_QUEUE,
  WORKFLOW_DECISION_RETRY,
  WorkflowDecisionJob,
} from './teams-workflow.types';

/** The five decision verbs a reviewer can take. */
export type DecisionVerb =
  | 'approve'
  | 'reject'
  | 'changes'
  | 'question'
  | 'hold';

export interface DecideInput {
  /** Human-readable request key, e.g. 'AR-001'. Either this or id is required. */
  approvalRequestKey?: string;
  /** Approval request uuid. Either this or key is required. */
  approvalRequestId?: string;
  verb: DecisionVerb;
  /** The application user id making the decision. */
  appUserId: string;
  comment?: string;
  /** If provided, must match the request's document version (else superseded). */
  documentVersion?: string;
  /** If provided, must match the document version's content hash. */
  contentHash?: string;
}

export interface DecisionResult {
  approvalRequestId: string;
  status: string;
  nextStage?: string;
}

/** verb -> resulting approval status. */
const VERB_STATUS: Record<DecisionVerb, ApprovalStatus> = {
  approve: 'Approved',
  reject: 'Rejected',
  changes: 'Changes Requested',
  question: 'Clarification Required',
  hold: 'On Hold',
};

/** Verbs that require a non-empty comment (approve does not). */
const COMMENT_REQUIRED: ReadonlySet<DecisionVerb> = new Set([
  'reject',
  'changes',
  'question',
  'hold',
]);

/**
 * The approval decision state machine.
 *
 * decide() loads a Pending Review request, validates the transition (not
 * already decided, version not superseded, comment present where required),
 * then in ONE transaction updates the request and inserts a human audit row.
 *
 * Repositories come from the lazy core DataSource; decide() uses
 * dataSource.transaction so the update + audit insert commit together. Unit
 * tested with a mocked DataSource whose transaction(cb) runs cb against mocked
 * repos — no real DB.
 */
@Injectable()
export class TeamsApprovalService {
  private readonly logger = new Logger(TeamsApprovalService.name);

  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
    // Optional so existing unit wiring without a queue keeps working; the
    // module always provides it (TeamsModule imports QueueModule).
    @Optional() private readonly queue?: QueueService,
  ) {}

  async decide(input: DecideInput): Promise<DecisionResult> {
    if (!input.approvalRequestKey && !input.approvalRequestId) {
      throw new BadRequestException(
        'approvalRequestKey or approvalRequestId is required',
      );
    }

    if (COMMENT_REQUIRED.has(input.verb) && !input.comment?.trim()) {
      throw new BadRequestException(
        `A comment is required to ${input.verb} an approval`,
      );
    }

    const repo = this.dataSource.getRepository(ApprovalRequest);
    const request = await repo.findOne({
      where: input.approvalRequestId
        ? { id: input.approvalRequestId }
        : { requestKey: input.approvalRequestKey },
    });
    if (!request) {
      throw new NotFoundException('Approval request not found');
    }

    if (request.status !== 'Pending Review') {
      throw new ConflictException(`already ${request.status}`);
    }

    if (input.documentVersion || input.contentHash) {
      await this.assertNotSuperseded(request, input);
    }

    const status = VERB_STATUS[input.verb];

    await this.dataSource.transaction(async (manager: EntityManager) => {
      await manager.update(ApprovalRequest, request.id, {
        status,
        decidedById: input.appUserId,
        decidedAt: new Date(),
        decisionComment: input.comment ?? null,
      });

      const audit = manager.create(AuditLog, {
        actorUserId: input.appUserId,
        actorType: 'human',
        action: `teams.${input.verb}`,
        entityType: 'approval_request',
        entityId: request.id,
        detail: {
          verb: input.verb,
          status,
          requestKey: request.requestKey,
          hasComment: Boolean(input.comment?.trim()),
        },
      });
      await manager.save(AuditLog, audit);
    });

    this.logger.log(
      `Decision ${input.verb} -> ${status} on approval ${request.id} ` +
        `by user ${input.appUserId}`,
    );

    // Event-driven follow-up: AFTER the decision transaction committed,
    // publish a workflow.decision job for BOTH inbound paths (dashboard and
    // bot both land here). The worker notifies Teams and checkpoints
    // workflow_state — nobody polls approval statuses manually.
    await this.publishDecisionEvent(request.id, status);

    return {
      approvalRequestId: request.id,
      status,
      nextStage: input.verb === 'approve' ? 'next' : undefined,
    };
  }

  /**
   * Enqueues the workflow.decision event. singletonKey (request id + status)
   * makes pg-boss drop a duplicate enqueue of the same decision, guarding
   * against double processing. An enqueue failure is logged, never thrown —
   * the decision is already committed and must not be rolled back or 500'd.
   */
  private async publishDecisionEvent(
    approvalRequestId: string,
    status: ApprovalStatus,
  ): Promise<void> {
    if (!this.queue) {
      return;
    }
    try {
      await this.queue.enqueue<WorkflowDecisionJob>(
        WORKFLOW_DECISION_QUEUE,
        { approvalRequestId },
        {
          ...WORKFLOW_DECISION_RETRY,
          singletonKey: `${approvalRequestId}:${status}`,
        },
      );
    } catch (err) {
      this.logger.error(
        `Failed to enqueue ${WORKFLOW_DECISION_QUEUE} for ` +
          `${approvalRequestId}: ${
            err instanceof Error ? err.message : String(err)
          }`,
      );
    }
  }

  /**
   * Verifies the decision targets the current document version. If the caller
   * passed a version/hash (carried from the card), it must match the request's
   * document version — otherwise the card is stale and the decision is refused
   * as superseded.
   */
  private async assertNotSuperseded(
    request: ApprovalRequest,
    input: DecideInput,
  ): Promise<void> {
    const version = await this.dataSource
      .getRepository(DocumentVersion)
      .findOne({ where: { id: request.documentVersionId } });
    if (!version) {
      throw new ConflictException('superseded');
    }
    if (input.documentVersion && input.documentVersion !== version.version) {
      throw new ConflictException('superseded');
    }
    if (input.contentHash && input.contentHash !== version.contentHash) {
      throw new ConflictException('superseded');
    }
  }
}
