import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { QueueModule } from '../queue/queue.module';
import { TeamsDeliveryHandler } from './delivery/teams-delivery.handler';
import { activityVerifierProvider } from './inbound/activity-verifier.provider';
import {
  teamsCardModeProvider,
  teamsGatewayProvider,
} from './teams-gateway.provider';
import { TeamsApprovalReadService } from './teams-approval-read.service';
import { TeamsApprovalService } from './teams-approval.service';
import { TeamsChannelService } from './teams-channel.service';
import { TeamsCommandService } from './teams-command.service';
import { TeamsController } from './teams.controller';
import { TeamsDashboardDecisionService } from './teams-dashboard-decision.service';
import { TeamsDocumentFileService } from './teams-document-file.service';
import { TeamsInteractionReadService } from './teams-interaction-read.service';
import { TeamsInteractionService } from './teams-interaction.service';
import { TeamsMessageService } from './teams-message.service';
import { TeamsNotificationLogService } from './teams-notification-log.service';
import { TeamsNotificationService } from './teams-notification.service';
import { TeamsWebhookController } from './teams-webhook.controller';
import { TeamsWorkflowService } from './teams-workflow.service';
import { ProjectDeliveryModeProvider } from './workflow/project-delivery-mode.provider';
import { StageRoleProvider } from './workflow/stage-role.provider';
import { TeamsWorkspaceDecisionService } from './teams-workspace-decision.service';

/**
 * Phase 2 — outbound Teams messaging. Wires the gateway (stub/SDK chosen at
 * init), the routing/message/log services, the notification entrypoints, the
 * delivery handler and the HTTP controller.
 *
 * Phase 3 — inbound human interaction. Adds the activity verifier seam
 * (stub/SDK), the approval state machine, the text-command parser, the inbound
 * pipeline orchestrator and the unguarded webhook controller (the verifier is
 * the auth).
 *
 * Relies on the global DatabaseModule (CORE_DATA_SOURCE) for repositories and
 * imports QueueModule for job enqueue and AuthModule for the route guards.
 */
@Module({
  imports: [QueueModule, AuthModule],
  controllers: [TeamsController, TeamsWebhookController],
  providers: [
    teamsGatewayProvider,
    // Option 2 — notify-only webhook path: the card mode ('interactive'|'link')
    // is resolved from the SAME selection logic as the gateway.
    teamsCardModeProvider,
    activityVerifierProvider,
    TeamsChannelService,
    TeamsApprovalReadService,
    TeamsInteractionReadService,
    TeamsMessageService,
    TeamsNotificationLogService,
    TeamsNotificationService,
    TeamsDeliveryHandler,
    // Phase 3 — inbound interaction handling.
    TeamsApprovalService,
    TeamsCommandService,
    TeamsInteractionService,
    // Option 2 — dashboard inbound decisions (webhook/no-bot path).
    TeamsDashboardDecisionService,
    // TZ Workspace inbound decisions (same rule, service-token caller).
    TeamsWorkspaceDecisionService,
    // Document download for reviewers (serves the actual file).
    TeamsDocumentFileService,
    // Event-driven workflow: decision events + per-project checkpoint.
    TeamsWorkflowService,
    // ADR-002 — Team-Mode role-transition handover: per-project delivery mode
    // (fail-safe to solo) + the configurable stage->role Role Matrix.
    ProjectDeliveryModeProvider,
    StageRoleProvider,
  ],
  exports: [
    TeamsNotificationService,
    TeamsDeliveryHandler,
    TeamsChannelService,
    TeamsWorkflowService,
  ],
})
export class TeamsModule {}
