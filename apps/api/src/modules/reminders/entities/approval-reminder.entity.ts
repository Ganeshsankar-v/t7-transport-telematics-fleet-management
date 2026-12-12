import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { ApprovalRequest } from '../../approvals/entities/approval-request.entity';

/**
 * Reminder stages, highest-severity last — mirrored by a CHECK constraint in
 * the migration. 'overdue' is a marker recorded alongside 'escalation' once a
 * request passes the overdue threshold.
 */
export const REMINDER_STAGES = [
  'reminder_1',
  'reminder_2',
  'escalation',
  'overdue',
] as const;
export type ReminderStage = (typeof REMINDER_STAGES)[number];

/**
 * Dedupe ledger: one row per (approval_request, stage) that has been sent.
 *
 * UNIQUE(approval_request_id, stage) makes the reminder sweep idempotent — a
 * repeated or concurrent sweep hits a 23505 unique-violation on insert and
 * treats it as a no-op, so a given stage is sent at most once per request.
 */
@Entity('approval_reminders')
@Unique('uq_approval_reminders_request_stage', ['approvalRequestId', 'stage'])
export class ApprovalReminder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'approval_request_id', type: 'uuid' })
  approvalRequestId: string;

  @ManyToOne(() => ApprovalRequest)
  @JoinColumn({ name: 'approval_request_id' })
  approvalRequest: ApprovalRequest;

  @Column({ type: 'varchar', length: 20 })
  stage: ReminderStage;

  @Column({ type: 'varchar', length: 200, nullable: true })
  recipient: string | null;

  @CreateDateColumn({ name: 'sent_at', type: 'timestamptz' })
  sentAt: Date;
}
