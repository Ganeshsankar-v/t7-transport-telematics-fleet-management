import { DataSource } from 'typeorm';
import { TeamsInteractionReadService } from './teams-interaction-read.service';

/**
 * Pure unit test — the DataSource is mocked so getRepository returns a fake
 * repo; no network, no DB. Covers the paginated newest-first list mapping.
 */
describe('TeamsInteractionReadService', () => {
  let repo: { findAndCount: jest.Mock };
  let service: TeamsInteractionReadService;

  const createdAt = new Date('2026-01-01T00:00:00.000Z');

  beforeEach(() => {
    repo = { findAndCount: jest.fn() };
    const dataSource = {
      getRepository: jest.fn().mockReturnValue(repo),
    } as unknown as DataSource;
    service = new TeamsInteractionReadService(dataSource);
  });

  it('returns mapped rows and total, newest first, paginated', async () => {
    repo.findAndCount.mockResolvedValue([
      [
        {
          id: 'int-1',
          teamsUserId: '29:user',
          interactionType: 'approve',
          approvalRequestId: 'ar-1',
          processingStatus: 'Processed',
          idempotencyKey: 'act-1',
          createdAt,
        },
      ],
      1,
    ]);

    await expect(service.list(2, 10)).resolves.toEqual({
      rows: [
        {
          id: 'int-1',
          teamsUserId: '29:user',
          interactionType: 'approve',
          approvalRequestId: 'ar-1',
          processingStatus: 'Processed',
          createdAt,
        },
      ],
      total: 1,
    });
    expect(repo.findAndCount).toHaveBeenCalledWith({
      order: { createdAt: 'DESC' },
      skip: 10,
      take: 10,
    });
  });

  it('returns an empty list when there are no interactions', async () => {
    repo.findAndCount.mockResolvedValue([[], 0]);
    await expect(service.list(1, 20)).resolves.toEqual({ rows: [], total: 0 });
  });
});
