import { NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TeamsGateway } from './interfaces/teams-gateway';
import { TeamsApprovalService } from './teams-approval.service';
import { TeamsChannelService } from './teams-channel.service';
import { TeamsInteractionService } from './teams-interaction.service';

/**
 * Pure unit test — DataSource/repos/gateway/channels/approvals all mocked. No
 * DB. Covers happy approve, unauthorized user, and idempotent redelivery.
 */
describe('TeamsInteractionService', () => {
  let interactionRepo: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    update: jest.Mock;
  };
  let approvalRepo: { findOne: jest.Mock };
  let versionRepo: { findOne: jest.Mock };
  let projectRoleRepo: { findOne: jest.Mock };
  let channels: { resolveAppUser: jest.Mock };
  let approvals: { decide: jest.Mock };
  let gateway: { updateMessage: jest.Mock; sendMessage: jest.Mock };
  let service: TeamsInteractionService;

  const request = {
    id: 'ar-1',
    requestKey: 'AR-001',
    documentVersionId: 'dv-1',
    projectId: 'p-1',
    assignedToId: 'u-1',
    status: 'Pending Review',
    decidedById: null,
  };

  const cardActivity = {
    type: 'invoke',
    name: 'adaptiveCard/action',
    id: 'activity-123',
    from: { id: 'teams-user-A' },
    conversation: { id: 'conv-1' },
    replyToId: 'msg-1',
    value: {
      action: {
        data: { approvalRequestId: 'ar-1', verb: 'approve', reviewComment: '' },
      },
    },
  };

  function buildDataSource(): DataSource {
    return {
      getRepository: jest.fn((entity: { name: string }) => {
        switch (entity.name) {
          case 'TeamsInteraction':
            return interactionRepo;
          case 'ApprovalRequest':
            return approvalRepo;
          case 'DocumentVersion':
            return versionRepo;
          case 'ProjectRole':
            return projectRoleRepo;
          default:
            return { findOne: jest.fn() };
        }
      }),
    } as unknown as DataSource;
  }

  beforeEach(() => {
    interactionRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((v) => v),
      save: jest.fn((v) => Promise.resolve({ id: 'int-1', ...v })),
      update: jest.fn().mockResolvedValue(undefined),
    };
    approvalRepo = { findOne: jest.fn().mockResolvedValue({ ...request }) };
    versionRepo = {
      findOne: jest
        .fn()
        .mockResolvedValue({ id: 'dv-1', createdById: 'author-9' }),
    };
    projectRoleRepo = { findOne: jest.fn().mockResolvedValue(null) };
    channels = {
      resolveAppUser: jest
        .fn()
        .mockResolvedValue({ applicationUserId: 'u-1' }),
    };
    approvals = {
      decide: jest
        .fn()
        .mockResolvedValue({ approvalRequestId: 'ar-1', status: 'Approved', nextStage: 'next' }),
    };
    gateway = {
      updateMessage: jest.fn().mockResolvedValue(undefined),
      sendMessage: jest.fn(),
    };

    service = new TeamsInteractionService(
      buildDataSource(),
      gateway as unknown as TeamsGateway,
      channels as unknown as TeamsChannelService,
      approvals as unknown as TeamsApprovalService,
    );
  });

  it('happy approve: Processed, decide called, card refresh attempted', async () => {
    const res = await service.processCardAction(cardActivity);

    expect(res.status).toBe('Processed');
    expect(res.approvalStatus).toBe('Approved');
    expect(approvals.decide).toHaveBeenCalledTimes(1);
    expect(approvals.decide).toHaveBeenCalledWith(
      expect.objectContaining({ approvalRequestId: 'ar-1', verb: 'approve', appUserId: 'u-1' }),
    );
    // idempotency row inserted as Processed
    expect(interactionRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: 'activity-123',
        processingStatus: 'Processed',
      }),
    );
    // best-effort card refresh attempted against the replyToId
    expect(gateway.updateMessage).toHaveBeenCalledTimes(1);
  });

  it('authorizes an approver who is not the assignee', async () => {
    channels.resolveAppUser.mockResolvedValue({ applicationUserId: 'u-approver' });
    projectRoleRepo.findOne.mockResolvedValue({ id: 'pr-1', isApprover: true });

    const res = await service.processCardAction(cardActivity);
    expect(res.status).toBe('Processed');
    expect(approvals.decide).toHaveBeenCalledTimes(1);
  });

  it('unauthorized user (unmapped): Unauthorized interaction, decide NOT called', async () => {
    channels.resolveAppUser.mockRejectedValue(new NotFoundException());

    const res = await service.processCardAction(cardActivity);

    expect(res.status).toBe('Unauthorized');
    expect(approvals.decide).not.toHaveBeenCalled();
    expect(interactionRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ processingStatus: 'Unauthorized' }),
    );
  });

  it('unauthorized when mapped user is the document author', async () => {
    versionRepo.findOne.mockResolvedValue({ id: 'dv-1', createdById: 'u-1' });

    const res = await service.processCardAction(cardActivity);

    expect(res.status).toBe('Unauthorized');
    expect(approvals.decide).not.toHaveBeenCalled();
  });

  it('unauthorized when neither assignee nor approver', async () => {
    channels.resolveAppUser.mockResolvedValue({ applicationUserId: 'stranger' });
    projectRoleRepo.findOne.mockResolvedValue(null);

    const res = await service.processCardAction(cardActivity);

    expect(res.status).toBe('Unauthorized');
    expect(approvals.decide).not.toHaveBeenCalled();
  });

  it('duplicate idempotency key: returns prior, decide NOT re-run', async () => {
    interactionRepo.findOne.mockResolvedValue({
      id: 'int-prior',
      idempotencyKey: 'activity-123',
      approvalRequestId: 'ar-1',
      processingStatus: 'Processed',
    });

    const res = await service.processCardAction(cardActivity);

    expect(res.status).toBe('Duplicate');
    expect(res.approvalRequestId).toBe('ar-1');
    expect(approvals.decide).not.toHaveBeenCalled();
  });

  it('duplicate via unique-violation on insert: replays prior, decide at most once', async () => {
    // Pre-check misses, but the insert loses the race -> 23505.
    interactionRepo.findOne
      .mockResolvedValueOnce(null) // pre-check
      .mockResolvedValueOnce({
        id: 'int-prior',
        idempotencyKey: 'activity-123',
        approvalRequestId: 'ar-1',
        processingStatus: 'Processed',
      }); // post-violation lookup
    interactionRepo.save.mockRejectedValueOnce({ code: '23505' });

    const res = await service.processCardAction(cardActivity);

    expect(res.status).toBe('Duplicate');
    expect(approvals.decide).not.toHaveBeenCalled();
  });

  it('text command path approves via request key', async () => {
    const msgActivity = {
      type: 'message',
      id: 'activity-xyz',
      from: { id: 'teams-user-A' },
    };
    const res = await service.processTextCommand(msgActivity, {
      kind: 'command',
      verb: 'approve',
      requestKey: 'AR-001',
    });
    expect(res.status).toBe('Processed');
    expect(approvalRepo.findOne).toHaveBeenCalledWith({
      where: { requestKey: 'AR-001' },
    });
  });

  it('reads the verb from action.verb (standard Action.Execute location)', async () => {
    const stdActivity = {
      type: 'invoke',
      name: 'adaptiveCard/action',
      id: 'act-std',
      from: { id: 'teams-user-A' },
      value: { action: { verb: 'approve', data: { approvalRequestId: 'ar-1' } } },
    };
    const res = await service.processCardAction(stdActivity);
    expect(res.status).toBe('Processed');
    expect(approvals.decide).toHaveBeenCalledWith(
      expect.objectContaining({ verb: 'approve' }),
    );
  });

  it('rejects an unrecognized action verb cleanly, without touching the DB', async () => {
    const badActivity = {
      type: 'invoke',
      name: 'adaptiveCard/action',
      id: 'act-bad',
      from: { id: 'teams-user-A' },
      value: { action: { verb: 'frobnicate', data: {} } },
    };
    const res = await service.processCardAction(badActivity);
    expect(res.status).toBe('Rejected');
    expect(approvals.decide).not.toHaveBeenCalled();
    expect(interactionRepo.save).not.toHaveBeenCalled();
  });
});
