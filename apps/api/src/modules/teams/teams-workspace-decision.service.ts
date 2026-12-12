import { randomUUID } from 'crypto';
import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CORE_DATA_SOURCE } from '../../database/database.module';
import { ApprovalRequest } from '../approvals/entities/approval-request.entity';
import { User } from '../users/entities/user.entity';
import { isAuthorizedToDecide } from './approval-authorization';
import { TeamsInteraction } from './entities/teams-interaction.entity';
import { DecideApprovalDto } from './dto/decide-approval.dto';
import { DecisionResult, TeamsApprovalService } from './teams-approval.service';

/** What the workspace review page shows for one approval request. */
export interface WorkspaceReviewView {
  requestKey: string;
  status: string;
  createdAt: Date;
  project: { name: string; code: string } | null;
  document: { key: string; title: string; type: string } | null;
  version: {
    version: string;
    filename: string;
    summary: string | null;
    author: string | null;
  } | null;
  assignedTo: string | null;
  decidedBy: string | null;
  decidedAt: Date | null;
  decisionComment: string | null;
  /** Whether the given reviewer may decide (only when a reviewer was given). */
  reviewer?: { email: string; canDecide: boolean; reason: string | null };
}

/**
 * Workspace inbound path: the reviewer opens the Teams card's "decide in
 * workspace" button, which lands on the TZ Workspace (OpenProject)
 * /tz_approvals/:key page. The workspace calls these routes server-to-server
 * with the service token and the signed-in workspace user's email.
 *
 * Same pipeline as TeamsDashboardDecisionService, only the caller identity
 * differs (workspace user email instead of a dashboard JWT):
 *   1 resolve the workspace email to an application user (Forbidden if unmapped);
 *   2 load the approval request by its request key (NotFound if missing);
 *   3 authorize with the SHARED rule (approval-authorization.ts);
 *   4 approvals.decide() — the single state machine (comment rule, Conflict
 *     on an already-decided request, audit row);
 *   5 record a teams_interactions row ('workspace:<appUserId>' marks the origin).
 */
@Injectable()
export class TeamsWorkspaceDecisionService {
  private readonly logger = new Logger(TeamsWorkspaceDecisionService.name);

  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
    private readonly approvals: TeamsApprovalService,
  ) {}

  /** Details for the review page; with a reviewer email, also whether they may decide. */
  async getReview(
    requestKey: string,
    reviewerEmail?: string,
  ): Promise<WorkspaceReviewView> {
    const request = await this.dataSource
      .getRepository(ApprovalRequest)
      .findOne({
        where: { requestKey },
        relations: {
          project: true,
          assignedTo: true,
          decidedBy: true,
          documentVersion: { document: true, createdBy: true },
        },
      });
    if (!request) {
      throw new NotFoundException('Approval request not found');
    }

    const person = (u: User | null | undefined) =>
      u ? (u.displayName ?? u.email) : null;
    const v = request.documentVersion;
    const view: WorkspaceReviewView = {
      requestKey: request.requestKey,
      status: request.status,
      createdAt: request.createdAt,
      project: request.project
        ? { name: request.project.name, code: request.project.code }
        : null,
      document: v?.document
        ? { key: v.document.docKey, title: v.document.title, type: v.document.docType }
        : null,
      version: v
        ? {
            version: v.version,
            filename: v.filename,
            summary: v.summary,
            author: person(v.createdBy),
          }
        : null,
      assignedTo: person(request.assignedTo),
      decidedBy: person(request.decidedBy),
      decidedAt: request.decidedAt,
      decisionComment: request.decisionComment,
    };

    if (reviewerEmail) {
      const appUser = await this.resolveAppUser(reviewerEmail);
      const auth = appUser
        ? await isAuthorizedToDecide(this.dataSource, appUser.id, request)
        : {
            ok: false as const,
            reason: 'Your workspace account is not mapped to an application user.',
          };
      view.reviewer = {
        email: reviewerEmail,
        canDecide: auth.ok,
        reason: auth.ok ? null : auth.reason,
      };
    }
    return view;
  }

  async decide(
    requestKey: string,
    reviewerEmail: string,
    dto: DecideApprovalDto,
  ): Promise<DecisionResult> {
    // Step 1: workspace user email -> application user.
    const appUser = await this.resolveAppUser(reviewerEmail);
    if (!appUser) {
      throw new ForbiddenException(
        'your workspace account is not mapped to an application user',
      );
    }

    // Step 2: load the approval request by its human-readable key.
    const request = await this.dataSource
      .getRepository(ApprovalRequest)
      .findOne({ where: { requestKey } });
    if (!request) {
      throw new NotFoundException('Approval request not found');
    }

    // Step 3: the same authorization rule as the bot and dashboard paths.
    const authorized = await isAuthorizedToDecide(
      this.dataSource,
      appUser.id,
      request,
    );
    if (!authorized.ok) {
      throw new ForbiddenException(authorized.reason);
    }

    // Step 4: the decision state machine. Conflict surfaces to the caller.
    const decision = await this.approvals.decide({
      approvalRequestId: request.id,
      verb: dto.verb,
      appUserId: appUser.id,
      comment: dto.comment,
    });

    // Step 5: interaction-history row. Best-effort — the decision is already
    // committed and audited; a history miss must not fail the request.
    try {
      const interactions = this.dataSource.getRepository(TeamsInteraction);
      await interactions.save(
        interactions.create({
          teamsUserId: `workspace:${appUser.id}`,
          interactionType: dto.verb,
          responseText: dto.comment ?? null,
          approvalRequestId: request.id,
          idempotencyKey: `ws-${requestKey}-${randomUUID()}`,
          processingStatus: 'Processed',
        }),
      );
    } catch (err) {
      this.logger.warn(
        `Failed to record workspace interaction for ${requestKey}: ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }

    this.logger.log(
      `Workspace decision ${dto.verb} -> ${decision.status} ` +
        `on ${requestKey} by user ${appUser.id}`,
    );

    return {
      approvalRequestId: decision.approvalRequestId,
      status: decision.status,
    };
  }

  /** Exact email first, then lower-cased (workspace emails are often lower-case). */
  private async resolveAppUser(email: string): Promise<User | null> {
    const users = this.dataSource.getRepository(User);
    const trimmed = email.trim();
    if (!trimmed) {
      return null;
    }
    const exact = await users.findOne({ where: { email: trimmed } });
    if (exact || trimmed === trimmed.toLowerCase()) {
      return exact;
    }
    return users.findOne({ where: { email: trimmed.toLowerCase() } });
  }
}
