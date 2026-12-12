import { Inject, Injectable, Logger } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { CORE_DATA_SOURCE } from '../../database/database.module';
import { redact } from '../../common/redaction';
import { ApprovalRequest } from '../approvals/entities/approval-request.entity';
import { isAuthorizedToDecide } from './approval-authorization';
import {
  approvalResultCard,
  changeRequestCard,
  clarificationCard,
  generalNotificationCard,
  rejectionResultCard,
} from './cards';
import { AdaptiveCardDocument } from './cards/card-types';
import { InboundActivity } from './inbound/activity-verifier';
import {
  TeamsInteraction,
  TeamsInteractionType,
  TeamsProcessingStatus,
} from './entities/teams-interaction.entity';
import { TEAMS_GATEWAY, TeamsGateway } from './interfaces/teams-gateway';
import { DecisionVerb, TeamsApprovalService } from './teams-approval.service';
import { TeamsChannelService } from './teams-channel.service';
import { ParsedCommand } from './teams-command.service';

/** Outcome the controller turns into a card (invoke) or text (message). */
export interface InteractionResult {
  status: TeamsProcessingStatus;
  message: string;
  approvalRequestId?: string;
  approvalStatus?: string;
  card?: AdaptiveCardDocument;
}

interface DecisionInput {
  idempotencyKey: string;
  teamsUserId: string;
  verb: DecisionVerb;
  /** Either a request key (text command) or an approval id (card action). */
  approvalRequestKey?: string;
  approvalRequestId?: string;
  comment?: string;
  version?: string;
  hash?: string;
  /** Teams message id this acts on, if resolvable (card update target). */
  teamsMessageRef?: { teamsMessageId: string; conversationId?: string };
}

/** Detects a Postgres unique-violation (duplicate idempotency key). */
function isUniqueViolation(err: unknown): boolean {
  const code = (err as { code?: string } | null)?.code;
  const driverCode = (err as { driverError?: { code?: string } } | null)
    ?.driverError?.code;
  return code === '23505' || driverCode === '23505';
}

/** The 5 decision verbs a card action / text command can carry. */
const DECISION_VERBS: readonly DecisionVerb[] = [
  'approve',
  'reject',
  'changes',
  'question',
  'hold',
];

/**
 * Inbound pipeline orchestrator. Two entrypoints (card action, text command)
 * funnel into handleDecision, which runs the documented steps:
 *   1 verify (done upstream in the controller)
 *   2 resolve Teams user -> application user (Unauthorized if unmapped)
 *   3 authorize (assignee OR approver role; not the document author)
 *   4 pending + version check (inside approval.decide)
 *   5 idempotency: insert teams_interactions keyed on the activity id; a
 *     duplicate returns the prior outcome WITHOUT re-deciding
 *   6 approval.decide (transaction)
 *   7 best-effort gateway.updateMessage to refresh the card
 *   8 (confirmation left to the controller's response)
 *   9 return a result the controller renders.
 * Every outcome writes a teams_interactions row.
 */
