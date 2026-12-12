import {
  ADAPTIVE_CARD_SCHEMA,
  AdaptiveCardDocument,
} from './card-types';

export interface DocumentReviewCardInput {
  title: string;
  projectId: string;
  projectName?: string;
  documentId: string;
  documentTitle?: string;
  version: string;
  contentHash: string;
  /** Skill/stage that produced the document, e.g. 'hld-generation'. */
  skill: string;
  stage: string;
  assignee: string;
  status: string;
  /** URL to open the document. */
  documentUrl: string;
  /** The approval request this card acts on; carried in every action's data. */
  approvalRequestId: string;
  timestamp?: string;
}

/** The 5 decision verbs the reviewer can take from the card. */
export const DOCUMENT_REVIEW_VERBS = [
  'approve',
  'reject',
  'changes',
  'question',
  'hold',
] as const;
export type DocumentReviewVerb = (typeof DOCUMENT_REVIEW_VERBS)[number];

const VERB_TITLES: Record<DocumentReviewVerb, string> = {
  approve: 'Approve',
  reject: 'Reject',
  changes: 'Request changes',
  question: 'Ask a question',
  hold: 'Put on hold',
};

/** Id of the comment Input.Text — Action.Execute data references it. */
export const DOCUMENT_REVIEW_COMMENT_ID = 'reviewComment';

/**
 * The document-review request card. Carries a FactSet, an Open-document
 * OpenUrl action, a multiline comment input, and 5 Action.Execute actions
 * (approve/reject/changes/question/hold) each carrying the approval context.
 */
export function documentReviewCard(
  input: DocumentReviewCardInput,
): AdaptiveCardDocument {
  const facts = [
    { title: 'Project', value: input.projectName ?? input.projectId },
    { title: 'Document', value: input.documentTitle ?? input.documentId },
    { title: 'Version', value: input.version },
    { title: 'Skill', value: input.skill },
    { title: 'Stage', value: input.stage },
    { title: 'Assignee', value: input.assignee },
    { title: 'Status', value: input.status },
  ];

  const sharedData = (verb: DocumentReviewVerb) => ({
    approvalRequestId: input.approvalRequestId,
    documentId: input.documentId,
    version: input.version,
    contentHash: input.contentHash,
    verb,
  });

  return {
    type: 'AdaptiveCard',
    $schema: ADAPTIVE_CARD_SCHEMA,
    version: '1.5',
    body: [
      {
        type: 'TextBlock',
        text: input.title,
        weight: 'Bolder',
        size: 'Large',
        wrap: true,
      },
      { type: 'FactSet', facts },
      {
        type: 'Input.Text',
        id: DOCUMENT_REVIEW_COMMENT_ID,
        label: 'Comment',
        placeholder: 'Add a comment for this decision (optional)',
        isMultiline: true,
      },
      {
        type: 'TextBlock',
        text: input.timestamp ?? new Date().toISOString(),
        size: 'Small',
        isSubtle: true,
        spacing: 'Medium',
      },
    ],
    actions: [
      {
        type: 'Action.OpenUrl',
        title: 'Open document',
        url: input.documentUrl,
      },
      ...DOCUMENT_REVIEW_VERBS.map((verb) => ({
        type: 'Action.Execute',
        title: VERB_TITLES[verb],
        verb,
        data: sharedData(verb),
      })),
    ],
  };
}

/** Input for the notify-only variant: the interactive input plus the dashboard base URL. */
export type DocumentReviewLinkCardInput = DocumentReviewCardInput & {
  dashboardUrl: string;
  /**
   * Human-readable request key (e.g. AR-001) used in the dashboard deep link —
   * the Approval Center lists and filters by request key, not internal id.
   * Falls back to approvalRequestId when not supplied.
   */
  dashboardKey?: string;
  /** Project-level approval stats rendered as the Pending/Approved/Rejected row. */
  stats?: { pending: number; approved: number; rejected: number };
  /** The stage unlocked once this is approved (e.g. 'FRD Generation'). */
  nextStage?: string;
  /** Human-readable document key (e.g. BRD-001) shown instead of the internal id. */
  documentKey?: string;
  /**
   * Base URL of the TZ Workspace (OpenProject). When set, the card's single
   * "Approve / decide" button opens the request on /tz_approvals/:key, where
   * the reviewer decides. When unset, that button falls back to the dashboard
   * Approval Center deep link.
   */
  workspaceUrl?: string;
};

