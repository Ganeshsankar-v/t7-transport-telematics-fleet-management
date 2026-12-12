/** Shapes returned by the /api/v1/teams endpoints the dashboard consumes. */

export interface TeamsIntegration {
  id: string;
  tenantId: string;
  teamsAppId: string;
  connectionStatus: 'Connected' | 'Disconnected' | 'Error';
  createdAt: string;
  updatedAt: string;
}

export interface TeamsChannel {
  id: string;
  integrationId: string;
  projectId: string;
  teamId: string;
  channelId: string;
  channelName: string;
  notificationType: string;
  isActive: boolean;
}

export interface ReviewerMapping {
  id: string;
  applicationUserId: string;
  teamsUserId: string;
  tenantId: string;
  isActive: boolean;
}

export interface TeamsMessage {
  id: string;
  projectId: string;
  messageType: string;
  channelId: string | null;
  messageStatus: 'Queued' | 'Sent' | 'Failed';
  sentAt: string | null;
  createdAt: string;
}

export interface ApprovalRow {
  requestKey: string;
  projectId: string;
  status: string;
  assignedTo: string;
  decidedBy: string | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface InteractionRow {
  id: string;
  teamsUserId: string;
  interactionType: string;
  approvalRequestId: string | null;
  processingStatus: string;
  createdAt: string;
}

/** The approval statuses offered by the Approval Center filter. */
export const APPROVAL_STATUS_FILTERS = [
  'Pending Review',
  'Approved',
  'Rejected',
  'Changes Requested',
  'Clarification Required',
  'On Hold',
] as const;
