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
import { User } from '../../users/entities/user.entity';

/** Maps an application user to their Teams user identity within a tenant. */
@Entity('teams_user_mappings')
@Unique('uq_teams_user_mappings_tenant_teams_user', ['tenantId', 'teamsUserId'])
export class TeamsUserMapping {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'application_user_id', type: 'uuid' })
  applicationUserId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'application_user_id' })
  applicationUser: User;

  @Column({ name: 'teams_user_id', type: 'varchar', length: 200 })
  teamsUserId: string;

  @Column({ name: 'tenant_id', type: 'varchar', length: 100 })
  tenantId: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
