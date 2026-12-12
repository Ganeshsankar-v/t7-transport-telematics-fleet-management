import { Inject, Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { CORE_DATA_SOURCE } from '../../database/database.module';
import { TeamsInteraction } from './entities/teams-interaction.entity';

/** Row in the interaction history list (dashboard Interaction History). */
export interface InteractionListRow {
  id: string;
  teamsUserId: string;
  interactionType: string;
  approvalRequestId: string | null;
  processingStatus: string;
  createdAt: Date;
}

/**
 * Read-only paginated view over teams_interactions for the dashboard.
 *
 * Repositories come from the lazy core DataSource; getRepository does not touch
 * the network, so this is unit-tested with a mocked DataSource (DB-free).
 */
@Injectable()
export class TeamsInteractionReadService {
  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
  ) {}

  private repo(): Repository<TeamsInteraction> {
    return this.dataSource.getRepository(TeamsInteraction);
  }

  /** Paginated interaction history, newest first. Returns rows and total. */
  async list(
    page: number,
    pageSize: number,
  ): Promise<{ rows: InteractionListRow[]; total: number }> {
    const [interactions, total] = await this.repo().findAndCount({
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    const rows = interactions.map((i) => ({
      id: i.id,
      teamsUserId: i.teamsUserId,
      interactionType: i.interactionType,
      approvalRequestId: i.approvalRequestId,
      processingStatus: i.processingStatus,
      createdAt: i.createdAt,
    }));
    return { rows, total };
  }
}
