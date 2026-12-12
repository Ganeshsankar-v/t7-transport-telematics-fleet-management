import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { AuthenticatedUser, JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  SERVICE_TOKEN_HEADER,
  ServiceTokenGuard,
} from '../auth/service-token.guard';
import { UpsertChannelDto, UpsertReviewerDto } from './dto/config.dto';
import { DecideApprovalDto } from './dto/decide-approval.dto';
import { ListApprovalsDto } from './dto/list-approvals.dto';
import { ListInteractionsDto } from './dto/list-interactions.dto';
import { ListMessagesDto } from './dto/list-messages.dto';
import { ListPendingDto } from './dto/list-pending.dto';
import { WorkspaceDecideApprovalDto } from './dto/workspace-decide-approval.dto';
import { SendDocumentReviewDto } from './dto/send-document-review.dto';
import { SendNotificationDto } from './dto/send-notification.dto';
import { TeamsApprovalReadService } from './teams-approval-read.service';
import { TeamsChannelService } from './teams-channel.service';
import { TeamsDashboardDecisionService } from './teams-dashboard-decision.service';
import { TeamsDocumentFileService } from './teams-document-file.service';
import { TeamsInteractionReadService } from './teams-interaction-read.service';
import { TeamsMessageService } from './teams-message.service';
import { TeamsNotificationService } from './teams-notification.service';
import { TeamsWorkflowService } from './teams-workflow.service';
import { TeamsWorkspaceDecisionService } from './teams-workspace-decision.service';

/** Standard success envelope (matches the project response shape). */
function ok<T>(data: T, meta?: Record<string, unknown>) {
  return meta ? { success: true, data, meta } : { success: true, data };
}

/**
 * api/v1/teams.
 *
 * Skill-facing send routes are guarded by ServiceTokenGuard (trusted
 * service-to-service). Admin/config/management routes are guarded by
 * JwtAuthGuard. Outbound only — no inbound/interaction handling (Phase 3).
 */
@ApiTags('teams')
@Controller({ path: 'teams', version: '1' })
export class TeamsController {
  constructor(
    private readonly notifications: TeamsNotificationService,
    private readonly messages: TeamsMessageService,
    private readonly channels: TeamsChannelService,
    private readonly approvalReads: TeamsApprovalReadService,
    private readonly interactionReads: TeamsInteractionReadService,
    private readonly dashboardDecisions: TeamsDashboardDecisionService,
    private readonly documentFiles: TeamsDocumentFileService,
    private readonly workflow: TeamsWorkflowService,
    private readonly workspaceDecisions: TeamsWorkspaceDecisionService,
  ) {}

  @Post('notifications')
  @UseGuards(ServiceTokenGuard)
  @ApiSecurity(SERVICE_TOKEN_HEADER)
  async sendNotification(@Body() dto: SendNotificationDto) {
    const result = await this.notifications.sendNotification(dto);
    return ok(result);
  }

  @Post('review-requests')
  @UseGuards(ServiceTokenGuard)
  @ApiSecurity(SERVICE_TOKEN_HEADER)
  async sendReviewRequest(@Body() dto: SendDocumentReviewDto) {
    const result = await this.notifications.sendDocumentReviewRequest(dto);
    return ok(result);
  }

  @Get('approvals/:key')
  @UseGuards(ServiceTokenGuard)
  @ApiSecurity(SERVICE_TOKEN_HEADER)
  async getApproval(@Param('key') key: string) {
    return ok(await this.approvalReads.findByKey(key));
  }

  @Get('pending')
  @UseGuards(ServiceTokenGuard)
  @ApiSecurity(SERVICE_TOKEN_HEADER)
  async getPending(@Query() query: ListPendingDto) {
    return ok(await this.approvalReads.listPending(query.projectId));
  }

  @Get('messages')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async listMessages(@Query() query: ListMessagesDto) {
    const { rows, total } = await this.messages.list(
      query.page,
      query.pageSize,
    );
    return ok(rows, { page: query.page, pageSize: query.pageSize, total });
  }

  @Post('notifications/:id/retry')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async retry(@Param('id', new ParseUUIDPipe()) id: string) {
    const result = await this.notifications.requeue(id);
    return ok(result);
  }

