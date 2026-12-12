import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, IsUrl } from 'class-validator';

/** Request to send a document-review card to the assigned reviewer's channel. */
export class SendDocumentReviewDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  projectId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  documentId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  approvalRequestId: string;

  @ApiProperty()
  @IsString()
  version: string;

  @ApiProperty()
  @IsString()
  contentHash: string;

  @ApiProperty({ description: 'Skill/stage that produced the document.' })
  @IsString()
  skill: string;

  @ApiProperty()
  @IsString()
  stage: string;

  @ApiProperty({ description: 'Reviewer display name or identifier.' })
  @IsString()
  assignee: string;

  @ApiProperty()
  @IsString()
  status: string;

  @ApiProperty({ format: 'url' })
  @IsUrl({ require_tld: false })
  documentUrl: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  documentTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  projectName?: string;

  /** Stage unlocked once this approval passes (shown on the card, e.g. 'FRD Generation'). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nextStage?: string;
}
