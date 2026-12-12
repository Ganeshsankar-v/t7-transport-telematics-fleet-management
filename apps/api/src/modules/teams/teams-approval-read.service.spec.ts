import { NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TeamsApprovalReadService } from './teams-approval-read.service';

/**
 * Pure unit test — the DataSource is mocked so getRepository returns a fake
 * repo; no network, no DB. Covers key lookup (found/404) and the pending list
 * (with and without a project filter).
 */
describe('TeamsApprovalReadService', () => {
  let repo: { findOne: jest.Mock; find: jest.Mock; findAndCount: jest.Mock };
  let service: TeamsApprovalReadService;

  const decidedAt = new Date('2026-01-02T03:04:05.000Z');
  const createdAt = new Date('2026-01-01T00:00:00.000Z');

  beforeEach(() => {
    repo = { findOne: jest.fn(), find: jest.fn(), findAndCount: jest.fn() };
    const dataSource = {
      getRepository: jest.fn().mockReturnValue(repo),
    } as unknown as DataSource;
    service = new TeamsApprovalReadService(dataSource);
  });

  describe('findByKey', () => {
    it('returns the status view for an existing key', async () => {
      repo.findOne.mockResolvedValue({
        requestKey: 'AR-001',
        status: 'Approved',
        decidedById: 'u-9',
        decidedAt,
        decisionComment: 'ok',
        projectId: 'p-1',
      });

      await expect(service.findByKey('AR-001')).resolves.toEqual({
        requestKey: 'AR-001',
        status: 'Approved',
        decidedBy: 'u-9',
        decidedAt,
        comment: 'ok',
      });
      expect(repo.findOne).toHaveBeenCalledWith({
        where: { requestKey: 'AR-001' },
      });
    });

    it('throws NotFound when the key does not exist', async () => {
      repo.findOne.mockResolvedValue(null);
      await expect(service.findByKey('AR-404')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('findDocumentFileByKey', () => {
    function withRepos(approval: unknown, version: unknown) {
      const approvalRepo = { findOne: jest.fn().mockResolvedValue(approval) };
      const versionRepo = { findOne: jest.fn().mockResolvedValue(version) };
      const dataSource = {
        getRepository: jest.fn((entity: { name: string }) =>
          entity.name === 'DocumentVersion' ? versionRepo : approvalRepo,
        ),
      } as unknown as DataSource;
      return {
        svc: new TeamsApprovalReadService(dataSource),
        approvalRepo,
        versionRepo,
      };
    }

    it('resolves storage path + filename through the document version', async () => {
      const { svc, versionRepo } = withRepos(
        { requestKey: 'AR-001', documentVersionId: 'dv-1' },
        { id: 'dv-1', storagePath: 'docs/requirements', filename: 'BRD_v1.0.md' },
      );

      await expect(svc.findDocumentFileByKey('AR-001')).resolves.toEqual({
        storagePath: 'docs/requirements',
        filename: 'BRD_v1.0.md',
      });
      expect(versionRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'dv-1' },
      });
    });

    it('throws NotFound when the approval is missing', async () => {
      const { svc } = withRepos(null, null);
      await expect(
        svc.findDocumentFileByKey('AR-404'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws NotFound when the document version is missing', async () => {
      const { svc } = withRepos(
        { requestKey: 'AR-001', documentVersionId: 'dv-gone' },
        null,
      );
      await expect(
        svc.findDocumentFileByKey('AR-001'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('listPending', () => {
    const row = {
      requestKey: 'AR-001',
      projectId: 'p-1',
      status: 'Pending Review',
      assignedToId: 'u-1',
      createdAt,
    };

    it('lists all pending requests when no project filter is given', async () => {
      repo.find.mockResolvedValue([row]);

      await expect(service.listPending()).resolves.toEqual([
        {
          requestKey: 'AR-001',
          projectId: 'p-1',
          status: 'Pending Review',
          assignedTo: 'u-1',
          createdAt,
        },
      ]);
      expect(repo.find).toHaveBeenCalledWith({
        where: { status: 'Pending Review' },
        order: { createdAt: 'ASC' },
      });
    });

    it('filters by projectId when provided', async () => {
      repo.find.mockResolvedValue([]);

      await expect(service.listPending('p-9')).resolves.toEqual([]);
      expect(repo.find).toHaveBeenCalledWith({
        where: { status: 'Pending Review', projectId: 'p-9' },
        order: { createdAt: 'ASC' },
      });
    });
  });

  describe('listApprovals', () => {
    const row = {
      requestKey: 'AR-001',
      projectId: 'p-1',
      status: 'Approved',
      assignedToId: 'u-1',
      decidedById: 'u-9',
      decidedAt,
      createdAt,
    };

    it('returns paginated rows + total with no status filter', async () => {
      repo.findAndCount.mockResolvedValue([[row], 1]);

      await expect(service.listApprovals(1, 20)).resolves.toEqual({
        rows: [
          {
            requestKey: 'AR-001',
            projectId: 'p-1',
            status: 'Approved',
            assignedTo: 'u-1',
            decidedBy: 'u-9',
            decidedAt,
            createdAt,
          },
        ],
        total: 1,
      });
      expect(repo.findAndCount).toHaveBeenCalledWith({
        where: {},
        order: { createdAt: 'DESC' },
        skip: 0,
        take: 20,
        relations: { assignedTo: true, decidedBy: true },
      });
    });

    it('applies the status filter and pagination offset', async () => {
      repo.findAndCount.mockResolvedValue([[], 0]);

      await expect(
        service.listApprovals(3, 10, 'Rejected'),
      ).resolves.toEqual({ rows: [], total: 0 });
      expect(repo.findAndCount).toHaveBeenCalledWith({
        where: { status: 'Rejected' },
        order: { createdAt: 'DESC' },
        skip: 20,
        take: 10,
        relations: { assignedTo: true, decidedBy: true },
      });
    });
  });
});
