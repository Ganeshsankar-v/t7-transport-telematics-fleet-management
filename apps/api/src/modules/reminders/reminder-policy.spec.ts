import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { validateEnv } from '../../config/env.validation';
import { ReminderPolicy } from './reminder-policy';

/**
 * ReminderPolicy reads the five thresholds from ConfigService. Also exercises
 * env.validation so the dev defaults and string→int coercion are covered
 * without a DB.
 */
describe('ReminderPolicy', () => {
  it('reads thresholds from config', () => {
    const config = {
      get: (key: string, def: number) =>
        ({
          REMINDER_FIRST_MINUTES: 30,
          REMINDER_SECOND_MINUTES: 60,
          ESCALATION_MINUTES: 120,
          OVERDUE_MINUTES: 180,
          REMINDER_SWEEP_MINUTES: 5,
        })[key] ?? def,
    } as unknown as ConfigService;

    const policy = new ReminderPolicy(config);

    expect(policy.firstMinutes).toBe(30);
    expect(policy.secondMinutes).toBe(60);
    expect(policy.escalationMinutes).toBe(120);
    expect(policy.overdueMinutes).toBe(180);
    expect(policy.sweepMinutes).toBe(5);
  });

  it('falls back to the config default when a key is unset', () => {
    const config = {
      get: (_key: string, def: number) => def,
    } as unknown as ConfigService;

    const policy = new ReminderPolicy(config);

    expect(policy.firstMinutes).toBe(240);
    expect(policy.secondMinutes).toBe(1440);
    expect(policy.escalationMinutes).toBe(2880);
    expect(policy.overdueMinutes).toBe(2880);
    expect(policy.sweepMinutes).toBe(15);
  });

  it('env validation supplies dev defaults for all thresholds', () => {
    const env = validateEnv({});

    expect(env.REMINDER_FIRST_MINUTES).toBe(240);
    expect(env.REMINDER_SECOND_MINUTES).toBe(1440);
    expect(env.ESCALATION_MINUTES).toBe(2880);
    expect(env.OVERDUE_MINUTES).toBe(2880);
    expect(env.REMINDER_SWEEP_MINUTES).toBe(15);
    expect(env.WORKER_ENABLED).toBe(true);
  });

  it('env validation coerces string env values to ints and WORKER_ENABLED to bool', () => {
    const env = validateEnv({
      REMINDER_FIRST_MINUTES: '45',
      REMINDER_SWEEP_MINUTES: '10',
      WORKER_ENABLED: 'false',
    });

    expect(env.REMINDER_FIRST_MINUTES).toBe(45);
    expect(env.REMINDER_SWEEP_MINUTES).toBe(10);
    expect(env.WORKER_ENABLED).toBe(false);
  });
});
