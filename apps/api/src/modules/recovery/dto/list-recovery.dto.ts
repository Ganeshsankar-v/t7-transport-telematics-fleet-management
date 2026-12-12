import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { RECOVERY_STATUSES, RecoveryStatus } from '../recovery.types';

/** Query filter for listing recovery events. */
export class ListRecoveryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @ApiPropertyOptional({ enum: RECOVERY_STATUSES })
  @IsOptional()
  @IsIn(RECOVERY_STATUSES)
  status?: RecoveryStatus;
}
