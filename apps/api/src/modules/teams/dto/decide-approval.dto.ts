import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString, ValidateIf } from 'class-validator';
import {
  DOCUMENT_REVIEW_VERBS,
  DocumentReviewVerb,
} from '../cards/document-review.card';

/**
 * Body of POST /teams/approvals/:key/decision — a decision made in the
 * dashboard (Option 2, webhook/no-bot path). Mirrors the bot-path rules:
 * a comment is required for every verb except approve (the service enforces
 * this again in TeamsApprovalService.decide).
 */
export class DecideApprovalDto {
  @ApiProperty({ enum: DOCUMENT_REVIEW_VERBS })
  @IsIn(DOCUMENT_REVIEW_VERBS)
  verb: DocumentReviewVerb;

  // Validated whenever the verb requires a comment, or when one was supplied
  // anyway (so an approve comment must still be a non-empty string).
  @ApiPropertyOptional({
    description: 'Required for every verb except approve.',
  })
  @ValidateIf(
    (o: DecideApprovalDto) => o.verb !== 'approve' || o.comment !== undefined,
  )
  @IsString()
  @IsNotEmpty({ message: 'A comment is required for this decision' })
  comment?: string;
}
