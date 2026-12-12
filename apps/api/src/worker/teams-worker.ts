import { Logger } from '@nestjs/common';
import type { INestApplicationContext } from '@nestjs/common';
import type PgBoss from 'pg-boss';
import { TeamsDeliveryHandler } from '../modules/teams/delivery/teams-delivery.handler';
import {
  TEAMS_DELIVERY_QUEUE,
  TEAMS_DELIVERY_RETRY,
  TeamsDeliveryJob,
} from '../modules/teams/delivery/teams-delivery.types';
import { QueueService } from '../modules/queue/queue.service';
import { TeamsWorkflowService } from '../modules/teams/teams-workflow.service';
import {
  WORKFLOW_DECISION_QUEUE,
  WorkflowDecisionJob,
} from '../modules/teams/teams-workflow.types';
import { ReminderPolicy } from '../modules/reminders/reminder-policy';
import { ReminderSweepService } from '../modules/reminders/reminder-sweep.service';

/** pg-boss queue name for the scheduled reminder sweep. */
export const REMINDER_SWEEP_QUEUE = 'teams.reminders.sweep';

const logger = new Logger('TeamsWorker');

/**
 * Starts the Teams queue worker: drains the delivery queue and runs the
 * reminder sweep on a cron schedule.
 *
 * MUST be called from main.ts AFTER app.listen — NEVER from a module lifecycle
 * hook — so the DI init path (and therefore the e2e boot test, which runs with
 * the DB on a dead port) never starts pg-boss. It is guarded by WORKER_ENABLED
 * in main.ts and is unit-testable by passing a mock app whose providers return
 * mock boss/handler/sweep.
 *
 * Registration:
 *  - boss.work(TEAMS_DELIVERY_QUEUE, { includeMetadata }) -> handler.handle(
 *    job.data, job.retryCount) with the Phase-2 retry options, so retryCount
 *    flows into the handler's dead-letter logic (pg-boss v10 hands the worker a
 *    batch of jobs, so we process each).
 *  - boss.schedule(sweep, '*&#47;N * * * *') + boss.work(sweep) -> sweep(now).
 */
export async function startTeamsWorker(
  app: INestApplicationContext,
): Promise<void> {
  const queue = app.get(QueueService);
  const handler = app.get(TeamsDeliveryHandler);
  const sweepService = app.get(ReminderSweepService);
  const policy = app.get(ReminderPolicy);
  const workflow = app.get(TeamsWorkflowService);

  const boss = await queue.getBoss();

  // Ensure the queues exist (idempotent in pg-boss v10) before binding workers.
  await ensureQueue(boss, TEAMS_DELIVERY_QUEUE);
  await ensureQueue(boss, REMINDER_SWEEP_QUEUE);
  await ensureQueue(boss, WORKFLOW_DECISION_QUEUE);

  // Delivery worker — process each job in the batch; pass pg-boss retryCount so
  // the handler's retry / dead-letter branch sees the right attempt number.
  await boss.work<TeamsDeliveryJob>(
    TEAMS_DELIVERY_QUEUE,
    { includeMetadata: true, ...TEAMS_DELIVERY_RETRY },
    async (jobs) => {
      for (const job of jobs) {
        await handler.handle(job.data, job.retryCount ?? 0);
      }
    },
  );

  // Reminder sweep — schedule it every REMINDER_SWEEP_MINUTES and process it.
  const cron = `*/${policy.sweepMinutes} * * * *`;
  await boss.schedule(REMINDER_SWEEP_QUEUE, cron);
  await boss.work(REMINDER_SWEEP_QUEUE, async () => {
    await sweepService.sweep(new Date());
  });

  // Workflow decision events — enqueued by TeamsApprovalService.decide() after
  // a decision commits; the workflow service notifies Teams and checkpoints
  // workflow_state (idempotent, so a pg-boss retry never duplicates the event).
  await boss.work<WorkflowDecisionJob>(WORKFLOW_DECISION_QUEUE, async (jobs) => {
    for (const job of jobs) {
      await workflow.onDecision(job.data.approvalRequestId);
    }
  });

  logger.log(
    `Teams worker registered: work(${TEAMS_DELIVERY_QUEUE}), ` +
      `schedule(${REMINDER_SWEEP_QUEUE}, '${cron}') + work(${REMINDER_SWEEP_QUEUE}), ` +
      `work(${WORKFLOW_DECISION_QUEUE})`,
  );
}

/** createQueue is idempotent in pg-boss v10; swallow "already exists" races. */
async function ensureQueue(boss: PgBoss, name: string): Promise<void> {
  try {
    await boss.createQueue(name);
  } catch (err) {
    logger.debug(
      `createQueue(${name}) skipped: ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }
}
