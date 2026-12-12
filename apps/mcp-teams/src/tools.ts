import { z, type ZodRawShape } from 'zod';
import { BackendClient, BackendError } from './client.js';

/**
 * MCP tool result (the subset the SDK's CallToolResult requires). Kept local so
 * tools.ts has no direct dependency on the SDK — the registry in index.ts wires
 * these handlers into the SDK server.
 */
export interface ToolResult {
  content: { type: 'text'; text: string }[];
  isError?: boolean;
}

/** A single controlled MCP tool over the Teams backend. */
export interface ToolDefinition<Shape extends ZodRawShape = ZodRawShape> {
  name: string;
  description: string;
  /** zod raw shape (object of validators) — what McpServer.registerTool wants. */
  inputSchema: Shape;
  /** Runs the tool against the backend and returns an MCP tool result. */
  handler: (input: unknown, client: BackendClient) => Promise<ToolResult>;
}

/** Wraps a compact JSON summary as a successful text tool result. */
function okResult(summary: unknown): ToolResult {
  return { content: [{ type: 'text', text: JSON.stringify(summary) }] };
}

/** Wraps a safe message as an error tool result (isError true). */
function errorResult(message: string): ToolResult {
  return { content: [{ type: 'text', text: message }], isError: true };
}

/**
 * Validates input against the tool's schema, runs `fn`, and converts any
 * failure (validation or backend) into an MCP error result with a safe message.
 */
