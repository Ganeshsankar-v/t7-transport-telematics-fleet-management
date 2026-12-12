import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { RecoveryEvent } from './entities/recovery-event.entity';
import { RecoveryNotificationService } from './recovery-notification.service';
import { RecoveryService } from './recovery.service';
import { RecoveryStatus } from './recovery.types';

/**
 * Pure unit test — the DataSource is mocked (one repo for RecoveryEvent, one
 * manager for the transaction) and the notification service is a spy; no DB, no
 * Teams. Covers idempotent ingress, the transition guard, the retry cap +
 * escalation, and that every state write emits exactly one audit row.
 */
describe('RecoveryService', () => {
  let eventRepo: { findOne: jest.Mock; find: jest.Mock };
  let manager: { create: jest.Mock; save: jest.Mock };
  let saved: Array<{ entity: string; value: Record<string, unknown> }>;
  let notifications: { notify: jest.Mock };
  let config: { get: jest.Mock };
  let service: RecoveryService;

  /** Build a recovery row in a given state for the advance() tests. */
  function row(overrides: Partial<RecoveryEvent> = {}): RecoveryEvent {
    return {
      id: 'rec-1',
      eventId: 'ci:repo:1:job',
      projectId: 'p-1',
      source: 'ci',
      failureType: 'unit_test',
      status: 'DETECTED',
      attempt: 0,
      maxAttempts: 3,
      responsibleRole: 'DEV',
      ticketRef: null,
      branchRef: null,
      prRef: null,
      summary: null,
      detail: null,
      createdAt: new Date(0),
      updatedAt: new Date(0),
      ...overrides,
    } as RecoveryEvent;
  }

  beforeEach(() => {
    saved = [];
    eventRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      find: jest.fn().mockResolvedValue([]),
    };
    manager = {
      create: jest.fn((_e: { name: string }, v: Record<string, unknown>) => v),
      save: jest.fn((entity: { name: string }, v?: Record<string, unknown>) => {
        // typeorm manager.save(entity, value) OR save(value) — the service
        // calls create() first, so here we just echo the value back.
        const value = (v ?? entity) as Record<string, unknown>;
        saved.push({ entity: entity?.name ?? 'value', value });
        return Promise.resolve(value);
      }),
    };
    notifications = { notify: jest.fn().mockResolvedValue(undefined) };
    config = { get: jest.fn().mockReturnValue(undefined) };

    const dataSource = {
      getRepository: jest.fn((entity: { name: string }) => {
        if (entity.name === 'RecoveryEvent') return eventRepo;
        throw new Error(`unexpected repo ${entity.name}`);
      }),
      transaction: jest.fn((cb: (m: unknown) => Promise<unknown>) =>
        cb(manager),
      ),
    };

    service = new RecoveryService(
      dataSource as unknown as DataSource,
      notifications as unknown as RecoveryNotificationService,
      config as unknown as ConfigService,
    );
  });

  describe('ingest', () => {
    it('creates a DETECTED event with an audit row and notifies once', async () => {
      const result = await service.ingest({
        eventId: 'ci:repo:1:job',
        projectId: 'p-1',
        source: 'ci',
        failureType: 'unit_test',
      });

      expect(result.status).toBe('DETECTED');
      expect(result.attempt).toBe(0);
      expect(result.responsibleRole).toBe('DEV');
      // one event save + one audit save
      expect(manager.save).toHaveBeenCalledTimes(2);
      expect(saved.some((s) => s.value.action === 'recovery.detected')).toBe(
        true,
      );
      expect(notifications.notify).toHaveBeenCalledTimes(1);
      expect(notifications.notify).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'DETECTED' }),
        'DETECTED',
      );
    });

    it('is idempotent on eventId — a duplicate returns the existing event, no new write', async () => {
      const existing = row({ id: 'rec-9', status: 'DEV_IN_PROGRESS' });
      eventRepo.findOne.mockResolvedValueOnce(existing);

      const result = await service.ingest({
        eventId: 'ci:repo:1:job',
        source: 'ci',
        failureType: 'unit_test',
      });

      expect(result).toBe(existing);
      expect(manager.save).not.toHaveBeenCalled();
      expect(notifications.notify).not.toHaveBeenCalled();
    });

    it('caps maxAttempts at the governance default even if env sets it higher', async () => {
      config.get.mockReturnValue('10');
      const result = await service.ingest({
        eventId: 'e1',
        source: 'ci',
        failureType: 'compile',
      });
      expect(result.maxAttempts).toBe(3);
    });

    it('falls back to the default cap when env is unset or invalid', async () => {
      config.get.mockReturnValue('not-a-number');
      const result = await service.ingest({
        eventId: 'e2',
        source: 'local',
        failureType: 'compile',
      });
      expect(result.maxAttempts).toBe(3);
    });
  });

  describe('advance', () => {
    it('performs a legal transition and records an audit row', async () => {
      eventRepo.findOne.mockResolvedValueOnce(row({ status: 'DETECTED' }));

      const result = await service.advance('rec-1', {
        status: 'ANALYZING',
        evidence: 'RCA complete',
      });

      expect(result.status).toBe('ANALYZING');
      expect(saved.some((s) => s.value.action === 'recovery.analyzing')).toBe(
        true,
      );
      expect(notifications.notify).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'ANALYZING' }),
        'ANALYZING',
      );
    });

    it('rejects an illegal transition and writes nothing', async () => {
      eventRepo.findOne.mockResolvedValueOnce(row({ status: 'DETECTED' }));

      await expect(
        service.advance('rec-1', { status: 'QA_PASSED' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(manager.save).not.toHaveBeenCalled();
      expect(notifications.notify).not.toHaveBeenCalled();
    });

    it('rejects a transition out of a terminal state', async () => {
      eventRepo.findOne.mockResolvedValueOnce(row({ status: 'COMPLETED' }));

      await expect(
        service.advance('rec-1', { status: 'ANALYZING' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('throws NotFound for an unknown id', async () => {
      eventRepo.findOne.mockResolvedValueOnce(null);
      await expect(
        service.advance('nope', { status: 'ANALYZING' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('increments attempt on a QA_FAILED -> DEV_IN_PROGRESS retry', async () => {
      eventRepo.findOne.mockResolvedValueOnce(
        row({ status: 'QA_FAILED', attempt: 0, maxAttempts: 3 }),
      );

      const result = await service.advance('rec-1', {
        status: 'DEV_IN_PROGRESS',
      });

      expect(result.status).toBe('DEV_IN_PROGRESS');
      expect(result.attempt).toBe(1);
      expect(result.responsibleRole).toBe('DEV');
    });

    it('escalates instead of looping when a retry would exceed the cap', async () => {
      // attempt already at the cap; the next retry (would be attempt 4) escalates.
      eventRepo.findOne.mockResolvedValueOnce(
        row({ status: 'BUILD_FAILED', attempt: 3, maxAttempts: 3 }),
      );

      const result = await service.advance('rec-1', {
        status: 'DEV_IN_PROGRESS',
      });

      expect(result.status).toBe('ESCALATED');
      expect(result.attempt).toBe(4);
      expect(notifications.notify).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'ESCALATED' }),
        'ESCALATED',
      );
      expect(saved.some((s) => s.value.action === 'recovery.escalated')).toBe(
        true,
      );
    });

    it('stops at APPROVAL_PENDING — APPROVED/COMPLETED are explicit, never auto', async () => {
      // The machine allows DEPLOYMENT_READY -> APPROVAL_PENDING, but
      // APPROVAL_PENDING -> COMPLETED is NOT a legal direct transition
      // (must go through APPROVED).
      eventRepo.findOne.mockResolvedValueOnce(
        row({ status: 'APPROVAL_PENDING' }),
      );

      await expect(
        service.advance('rec-1', { status: 'COMPLETED' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('a notification failure does not fail the state write', async () => {
      eventRepo.findOne.mockResolvedValueOnce(row({ status: 'DETECTED' }));
      notifications.notify.mockRejectedValueOnce(new Error('teams down'));

      const result = await service.advance('rec-1', { status: 'ANALYZING' });
      expect(result.status).toBe('ANALYZING');
    });

    it('applies optional fix refs (branch/PR) on the transition', async () => {
      eventRepo.findOne.mockResolvedValueOnce(
        row({ status: 'DEV_IN_PROGRESS' }),
      );

      const result = await service.advance('rec-1', {
        status: 'DEV_COMPLETED',
        branchRef: 'fix/DEF-1-x',
        prRef: 'https://github.com/o/r/pull/7',
      });

      expect(result.branchRef).toBe('fix/DEF-1-x');
      expect(result.prRef).toBe('https://github.com/o/r/pull/7');
    });
  });

  describe('getById', () => {
    it('throws NotFound when missing', async () => {
      eventRepo.findOne.mockResolvedValueOnce(null);
      await expect(service.getById('x')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('list', () => {
    it('filters by project and status and caps the page', async () => {
      await service.list({ projectId: 'p-1', status: 'DETECTED' });
      expect(eventRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { projectId: 'p-1', status: 'DETECTED' as RecoveryStatus },
          take: 200,
          order: { createdAt: 'DESC' },
        }),
      );
    });
  });
});
