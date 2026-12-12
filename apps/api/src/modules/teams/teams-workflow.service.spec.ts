import { NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TeamsChannelService } from './teams-channel.service';
import { TeamsNotificationService } from './teams-notification.service';
import { TeamsWorkflowService } from './teams-workflow.service';
import { ProjectDeliveryModeProvider } from './workflow/project-delivery-mode.provider';
import { StageRoleProvider } from './workflow/stage-role.provider';
import { DEFAULT_STAGE_ROLE_MAP } from './workflow/stage-role.map';

/**
 * Pure unit test — the DataSource is mocked per entity and the notification
 * service is a spy; no DB, no Teams. Covers the outcome event text, the
 * checkpoint upsert + system audit row, the idempotent skip and the
 * notify-before-checkpoint ordering (a notify failure leaves no checkpoint,
 * so the pg-boss retry is not skipped).
 */
describe('TeamsWorkflowService', () => {
  const approval = {
    id: 'ar-1',
    requestKey: 'AR-104',
    documentVersionId: 'dv-1',
    projectId: 'p-1',
    status: 'Approved',
    decidedById: 'u-9',
  };

  let approvalRepo: { findOne: jest.Mock };
  let versionRepo: { findOne: jest.Mock };
  let documentRepo: { findOne: jest.Mock };
  let userRepo: { findOne: jest.Mock };
  let stateRepo: { findOne: jest.Mock };
  let roleRepo: { find: jest.Mock };
  let manager: { create: jest.Mock; save: jest.Mock };
  let notifications: { sendNotification: jest.Mock };
  let channels: { resolveReviewer: jest.Mock };
  let deliveryMode: { resolveMode: jest.Mock };
  let stageRoles: { roleForStage: jest.Mock };
  let service: TeamsWorkflowService;

  beforeEach(() => {
    approvalRepo = { findOne: jest.fn().mockResolvedValue({ ...approval }) };
    versionRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 'dv-1', documentId: 'd-1' }),
    };
    documentRepo = {
      findOne: jest
        .fn()
        .mockResolvedValue({ id: 'd-1', docKey: 'SS-BRD-001', docType: 'BRD' }),
    };
    userRepo = {
      findOne: jest.fn((opts: { where: { id: string } }) =>
        Promise.resolve(
          opts.where.id === 'u-9'
            ? { id: 'u-9', displayName: 'Priya' }
            : { id: opts.where.id, displayName: 'Arun' },
        ),
      ),
    };
    stateRepo = { findOne: jest.fn().mockResolvedValue(null) };
    roleRepo = {
      find: jest.fn().mockResolvedValue([{ userId: 'u-2', isApprover: true }]),
    };
    manager = { create: jest.fn((_e, v) => v), save: jest.fn((_e, v) => v) };
    notifications = {
      sendNotification: jest
        .fn()
        .mockResolvedValue({ messageId: 'M-1', status: 'Queued' }),
    };
    channels = { resolveReviewer: jest.fn().mockResolvedValue({}) };
    // Default: solo — the additive handover path stays off unless a test opts in.
    deliveryMode = { resolveMode: jest.fn().mockResolvedValue('solo') };
    stageRoles = {
      roleForStage: jest.fn(
        (stage: string) => DEFAULT_STAGE_ROLE_MAP[stage] ?? null,
      ),
    };

    const dataSource = {
      getRepository: jest.fn((entity: { name: string }) => {
        if (entity.name === 'ApprovalRequest') return approvalRepo;
        if (entity.name === 'DocumentVersion') return versionRepo;
        if (entity.name === 'Document') return documentRepo;
        if (entity.name === 'User') return userRepo;
        if (entity.name === 'WorkflowState') return stateRepo;
        if (entity.name === 'ProjectRole') return roleRepo;
        throw new Error(`unexpected repo ${entity.name}`);
      }),
      transaction: jest.fn((cb: (m: unknown) => Promise<unknown>) =>
        cb(manager),
      ),
    } as unknown as DataSource;

    service = new TeamsWorkflowService(
      dataSource,
      notifications as unknown as TeamsNotificationService,
      channels as unknown as TeamsChannelService,
      deliveryMode as unknown as ProjectDeliveryModeProvider,
      stageRoles as unknown as StageRoleProvider,
    );
  });

  it('approved: sends the DECISION event with the next stage unlocked', async () => {
    const res = await service.onDecision('ar-1');

    expect(res).toEqual({ processed: true });
    expect(notifications.sendNotification).toHaveBeenCalledWith({
      projectId: 'p-1',
      notificationType: 'generalNotification',
      payload: {
        title: 'DECISION: SS-BRD-001 Approved',
        text: 'DECISION: SS-BRD-001 Approved by Priya — next stage FRD unlocked',
      },
    });
  });

  it('upserts the checkpoint and writes a system audit row', async () => {
    await service.onDecision('ar-1');

    // Insert path (no existing row): a new WorkflowState is created and saved.
    expect(manager.save).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        projectId: 'p-1',
        currentStage: 'BRD',
        stageStatus: 'Approved',
        approvalRequestId: 'ar-1',
      }),
    );
    expect(manager.save).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        actorType: 'system',
        action: 'workflow.stage-decided',
        entityType: 'approval_request',
        entityId: 'ar-1',
      }),
    );
  });

  it('updates the existing per-project row instead of inserting', async () => {
    stateRepo.findOne.mockResolvedValue({
      id: 'ws-1',
      projectId: 'p-1',
      currentStage: 'SCOPE',
      stageStatus: 'Approved',
      approvalRequestId: 'ar-0',
    });

    await service.onDecision('ar-1');

    expect(manager.save).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        id: 'ws-1',
        currentStage: 'BRD',
        stageStatus: 'Approved',
        approvalRequestId: 'ar-1',
      }),
    );
  });

  it('rejected: event says halted', async () => {
    approvalRepo.findOne.mockResolvedValue({ ...approval, status: 'Rejected' });

    await service.onDecision('ar-1');

    expect(notifications.sendNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          text: 'DECISION: SS-BRD-001 Rejected by Priya — halted',
        }),
      }),
    );
  });

  it('changes requested: event says correction required', async () => {
    approvalRepo.findOne.mockResolvedValue({
      ...approval,
      status: 'Changes Requested',
    });

    await service.onDecision('ar-1');

    expect(notifications.sendNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          text: 'DECISION: SS-BRD-001 Changes Requested by Priya — correction required',
        }),
      }),
    );
  });

  it('SRS approval unlocks HLD/LLD (next-stage map)', async () => {
    documentRepo.findOne.mockResolvedValue({
      id: 'd-1',
      docKey: 'SS-SRS-001',
      docType: 'SRS',
    });

    await service.onDecision('ar-1');

    expect(notifications.sendNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          text: 'DECISION: SS-SRS-001 Approved by Priya — next stage HLD/LLD unlocked',
        }),
      }),
    );
  });

  it('is idempotent: skips when the checkpoint already records this decision', async () => {
    stateRepo.findOne.mockResolvedValue({
      id: 'ws-1',
      projectId: 'p-1',
      currentStage: 'BRD',
      stageStatus: 'Approved',
      approvalRequestId: 'ar-1',
    });

    const res = await service.onDecision('ar-1');

    expect(res).toEqual({ processed: false });
    expect(notifications.sendNotification).not.toHaveBeenCalled();
    expect(manager.save).not.toHaveBeenCalled();
  });

  it('skips an unknown or still-pending approval without throwing', async () => {
    approvalRepo.findOne.mockResolvedValue(null);
    await expect(service.onDecision('nope')).resolves.toEqual({
      processed: false,
    });

    approvalRepo.findOne.mockResolvedValue({
      ...approval,
      status: 'Pending Review',
    });
    await expect(service.onDecision('ar-1')).resolves.toEqual({
      processed: false,
    });
    expect(notifications.sendNotification).not.toHaveBeenCalled();
  });

  it('a notify failure throws BEFORE the checkpoint is written (boss retries)', async () => {
    notifications.sendNotification.mockRejectedValue(new Error('teams down'));

    await expect(service.onDecision('ar-1')).rejects.toThrow('teams down');
    expect(manager.save).not.toHaveBeenCalled();
  });

  // ADR-002 — additive Team-Mode role-transition handover notification.
  describe('Team-Mode handover (ADR-002)', () => {
    // FRD approval advances FRD (RA) -> SRS (SA): a genuine role change.
    const asFrd = () =>
      documentRepo.findOne.mockResolvedValue({
        id: 'd-1',
        docKey: 'SS-FRD-001',
        docType: 'FRD',
      });

    it('team mode + role change: sends the DECISION event AND a handover', async () => {
      asFrd();
      deliveryMode.resolveMode.mockResolvedValue('team');

      const res = await service.onDecision('ar-1');

      expect(res).toEqual({ processed: true });
      expect(notifications.sendNotification).toHaveBeenCalledTimes(2);
      expect(notifications.sendNotification).toHaveBeenNthCalledWith(2, {
        projectId: 'p-1',
        notificationType: 'generalNotification',
        payload: {
          title: 'HANDOVER: SRS → SA',
          text:
            'HANDOVER: SS-FRD-001 approved — FRD (RA) handed over to ' +
            'SRS (SA). Next reviewer: Arun.',
        },
      });
      expect(roleRepo.find).toHaveBeenCalledWith({
        where: { projectId: 'p-1', role: 'SA' },
        order: { isApprover: 'DESC' },
      });
    });

    it('team mode + same role: no handover (BRD -> FRD are both RA)', async () => {
      // documentRepo default is BRD; BRD (RA) -> FRD (RA) is not a role change.
      deliveryMode.resolveMode.mockResolvedValue('team');

      await service.onDecision('ar-1');

      expect(notifications.sendNotification).toHaveBeenCalledTimes(1);
      expect(roleRepo.find).not.toHaveBeenCalled();
    });

    it('solo mode + role change: no handover (existing workflow only)', async () => {
      asFrd();
      deliveryMode.resolveMode.mockResolvedValue('solo');

      await service.onDecision('ar-1');

      expect(notifications.sendNotification).toHaveBeenCalledTimes(1);
      expect(roleRepo.find).not.toHaveBeenCalled();
    });

    it('non-approval decision: no handover even on a role-change stage', async () => {
      asFrd();
      approvalRepo.findOne.mockResolvedValue({
        ...approval,
        status: 'Changes Requested',
      });
      deliveryMode.resolveMode.mockResolvedValue('team');

      await service.onDecision('ar-1');

      expect(notifications.sendNotification).toHaveBeenCalledTimes(1);
      expect(deliveryMode.resolveMode).not.toHaveBeenCalled();
    });

    it('team mode but no Teams-mapped member: sends DECISION only, no throw', async () => {
      asFrd();
      deliveryMode.resolveMode.mockResolvedValue('team');
      channels.resolveReviewer.mockRejectedValue(new Error('no mapping'));

      const res = await service.onDecision('ar-1');

      expect(res).toEqual({ processed: true });
      expect(notifications.sendNotification).toHaveBeenCalledTimes(1);
    });

    it('a handover send failure is swallowed: DECISION + checkpoint still succeed', async () => {
      asFrd();
      deliveryMode.resolveMode.mockResolvedValue('team');
      notifications.sendNotification
        .mockResolvedValueOnce({ messageId: 'M-1', status: 'Queued' }) // DECISION
        .mockRejectedValueOnce(new Error('handover delivery down')); // handover

      const res = await service.onDecision('ar-1');

      expect(res).toEqual({ processed: true });
      // Checkpoint still written despite the handover failure.
      expect(manager.save).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ currentStage: 'FRD', stageStatus: 'Approved' }),
      );
    });
  });

  describe('getState', () => {
    it('returns the checkpoint row for the project', async () => {
      const row = { id: 'ws-1', projectId: 'p-1', currentStage: 'BRD' };
      stateRepo.findOne.mockResolvedValue(row);
      await expect(service.getState('p-1')).resolves.toBe(row);
      expect(stateRepo.findOne).toHaveBeenCalledWith({
        where: { projectId: 'p-1' },
      });
    });

    it('404s when no state is recorded yet', async () => {
      stateRepo.findOne.mockResolvedValue(null);
      await expect(service.getState('p-404')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });
});
