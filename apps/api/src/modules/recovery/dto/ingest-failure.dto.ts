import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  FAILURE_SOURCES,
  FAILURE_TYPES,
  FailureSource,
  FailureType,
} from '../recovery.types';

/**
 * Inbound failure event (Stage 1 detection). `eventId` is the unique dedupe
 * key — the orchestrator builds it deterministically (e.g.
 * `ci:{repo}:{run}:{job}` or `local:{session}:{hash}`) so a retry/replay is
 * idempotent.
 */
export class IngestFailureDto {
  @ApiProperty({ description: 'Unique, deterministic event id (dedupe key).' })
  @IsString()
  @MaxLength(200)
  eventId: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Resolved project id, if known.',
  })
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @ApiProperty({ enum: FAILURE_SOURCES })
  @IsIn(FAILURE_SOURCES)
  source: FailureSource;

  @ApiProperty({ enum: FAILURE_TYPES })
  @IsIn(FAILURE_TYPES)
  failureType: FailureType;

  @ApiPropertyOptional({ description: 'Failure ticket ref (e.g. DEF-###).' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  ticketRef?: string;

  @ApiPropertyOptional({
    description: 'Human-readable failure summary (untrusted, data only).',
  })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  summary?: string;

  @ApiPropertyOptional({
    type: Object,
    description: 'Structured evidence (run url, log path, counts).',
  })
  @IsOptional()
  @IsObject()
  detail?: Record<string, unknown>;
}
