import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DecideApprovalDto } from './dto/decide-approval.dto';
import { TeamsApprovalService } from './teams-approval.service';
import { TeamsDashboardDecisionService } from './teams-dashboard-decision.service';

/**
 * Pure unit test — DataSource/repos/approvals mocked, no DB. Covers the
 * dashboard decision pipeline: user resolution (sub, email fallback,
 * unmapped), the shared authorization rule (author / stranger), Conflict
 * surfacing from decide(), and the recorded interaction row.
 */
describe('TeamsDashboardDecisionService', () => {
  let userRepo: { findOne: jest.Mock };
  let approvalRepo: { findOne: jest.Mock };
  let versionRepo: { findOne: jest.Mock };
  let projectRoleRepo: { findOne: jest.Mock };
  let interactionRepo: { create: jest.Mock; save: jest.Mock };
  let approvals: { decide: jest.Mock };
  let service: TeamsDashboardDecisionService;

  const request = {
    id: 'ar-1',
    requestKey: 'AR-001',
    documentVersionId: 'dv-1',
    projectId: 'p-1',
    assignedToId: 'u-1',
    status: 'Pending Review',
    decidedById: null,
  };

  const jwtUser = { sub: 'u-1' };
  const approveDto = { verb: 'approve' } as DecideApprovalDto;

  function buildDataSource(): DataSource {
    return {
      getRepository: jest.fn((entity: { name: string }) => {
        switch (entity.name) {
          case 'User':
            return userRepo;
          case 'ApprovalRequest':
            return approvalRepo;
          case 'DocumentVersion':
            return versionRepo;
          case 'ProjectRole':
            return projectRoleRepo;
          case 'TeamsInteraction':
            return interactionRepo;
          default:
            return { findOne: jest.fn() };
        }
      }),
    } as unknown as DataSource;
  }

  beforeEach(() => {
    userRepo = {
      findOne: jest.fn().mockResolvedValue({ id: 'u-1', email: 'u1@x.test' }),
    };
    approvalRepo = { findOne: jest.fn().mockResolvedValue({ ...request }) };
    versionRepo = {
      findOne: jest
        .fn()
        .mockResolvedValue({ id: 'dv-1', createdById: 'author-9' }),
    };
    projectRoleRepo = { findOne: jest.fn().mockResolvedValue(null) };
    interactionRepo = {
      create: jest.fn((v) => v),
      save: jest.fn((v) => Promise.resolve({ id: 'int-1', ...v })),
    };
    approvals = {
      decide: jest
        .fn()
        .mockResolvedValue({ approvalRequestId: 'ar-1', status: 'Approved' }),
    };
    service = new TeamsDashboardDecisionService(
      buildDataSource(),
      approvals as unknown as TeamsApprovalService,
    );
  });

  it('happy approve: decides via the state machine and returns the status', async () => {
    const result = await service.decide('AR-001', jwtUser, approveDto);

    expect(result).toEqual({ approvalRequestId: 'ar-1', status: 'Approved' });
    expect(approvals.decide).toHaveBeenCalledWith({
      approvalRequestId: 'ar-1',
      verb: 'approve',
      appUserId: 'u-1',
      comment: undefined,
    });
  });

  it('records a dashboard-origin teams_interactions row', async () => {
    await service.decide('AR-001', jwtUser, {
      verb: 'reject',
      comment: 'nope',
    } as DecideApprovalDto);

    expect(interactionRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        teamsUserId: 'dashboard:u-1',
        interactionType: 'reject',
        responseText: 'nope',
        approvalRequestId: 'ar-1',
        processingStatus: 'Processed',
        idempotencyKey: expect.stringMatching(/^dash-AR-001-[0-9a-f-]{36}$/),
      }),
    );
  });

  it('falls back to the email claim when sub does not match a user', async () => {
    userRepo.findOne
      .mockResolvedValueOnce(null) // sub lookup misses
      .mockResolvedValueOnce({ id: 'u-1', email: 'u1@x.test' }); // email hits

    const result = await service.decide(
      'AR-001',
      { sub: 'not-a-user', email: 'u1@x.test' },
      approveDto,
    );

    expect(result.status).toBe('Approved');
    expect(userRepo.findOne).toHaveBeenCalledWith({
      where: { email: 'u1@x.test' },
    });
  });

  it('unmapped JWT user: Forbidden, decide NOT called', async () => {
    userRepo.findOne.mockResolvedValue(null);

    await expect(
      service.decide('AR-001', { sub: 'ghost' }, approveDto),
    ).rejects.toThrow(ForbiddenException);
    expect(approvals.decide).not.toHaveBeenCalled();
  });

  it('unknown request key: NotFound', async () => {
    approvalRepo.findOne.mockResolvedValue(null);

    await expect(
      service.decide('AR-404', jwtUser, approveDto),
    ).rejects.toThrow(NotFoundException);
  });

  it('neither assignee nor approver: Forbidden, decide NOT called', async () => {
    userRepo.findOne.mockResolvedValue({ id: 'stranger' });

    await expect(
      service.decide('AR-001', { sub: 'stranger' }, approveDto),
    ).rejects.toThrow(ForbiddenException);
    expect(approvals.decide).not.toHaveBeenCalled();
  });

  it('document author is blocked even when otherwise authorized', async () => {
    versionRepo.findOne.mockResolvedValue({ id: 'dv-1', createdById: 'u-1' });

    await expect(service.decide('AR-001', jwtUser, approveDto)).rejects.toThrow(
      'You authored this document and cannot decide on it.',
    );
    expect(approvals.decide).not.toHaveBeenCalled();
  });

  it('already-decided Conflict from decide() surfaces, no interaction row', async () => {
    approvals.decide.mockRejectedValue(new ConflictException('already Approved'));

    await expect(
      service.decide('AR-001', jwtUser, approveDto),
    ).rejects.toThrow(ConflictException);
    expect(interactionRepo.save).not.toHaveBeenCalled();
  });
});
