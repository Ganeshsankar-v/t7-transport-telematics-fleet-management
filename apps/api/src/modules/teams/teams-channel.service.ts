import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { CORE_DATA_SOURCE } from '../../database/database.module';
import { TeamsChannel } from './entities/teams-channel.entity';
import { TeamsIntegration } from './entities/teams-integration.entity';
import { TeamsUserMapping } from './entities/teams-user-mapping.entity';

/**
 * Resolves routing: (project, notificationType) -> active channel, and
 * reviewer (application user) -> active Teams user mapping.
 *
 * Repositories are obtained from the lazy core DataSource. getRepository does
 * not touch the network; it is mockable by injecting a stub DataSource whose
 * getRepository returns a fake repo (see the spec).
 */
@Injectable()
export class TeamsChannelService {
  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
  ) {}

  private channels(): Repository<TeamsChannel> {
    return this.dataSource.getRepository(TeamsChannel);
  }

  private mappings(): Repository<TeamsUserMapping> {
    return this.dataSource.getRepository(TeamsUserMapping);
  }

  private integrations(): Repository<TeamsIntegration> {
    return this.dataSource.getRepository(TeamsIntegration);
  }

  /** All integration rows (tenant connection status). */
  listIntegrations(): Promise<TeamsIntegration[]> {
    return this.integrations().find();
  }

  /** Active channel for a project + notification type, or throws NotFound. */
  async resolveChannel(
    projectId: string,
    notificationType: string,
  ): Promise<TeamsChannel> {
    const channel = await this.channels().findOne({
      where: { projectId, notificationType, isActive: true },
    });
    if (!channel) {
      throw new NotFoundException(
        `No active Teams channel for project ${projectId} / ${notificationType}`,
      );
    }
    return channel;
  }

  /** Active Teams user mapping for an application user, or throws NotFound. */
  async resolveReviewer(
    applicationUserId: string,
  ): Promise<TeamsUserMapping> {
    const mapping = await this.mappings().findOne({
      where: { applicationUserId, isActive: true },
    });
    if (!mapping) {
      throw new NotFoundException(
        `No active Teams user mapping for user ${applicationUserId}`,
      );
    }
    return mapping;
  }

  /**
   * INBOUND direction: resolve a Teams user id (from an inbound activity) to its
   * application-user mapping. Queried by `teamsUserId` — do NOT confuse with
   * resolveReviewer(), which goes the other way (app user → Teams mapping).
   */
  async resolveAppUser(teamsUserId: string): Promise<TeamsUserMapping> {
    const mapping = await this.mappings().findOne({
      where: { teamsUserId, isActive: true },
    });
    if (!mapping) {
      throw new NotFoundException(
        `No active Teams user mapping for Teams user ${teamsUserId}`,
      );
    }
    return mapping;
  }

  /** List channel mappings (config read). */
  listChannels(): Promise<TeamsChannel[]> {
    return this.channels().find();
  }

  /** List reviewer mappings (config read). */
  listReviewers(): Promise<TeamsUserMapping[]> {
    return this.mappings().find();
  }

  /** Upsert a channel mapping by (project, notificationType, channel). */
  async upsertChannel(
    data: Partial<TeamsChannel> &
      Pick<
        TeamsChannel,
        | 'integrationId'
        | 'projectId'
        | 'teamId'
        | 'channelId'
        | 'channelName'
        | 'notificationType'
      >,
  ): Promise<TeamsChannel> {
    const repo = this.channels();
    const existing = await repo.findOne({
      where: {
        projectId: data.projectId,
        notificationType: data.notificationType,
        channelId: data.channelId,
      },
    });
    const entity = repo.create({ ...existing, ...data });
    return repo.save(entity);
  }

  /** Upsert a reviewer mapping by (tenant, teamsUser). */
  async upsertReviewer(
    data: Partial<TeamsUserMapping> &
      Pick<
        TeamsUserMapping,
        'applicationUserId' | 'teamsUserId' | 'tenantId'
      >,
  ): Promise<TeamsUserMapping> {
    const repo = this.mappings();
    const existing = await repo.findOne({
      where: { tenantId: data.tenantId, teamsUserId: data.teamsUserId },
    });
    const entity = repo.create({ ...existing, ...data });
    return repo.save(entity);
  }
}
