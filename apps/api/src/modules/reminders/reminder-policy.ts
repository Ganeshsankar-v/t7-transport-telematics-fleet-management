import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Reminder / escalation thresholds, in **elapsed wall-clock minutes** since an
 * approval request was created.
 *
 * A business-hours / working-calendar model (skipping nights and weekends) is a
 * deliberate simplification left as a future extension, as are per-project
 * overrides — this provider exposes the single global policy read from env.
 */
@Injectable()
export class ReminderPolicy {
  /** Age (minutes) at which the first reminder becomes due. */
  readonly firstMinutes: number;
  /** Age (minutes) at which the second reminder becomes due. */
  readonly secondMinutes: number;
  /** Age (minutes) at which the request is escalated. */
  readonly escalationMinutes: number;
  /** Age (minutes) at which the request is considered overdue. */
  readonly overdueMinutes: number;
  /** How often the sweep runs, in minutes (drives the cron interval). */
  readonly sweepMinutes: number;

  constructor(config: ConfigService) {
    this.firstMinutes = config.get<number>('REMINDER_FIRST_MINUTES', 240);
    this.secondMinutes = config.get<number>('REMINDER_SECOND_MINUTES', 1440);
    this.escalationMinutes = config.get<number>('ESCALATION_MINUTES', 2880);
    this.overdueMinutes = config.get<number>('OVERDUE_MINUTES', 2880);
    this.sweepMinutes = config.get<number>('REMINDER_SWEEP_MINUTES', 15);
  }
}
