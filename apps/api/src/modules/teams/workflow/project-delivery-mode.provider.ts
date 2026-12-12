import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { CORE_DATA_SOURCE } from '../../../database/database.module';
import { Project } from '../../projects/entities/project.entity';

export type DeliveryMode = 'team' | 'solo';

/**
 * Resolves a project's delivery mode (team | solo) per project, read-through
 * from configuration (ADR-002) — NOT a DB column. PROJECT_CONFIG.md is the
 * single source of truth; its per-project value is surfaced to the backend as
 * PROJECT_DELIVERY_MODES: a JSON object keyed by project CODE, e.g.
 * {"SDLC":"team","ACME":"solo"}.
 *
 * Fail-safe rule (ADR-002): if the mode cannot be resolved for any reason
 * (no config, unknown project, unparseable value), default to 'solo' so the
 * additional handover notification is strictly opt-in — an unconfigured or
 * misconfigured project never spams channels or blocks the existing flow.
 */
@Injectable()
export class ProjectDeliveryModeProvider {
  private readonly logger = new Logger(ProjectDeliveryModeProvider.name);

  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
    private readonly config: ConfigService,
  ) {}

  async resolveMode(projectId: string): Promise<DeliveryMode> {
    try {
      const project = await this.dataSource
        .getRepository(Project)
        .findOne({ where: { id: projectId } });
      if (!project) {
        return 'solo';
      }
      const raw = this.config.get<string>('PROJECT_DELIVERY_MODES');
      if (!raw || raw.trim() === '') {
        return 'solo';
      }
      const modes = JSON.parse(raw) as Record<string, string>;
      return modes[project.code] === 'team' ? 'team' : 'solo';
    } catch (err) {
      this.logger.warn(
        `Could not resolve delivery mode for project ${projectId}; ` +
          `defaulting to solo. ${(err as Error).message}`,
      );
      return 'solo';
    }
  }
}
