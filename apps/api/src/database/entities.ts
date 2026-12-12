import { ApprovalRequest } from '../modules/approvals/entities/approval-request.entity';
import { AuditLog } from '../modules/audit/entities/audit-log.entity';
import { ApprovalReminder } from '../modules/reminders/entities/approval-reminder.entity';
import { DocumentVersion } from '../modules/documents/entities/document-version.entity';
import { Document } from '../modules/documents/entities/document.entity';
import { ProjectRole } from '../modules/projects/entities/project-role.entity';
import { Project } from '../modules/projects/entities/project.entity';
import { RecoveryEvent } from '../modules/recovery/entities/recovery-event.entity';
import { TeamsChannel } from '../modules/teams/entities/teams-channel.entity';
import { TeamsIntegration } from '../modules/teams/entities/teams-integration.entity';
import { TeamsInteraction } from '../modules/teams/entities/teams-interaction.entity';
import { TeamsMessage } from '../modules/teams/entities/teams-message.entity';
import { TeamsNotificationLog } from '../modules/teams/entities/teams-notification-log.entity';
import { TeamsUserMapping } from '../modules/teams/entities/teams-user-mapping.entity';
import { WorkflowState } from '../modules/teams/entities/workflow-state.entity';
import { User } from '../modules/users/entities/user.entity';

/** Single registry of core entities, shared by the Nest app and the TypeORM CLI. */
export const ALL_ENTITIES = [
  User,
  Project,
  ProjectRole,
  Document,
  DocumentVersion,
  ApprovalRequest,
  AuditLog,
  // Phase 2 — outbound Teams messaging.
  TeamsIntegration,
  TeamsChannel,
  TeamsUserMapping,
  TeamsMessage,
  TeamsNotificationLog,
  // Phase 3 — inbound Teams interactions.
  TeamsInteraction,
  // Phase 6 — reminder / escalation dedupe ledger.
  ApprovalReminder,
  // Event-driven approvals — per-project workflow checkpoint.
  WorkflowState,
  // Failure-recovery orchestration (ADR-003) — recovery state machine.
  RecoveryEvent,
];