function guard<Shape extends ZodRawShape>(
  shape: Shape,
  fn: (input: z.infer<z.ZodObject<Shape>>, client: BackendClient) => Promise<ToolResult>,
): ToolDefinition<Shape>['handler'] {
  const schema = z.object(shape);
  return async (rawInput, client) => {
    const parsed = schema.safeParse(rawInput);
    if (!parsed.success) {
      return errorResult(`Invalid input: ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
    }
    try {
      return await fn(parsed.data, client);
    } catch (err) {
      if (err instanceof BackendError) {
        return errorResult(err.message);
      }
      const reason = err instanceof Error ? err.message : 'unknown error';
      return errorResult(`Tool failed: ${reason}`);
    }
  };
}

// --- Shared sub-schemas ------------------------------------------------------

const projectId = z.string().min(1).describe('Project id (uuid).');

// --- Tool input shapes -------------------------------------------------------

const sendNotificationShape = {
  projectId,
  notificationType: z.string().min(1).describe('Card template / notification type.'),
  payload: z.record(z.string(), z.unknown()).describe('Fields for the chosen card.'),
  channelId: z.string().optional().describe('Override routing to this channel id.'),
};

const reviewRequestShape = {
  projectId,
  documentId: z.string().min(1),
  version: z.string().min(1),
  contentHash: z.string().min(1),
  skill: z.string().min(1),
  stage: z.string().min(1),
  assignee: z.string().min(1),
  status: z.string().min(1),
  documentUrl: z.string().min(1),
  approvalRequestId: z.string().min(1),
  title: z.string().optional(),
  projectName: z.string().optional(),
  documentTitle: z.string().optional(),
};

const statusUpdateShape = {
  projectId,
  title: z.string().min(1),
  status: z.string().min(1),
  detail: z.string().optional(),
};

const errorNotificationShape = {
  projectId,
  title: z.string().min(1),
  message: z.string().min(1),
  context: z.string().optional(),
  correlationId: z.string().optional(),
};

const approvalKeyShape = {
  approvalRequestKey: z.string().min(1).describe('Human-readable approval key, e.g. AR-001.'),
};

const pendingShape = {
  projectId: z.string().optional().describe('Optional project filter (uuid).'),
};

const workflowStateShape = {
  projectId,
};

const clarificationShape = {
  projectId,
  title: z.string().min(1),
  documentTitle: z.string().min(1),
  question: z.string().min(1),
  askedBy: z.string().min(1),
  documentUrl: z.string().optional(),
};

// --- Tool definitions --------------------------------------------------------

export const tools: ToolDefinition[] = [
  {
    name: 'send_notification',
    description:
      'Send a Teams notification card. Routes by (projectId, notificationType) ' +
      'unless channelId overrides it. The backend builds and delivers the card.',
    inputSchema: sendNotificationShape,
    handler: guard(sendNotificationShape, async (input, client) => {
      const data = await client.post('/api/v1/teams/notifications', {
        projectId: input.projectId,
        notificationType: input.notificationType,
        payload: input.payload,
        ...(input.channelId ? { channelId: input.channelId } : {}),
      });
      return okResult(data);
    }),
  },
  {
    name: 'send_document_review_request',
    description:
      'Send a document-review card to the assigned reviewer. The card carries ' +
      'the document, version and content hash so the backend can detect stale ' +
      'decisions.',
    inputSchema: reviewRequestShape,
    handler: guard(reviewRequestShape, async (input, client) => {
      const data = await client.post('/api/v1/teams/review-requests', input);
      return okResult(data);
    }),
  },
  {
    name: 'send_approval_request',
    description:
      'Send an approval-gated review card. Alias of send_document_review_request ' +
      '(same backend route and payload) — use this name when the card represents ' +
      'a human approval gate.',
    inputSchema: reviewRequestShape,
    handler: guard(reviewRequestShape, async (input, client) => {
      const data = await client.post('/api/v1/teams/review-requests', input);
      return okResult(data);
    }),
  },
  {
    name: 'send_status_update',
    description:
      'Post a general status update card (notificationType generalNotification) ' +
      'with a title, status and optional detail.',
    inputSchema: statusUpdateShape,
    handler: guard(statusUpdateShape, async (input, client) => {
      const data = await client.post('/api/v1/teams/notifications', {
        projectId: input.projectId,
        notificationType: 'generalNotification',
        payload: {
          title: input.title,
          status: input.status,
          ...(input.detail ? { text: input.detail } : {}),
        },
      });
      return okResult(data);
    }),
  },
  {
    name: 'send_error_notification',
    description:
      'Post an error notification card (notificationType errorNotification) with ' +
      'a title, message and optional context / correlation id.',
    inputSchema: errorNotificationShape,
    handler: guard(errorNotificationShape, async (input, client) => {
      const data = await client.post('/api/v1/teams/notifications', {
        projectId: input.projectId,
        notificationType: 'errorNotification',
        payload: {
          title: input.title,
          message: input.message,
          ...(input.context ? { context: input.context } : {}),
          ...(input.correlationId ? { correlationId: input.correlationId } : {}),
        },
      });
      return okResult(data);
    }),
  },
  {
    name: 'get_approval_status',
    description:
      'Look up the current status of an approval request by its key. Returns ' +
      'requestKey, status, decidedBy, decidedAt and comment, or an error if the ' +
      'key is unknown.',
    inputSchema: approvalKeyShape,
    handler: guard(approvalKeyShape, async (input, client) => {
      const data = await client.get(
        `/api/v1/teams/approvals/${encodeURIComponent(input.approvalRequestKey)}`,
      );
      return okResult(data);
    }),
  },
  {
    name: 'get_pending_human_response',
    description:
      'List approval requests still awaiting a human (status Pending Review). ' +
      'Optionally filter by projectId.',
    inputSchema: pendingShape,
    handler: guard(pendingShape, async (input, client) => {
      const query = input.projectId
        ? `?projectId=${encodeURIComponent(input.projectId)}`
        : '';
      const data = await client.get(`/api/v1/teams/pending${query}`);
      return okResult(data);
    }),
  },
  {
    name: 'request_human_clarification',
    description:
      'Send a clarification card asking a human a question about a document ' +
      '(notificationType clarification). Documented simplification: this sends ' +
      'a card; threaded clarification tracking is a later phase.',
    inputSchema: clarificationShape,
    handler: guard(clarificationShape, async (input, client) => {
      const data = await client.post('/api/v1/teams/notifications', {
        projectId: input.projectId,
        notificationType: 'clarification',
        payload: {
          title: input.title,
          documentTitle: input.documentTitle,
          question: input.question,
          askedBy: input.askedBy,
          ...(input.documentUrl ? { documentUrl: input.documentUrl } : {}),
        },
      });
      return okResult(data);
    }),
  },
  {
    name: 'get_clarification_response',
    description:
      'Check whether a clarification has been answered, by approval key. Returns ' +
      'requestKey, status and comment; status "Clarification Required" means the ' +
      'question is still open. Documented simplification over the get_* read API.',
    inputSchema: approvalKeyShape,
    handler: guard(approvalKeyShape, async (input, client) => {
      const data = await client.get<{
        requestKey: string;
        status: string;
        comment: string | null;
      }>(`/api/v1/teams/approvals/${encodeURIComponent(input.approvalRequestKey)}`);
      return okResult({
        requestKey: data.requestKey,
        status: data.status,
        comment: data.comment,
        open: data.status === 'Clarification Required',
      });
    }),
  },
  {
    name: 'get_workflow_state',
    description:
      'Read the workflow checkpoint for a project: the last decided stage, its ' +
      'status and the approval request that decided it. Event-driven — use this ' +
      'to resume after a restart instead of polling approval statuses.',
    inputSchema: workflowStateShape,
    handler: guard(workflowStateShape, async (input, client) => {
      const data = await client.get(
        `/api/v1/teams/workflow/${encodeURIComponent(input.projectId)}`,
      );
      return okResult(data);
    }),
  },
];

/** Tool names, in registry order. */
export const TOOL_NAMES = tools.map((t) => t.name);
