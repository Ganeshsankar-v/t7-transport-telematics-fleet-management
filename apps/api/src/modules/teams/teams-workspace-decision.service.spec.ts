import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { documentReviewLinkCard } from './cards/document-review.card';
import { DecideApprovalDto } from './dto/decide-approval.dto';
import { TeamsApprovalService } from './teams-approval.service';
import { TeamsWorkspaceDecisionService } from './teams-workspace-decision.service';

/**
 * Pure unit test — DataSource/repos/approvals mocked, no DB. Covers the
 * workspace decision pipeline (email resolution, the shared authorization
 * rule, Conflict surfacing, the interaction row), the review read and the
 * card's workspace button.
 */
describe('TeamsWorkspaceDecisionService', () => {
  let userRepo: { findOne: jest.Mock };
  let approvalRepo: { findOne: jest.Mock };
  let versionRepo: { findOne: jest.Mock };
  let projectRoleRepo: { findOne: jest.Mock };
  let interactionRepo: { create: jest.Mock; save: jest.Mock };
  let approvals: { decide: jest.Mock };
  let service: TeamsWorkspaceDecisionService;

  const request = {
    id: 'ar-1',
    requestKey: 'AR-001',
    documentVersionId: 'dv-1',
    projectId: 'p-1',
    assignedToId: 'u-1',
    status: 'Pending Review',
    decidedById: null,
    decidedAt: null,
    decisionComment: null,
    createdAt: new Date('2026-12-05T00:00:00Z'),
  };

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
    service = new TeamsWorkspaceDecisionService(
      buildDataSource(),
      approvals as unknown as TeamsApprovalService,
    );
  });

  describe('decide', () => {
    it('assignee approves: decides via the state machine', async () => {
      const result = await service.decide('AR-001', 'u1@x.test', approveDto);

      expect(result).toEqual({ approvalRequestId: 'ar-1', status: 'Approved' });
      expect(approvals.decide).toHaveBeenCalledWith({
        approvalRequestId: 'ar-1',
        verb: 'approve',
        appUserId: 'u-1',
        comment: undefined,
      });
    });

    it('records a workspace-origin teams_interactions row', async () => {
      await service.decide('AR-001', 'u1@x.test', {
        verb: 'reject',
        comment: 'nope',
      } as DecideApprovalDto);

      expect(interactionRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          teamsUserId: 'workspace:u-1',
          interactionType: 'reject',
          responseText: 'nope',
          approvalRequestId: 'ar-1',
          processingStatus: 'Processed',
          idempotencyKey: expect.stringMatching(/^ws-AR-001-[0-9a-f-]{36}$/),
        }),
      );
    });

    it('falls back to the lower-cased email', async () => {
      userRepo.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 'u-1', email: 'u1@x.test' });

      await service.decide('AR-001', ' U1@X.test ', approveDto);

      expect(userRepo.findOne).toHaveBeenNthCalledWith(1, {
        where: { email: 'U1@X.test' },
      });
      expect(userRepo.findOne).toHaveBeenNthCalledWith(2, {
        where: { email: 'u1@x.test' },
      });
      expect(approvals.decide).toHaveBeenCalled();
    });

    it('unmapped workspace user: Forbidden, decide NOT called', async () => {
      userRepo.findOne.mockResolvedValue(null);

      await expect(
        service.decide('AR-001', 'ghost@x.test', approveDto),
      ).rejects.toThrow(ForbiddenException);
      expect(approvals.decide).not.toHaveBeenCalled();
    });

    it('unknown request key: NotFound', async () => {
      approvalRepo.findOne.mockResolvedValue(null);

      await expect(
        service.decide('AR-404', 'u1@x.test', approveDto),
      ).rejects.toThrow(NotFoundException);
      expect(approvals.decide).not.toHaveBeenCalled();
    });

    it('author of the document: Forbidden (shared rule)', async () => {
      versionRepo.findOne.mockResolvedValue({ id: 'dv-1', createdById: 'u-1' });

      await expect(
        service.decide('AR-001', 'u1@x.test', approveDto),
      ).rejects.toThrow('You authored this document and cannot decide on it.');
      expect(approvals.decide).not.toHaveBeenCalled();
    });

    it('neither assignee nor project approver: Forbidden', async () => {
      userRepo.findOne.mockResolvedValue({ id: 'u-7', email: 'u7@x.test' });

      await expect(
        service.decide('AR-001', 'u7@x.test', approveDto),
      ).rejects.toThrow(ForbiddenException);
      expect(approvals.decide).not.toHaveBeenCalled();
    });

    it('project approver who is not the assignee: allowed', async () => {
      userRepo.findOne.mockResolvedValue({ id: 'u-7', email: 'u7@x.test' });
      projectRoleRepo.findOne.mockResolvedValue({ isApprover: true });

      const result = await service.decide('AR-001', 'u7@x.test', approveDto);
      expect(result.status).toBe('Approved');
    });

    it('already decided: Conflict from decide() surfaces', async () => {
      approvals.decide.mockRejectedValue(new ConflictException('already decided'));

      await expect(
        service.decide('AR-001', 'u1@x.test', approveDto),
      ).rejects.toThrow(ConflictException);
    });

    it('interaction-row failure does not fail the decision', async () => {
      interactionRepo.save.mockRejectedValue(new Error('db down'));

      const result = await service.decide('AR-001', 'u1@x.test', approveDto);
      expect(result.status).toBe('Approved');
    });
  });

  describe('getReview', () => {
    beforeEach(() => {
      approvalRepo.findOne.mockResolvedValue({
        ...request,
        project: { name: 'SmartShop', code: 'SS' },
        assignedTo: { displayName: 'Ganesan', email: 'u1@x.test' },
        decidedBy: null,
        documentVersion: {
          version: '1.1',
          filename: 'BRD.md',
          summary: 'Business requirements',
          createdBy: { displayName: 'Author', email: 'a@x.test' },
          document: { docKey: 'SS-BRD-001', title: 'SmartShop BRD', docType: 'BRD' },
        },
      });
    });

    it('returns the document details without a reviewer', async () => {
      const view = await service.getReview('AR-001');

      expect(view).toMatchObject({
        requestKey: 'AR-001',
        status: 'Pending Review',
        project: { name: 'SmartShop', code: 'SS' },
        document: { key: 'SS-BRD-001', title: 'SmartShop BRD', type: 'BRD' },
        version: { version: '1.1', filename: 'BRD.md', author: 'Author' },
        assignedTo: 'Ganesan',
      });
      expect(view.reviewer).toBeUndefined();
    });

    it('tells the assignee they may decide', async () => {
      const view = await service.getReview('AR-001', 'u1@x.test');
      expect(view.reviewer).toEqual({
        email: 'u1@x.test',
        canDecide: true,
        reason: null,
      });
    });

    it('tells an unmapped reviewer why they may not decide', async () => {
      userRepo.findOne.mockResolvedValue(null);

      const view = await service.getReview('AR-001', 'ghost@x.test');
      expect(view.reviewer?.canDecide).toBe(false);
      expect(view.reviewer?.reason).toMatch(/not mapped/);
    });

    it('unknown key: NotFound', async () => {
      approvalRepo.findOne.mockResolvedValue(null);
      await expect(service.getReview('AR-404')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});

describe('documentReviewLinkCard workspace button', () => {
  const input = {
    title: 'Document ready for review',
    projectId: 'P-1',
    documentId: 'BRD-001',
    version: '1.1',
    contentHash: 'sha256:abc',
    skill: 'business-analysis',
    stage: 'BRD Approval',
    assignee: 'ganesan.rt',
    status: 'Pending Review',
    documentUrl: 'https://example.test/brd',
    approvalRequestId: 'ar-uuid',
    dashboardUrl: 'http://localhost:5173',
    dashboardKey: 'AR-001',
  };

  const actions = (card: Record<string, unknown>) =>
    card.actions as Array<{ title: string; url: string }>;

  it('without WORKSPACE_URL the single button deep-links to the dashboard Approval Center', () => {
    const acts = actions(documentReviewLinkCard(input));
    expect(acts.map((a) => a.title)).toEqual(['✅ Approve / decide']);
    expect(acts[0].url).toBe(
      'http://localhost:5173/teams/approvals?key=AR-001',
    );
  });

  it('with WORKSPACE_URL the single button deep-links to the workspace request details', () => {
    const acts = actions(
      documentReviewLinkCard({ ...input, workspaceUrl: 'http://localhost:8080/' }),
    );
    expect(acts.map((a) => a.title)).toEqual(['✅ Approve / decide']);
    expect(acts[0].url).toBe('http://localhost:8080/tz_approvals/AR-001');
  });
});
