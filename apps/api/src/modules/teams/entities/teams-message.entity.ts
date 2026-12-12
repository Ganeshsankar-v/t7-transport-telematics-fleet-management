import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ApprovalRequest } from '../../approvals/entities/approval-request.entity';
import { Document } from '../../documents/entities/document.entity';
import { Project } from '../../projects/entities/project.entity';

/** Lifecycle of an outbound Teams message. */
export const TEAMS_MESSAGE_STATUSES = [
  'Queued',
  'Sent',
  'Failed',
] as const;
export type TeamsMessageStatus = (typeof TEAMS_MESSAGE_STATUSES)[number];

/**
 * One row per outbound message we attempt to deliver to Teams. Created as
 * 'Queued', transitioned to 'Sent' (with the Teams message id) by the delivery
 * handler, or 'Failed' when delivery exhausts retries.
 */
@Entity('teams_messages')
export class TeamsMessage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'project_id', type: 'uuid' })
  projectId: string;

  @ManyToOne(() => Project)
  @JoinColumn({ name: 'project_id' })
  project: Project;

  /** The card template / notification type, e.g. 'documentReview'. */
  @Column({ name: 'message_type', type: 'varchar', length: 50 })
  messageType: string;

  @Column({ name: 'teams_message_id', type: 'varchar', length: 200, nullable: true })
  teamsMessageId: string | null;

  @Column({ name: 'conversation_id', type: 'varchar', length: 200, nullable: true })
  conversationId: string | null;

  @Column({ name: 'channel_id', type: 'varchar', length: 200, nullable: true })
  channelId: string | null;

  @Column({ name: 'related_document_id', type: 'uuid', nullable: true })
  relatedDocumentId: string | null;

  @ManyToOne(() => Document, { nullable: true })
  @JoinColumn({ name: 'related_document_id' })
  relatedDocument: Document | null;

  @Column({ name: 'related_approval_id', type: 'uuid', nullable: true })
  relatedApprovalId: string | null;

  @ManyToOne(() => ApprovalRequest, { nullable: true })
  @JoinColumn({ name: 'related_approval_id' })
  relatedApproval: ApprovalRequest | null;

  @Column({
    name: 'message_status',
    type: 'varchar',
    length: 20,
    default: 'Queued',
  })
  messageStatus: TeamsMessageStatus;

  @Column({ name: 'sent_at', type: 'timestamptz', nullable: true })
  sentAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