/**
 * Notify-only variant for the webhook (no-bot) path. Same header and FactSet
 * as documentReviewCard, but NO Action.Execute and NO Input.Text — an incoming
 * webhook cannot receive card actions. Instead it carries a single
 * "Approve / decide" button that deep-links straight to the respective
 * request's details page (workspace /tz_approvals/:key when a workspace URL is
 * configured, otherwise the dashboard Approval Center), where the decision is
 * made.
 */
export function documentReviewLinkCard(
  input: DocumentReviewLinkCardInput,
): AdaptiveCardDocument {
  const statCol = (label: string, value: number, color?: string) => ({
    type: 'Column',
    width: 'stretch',
    items: [
      { type: 'TextBlock', text: label, size: 'Small', isSubtle: true },
      {
        type: 'TextBlock',
        text: String(value),
        size: 'ExtraLarge',
        weight: 'Bolder',
        ...(color ? { color } : {}),
        spacing: 'None',
      },
    ],
  });

  const facts = [
    { title: 'Project', value: input.projectName ?? input.projectId },
    { title: 'Reviewer', value: input.assignee },
    { title: 'Current stage', value: input.stage },
    ...(input.nextStage
      ? [{ title: 'Next stage', value: input.nextStage }]
      : []),
  ];

  return {
    type: 'AdaptiveCard',
    $schema: ADAPTIVE_CARD_SCHEMA,
    version: '1.5',
    body: [
      // Header: app title + status badge
      {
        type: 'ColumnSet',
        columns: [
          {
            type: 'Column',
            width: 'stretch',
            items: [
              {
                type: 'TextBlock',
                text: 'POD Approval Center',
                weight: 'Bolder',
                size: 'Large',
                wrap: true,
              },
              {
                type: 'TextBlock',
                text: input.title,
                isSubtle: true,
                spacing: 'None',
                wrap: true,
              },
            ],
          },
          {
            type: 'Column',
            width: 'auto',
            items: [
              {
                type: 'TextBlock',
                text: input.status,
                weight: 'Bolder',
                color: 'Warning',
                wrap: false,
              },
            ],
          },
        ],
      },
      // Stats row (project-level approval counters)
      ...(input.stats
        ? [
            {
              type: 'ColumnSet',
              spacing: 'Medium',
              separator: true,
              columns: [
                statCol('Pending', input.stats.pending, 'Warning'),
                statCol('Approved', input.stats.approved, 'Good'),
                statCol('Rejected', input.stats.rejected, 'Attention'),
              ],
            },
          ]
        : []),
      // Document block
      {
        type: 'Container',
        style: 'emphasis',
        spacing: 'Medium',
        separator: true,
        items: [
          {
            type: 'TextBlock',
            text: input.documentTitle ?? input.documentId,
            weight: 'Bolder',
            wrap: true,
          },
          {
            type: 'TextBlock',
            text: `${input.documentKey ?? input.documentId} · Version ${input.version}`,
            isSubtle: true,
            spacing: 'None',
          },
          {
            type: 'TextBlock',
            text: `Submitted by ${input.skill} skill`,
            isSubtle: true,
            size: 'Small',
            spacing: 'None',
          },
        ],
      },
      { type: 'FactSet', facts, spacing: 'Medium' },
      {
        type: 'TextBlock',
        text: 'Workflow: Blocked — awaiting this approval',
        color: 'Attention',
        weight: 'Bolder',
        size: 'Small',
      },
      {
        type: 'TextBlock',
        text: `Add reviewer comments when deciding in the dashboard · ${input.timestamp ?? new Date().toISOString()}`,
        size: 'Small',
        isSubtle: true,
        spacing: 'Medium',
        wrap: true,
      },
    ],
    actions: [
      {
        type: 'Action.OpenUrl',
        title: '✅ Approve / decide',
        url: input.workspaceUrl
          ? `${input.workspaceUrl.replace(/\/$/, '')}/tz_approvals/${encodeURIComponent(input.dashboardKey ?? input.approvalRequestId)}`
          : `${input.dashboardUrl}/teams/approvals?key=${input.dashboardKey ?? input.approvalRequestId}`,
      },
    ],
  };
}
