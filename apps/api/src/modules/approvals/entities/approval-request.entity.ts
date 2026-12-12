import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { DocumentVersion } from '../../documents/entities/document-version.entity';
import { Project } from '../../projects/entities/project.entity';
import { User } from '../../users/entities/user.entity';

/** Allowed approval statuses — mirrored by a CHECK constraint in the migration. */
export const APPROVAL_STATUSES = [
  'Pending Review',
  'Approved',
  'Rejected',
  'Changes Requested',
  'Clarification Required',
  'On Hold',
  'Cancelled',
  'Expired',
] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

@Entity('approval_requests')
export class ApprovalRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Human-readable request key, e.g. 'AR-001'. */
  @Column({ name: 'request_key', type: 'varchar', length: 50, unique: true })
  requestKey: string;

  @Column({ name: 'document_version_id', type: 'uuid' })
  documentVersionId: string;

  @ManyToOne(() => DocumentVersion)
  @JoinColumn({ name: 'document_version_id' })
  documentVersion: DocumentVersion;

  @Column({ name: 'project_id', type: 'uuid' })
  projectId: string;

  @ManyToOne(() => Project)
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @Column({ name: 'assigned_to', type: 'uuid' })
  assignedToId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'assigned_to' })
  assignedTo: User;

  @Column({ type: 'varchar', length: 50, default: 'Pending Review' })
  status: ApprovalStatus;

  @Column({ name: 'decided_by', type: 'uuid', nullable: true })
  decidedById: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'decided_by' })
  decidedBy: User | null;

  @Column({ name: 'decided_at', type: 'timestamptz', nullable: true })
  decidedAt: Date | null;

  @Column({ name: 'decision_comment', type: 'text', nullable: true })
  decisionComment: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
