import { Inject, Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { CORE_DATA_SOURCE } from '../../database/database.module';
import { TeamsNotificationLog } from './entities/teams-notification-log.entity';

export interface NotificationLogInput {
  projectId?: string | null;
  notificationType: string;
  recipient: string;
  deliveryStatus: string;
  correlationId: string;
  retryCount?: number;
  errorMessage?: string | null;
}

/** Append-only writer for the delivery audit trail. */
@Injectable()
export class TeamsNotificationLogService {
  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
  ) {}

  private repo(): Repository<TeamsNotificationLog> {
    return this.dataSource.getRepository(TeamsNotificationLog);
  }

  record(input: NotificationLogInput): Promise<TeamsNotificationLog> {
    const repo = this.repo();
    const entity = repo.create({
      projectId: input.projectId ?? null,
      notificationType: input.notificationType,
      recipient: input.recipient,
      deliveryStatus: input.deliveryStatus,
      correlationId: input.correlationId,
      retryCount: input.retryCount ?? 0,
      errorMessage: input.errorMessage ?? null,
    });
    return repo.save(entity);
  }
}
