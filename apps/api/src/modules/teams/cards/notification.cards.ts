import { AdaptiveCardDocument, baseCard, Fact } from './card-types';

/**
 * The 14 concise notification cards (documentReview lives in its own file).
 * Each is a typed function returning Adaptive Card v1.5 JSON. They share the
 * baseCard scaffolding (title, optional status, text, facts, timestamp, links).
 */

export interface GeneralNotificationInput {
  title: string;
  text: string;
  facts?: Fact[];
  links?: { title: string; url: string }[];
  timestamp?: string;
}
export function generalNotificationCard(
  input: GeneralNotificationInput,
): AdaptiveCardDocument {
  return baseCard(input);
}

export interface ApprovalResultInput {
  title: string;
  documentTitle: string;
  version: string;
  approver: string;
  comment?: string;
  documentUrl?: string;
  timestamp?: string;
}
export function approvalResultCard(
  input: ApprovalResultInput,
): AdaptiveCardDocument {
  return baseCard({
    title: input.title,
    status: 'Approved',
    text: input.comment,
    facts: [
      { title: 'Document', value: input.documentTitle },
      { title: 'Version', value: input.version },
      { title: 'Approved by', value: input.approver },
    ],
    links: input.documentUrl
      ? [{ title: 'Open document', url: input.documentUrl }]
      : undefined,
    timestamp: input.timestamp,
  });
}

export interface RejectionResultInput {
  title: string;
  documentTitle: string;
  version: string;
  rejectedBy: string;
  reason: string;
  documentUrl?: string;
  timestamp?: string;
}
export function rejectionResultCard(
  input: RejectionResultInput,
): AdaptiveCardDocument {
  return baseCard({
    title: input.title,
    status: 'Rejected',
    text: input.reason,
    facts: [
      { title: 'Document', value: input.documentTitle },
      { title: 'Version', value: input.version },
      { title: 'Rejected by', value: input.rejectedBy },
    ],
    links: input.documentUrl
      ? [{ title: 'Open document', url: input.documentUrl }]
      : undefined,
    timestamp: input.timestamp,
  });
}

export interface ChangeRequestInput {
  title: string;
  documentTitle: string;
  version: string;
  requestedBy: string;
  changes: string;
  documentUrl?: string;
  timestamp?: string;
}
export function changeRequestCard(
  input: ChangeRequestInput,
): AdaptiveCardDocument {
  return baseCard({
    title: input.title,
    status: 'Changes requested',
    text: input.changes,
    facts: [
      { title: 'Document', value: input.documentTitle },
      { title: 'Version', value: input.version },
      { title: 'Requested by', value: input.requestedBy },
    ],
    links: input.documentUrl
      ? [{ title: 'Open document', url: input.documentUrl }]
      : undefined,
    timestamp: input.timestamp,
  });
}

export interface ClarificationInput {
  title: string;
  documentTitle: string;
  question: string;
  askedBy: string;
  documentUrl?: string;
  timestamp?: string;
}
export function clarificationCard(
  input: ClarificationInput,
): AdaptiveCardDocument {
  return baseCard({
    title: input.title,
    status: 'Clarification required',
    text: input.question,
    facts: [
      { title: 'Document', value: input.documentTitle },
      { title: 'Asked by', value: input.askedBy },
    ],
    links: input.documentUrl
      ? [{ title: 'Open document', url: input.documentUrl }]
      : undefined,
    timestamp: input.timestamp,
  });
}

export interface DevelopmentUpdateInput {
  title: string;
  taskId: string;
  summary: string;
  status: string;
  assignee?: string;
  link?: { title: string; url: string };
  timestamp?: string;
}
export function developmentUpdateCard(
  input: DevelopmentUpdateInput,
): AdaptiveCardDocument {
  const facts: Fact[] = [
    { title: 'Task', value: input.taskId },
    { title: 'Status', value: input.status },
  ];
  if (input.assignee) facts.push({ title: 'Assignee', value: input.assignee });
  return baseCard({
    title: input.title,
    text: input.summary,
    facts,
    links: input.link ? [input.link] : undefined,
    timestamp: input.timestamp,
  });
}

export interface PrReviewInput {
  title: string;
  prTitle: string;
  prUrl: string;
  taskId: string;
  reviewer: string;
  verdict: string;
  findings?: string;
  timestamp?: string;
}
export function prReviewCard(input: PrReviewInput): AdaptiveCardDocument {
  return baseCard({
    title: input.title,
    status: input.verdict,
    text: input.findings,
    facts: [
      { title: 'PR', value: input.prTitle },
      { title: 'Task', value: input.taskId },
      { title: 'Reviewer', value: input.reviewer },
    ],
    links: [{ title: 'Open PR', url: input.prUrl }],
    timestamp: input.timestamp,
  });
}

