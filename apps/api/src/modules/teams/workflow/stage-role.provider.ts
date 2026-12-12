import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DEFAULT_STAGE_ROLE_MAP,
  RoleCode,
  validateStageRoleMap,
} from './stage-role.map';

/**
 * Holds the validated stage->role map (the Role Matrix, ADR-002). Uses the
 * default map unless WORKFLOW_STAGE_ROLE_MAP (a JSON object of stage->roleCode)
 * is set, in which case that REPLACES the default. Validated once at
 * construction so a bad map fails fast at boot instead of mis-routing a
 * handover at runtime.
 */
@Injectable()
export class StageRoleProvider {
  private readonly logger = new Logger(StageRoleProvider.name);
  private readonly map: Record<string, RoleCode>;

  constructor(config: ConfigService) {
    const raw = config.get<string>('WORKFLOW_STAGE_ROLE_MAP');
    if (raw && raw.trim() !== '') {
      const parsed = JSON.parse(raw) as Record<string, string>;
      this.map = validateStageRoleMap(parsed);
      this.logger.log(
        `Loaded stage->role map from env (${Object.keys(this.map).length} stages)`,
      );
    } else {
      this.map = validateStageRoleMap({ ...DEFAULT_STAGE_ROLE_MAP });
    }
  }

  /** Role code that owns this stage, or null if the stage is unmapped. */
  roleForStage(stage: string): RoleCode | null {
    return this.map[stage] ?? null;
  }
}
