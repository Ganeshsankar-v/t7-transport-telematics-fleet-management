import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { QueueService } from '../queue/queue.service';
import { TeamsApprovalService } from './teams-approval.service';
import { WORKFLOW_DECISION_QUEUE } from './teams-workflow.types';

/**
 * Pure unit test — the DataSource is mocked. transaction(cb) runs cb against a
 * mocked EntityManager so the update + audit insert are exercised without a DB.
 * The queue is a spy: decide() must enqueue the workflow.decision event after
 * the transaction, with a singletonKey deduplicating repeat enqueues.
 */
describe('TeamsApprovalService', () => {
  let approvalRepo: { findOne: jest.Mock };
  let versionRepo: { findOne: jest.Mock };
  let manager: {
    update: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
  };
  let queue: { enqueue: jest.Mock };
  let dataSource: DataSource;
  let service: TeamsApprovalService;

  const pending = {
    id: 'ar-uuid-1',
    requestKey: 'AR-001',
    documentVersionId: 'dv-1',
    projectId: 'p-1',
    assignedToId: 'u-1',
    status: 'Pending Review',
  };

  beforeEach(() => {
    approvalRepo = { findOne: jest.fn().mockResolvedValue({ ...pending }) };
    versionRepo = {
      findOne: jest
        .fn()
        .mockResolvedValue({ id: 'dv-1', version: 'v1.0', contentHash: 'h1' }),
    };
    manager = {
      update: jest.fn().mockResolvedValue(undefined),
      create: jest.fn((_e, v) => v),
      save: jest.fn().mockResolvedValue(undefined),
    };
    dataSource = {
      getRepository: jest.fn((entity: { name: string }) => {
        if (entity.name === 'ApprovalRequest') return approvalRepo;
        if (entity.name === 'DocumentVersion') return versionRepo;
        return { findOne: jest.fn() };
      }),
      transaction: jest.fn((cb: (m: unknown) => Promise<unknown>) =>
        cb(manager),
      ),
    } as unknown as DataSource;
    queue = { enqueue: jest.fn().mockResolvedValue('job-1') };
    service = new TeamsApprovalService(
      dataSource,
      queue as unknown as QueueService,
    );
  });

  it.each([
    ['approve', 'Approved', undefined, 'next'],
    ['reject', 'Rejected', 'no', undefined],
    ['changes', 'Changes Requested', 'fix', undefined],
    ['question', 'Clarification Required', 'why', undefined],
    ['hold', 'On Hold', 'wait', undefined],
  ] as const)(
    '%s -> %s and writes a human audit row',
    async (verb, expectedStatus, comment, nextStage) => {
      const res = await service.decide({
        approvalRequestId: 'ar-uuid-1',
        verb,
        appUserId: 'u-1',
        comment,
      });
      expect(res).toEqual({
        approvalRequestId: 'ar-uuid-1',
        status: expectedStatus,
        nextStage,
      });
      expect(manager.update).toHaveBeenCalledWith(
        expect.anything(),
        'ar-uuid-1',
        expect.objectContaining({ status: expectedStatus, decidedById: 'u-1' }),
      );
      // audit row saved with action teams.<verb>, actorType human
      expect(manager.save).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          actorType: 'human',
          action: `teams.${verb}`,
          entityType: 'approval_request',
          entityId: 'ar-uuid-1',
        }),
      );
    },
  );

  it('throws NotFound when the request does not exist', async () => {
    approvalRepo.findOne.mockResolvedValue(null);
    await expect(
      service.decide({ approvalRequestId: 'x', verb: 'approve', appUserId: 'u' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws Conflict (already <status>) when not Pending Review', async () => {
    approvalRepo.findOne.mockResolvedValue({ ...pending, status: 'Approved' });
    await expect(
      service.decide({
        approvalRequestId: 'ar-uuid-1',
        verb: 'approve',
        appUserId: 'u-1',
      }),
    ).rejects.toThrow('already Approved');
  });

  it('throws BadRequest when a reason-requiring verb has no comment', async () => {
    await expect(
      service.decide({
        approvalRequestId: 'ar-uuid-1',
        verb: 'reject',
        appUserId: 'u-1',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(manager.update).not.toHaveBeenCalled();
  });

  it('throws Conflict (superseded) when documentVersion does not match', async () => {
    await expect(
      service.decide({
        approvalRequestId: 'ar-uuid-1',
        verb: 'approve',
        appUserId: 'u-1',
        documentVersion: 'v2.0',
      }),
    ).rejects.toThrow('superseded');
  });

  it('throws Conflict (superseded) when contentHash does not match', async () => {
    await expect(
      service.decide({
        approvalRequestId: 'ar-uuid-1',
        verb: 'approve',
        appUserId: 'u-1',
        contentHash: 'other',
      }),
    ).rejects.toThrow('superseded');
  });

  it('enqueues workflow.decision after the decision, keyed by id+status', async () => {
    await service.decide({
      approvalRequestId: 'ar-uuid-1',
      verb: 'approve',
      appUserId: 'u-1',
    });

    expect(queue.enqueue).toHaveBeenCalledWith(
      WORKFLOW_DECISION_QUEUE,
      { approvalRequestId: 'ar-uuid-1' },
      expect.objectContaining({ singletonKey: 'ar-uuid-1:Approved' }),
    );
  });

  it('does not enqueue when the decision is refused', async () => {
    approvalRepo.findOne.mockResolvedValue({ ...pending, status: 'Approved' });
    await expect(
      service.decide({
        approvalRequestId: 'ar-uuid-1',
        verb: 'approve',
        appUserId: 'u-1',
      }),
    ).rejects.toThrow('already Approved');
    expect(queue.enqueue).not.toHaveBeenCalled();
  });

  it('an enqueue failure is logged, never thrown — the decision stands', async () => {
    queue.enqueue.mockRejectedValue(new Error('boss down'));

    const res = await service.decide({
      approvalRequestId: 'ar-uuid-1',
      verb: 'approve',
      appUserId: 'u-1',
    });

    expect(res.status).toBe('Approved');
    expect(manager.update).toHaveBeenCalled();
  });

  it('works without a queue (optional dependency for legacy wiring)', async () => {
    const bare = new TeamsApprovalService(dataSource);
    const res = await bare.decide({
      approvalRequestId: 'ar-uuid-1',
      verb: 'approve',
      appUserId: 'u-1',
    });
    expect(res.status).toBe('Approved');
  });

  it('accepts a matching version + hash', async () => {
    const res = await service.decide({
      approvalRequestId: 'ar-uuid-1',
      verb: 'approve',
      appUserId: 'u-1',
      documentVersion: 'v1.0',
      contentHash: 'h1',
    });
    expect(res.status).toBe('Approved');
  });
});
