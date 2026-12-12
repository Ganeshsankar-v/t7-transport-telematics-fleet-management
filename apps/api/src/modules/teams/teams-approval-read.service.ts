import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { CORE_DATA_SOURCE } from '../../database/database.module';
import { DocumentVersion } from '../documents/entities/document-version.entity';
import { Document as DocumentEntity } from '../documents/entities/document.entity';
import {
  ApprovalRequest,
  ApprovalStatus,
} from '../approvals/entities/approval-request.entity';

/** Read view of an approval request, returned to skill-facing get_* MCP tools. */
export interface ApprovalStatusView {
  requestKey: string;
  status: string;
  decidedBy: string | null;
  decidedAt: Date | null;
  comment: string | null;
}

/** Summary of a pending approval request, for the pending list. */
export interface PendingApprovalView {
  requestKey: string;
  projectId: string;
  status: string;
  assignedTo: string;
  createdAt: Date;
}

/** Row in the admin approval list (dashboard Approval Center). */
export interface ApprovalListRow {
  requestKey: string;
  projectId: string;
  status: string;
  assignedTo: string;
  decidedBy: string | null;
  decidedAt: Date | null;
  createdAt: Date;
}

/**
 * Read-only queries over approval_requests for the skill-facing get_* routes.
 *
 * Repositories come from the lazy core DataSource; getRepository does not touch
 * the network, so this is unit-tested with a mocked DataSource (DB-free).
 */
@Injectable()
export class TeamsApprovalReadService {
  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
  ) {}

  private repo(): Repository<ApprovalRequest> {
    return this.dataSource.getRepository(ApprovalRequest);
  }

  /**
   * Resolve an approval request's human-readable key (e.g. AR-001) from its
   * internal id — used for the dashboard deep link on notify-only cards.
   * Returns null (never throws) so card building can fall back gracefully.
   */
  async findRequestKeyById(id: string): Promise<string | null> {
    try {
      const request = await this.repo().findOne({ where: { id } });
      return request?.requestKey ?? null;
    } catch {
      return null;
    }
  }

  /**
   * Project-level approval counters for the card's stats row. Never throws —
   * returns zeros on any failure so card building degrades gracefully.
   */
  async countsForProject(
    projectId: string,
  ): Promise<{ pending: number; approved: number; rejected: number }> {
    try {
      const [pending, approved, rejected] = await Promise.all([
        this.repo().count({ where: { projectId, status: 'Pending Review' } }),
        this.repo().count({ where: { projectId, status: 'Approved' } }),
        this.repo().count({ where: { projectId, status: 'Rejected' } }),
      ]);
      return { pending, approved, rejected };
    } catch {
      return { pending: 0, approved: 0, rejected: 0 };
    }
  }

  /** Resolve a document's human key (e.g. BRD-001) from its id; null, never throws. */
  async findDocKeyById(id: string): Promise<string | null> {
    try {
      const doc = await this.dataSource
        .getRepository(DocumentEntity)
        .findOne({ where: { id } });
      return doc?.docKey ?? null;
    } catch {
      return null;
    }
  }

  /** Look up one approval request by its human-readable key, or 404. */
  async findByKey(requestKey: string): Promise<ApprovalStatusView> {
    const request = await this.repo().findOne({ where: { requestKey } });
    if (!request) {
      throw new NotFoundException(`Approval request ${requestKey} not found`);
    }
    return {
      requestKey: request.requestKey,
      status: request.status,
      decidedBy: request.decidedById,
      decidedAt: request.decidedAt,
      comment: request.decisionComment,
    };
  }

  /**
   * Resolve the stored file reference (storage path + filename) behind an
   * approval request's document version, or 404. Backs the document download.
   */
  async findDocumentFileByKey(
    requestKey: string,
  ): Promise<{ storagePath: string; filename: string }> {
    const request = await this.repo().findOne({ where: { requestKey } });
    if (!request) {
      throw new NotFoundException(`Approval request ${requestKey} not found`);
    }
    const version = await this.dataSource
      .getRepository(DocumentVersion)
      .findOne({ where: { id: request.documentVersionId } });
    if (!version) {
      throw new NotFoundException(
        `Document version for approval request ${requestKey} not found`,
      );
    }
    return { storagePath: version.storagePath, filename: version.filename };
  }

  /** List 'Pending Review' requests, optionally filtered by project. */
  async listPending(projectId?: string): Promise<PendingApprovalView[]> {
    const requests = await this.repo().find({
      where: projectId
        ? { status: 'Pending Review', projectId }
        : { status: 'Pending Review' },
      order: { createdAt: 'ASC' },
    });
    return requests.map((r) => ({
      requestKey: r.requestKey,
      projectId: r.projectId,
      status: r.status,
      assignedTo: r.assignedToId,
      createdAt: r.createdAt,
    }));
  }

  /**
   * Paginated admin list of approval requests (newest first), optionally
   * filtered by status. Backs the dashboard Approval Center.
   */
  async listApprovals(
    page: number,
    pageSize: number,
    status?: ApprovalStatus,
  ): Promise<{ rows: ApprovalListRow[]; total: number }> {
    const [requests, total] = await this.repo().findAndCount({
      where: status ? { status } : {},
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      // Resolve people to names for the dashboard — never show raw ids.
      relations: { assignedTo: true, decidedBy: true },
    });
    const personLabel = (
      user: { displayName?: string; email?: string } | null | undefined,
      fallbackId: string | null,
    ) => user?.displayName ?? user?.email ?? fallbackId;
    const rows = requests.map((r) => ({
      requestKey: r.requestKey,
      projectId: r.projectId,
      status: r.status,
      assignedTo: personLabel(r.assignedTo, r.assignedToId) as string,
      decidedBy: personLabel(r.decidedBy, r.decidedById),
      decidedAt: r.decidedAt,
      createdAt: r.createdAt,
    }));
    return { rows, total };
  }
}
