import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import {
  SERVICE_TOKEN_HEADER,
  ServiceTokenGuard,
} from '../auth/service-token.guard';
import { AdvanceRecoveryDto } from './dto/advance-recovery.dto';
import { IngestFailureDto } from './dto/ingest-failure.dto';
import { ListRecoveryDto } from './dto/list-recovery.dto';
import { RecoveryService } from './recovery.service';

/** Standard success envelope (matches the teams module `ok()` shape). */
function ok<T>(data: T) {
  return { success: true, data };
}

/**
 * api/v1/recovery — the failure-recovery ingress and state-machine surface.
 *
 * All routes are service-to-service (ServiceTokenGuard, `x-service-token`): the
 * callers are GitHub Actions failure callbacks, the local-failure hook, and the
 * recovery skill driving stage transitions. No human/JWT path — a reviewer sees
 * recovery state through Teams and the audit log, and approves through the
 * EXISTING approval surface (the recovery machine stops at APPROVAL_PENDING).
 */
@ApiTags('recovery')
@Controller({ path: 'recovery', version: '1' })
@UseGuards(ServiceTokenGuard)
@ApiSecurity(SERVICE_TOKEN_HEADER)
export class RecoveryController {
  constructor(private readonly recovery: RecoveryService) {}

  /** Stage 1 — record a detected failure (idempotent on eventId). */
  @Post('failures')
  async ingest(@Body() dto: IngestFailureDto) {
    return ok(await this.recovery.ingest(dto));
  }

  /** List recovery events (newest first), optionally filtered. */
  @Get()
  async list(@Query() query: ListRecoveryDto) {
    return ok(await this.recovery.list(query));
  }

  /** Read one recovery event. */
  @Get(':id')
  async get(@Param('id', new ParseUUIDPipe()) id: string) {
    return ok(await this.recovery.getById(id));
  }

  /** Advance a recovery event to the next status (enforced + capped). */
  @Post(':id/advance')
  async advance(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: AdvanceRecoveryDto,
  ) {
    return ok(await this.recovery.advance(id, dto));
  }
}
