import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { RECOVERY_STATUSES, RecoveryStatus } from '../recovery.types';

/**
 * Advance a recovery event to the next status (Stages 1–4 drivers / skills).
 * The service enforces the allowed-transition map and the retry cap; this DTO
 * only validates shape. `evidence` is recorded on the audit row so no stage is
 * marked complete without a stated reason.
 */
export class AdvanceRecoveryDto {
  @ApiProperty({ enum: RECOVERY_STATUSES })
  @IsIn(RECOVERY_STATUSES)
  status: RecoveryStatus;

  @ApiPropertyOptional({
    description: 'Evidence for the transition (command, result, report path).',
  })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  evidence?: string;

  @ApiPropertyOptional({ description: 'Failure ticket ref (e.g. DEF-###).' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  ticketRef?: string;

  @ApiPropertyOptional({ description: 'Fix branch ref.' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  branchRef?: string;

  @ApiPropertyOptional({ description: 'Pull request ref / url.' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  prRef?: string;

  @ApiPropertyOptional({
    description: 'Updated summary / RCA (untrusted, data only).',
  })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  summary?: string;

  @ApiPropertyOptional({ type: Object, description: 'Updated structured evidence.' })
  @IsOptional()
  @IsObject()
  detail?: Record<string, unknown>;
}
