import { AdaptiveCard, TeamsSendTarget } from '../interfaces/teams-gateway';

/** pg-boss queue name for Teams delivery jobs. */
export const TEAMS_DELIVERY_QUEUE = 'teams.delivery';

/** Retry policy for delivery jobs (exponential backoff). */
export const TEAMS_DELIVERY_RETRY = {
  retryLimit: 5,
  retryDelay: 5, // seconds
  retryBackoff: true,
};

/** Payload of a Teams delivery job. */
export interface TeamsDeliveryJob {
  /** teams_messages.id to deliver. */
  messageId: string;
  /** Notification type / card template key. */
  notificationType: string;
  /** Where to send it. */
  target: TeamsSendTarget;
  /** The pre-built Adaptive Card. */
  card: AdaptiveCard;
  /** Correlates the queued message, the delivery and the audit log rows. */
  correlationId: string;
  /** Optional project id for the audit row. */
  projectId?: string | null;
}
