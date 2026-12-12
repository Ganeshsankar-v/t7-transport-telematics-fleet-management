import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApprovalRequest } from '../../approvals/entities/approval-request.entity';
import { Project } from '../../projects/entities/project.entity';

/**
 * One checkpoint row per project (project_id is UNIQUE): the last stage a
 * human decided and how it ended. Written by the event-driven workflow worker
 * on every approval decision, read back as the resume-after-restart state.
 */
@Entity('workflow_state')
export class WorkflowState {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'project_id', type: 'uuid', unique: true })
  projectId: string;

  @ManyToOne(() => Project)
  @JoinColumn({ name: 'project_id' })
  project: Project;

  /** The document type of the decided stage, e.g. SCOPE, BRD, FRD. */
  @Column({ name: 'current_stage', type: 'varchar', length: 50 })
  currentStage: string;

  /** The approval status that decided the stage, e.g. Approved, Rejected. */
  @Column({ name: 'stage_status', type: 'varchar', length: 50 })
  stageStatus: string;

  @Column({ name: 'approval_request_id', type: 'uuid', nullable: true })
  approvalRequestId: string | null;

  @ManyToOne(() => ApprovalRequest, { nullable: true })
  @JoinColumn({ name: 'approval_request_id' })
  approvalRequest: ApprovalRequest | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
