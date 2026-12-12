import { AdaptiveCardDocument } from './card-types';
import { documentReviewCard } from './document-review.card';
import {
  approvalResultCard,
  changeRequestCard,
  clarificationCard,
  dailySummaryCard,
  deploymentStatusCard,
  developmentUpdateCard,
  errorNotificationCard,
  escalationCard,
  generalNotificationCard,
  prReviewCard,
  qaReportCard,
  rejectionResultCard,
  reminderCard,
  securityReportCard,
} from './notification.cards';

export * from './card-types';
export * from './document-review.card';
export * from './notification.cards';

/**
 * Registry of the 15 card templates keyed by notification type. Each builder
 * takes its own typed input and returns Adaptive Card v1.5 JSON. The service
 * narrows the input to the right builder; the registry gives a single place to
 * enumerate supported types and validate a requested type exists.
 */
export const CARD_BUILDERS = {
  generalNotification: generalNotificationCard,
  documentReview: documentReviewCard,
  approvalResult: approvalResultCard,
  rejectionResult: rejectionResultCard,
  changeRequest: changeRequestCard,
  clarification: clarificationCard,
  developmentUpdate: developmentUpdateCard,
  prReview: prReviewCard,
  qaReport: qaReportCard,
  securityReport: securityReportCard,
  deploymentStatus: deploymentStatusCard,
  errorNotification: errorNotificationCard,
  reminder: reminderCard,
  escalation: escalationCard,
  dailySummary: dailySummaryCard,
} as const;

export type CardType = keyof typeof CARD_BUILDERS;

export const CARD_TYPES = Object.keys(CARD_BUILDERS) as CardType[];

export function isCardType(value: string): value is CardType {
  return value in CARD_BUILDERS;
}

/**
 * Builds a card for a given type from a loosely-typed payload. Each builder
 * validates the shape it needs at compile time via its own interface; the
 * service is responsible for supplying the right fields for the chosen type.
 */
export function buildCard(
  type: CardType,
  payload: Record<string, unknown>,
): AdaptiveCardDocument {
  const builder = CARD_BUILDERS[type] as unknown as (
    input: Record<string, unknown>,
  ) => AdaptiveCardDocument;
  return builder(payload);
}
