import { NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TeamsChannelService } from './teams-channel.service';

/**
 * Pure unit test — the DataSource is mocked so getRepository returns a fake
 * repo; no network, no DB. Covers channel resolution found/not-found.
 */
describe('TeamsChannelService', () => {
  let repo: { findOne: jest.Mock };
  let service: TeamsChannelService;

  beforeEach(() => {
    repo = { findOne: jest.fn() };
    const dataSource = {
      getRepository: jest.fn().mockReturnValue(repo),
    } as unknown as DataSource;
    service = new TeamsChannelService(dataSource);
  });

  it('resolveChannel returns the active channel for project + type', async () => {
    const channel = {
      id: 'ch-1',
      projectId: 'P-1',
      notificationType: 'documentReview',
      channelId: 'C-1',
      teamId: 'T-1',
      isActive: true,
    };
    repo.findOne.mockResolvedValue(channel);

    await expect(
      service.resolveChannel('P-1', 'documentReview'),
    ).resolves.toBe(channel);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: {
        projectId: 'P-1',
        notificationType: 'documentReview',
        isActive: true,
      },
    });
  });

  it('resolveChannel throws NotFound when no active channel is mapped', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(service.resolveChannel('P-1', 'qaReport')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('resolveReviewer throws NotFound when no active mapping exists', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(service.resolveReviewer('user-9')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('resolveAppUser (inbound) queries by teamsUserId, not applicationUserId', async () => {
    const mapping = {
      id: 'm-1',
      teamsUserId: 'teams-user-7',
      applicationUserId: 'u-7',
      isActive: true,
    };
    repo.findOne.mockResolvedValue(mapping);

    await expect(service.resolveAppUser('teams-user-7')).resolves.toBe(mapping);
    expect(repo.findOne).toHaveBeenCalledWith({
      where: { teamsUserId: 'teams-user-7', isActive: true },
    });
  });

  it('resolveAppUser throws NotFound when the Teams user is unmapped', async () => {
    repo.findOne.mockResolvedValue(null);

    await expect(service.resolveAppUser('teams-user-x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
