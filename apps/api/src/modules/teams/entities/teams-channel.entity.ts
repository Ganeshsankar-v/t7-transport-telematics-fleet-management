import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Project } from '../../projects/entities/project.entity';
import { TeamsIntegration } from './teams-integration.entity';

/**
 * Routing table: maps a (project, notificationType) to a Teams channel.
 * A project may route different notification types to different channels.
 */
@Entity('teams_channels')
@Unique('uq_teams_channels_project_type_channel', [
  'projectId',
  'notificationType',
  'channelId',
])
export class TeamsChannel {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'integration_id', type: 'uuid' })
  integrationId: string;

  @ManyToOne(() => TeamsIntegration)
  @JoinColumn({ name: 'integration_id' })
  integration: TeamsIntegration;

  @Column({ name: 'project_id', type: 'uuid' })
  projectId: string;

  @ManyToOne(() => Project)
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @Column({ name: 'team_id', type: 'varchar', length: 100 })
  teamId: string;

  @Column({ name: 'channel_id', type: 'varchar', length: 200 })
  channelId: string;

  @Column({ name: 'channel_name', type: 'varchar', length: 200 })
  channelName: string;

  /** e.g. 'documentReview', 'deploymentStatus'. Matches a card template key. */
  @Column({ name: 'notification_type', type: 'varchar', length: 50 })
  notificationType: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
