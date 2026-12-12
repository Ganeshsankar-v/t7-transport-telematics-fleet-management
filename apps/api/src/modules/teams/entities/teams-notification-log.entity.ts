import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Project } from '../../projects/entities/project.entity';

/**
 * Append-only delivery audit: one row per notification delivery attempt
 * outcome, correlated to the queued message by correlation_id.
 */
@Entity('teams_notification_logs')
export class TeamsNotificationLog {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'project_id', type: 'uuid', nullable: true })
  projectId: string | null;

  @ManyToOne(() => Project, { nullable: true })
  @JoinColumn({ name: 'project_id' })
  project: Project | null;

  @Column({ name: 'notification_type', type: 'varchar', length: 50 })
  notificationType: string;

  /** Channel id or Teams user id the delivery targeted. */
  @Column({ type: 'varchar', length: 200 })
  recipient: string;

  @Column({ name: 'delivery_status', type: 'varchar', length: 30 })
  deliveryStatus: string;

  @Column({ name: 'retry_count', type: 'int', default: 0 })
  retryCount: number;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string | null;

  @Column({ name: 'correlation_id', type: 'varchar', length: 100 })
  correlationId: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
