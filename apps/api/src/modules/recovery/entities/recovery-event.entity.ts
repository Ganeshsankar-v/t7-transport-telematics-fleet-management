import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Project } from '../../projects/entities/project.entity';
import type {
  FailureSource,
  FailureType,
  RecoveryStatus,
  ResponsibleRole,
} from '../recovery.types';

/**
 * One row per failure-recovery lifecycle (ADR-003). The `event_id` is the
 * caller-supplied unique key (e.g. `ci:{repo}:{run}:{job}` or
 * `local:{session}:{hash}`): ingress is idempotent on it, so a replayed CI
 * callback or re-fired hook never starts a second recovery (request §7).
 *
 * `summary` and `detail` carry failure/RCA text that originates outside the
 * system (logs, CI output); they are stored as DATA only and never executed or
 * interpreted as instructions (request §7, SEC-MCP-02).
 */
@Entity('recovery_events')
export class RecoveryEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Caller-supplied dedupe key. UNIQUE — the idempotency anchor. */
  @Index('uq_recovery_events_event_id', { unique: true })
  @Column({ name: 'event_id', type: 'varchar', length: 200 })
  eventId: string;

  /** Nullable: a CI failure may not resolve to a project (then it stays BLOCKED). */
  @Column({ name: 'project_id', type: 'uuid', nullable: true })
  projectId: string | null;

  @ManyToOne(() => Project, { nullable: true })
  @JoinColumn({ name: 'project_id' })
  project: Project | null;

  @Column({ type: 'varchar', length: 20 })
  source: FailureSource;

  @Column({ name: 'failure_type', type: 'varchar', length: 30 })
  failureType: FailureType;

  @Column({ type: 'varchar', length: 30 })
  status: RecoveryStatus;

  @Column({ type: 'int', default: 0 })
  attempt: number;

  @Column({ name: 'max_attempts', type: 'int', default: 3 })
  maxAttempts: number;

  @Column({
    name: 'responsible_role',
    type: 'varchar',
    length: 10,
    nullable: true,
  })
  responsibleRole: ResponsibleRole | null;

  /** Failure ticket reference (e.g. DEF-###), filled by the orchestrator. */
  @Column({ name: 'ticket_ref', type: 'varchar', length: 50, nullable: true })
  ticketRef: string | null;

  /** Fix branch / PR references, filled as the DEV stage progresses. */
  @Column({ name: 'branch_ref', type: 'varchar', length: 200, nullable: true })
  branchRef: string | null;

  @Column({ name: 'pr_ref', type: 'varchar', length: 200, nullable: true })
  prRef: string | null;

  /** Human-readable summary / RCA (untrusted text, data only). */
  @Column({ type: 'text', nullable: true })
  summary: string | null;

  /** Structured evidence: run url, log path, counts (untrusted, data only). */
  @Column({ type: 'jsonb', nullable: true })
  detail: Record<string, unknown> | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
