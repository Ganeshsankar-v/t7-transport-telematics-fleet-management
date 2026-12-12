import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';
import { DecideApprovalDto } from './decide-approval.dto';

/**
 * Body of POST /teams/approvals/:key/workspace-decision — a decision made in
 * the TZ Workspace. Same verb/comment rules as the dashboard, plus the signed-in
 * workspace user's email (the workspace is trusted via the service token).
 */
export class WorkspaceDecideApprovalDto extends DecideApprovalDto {
  @ApiProperty({ description: 'Email of the signed-in workspace user.' })
  @IsEmail()
  reviewerEmail: string;
}
