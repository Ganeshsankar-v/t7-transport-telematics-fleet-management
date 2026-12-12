import { Module } from '@nestjs/common';
import { TeamsModule } from '../teams/teams.module';
import { ReminderPolicy } from './reminder-policy';
import { ReminderSweepService } from './reminder-sweep.service';

/**
 * Phase 6 — reminders & escalations. Provides the env-driven ReminderPolicy and
 * the ReminderSweepService (started on a schedule by the worker bootstrap).
 *
 * Relies on the global DatabaseModule (CORE_DATA_SOURCE) for repositories and
 * imports TeamsModule for channel resolution + the notification entrypoint. It
 * registers NO lifecycle hooks and starts NO queue work itself — the worker
 * bootstrap (main.ts, after app.listen) drives the sweep, so app.init() never
 * touches pg-boss.
 */
@Module({
  imports: [TeamsModule],
  providers: [ReminderPolicy, ReminderSweepService],
  exports: [ReminderPolicy, ReminderSweepService],
})
export class RemindersModule {}
