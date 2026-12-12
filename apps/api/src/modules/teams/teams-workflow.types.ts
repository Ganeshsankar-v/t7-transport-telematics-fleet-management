/** pg-boss queue name for decision-driven workflow events. */
export const WORKFLOW_DECISION_QUEUE = 'workflow.decision';

/** Retry policy for workflow decision jobs (exponential backoff). */
export const WORKFLOW_DECISION_RETRY = {
  retryLimit: 5,
  retryDelay: 5, // seconds
  retryBackoff: true,
};

/** Payload of a workflow decision job. */
export interface WorkflowDecisionJob {
  /** approval_requests.id whose decision triggered the event. */
  approvalRequestId: string;
}
