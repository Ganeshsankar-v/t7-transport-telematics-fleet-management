import { NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ReminderSweepService } from './reminder-sweep.service';
import { ReminderPolicy } from './reminder-policy';

/**
 * Pure unit test — DataSource, channel resolver and notification service are
 * all mocked (no DB, no pg-boss). Covers: age → correct stage, already-sent
 * stage skipped, decided / non-pending excluded, no-channel → skip not throw,
 * and a unique-violation on insert swallowed as a concurrent no-op.
 */
describe('ReminderSweepService', () => {
  const now = new Date('2026-01-10T12:00:00.000Z');
  const minutesAgo = (m: number) => new Date(now.getTime() - m * 60000);

  const policy: ReminderPolicy = {
    firstMinutes: 240,
    secondMinutes: 1440,
    escalationMinutes: 2880,
    overdueMinutes: 2880,
    sweepMinutes: 15,
  } as ReminderPolicy;

  let approvalsRepo: { find: jest.Mock };
  let remindersRepo: { findOne: jest.Mock; insert: jest.Mock };
  let channels: { resolveChannel: jest.Mock };
  let notifications: { sendNotification: jest.Mock };
  let service: ReminderSweepService;

  const request = (over: Partial<Record<string, unknown>> = {}) => ({
    id: 'AR-id-1',
    requestKey: 'AR-001',
    projectId: 'P-1',
    status: 'Pending Review',
    createdAt: minutesAgo(300),
    ...over,
  });

  beforeEach(() => {
    approvalsRepo = { find: jest.fn().mockResolvedValue([]) };
    remindersRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      insert: jest.fn().mockResolvedValue(undefined),
    };
    const dataSource = {
      getRepository: jest.fn((entity) => {
        // The approval repo is asked for first by the service.
        return (entity?.name ?? '').includes('Reminder')
          ? remindersRepo
          : approvalsRepo;
      }),
    } as unknown as DataSource;
    channels = {
      resolveChannel: jest
        .fn()
        .mockResolvedValue({ channelId: 'C-1', channelName: 'Reviews' }),
    };
    notifications = { sendNotification: jest.fn().mockResolvedValue({}) };
    service = new ReminderSweepService(
      dataSource,
      policy,
      channels as never,
      notifications as never,
    );
  });

  it('sends reminder_1 for a request past the first threshold only', async () => {
    approvalsRepo.find.mockResolvedValue([request({ createdAt: minutesAgo(300) })]);

    const { sent } = await service.sweep(now);

    expect(sent).toEqual([{ approvalRequestId: 'AR-id-1', stage: 'reminder_1' }]);
    expect(remindersRepo.insert).toHaveBeenCalledWith(
      expect.objectContaining({ stage: 'reminder_1', recipient: 'C-1' }),
    );
    expect(notifications.sendNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        notificationType: 'reminder',
        channelId: 'C-1',
      }),
    );
  });

  it('sends reminder_2 between the second and escalation thresholds', async () => {
    approvalsRepo.find.mockResolvedValue([request({ createdAt: minutesAgo(1500) })]);

    const { sent } = await service.sweep(now);

    expect(sent).toEqual([{ approvalRequestId: 'AR-id-1', stage: 'reminder_2' }]);
  });

  it('escalates (and marks overdue) past the escalation threshold', async () => {
    approvalsRepo.find.mockResolvedValue([request({ createdAt: minutesAgo(3000) })]);

    const { sent } = await service.sweep(now);

    expect(sent).toEqual([{ approvalRequestId: 'AR-id-1', stage: 'escalation' }]);
    expect(notifications.sendNotification).toHaveBeenCalledWith(
      expect.objectContaining({ notificationType: 'escalation' }),
    );
    // Escalation claims both the escalation and the overdue dedupe rows.
    const stages = remindersRepo.insert.mock.calls.map((c) => c[0].stage);
    expect(stages).toEqual(expect.arrayContaining(['escalation', 'overdue']));
  });

  it('sends nothing for a request below the first threshold', async () => {
    approvalsRepo.find.mockResolvedValue([request({ createdAt: minutesAgo(10) })]);

    const { sent } = await service.sweep(now);

    expect(sent).toEqual([]);
    expect(notifications.sendNotification).not.toHaveBeenCalled();
  });

  it('skips a stage already recorded (dedupe)', async () => {
    approvalsRepo.find.mockResolvedValue([request({ createdAt: minutesAgo(300) })]);
    remindersRepo.findOne.mockResolvedValue({ id: 'r-1', stage: 'reminder_1' });

    const { sent } = await service.sweep(now);

    expect(sent).toEqual([]);
    expect(remindersRepo.insert).not.toHaveBeenCalled();
    expect(notifications.sendNotification).not.toHaveBeenCalled();
  });

  it('excludes decided / non-pending requests (query filters by status)', async () => {
    // Only 'Pending Review' rows are selected, so the repo returns none here.
    approvalsRepo.find.mockResolvedValue([]);

    const { sent } = await service.sweep(now);

    expect(approvalsRepo.find).toHaveBeenCalledWith({
      where: { status: 'Pending Review' },
    });
    expect(sent).toEqual([]);
  });

  it('skips (does not throw) when no channel is mapped', async () => {
    approvalsRepo.find.mockResolvedValue([request({ createdAt: minutesAgo(300) })]);
    channels.resolveChannel.mockRejectedValue(
      new NotFoundException('no channel'),
    );

    const { sent } = await service.sweep(now);

    expect(sent).toEqual([]);
    expect(remindersRepo.insert).not.toHaveBeenCalled();
    expect(notifications.sendNotification).not.toHaveBeenCalled();
  });

  it('swallows a unique-violation on insert as a concurrent no-op', async () => {
    approvalsRepo.find.mockResolvedValue([request({ createdAt: minutesAgo(300) })]);
    remindersRepo.insert.mockRejectedValue({ code: '23505' });

    const { sent } = await service.sweep(now);

    expect(sent).toEqual([]);
    expect(notifications.sendNotification).not.toHaveBeenCalled();
  });
});
