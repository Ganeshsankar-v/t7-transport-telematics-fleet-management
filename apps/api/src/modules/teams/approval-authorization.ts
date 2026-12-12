import { DataSource } from 'typeorm';
import { ApprovalRequest } from '../approvals/entities/approval-request.entity';
import { DocumentVersion } from '../documents/entities/document-version.entity';
import { ProjectRole } from '../projects/entities/project-role.entity';

/** Outcome of the decision-authorization check. */
export type ApprovalAuthorizationResult =
  | { ok: true }
  | { ok: false; reason: string };

/**
 * The SINGLE authorization rule for deciding on an approval request, shared by
 * the Teams bot path (TeamsInteractionService) and the dashboard path
 * (TeamsDashboardDecisionService):
 *
 *   authorized = (assignee OR project approver via project_roles.is_approver)
 *                AND NOT the document version's author.
 *
 * Author guard: if the version's author can be resolved and it is this user,
 * refuse (no self-approval of own output). Missing author info does not block
 * (fail-open on unknown author), matching the original bot-path behaviour.
 */
export async function isAuthorizedToDecide(
  dataSource: DataSource,
  appUserId: string,
  request: ApprovalRequest,
): Promise<ApprovalAuthorizationResult> {
  const version = await dataSource
    .getRepository(DocumentVersion)
    .findOne({ where: { id: request.documentVersionId } });
  if (version && version.createdById === appUserId) {
    return {
      ok: false,
      reason: 'You authored this document and cannot decide on it.',
    };
  }

  if (request.assignedToId === appUserId) {
    return { ok: true };
  }

  const approverRole = await dataSource.getRepository(ProjectRole).findOne({
    where: {
      projectId: request.projectId,
      userId: appUserId,
      isApprover: true,
    },
  });
  if (approverRole) {
    return { ok: true };
  }

  return {
    ok: false,
    reason: 'You are not authorized to decide on this approval request.',
  };
}
