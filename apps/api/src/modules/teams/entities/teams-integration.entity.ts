import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/** Connection states for a tenant's Teams app integration. */
export const TEAMS_CONNECTION_STATUSES = [
  'Disconnected',
  'Connected',
  'Error',
] as const;
export type TeamsConnectionStatus = (typeof TEAMS_CONNECTION_STATUSES)[number];

/** One row per tenant: the installed Teams app and its current connection state. */
@Entity('teams_integrations')
export class TeamsIntegration {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id', type: 'varchar', length: 100 })
  tenantId: string;

  @Column({ name: 'teams_app_id', type: 'varchar', length: 100 })
  teamsAppId: string;

  @Column({
    name: 'connection_status',
    type: 'varchar',
    length: 20,
    default: 'Disconnected',
  })
  connectionStatus: TeamsConnectionStatus;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
