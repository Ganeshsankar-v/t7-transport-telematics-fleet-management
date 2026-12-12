import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { CORE_DATA_SOURCE } from '../../database/database.module';
import { TeamsMessage } from './entities/teams-message.entity';

export interface CreateTeamsMessageInput {
  projectId: string;
  messageType: string;
  channelId?: string | null;
  conversationId?: string | null;
  relatedDocumentId?: string | null;
  relatedApprovalId?: string | null;
}

/** Persists teams_messages rows and drives their status transitions. */
@Injectable()
export class TeamsMessageService {
  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
  ) {}

  private repo(): Repository<TeamsMessage> {
    return this.dataSource.getRepository(TeamsMessage);
  }

  /** Creates a message in the 'Queued' state. */
  create(input: CreateTeamsMessageInput): Promise<TeamsMessage> {
    const repo = this.repo();
    const entity = repo.create({
      projectId: input.projectId,
      messageType: input.messageType,
      channelId: input.channelId ?? null,
      conversationId: input.conversationId ?? null,
      relatedDocumentId: input.relatedDocumentId ?? null,
      relatedApprovalId: input.relatedApprovalId ?? null,
      messageStatus: 'Queued',
    });
    return repo.save(entity);
  }

  findById(id: string): Promise<TeamsMessage | null> {
    return this.repo().findOne({ where: { id } });
  }

  /** Queued -> Sent: records the Teams id/conversation and sent timestamp. */
  async markSent(
    id: string,
    teamsMessageId: string,
    conversationId: string | undefined,
  ): Promise<void> {
    await this.repo().update(id, {
      messageStatus: 'Sent',
      teamsMessageId,
      conversationId: conversationId ?? null,
      sentAt: new Date(),
    });
  }

  /** Queued/Sent -> Failed. */
  async markFailed(id: string): Promise<void> {
    await this.repo().update(id, { messageStatus: 'Failed' });
  }

  /** Re-arms a Failed message for another delivery attempt. */
  async requeue(id: string): Promise<TeamsMessage> {
    const message = await this.findById(id);
    if (!message) {
      throw new NotFoundException(`Teams message ${id} not found`);
    }
    await this.repo().update(id, { messageStatus: 'Queued' });
    return { ...message, messageStatus: 'Queued' };
  }

  /** Paginated list, newest first. Returns rows and total. */
  async list(
    page: number,
    pageSize: number,
  ): Promise<{ rows: TeamsMessage[]; total: number }> {
    const [rows, total] = await this.repo().findAndCount({
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return { rows, total };
  }
}