@Injectable()
export class TeamsInteractionService {
  private readonly logger = new Logger(TeamsInteractionService.name);

  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
    @Inject(TEAMS_GATEWAY) private readonly gateway: TeamsGateway,
    private readonly channels: TeamsChannelService,
    private readonly approvals: TeamsApprovalService,
  ) {}

  private interactions(): Repository<TeamsInteraction> {
    return this.dataSource.getRepository(TeamsInteraction);
  }

  /** Entrypoint for an Adaptive Card Action.Execute (invoke activity). */
  processCardAction(activity: InboundActivity): Promise<InteractionResult> {
    const action = activity.value?.action as
      | { verb?: string; data?: Record<string, unknown> }
      | undefined;
    const data =
      action?.data ??
      (activity.value?.data as Record<string, unknown> | undefined) ??
      {};
    // Action.Execute carries the verb on the action; our cards also duplicate it
    // into data. Prefer action.verb, fall back to data.verb. Reject anything
    // that is not a known decision verb cleanly (never attempt a bad insert).
    const verbRaw = String(action?.verb ?? data['verb'] ?? '');
    if (!DECISION_VERBS.includes(verbRaw as DecisionVerb)) {
      return Promise.resolve({
        status: 'Rejected',
        message: `Unrecognized action verb: '${verbRaw || '(empty)'}'.`,
      });
    }
    const verb = verbRaw as DecisionVerb;
    const approvalRequestId = data['approvalRequestId'] as string | undefined;
    const comment =
      (data['reviewComment'] as string | undefined) ??
      (data['comment'] as string | undefined);
    const version = data['version'] as string | undefined;
    const hash = data['contentHash'] as string | undefined;

    return this.handleDecision({
      idempotencyKey: this.idempotencyKey(activity),
      teamsUserId: activity.from?.aadObjectId ?? activity.from?.id ?? 'unknown',
      verb,
      approvalRequestId,
      comment,
      version,
      hash,
      teamsMessageRef: activity.replyToId
        ? {
            teamsMessageId: activity.replyToId,
            conversationId: activity.conversation?.id,
          }
        : undefined,
    });
  }

  /** Entrypoint for a parsed text command (message activity). */
  processTextCommand(
    activity: InboundActivity,
    parsed: ParsedCommand,
  ): Promise<InteractionResult> {
    if (parsed.kind !== 'command') {
      // Only decision commands reach the decision pipeline; help/status/ignore
      // are handled by the controller.
      return Promise.resolve({
        status: 'Rejected',
        message: 'Not a decision command.',
      });
    }
    return this.handleDecision({
      idempotencyKey: this.idempotencyKey(activity),
      teamsUserId: activity.from?.aadObjectId ?? activity.from?.id ?? 'unknown',
      verb: parsed.verb,
      approvalRequestKey: parsed.requestKey,
      comment: parsed.reason,
    });
  }

  private async handleDecision(
    input: DecisionInput,
  ): Promise<InteractionResult> {
    const interactionType: TeamsInteractionType = input.verb;

    // Step 5 (early): pre-check for a replay. If this activity id was already
    // processed, replay its outcome without re-deciding.
    const prior = await this.interactions().findOne({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (prior) {
      return this.duplicateResult(prior);
    }

    // Step 2: resolve Teams user -> application user.
    let appUserId: string;
    try {
      const mapping = await this.channels.resolveAppUser(input.teamsUserId);
      appUserId = mapping.applicationUserId;
    } catch {
      return this.recordAndReturn({
        idempotencyKey: input.idempotencyKey,
        teamsUserId: input.teamsUserId,
        interactionType,
        responseText: input.comment ?? null,
        approvalRequestId: null,
        status: 'Unauthorized',
        message:
          'Your Teams account is not mapped to an application user. ' +
          'Contact the project admin.',
      });
    }

    // Load the request (needed for authorization + the refreshed card).
    const request = await this.loadRequest(input);
    if (!request) {
      return this.recordAndReturn({
        idempotencyKey: input.idempotencyKey,
        teamsUserId: input.teamsUserId,
        interactionType,
        responseText: input.comment ?? null,
        approvalRequestId: null,
        status: 'Rejected',
        message: 'Approval request not found.',
      });
    }

    // Step 3: authorize — must be the assignee or hold an approver role, and
    // must not be the document author.
    const authorized = await this.isAuthorized(appUserId, request);
    if (!authorized.ok) {
      return this.recordAndReturn({
        idempotencyKey: input.idempotencyKey,
        teamsUserId: input.teamsUserId,
        interactionType,
        responseText: input.comment ?? null,
        approvalRequestId: request.id,
        status: 'Unauthorized',
        message: authorized.reason,
      });
    }

    // Step 5: claim idempotency by inserting the interaction row FIRST. A
    // concurrent redelivery hits the unique constraint and replays.
    let interaction: TeamsInteraction;
    try {
      interaction = await this.interactions().save(
        this.interactions().create({
          teamsUserId: input.teamsUserId,
          interactionType,
          responseText: input.comment ?? null,
          approvalRequestId: request.id,
          idempotencyKey: input.idempotencyKey,
          processingStatus: 'Processed',
        }),
      );
    } catch (err) {
      if (isUniqueViolation(err)) {
        const existing = await this.interactions().findOne({
          where: { idempotencyKey: input.idempotencyKey },
        });
        if (existing) {
          return this.duplicateResult(existing);
        }
      }
      throw err;
    }

    // Step 6: run the decision state machine (transaction inside).
    let decision;
    try {
      decision = await this.approvals.decide({
        approvalRequestId: request.id,
        verb: input.verb,
        appUserId,
        comment: input.comment,
        documentVersion: input.version,
        contentHash: input.hash,
      });
    } catch (err) {
      await this.interactions().update(interaction.id, {
        processingStatus: 'Error',
      });
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `Decision failed for interaction ${interaction.id}: ${message}`,
      );
      return {
        status: 'Error',
        message,
        approvalRequestId: request.id,
      };
    }

    // Step 7: best-effort card refresh (swallow + log failures).
    const card = this.buildResultCard(input.verb, request, input.comment);
    if (input.teamsMessageRef) {
      try {
        await this.gateway.updateMessage(input.teamsMessageRef, card);
      } catch (err) {
        this.logger.warn(
          `Card refresh failed (non-fatal): ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }

    this.logger.log(
      `Processed ${input.verb} interaction=${interaction.id} ` +
        `approval=${request.id} -> ${decision.status}`,
    );

    // Step 9: return the result the controller renders.
    return {
      status: 'Processed',
      message: `Decision recorded: ${decision.status}.`,
      approvalRequestId: request.id,
      approvalStatus: decision.status,
      card,
    };
  }

  /** Loads the request by id (card action) or request key (text command). */
  private loadRequest(input: DecisionInput): Promise<ApprovalRequest | null> {
    const repo = this.dataSource.getRepository(ApprovalRequest);
    if (input.approvalRequestId) {
      return repo.findOne({ where: { id: input.approvalRequestId } });
    }
    if (input.approvalRequestKey) {
      return repo.findOne({ where: { requestKey: input.approvalRequestKey } });
    }
    return Promise.resolve(null);
  }

  /**
   * Authorized when the user is the assignee OR holds an approver role on the
   * project, AND is not the document author (no self-approval of own output).
   * The rule lives in approval-authorization.ts, shared with the dashboard
   * decision path so both entry points enforce exactly the same check.
   */
  private isAuthorized(
    appUserId: string,
    request: ApprovalRequest,
  ): Promise<{ ok: true } | { ok: false; reason: string }> {
    return isAuthorizedToDecide(this.dataSource, appUserId, request);
  }

  /** Builds the refreshed card for the decided state. */
  private buildResultCard(
    verb: DecisionVerb,
    request: ApprovalRequest,
    comment?: string,
  ): AdaptiveCardDocument {
    const documentTitle = request.requestKey;
    const version = '—';
    const who = request.decidedById ?? 'reviewer';
    switch (verb) {
      case 'approve':
        return approvalResultCard({
          title: 'Document approved',
          documentTitle,
          version,
          approver: who,
          comment,
        });
      case 'reject':
        return rejectionResultCard({
          title: 'Document rejected',
          documentTitle,
          version,
          rejectedBy: who,
          reason: comment ?? '',
        });
      case 'changes':
        return changeRequestCard({
          title: 'Changes requested',
          documentTitle,
          version,
          requestedBy: who,
          changes: comment ?? '',
        });
      case 'question':
        return clarificationCard({
          title: 'Clarification required',
          documentTitle,
          question: comment ?? '',
          askedBy: who,
        });
      case 'hold':
      default:
        return generalNotificationCard({
          title: 'Put on hold',
          text: comment ?? 'This document has been put on hold.',
          facts: [{ title: 'Request', value: documentTitle }],
        });
    }
  }

  /** Records a terminal (non-Processed) outcome and returns it. */
  private async recordAndReturn(args: {
    idempotencyKey: string;
    teamsUserId: string;
    interactionType: TeamsInteractionType;
    responseText: string | null;
    approvalRequestId: string | null;
    status: TeamsProcessingStatus;
    message: string;
  }): Promise<InteractionResult> {
    try {
      await this.interactions().save(
        this.interactions().create({
          teamsUserId: args.teamsUserId,
          interactionType: args.interactionType,
          responseText: args.responseText,
          approvalRequestId: args.approvalRequestId,
          idempotencyKey: args.idempotencyKey,
          processingStatus: args.status,
        }),
      );
    } catch (err) {
      // A unique-violation here means a concurrent record landed first; ignore.
      if (!isUniqueViolation(err)) {
        this.logger.warn(
          `Failed to record ${args.status} interaction: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }
    return {
      status: args.status,
      message: args.message,
      approvalRequestId: args.approvalRequestId ?? undefined,
    };
  }

  private duplicateResult(prior: TeamsInteraction): InteractionResult {
    this.logger.debug(
      `Duplicate activity ${redact({ key: prior.idempotencyKey }).key} — ` +
        'replaying prior outcome',
    );
    return {
      status: 'Duplicate',
      message: 'This action was already processed.',
      approvalRequestId: prior.approvalRequestId ?? undefined,
    };
  }

  /** Idempotency key = the Teams activity id (stable across redelivery). */
  private idempotencyKey(activity: InboundActivity): string {
    return activity.id ?? `no-id-${Date.now()}`;
  }
}
