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
import { AuthenticatedUser } from '../auth/jwt-auth.guard';
import { User } from '../users/entities/user.entity';
import { isAuthorizedToDecide } from './approval-authorization';
import { TeamsInteraction } from './entities/teams-interaction.entity';
import { DecideApprovalDto } from './dto/decide-approval.dto';
import { DecisionResult, TeamsApprovalService } from './teams-approval.service';

/**
 * Option 2 inbound path: a reviewer decides in the dashboard instead of on a
 * Teams card (the webhook outbound path is notify-only). Same pipeline as the
 * bot path, minus Teams-specific steps:
 *   1 resolve the JWT caller to an application user (Forbidden if unmapped);
 *   2 load the approval request by its request key (NotFound if missing);
 *   3 authorize with the SHARED rule (approval-authorization.ts) — identical
 *     to the bot path: assignee OR project approver, never the author;
 *   4 approvals.decide() — the single state machine; it enforces the
 *     comment rule, rejects an already-decided request with Conflict (the
 *     real double-decision guard here) and writes the audit row;
 *   5 record a teams_interactions row for the interaction history
 *     (teamsUserId 'dashboard:<appUserId>' marks the origin).
 */
@Injectable()
export class TeamsDashboardDecisionService {
  private readonly logger = new Logger(TeamsDashboardDecisionService.name);

  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
    private readonly approvals: TeamsApprovalService,
  ) {}

  async decide(
    requestKey: string,
    authUser: AuthenticatedUser,
    dto: DecideApprovalDto,
  ): Promise<DecisionResult> {
    // Step 1: JWT payload -> application user. Prefer sub as users.id, fall
    // back to the email claim.
    const appUser = await this.resolveAppUser(authUser);
    if (!appUser) {
      throw new ForbiddenException(
        'your account is not mapped to an application user',
      );
    }

    // Step 2: load the approval request by its human-readable key.
    const request = await this.dataSource
      .getRepository(ApprovalRequest)
      .findOne({ where: { requestKey } });
    if (!request) {
      throw new NotFoundException('Approval request not found');
    }

    // Step 3: the same authorization rule as the bot path.
    const authorized = await isAuthorizedToDecide(
      this.dataSource,
      appUser.id,
      request,
    );
    if (!authorized.ok) {
      throw new ForbiddenException(authorized.reason);
    }

    // Step 4: the decision state machine (comment rule, Pending-Review check,
    // transaction + audit row all inside). Conflict surfaces to the caller.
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
          teamsUserId: `dashboard:${appUser.id}`,
          interactionType: dto.verb,
          responseText: dto.comment ?? null,
          approvalRequestId: request.id,
          idempotencyKey: `dash-${requestKey}-${randomUUID()}`,
          processingStatus: 'Processed',
        }),
      );
    } catch (err) {
      this.logger.warn(
        `Failed to record dashboard interaction for ${requestKey}: ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }

    this.logger.log(
      `Dashboard decision ${dto.verb} -> ${decision.status} ` +
        `on ${requestKey} by user ${appUser.id}`,
    );

    return {
      approvalRequestId: decision.approvalRequestId,
      status: decision.status,
    };
  }

  /** sub as users.id first; else the email claim against users.email. */
  private async resolveAppUser(
    authUser: AuthenticatedUser,
  ): Promise<User | null> {
    const users = this.dataSource.getRepository(User);

    if (authUser.sub) {
      const bySub = await users
        .findOne({ where: { id: authUser.sub } })
        // A non-uuid sub makes Postgres reject the query; treat as no match.
        .catch(() => null);
      if (bySub) {
        return bySub;
      }
    }

    const email =
      typeof authUser.email === 'string' ? authUser.email : undefined;
    if (email) {
      return users.findOne({ where: { email } });
    }
    return null;
  }
}
