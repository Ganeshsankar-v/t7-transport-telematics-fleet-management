/**
 * Failure-recovery orchestration — shared types and the pure state machine.
 *
 * See ADR-003. One `recovery_event` row is the source of truth for a single
 * failure's lifecycle. The status set and the allowed transitions below are the
 * contract; the service enforces them (an illegal transition throws and is
 * never written, so no stage is marked complete without a recorded,
 * evidence-carrying transition).
 */

/** The recovery lifecycle statuses (request §5). */
export const RECOVERY_STATUSES = [
  'DETECTED',
  'ANALYZING',
  'DEV_IN_PROGRESS',
  'DEV_COMPLETED',
  'QA_IN_PROGRESS',
  'QA_PASSED',
  'DEVOPS_IN_PROGRESS',
  'DEPLOYMENT_READY',
  'APPROVAL_PENDING',
  'APPROVED',
  'COMPLETED',
  // branch / terminal
  'QA_FAILED',
  'BUILD_FAILED',
  'BLOCKED',
  'ESCALATED',
] as const;
export type RecoveryStatus = (typeof RECOVERY_STATUSES)[number];

/** Classes of failure the orchestration recognises (request §3). */
export const FAILURE_TYPES = [
  'docker_build',
  'dependency',
  'compile',
  'unit_test',
  'integration',
  'security',
  'ci_cd',
  'deployment',
  'health_check',
] as const;
export type FailureType = (typeof FAILURE_TYPES)[number];

/** Where the failure event originated. */
export const FAILURE_SOURCES = ['ci', 'local', 'deploy', 'health'] as const;
export type FailureSource = (typeof FAILURE_SOURCES)[number];

/** Pod role codes that own a recovery stage. */
export type ResponsibleRole = 'DEV' | 'QA' | 'OPS';

/** Default cap on automated recovery attempts (request §7). Never raised silently. */
export const DEFAULT_MAX_ATTEMPTS = 3;

/** Terminal statuses — no further transition is allowed. */
export const TERMINAL_STATUSES: readonly RecoveryStatus[] = [
  'COMPLETED',
  'ESCALATED',
];

/**
 * Allowed transitions. A transition not listed here is rejected. This is the
 * single place the lifecycle is defined; keep it in sync with ADR-003.
 */
export const RECOVERY_TRANSITIONS: Record<RecoveryStatus, RecoveryStatus[]> = {
  DETECTED: ['ANALYZING', 'BLOCKED', 'ESCALATED'],
  ANALYZING: ['DEV_IN_PROGRESS', 'BUILD_FAILED', 'BLOCKED', 'ESCALATED'],
  DEV_IN_PROGRESS: ['DEV_COMPLETED', 'BUILD_FAILED', 'BLOCKED', 'ESCALATED'],
  DEV_COMPLETED: ['QA_IN_PROGRESS', 'ESCALATED'],
  QA_IN_PROGRESS: ['QA_PASSED', 'QA_FAILED', 'ESCALATED'],
  QA_PASSED: ['DEVOPS_IN_PROGRESS', 'ESCALATED'],
  DEVOPS_IN_PROGRESS: [
    'DEPLOYMENT_READY',
    'BUILD_FAILED',
    'BLOCKED',
    'ESCALATED',
  ],
  DEPLOYMENT_READY: ['APPROVAL_PENDING', 'ESCALATED'],
  APPROVAL_PENDING: ['APPROVED', 'BLOCKED', 'ESCALATED'],
  APPROVED: ['COMPLETED'],
  // Branch states loop back to DEV (a retry) or escalate.
  QA_FAILED: ['DEV_IN_PROGRESS', 'ESCALATED'],
  BUILD_FAILED: ['DEV_IN_PROGRESS', 'ESCALATED'],
  BLOCKED: ['ANALYZING', 'DEV_IN_PROGRESS', 'ESCALATED'],
  // Terminal.
  COMPLETED: [],
  ESCALATED: [],
};

/** A transition INTO DEV_IN_PROGRESS from one of these is a retry (counts). */
export const RETRY_SOURCE_STATUSES: readonly RecoveryStatus[] = [
  'QA_FAILED',
  'BUILD_FAILED',
];

export function isTransitionAllowed(
  from: RecoveryStatus,
  to: RecoveryStatus,
): boolean {
  return RECOVERY_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isTerminal(status: RecoveryStatus): boolean {
  return TERMINAL_STATUSES.includes(status);
}

/**
 * The 11 Teams events (request §8), mapped to the status that fires each one.
 * Used by the notification service so one status change emits one named event.
 */
export const STATUS_NOTIFICATION: Partial<
  Record<RecoveryStatus, { event: string; title: string }>
> = {
  DETECTED: { event: 'failureDetected', title: 'Failure detected' },
  ANALYZING: { event: 'rootCauseIdentified', title: 'Root cause identified' },
  DEV_IN_PROGRESS: { event: 'devTriggered', title: 'Developer fix triggered' },
  DEV_COMPLETED: { event: 'devCompleted', title: 'Developer fix completed' },
  QA_IN_PROGRESS: { event: 'qaStarted', title: 'QA verification started' },
  QA_PASSED: { event: 'qaPassed', title: 'QA passed' },
  QA_FAILED: { event: 'qaFailed', title: 'QA failed — returned to developer' },
  DEVOPS_IN_PROGRESS: { event: 'devopsStarted', title: 'DevOps validation started' },
  DEPLOYMENT_READY: { event: 'deploymentReady', title: 'Deployment readiness reached' },
  APPROVAL_PENDING: { event: 'approvalRequired', title: 'Approval required' },
  ESCALATED: { event: 'manualIntervention', title: 'Manual intervention required' },
  COMPLETED: { event: 'workflowCompleted', title: 'Recovery workflow completed' },
};
