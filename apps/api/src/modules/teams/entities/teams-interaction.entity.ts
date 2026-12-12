import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ApprovalRequest } from '../../approvals/entities/approval-request.entity';
import { TeamsMessage } from './teams-message.entity';

/** Kind of inbound interaction received from Teams. */
export const TEAMS_INTERACTION_TYPES = [
  'approve',
  'reject',
  'changes',
  'question',
  'hold',
  'status',
  'command',
] as const;
export type TeamsInteractionType = (typeof TEAMS_INTERACTION_TYPES)[number];

/** Outcome of processing an inbound interaction. */
export const TEAMS_PROCESSING_STATUSES = [
  'Processed',
  'Duplicate',
  'Rejected',
  'Unauthorized',
  'Error',
] as const;
export type TeamsProcessingStatus = (typeof TEAMS_PROCESSING_STATUSES)[number];

/**
 * One row per inbound Teams interaction (card action or text command).
 *
 * Doubles as the inbound audit trail AND the idempotency ledger: the Teams
 * activity id is stored as idempotency_key with a UNIQUE constraint, so a
 * redelivered activity (Teams retries) is caught on insert and the prior
 * outcome is replayed instead of re-deciding.
 */
@Entity('teams_interactions')
export class TeamsInteraction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'teams_message_id', type: 'uuid', nullable: true })
  teamsMessageId: string | null;

  @ManyToOne(() => TeamsMessage, { nullable: true })
  @JoinColumn({ name: 'teams_message_id' })
  teamsMessage: TeamsMessage | null;

  @Column({ name: 'teams_user_id', type: 'varchar', length: 200 })
  teamsUserId: string;

  @Column({ name: 'interaction_type', type: 'varchar', length: 20 })
  interactionType: TeamsInteractionType;

  @Column({ name: 'response_text', type: 'text', nullable: true })
  responseText: string | null;

  @Column({ name: 'approval_request_id', type: 'uuid', nullable: true })
  approvalRequestId: string | null;

  @ManyToOne(() => ApprovalRequest, { nullable: true })
  @JoinColumn({ name: 'approval_request_id' })
  approvalRequest: ApprovalRequest | null;

  @Column({
    name: 'processing_status',
    type: 'varchar',
    length: 20,
    default: 'Processed',
  })
  processingStatus: TeamsProcessingStatus;

  @Column({ name: 'idempotency_key', type: 'varchar', length: 200, unique: true })
  idempotencyKey: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