  @Get('config/channels')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getChannels() {
    return ok(await this.channels.listChannels());
  }

  @Put('config/channels')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async putChannel(@Body() dto: UpsertChannelDto) {
    return ok(await this.channels.upsertChannel(dto));
  }

  @Get('config/reviewers')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getReviewers() {
    return ok(await this.channels.listReviewers());
  }

  @Put('config/reviewers')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async putReviewer(@Body() dto: UpsertReviewerDto) {
    return ok(await this.channels.upsertReviewer(dto));
  }

  @Get('config/integration')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getIntegration() {
    return ok(await this.channels.listIntegrations());
  }

  /**
   * Option 2 (webhook/no-bot path): a reviewer decides from the dashboard.
   * JWT-guarded — the service maps the JWT caller to an application user and
   * enforces the same authorization rule as the bot path.
   */
  @Post('approvals/:key/decision')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async decideApproval(
    @Param('key') key: string,
    @Body() dto: DecideApprovalDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    return ok(await this.dashboardDecisions.decide(key, req.user, dto));
  }

  /**
   * TZ Workspace path: the card's "decide in workspace" button opens the
   * workspace, which reads the request and posts the decision here
   * server-to-server (service token) with the signed-in user's email. Same
   * authorization rule and state machine as the dashboard route above.
   */
  @Get('approvals/:key/workspace')
  @UseGuards(ServiceTokenGuard)
  @ApiSecurity(SERVICE_TOKEN_HEADER)
  async getWorkspaceReview(
    @Param('key') key: string,
    @Query('reviewerEmail') reviewerEmail?: string,
  ) {
    return ok(await this.workspaceDecisions.getReview(key, reviewerEmail));
  }

  @Post('approvals/:key/workspace-decision')
  @UseGuards(ServiceTokenGuard)
  @ApiSecurity(SERVICE_TOKEN_HEADER)
  async decideApprovalFromWorkspace(
    @Param('key') key: string,
    @Body() dto: WorkspaceDecideApprovalDto,
  ) {
    const { reviewerEmail, ...decision } = dto;
    return ok(
      await this.workspaceDecisions.decide(key, reviewerEmail, decision),
    );
  }

  /** The document under review, for the workspace page (service token). */
  @Get('approvals/:key/workspace-document')
  @UseGuards(ServiceTokenGuard)
  @ApiSecurity(SERVICE_TOKEN_HEADER)
  async downloadWorkspaceDocument(
    @Param('key') key: string,
  ): Promise<StreamableFile> {
    const file = await this.documentFiles.getFile(key);
    return new StreamableFile(file.stream, {
      type: file.contentType,
      disposition: `attachment; filename="${file.filename.replace(/"/g, '')}"`,
    });
  }

  /**
   * Streams the ACTUAL document under review (prefers a sibling .docx of the
   * stored file) so reviewers never need GitHub or raw markdown. Not the JSON
   * envelope — this is a file download.
   */
  @Get('approvals/:key/document')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async downloadApprovalDocument(
    @Param('key') key: string,
  ): Promise<StreamableFile> {
    const file = await this.documentFiles.getFile(key);
    return new StreamableFile(file.stream, {
      type: file.contentType,
      disposition: `attachment; filename="${file.filename.replace(/"/g, '')}"`,
    });
  }

  /**
   * Resume-after-restart checkpoint: the last decided stage for a project,
   * written by the event-driven workflow worker. Skill-facing (service token).
   */
  @Get('workflow/:projectId')
  @UseGuards(ServiceTokenGuard)
  @ApiSecurity(SERVICE_TOKEN_HEADER)
  async getWorkflowState(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
  ) {
    return ok(await this.workflow.getState(projectId));
  }

  @Get('approvals')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async listApprovals(@Query() query: ListApprovalsDto) {
    const { rows, total } = await this.approvalReads.listApprovals(
      query.page,
      query.pageSize,
      query.status,
    );
    return ok(rows, { page: query.page, pageSize: query.pageSize, total });
  }

  @Get('interactions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async listInteractions(@Query() query: ListInteractionsDto) {
    const { rows, total } = await this.interactionReads.list(
      query.page,
      query.pageSize,
    );
    return ok(rows, { page: query.page, pageSize: query.pageSize, total });
  }
}
