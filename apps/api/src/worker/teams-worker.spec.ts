import { QueueService } from '../modules/queue/queue.service';
import { TeamsDeliveryHandler } from '../modules/teams/delivery/teams-delivery.handler';
import { TEAMS_DELIVERY_QUEUE } from '../modules/teams/delivery/teams-delivery.types';
import { TeamsWorkflowService } from '../modules/teams/teams-workflow.service';
import { WORKFLOW_DECISION_QUEUE } from '../modules/teams/teams-workflow.types';
import { ReminderPolicy } from '../modules/reminders/reminder-policy';
import { ReminderSweepService } from '../modules/reminders/reminder-sweep.service';
import { REMINDER_SWEEP_QUEUE, startTeamsWorker } from './teams-worker';

/**
 * Unit test of the worker bootstrap on a fully mocked boss/app — no pg-boss, no
 * DB. Asserts it registers the delivery worker, schedules + works the sweep
 * queue, wires handler.handle(job.data, retryCount) through the delivery worker,
 * runs sweep(now) when the sweep worker fires, and wires workflow decision jobs
 * to TeamsWorkflowService.onDecision.
 */
describe('startTeamsWorker', () => {
  let boss: {
    createQueue: jest.Mock;
    work: jest.Mock;
    schedule: jest.Mock;
  };
  let handler: { handle: jest.Mock };
  let sweepService: { sweep: jest.Mock };
  let workflowService: { onDecision: jest.Mock };
  let policy: { sweepMinutes: number };
  let app: { get: jest.Mock };

  beforeEach(() => {
    boss = {
      createQueue: jest.fn().mockResolvedValue(undefined),
      work: jest.fn().mockResolvedValue('w-id'),
      schedule: jest.fn().mockResolvedValue(undefined),
    };
    handler = { handle: jest.fn().mockResolvedValue(undefined) };
    sweepService = { sweep: jest.fn().mockResolvedValue({ sent: [] }) };
    workflowService = {
      onDecision: jest.fn().mockResolvedValue({ processed: true }),
    };
    policy = { sweepMinutes: 15 };

    const queue = { getBoss: jest.fn().mockResolvedValue(boss) };
    app = {
      get: jest.fn((token) => {
        if (token === QueueService) return queue;
        if (token === TeamsDeliveryHandler) return handler;
        if (token === ReminderSweepService) return sweepService;
        if (token === ReminderPolicy) return policy;
        if (token === TeamsWorkflowService) return workflowService;
        throw new Error('unexpected token');
      }),
    };
  });

  it('registers the delivery worker and schedules + works the sweep', async () => {
    await startTeamsWorker(app as never);

    const workedQueues = boss.work.mock.calls.map((c) => c[0]);
    expect(workedQueues).toContain(TEAMS_DELIVERY_QUEUE);
    expect(workedQueues).toContain(REMINDER_SWEEP_QUEUE);
    expect(workedQueues).toContain(WORKFLOW_DECISION_QUEUE);

    expect(boss.schedule).toHaveBeenCalledWith(
      REMINDER_SWEEP_QUEUE,
      '*/15 * * * *',
    );
    expect(boss.createQueue).toHaveBeenCalledWith(TEAMS_DELIVERY_QUEUE);
    expect(boss.createQueue).toHaveBeenCalledWith(REMINDER_SWEEP_QUEUE);
    expect(boss.createQueue).toHaveBeenCalledWith(WORKFLOW_DECISION_QUEUE);
  });

  it('wires workflow decision jobs to TeamsWorkflowService.onDecision', async () => {
    await startTeamsWorker(app as never);

    const workflowCall = boss.work.mock.calls.find(
      (c) => c[0] === WORKFLOW_DECISION_QUEUE,
    );
    const workflowWorker = workflowCall[workflowCall.length - 1];

    await workflowWorker([
      { data: { approvalRequestId: 'ar-1' } },
      { data: { approvalRequestId: 'ar-2' } },
    ]);

    expect(workflowService.onDecision).toHaveBeenCalledTimes(2);
    expect(workflowService.onDecision).toHaveBeenNthCalledWith(1, 'ar-1');
    expect(workflowService.onDecision).toHaveBeenNthCalledWith(2, 'ar-2');
  });

  it('wires the delivery handler to job.data with the pg-boss retryCount', async () => {
    await startTeamsWorker(app as never);

    const deliveryCall = boss.work.mock.calls.find(
      (c) => c[0] === TEAMS_DELIVERY_QUEUE,
    );
    const deliveryWorker = deliveryCall[deliveryCall.length - 1];

    await deliveryWorker([{ data: { messageId: 'M-1' }, retryCount: 2 }]);

    expect(handler.handle).toHaveBeenCalledWith({ messageId: 'M-1' }, 2);
  });

  it('runs the sweep with a fresh Date when the sweep worker fires', async () => {
    await startTeamsWorker(app as never);

    const sweepCall = boss.work.mock.calls.find(
      (c) => c[0] === REMINDER_SWEEP_QUEUE,
    );
    const sweepWorker = sweepCall[sweepCall.length - 1];

    await sweepWorker();

    expect(sweepService.sweep).toHaveBeenCalledTimes(1);
    expect(sweepService.sweep.mock.calls[0][0]).toBeInstanceOf(Date);
  });

  it('uses the policy sweep interval for the cron expression', async () => {
    policy.sweepMinutes = 30;

    await startTeamsWorker(app as never);

    expect(boss.schedule).toHaveBeenCalledWith(
      REMINDER_SWEEP_QUEUE,
      '*/30 * * * *',
    );
  });
});