export interface QaReportInput {
  title: string;
  increment: string;
  passed: number;
  failed: number;
  openDefects: number;
  reportUrl?: string;
  timestamp?: string;
}
export function qaReportCard(input: QaReportInput): AdaptiveCardDocument {
  return baseCard({
    title: input.title,
    status: input.failed === 0 ? 'All passing' : `${input.failed} failing`,
    facts: [
      { title: 'Increment', value: input.increment },
      { title: 'Passed', value: String(input.passed) },
      { title: 'Failed', value: String(input.failed) },
      { title: 'Open defects', value: String(input.openDefects) },
    ],
    links: input.reportUrl
      ? [{ title: 'Open report', url: input.reportUrl }]
      : undefined,
    timestamp: input.timestamp,
  });
}

export interface SecurityReportInput {
  title: string;
  verdict: string;
  critical: number;
  high: number;
  medium: number;
  reportUrl?: string;
  timestamp?: string;
}
export function securityReportCard(
  input: SecurityReportInput,
): AdaptiveCardDocument {
  return baseCard({
    title: input.title,
    status: input.verdict,
    facts: [
      { title: 'Critical', value: String(input.critical) },
      { title: 'High', value: String(input.high) },
      { title: 'Medium', value: String(input.medium) },
    ],
    links: input.reportUrl
      ? [{ title: 'Open report', url: input.reportUrl }]
      : undefined,
    timestamp: input.timestamp,
  });
}

export interface DeploymentStatusInput {
  title: string;
  release: string;
  environment: string;
  status: string;
  releaseNotesUrl?: string;
  timestamp?: string;
}
export function deploymentStatusCard(
  input: DeploymentStatusInput,
): AdaptiveCardDocument {
  return baseCard({
    title: input.title,
    status: input.status,
    facts: [
      { title: 'Release', value: input.release },
      { title: 'Environment', value: input.environment },
    ],
    links: input.releaseNotesUrl
      ? [{ title: 'Release notes', url: input.releaseNotesUrl }]
      : undefined,
    timestamp: input.timestamp,
  });
}

export interface ErrorNotificationInput {
  title: string;
  message: string;
  context?: string;
  correlationId?: string;
  timestamp?: string;
}
export function errorNotificationCard(
  input: ErrorNotificationInput,
): AdaptiveCardDocument {
  const facts: Fact[] = [];
  if (input.context) facts.push({ title: 'Context', value: input.context });
  if (input.correlationId)
    facts.push({ title: 'Correlation', value: input.correlationId });
  return baseCard({
    title: input.title,
    status: 'Error',
    text: input.message,
    facts: facts.length ? facts : undefined,
    timestamp: input.timestamp,
  });
}

export interface ReminderInput {
  title: string;
  subject: string;
  dueBy?: string;
  link?: { title: string; url: string };
  timestamp?: string;
}
export function reminderCard(input: ReminderInput): AdaptiveCardDocument {
  const facts: Fact[] = [{ title: 'Subject', value: input.subject }];
  if (input.dueBy) facts.push({ title: 'Due by', value: input.dueBy });
  return baseCard({
    title: input.title,
    status: 'Reminder',
    facts,
    links: input.link ? [input.link] : undefined,
    timestamp: input.timestamp,
  });
}

export interface EscalationInput {
  title: string;
  subject: string;
  severity: string;
  escalatedTo: string;
  detail?: string;
  link?: { title: string; url: string };
  timestamp?: string;
}
export function escalationCard(input: EscalationInput): AdaptiveCardDocument {
  return baseCard({
    title: input.title,
    status: `Escalation — ${input.severity}`,
    text: input.detail,
    facts: [
      { title: 'Subject', value: input.subject },
      { title: 'Escalated to', value: input.escalatedTo },
    ],
    links: input.link ? [input.link] : undefined,
    timestamp: input.timestamp,
  });
}

export interface DailySummaryInput {
  title: string;
  projectName: string;
  highlights: string[];
  openItems: number;
  dashboardUrl?: string;
  timestamp?: string;
}
export function dailySummaryCard(
  input: DailySummaryInput,
): AdaptiveCardDocument {
  return baseCard({
    title: input.title,
    text: input.highlights.map((h) => `• ${h}`).join('\n'),
    facts: [
      { title: 'Project', value: input.projectName },
      { title: 'Open items', value: String(input.openItems) },
    ],
    links: input.dashboardUrl
      ? [{ title: 'Open dashboard', url: input.dashboardUrl }]
      : undefined,
    timestamp: input.timestamp,
  });
}
