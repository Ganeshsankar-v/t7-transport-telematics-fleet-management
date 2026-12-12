import { plainToInstance, Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

/**
 * Environment schema, validated at boot by ConfigModule (fail fast on bad values).
 * Dev-safe defaults are provided so `npm run start` works out of the box;
 * real environments must set every value explicitly (see .env.example).
 */
export class EnvironmentVariables {
  @IsString()
  @Matches(/^postgres(ql)?:\/\//, {
    message: 'DATABASE_URL must be a postgres:// or postgresql:// URL',
  })
  DATABASE_URL: string = 'postgresql://sdlc:sdlc_dev_password@localhost:5432/sdlc';

  @IsString()
  @MinLength(16, { message: 'JWT_SECRET must be at least 16 characters' })
  JWT_SECRET: string = 'dev-only-jwt-secret-change-me';

  @IsString()
  @MinLength(16, { message: 'SERVICE_TOKEN must be at least 16 characters' })
  SERVICE_TOKEN: string = 'dev-only-service-token-change-me';

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  // --- Phase 2: outbound Teams messaging ---
  // When false (default) or when any credential is missing, the app uses the
  // deterministic StubTeamsGateway and never calls Microsoft. Real proactive
  // send needs all three TEAMS_* credentials and a registered tenant app.
  // Env vars arrive as strings; coerce 'true'/'1' to boolean (default false)
  // so implicit conversion does not turn the string 'false' into true.
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim().toLowerCase() === 'true' || value.trim() === '1'
      : Boolean(value),
  )
  @IsBoolean()
  TEAMS_ENABLED: boolean = false;

  @IsOptional()
  @IsString()
  TEAMS_APP_ID?: string;

  @IsOptional()
  @IsString()
  TEAMS_TENANT_ID?: string;

  @IsOptional()
  @IsString()
  TEAMS_APP_PASSWORD?: string;

  // --- Option 2: Teams Workflows incoming webhook (no bot, notify-only) ---
  // When set (and the bot path above is not fully configured), outbound cards
  // are POSTed to this Workflows webhook and approvals are decided in the
  // dashboard. SECRET: the URL is a bearer capability — never log it; redact.
  @IsOptional()
  @IsString()
  TEAMS_WEBHOOK_URL?: string;

  // Base URL of the React dashboard; used for "Review & decide in dashboard"
  // links on notify-only cards.
  @IsOptional()
  @IsString()
  DASHBOARD_URL: string = 'http://localhost:5173';

  // Base URL of the TZ Workspace (OpenProject). When set, notify-only cards
  // also carry "Approve / decide in workspace", opening /tz_approvals/:key.
  // Unset = no workspace button (dashboard only).
  @IsOptional()
  @IsString()
  WORKSPACE_URL?: string;

  // Comma-separated allow-list of browser origins for the dashboard (CORS).
  // Unset = reflect the request origin (dev convenience). Set explicitly in
  // staging/production, e.g. "https://dashboard.example.com".
  @IsOptional()
  @IsString()
  CORS_ORIGINS?: string;

  // --- Phase 6: reminder / escalation policy (ReminderPolicy reads these) ---
  // All thresholds are **elapsed wall-clock minutes** since the approval
  // request was created — a business-hours / working-calendar model is a
  // deliberate simplification left as a future extension. Per-project overrides
  // are out of scope (future extension); these are the single global policy.
  // Env values arrive as strings; enableImplicitConversion coerces them to int.

  /** Age (minutes) at which the first reminder is due. Default 4h. */
  @IsOptional()
  @IsInt()
  @Min(1)
  REMINDER_FIRST_MINUTES: number = 240;

  /** Age (minutes) at which the second reminder is due. Default 24h. */
  @IsOptional()
  @IsInt()
  @Min(1)
  REMINDER_SECOND_MINUTES: number = 1440;

  /** Age (minutes) at which the request is escalated. Default 48h. */
  @IsOptional()
  @IsInt()
  @Min(1)
  ESCALATION_MINUTES: number = 2880;

  /** Age (minutes) at which the request is considered overdue. Default 48h. */
  @IsOptional()
  @IsInt()
  @Min(1)
  OVERDUE_MINUTES: number = 2880;

  /** How often the reminder sweep runs, in minutes (cron interval). Default 15. */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1440)
  REMINDER_SWEEP_MINUTES: number = 15;

  // --- Failure-recovery orchestration (ADR-003) ---
  // Cap on automated recovery attempts before escalation. The service clamps
  // this to the governance default (3) and never raises it above — a value > 3
  // is accepted here but still capped at 3 at runtime. Default 3.
  @IsOptional()
  @IsInt()
  @Min(1)
  RECOVERY_MAX_ATTEMPTS: number = 3;

  // --- Phase 6: queue worker ---
  // The worker (started in main.ts after app.listen) drains the Teams delivery
  // queue and runs the reminder sweep. Disable in environments that must not
  // process the queue (e.g. a read-only replica). Default true in main.ts.
  // Read the RAW plain value from `obj` (not the already-converted `value`):
  // with enableImplicitConversion, the string 'false' would otherwise be
  // coerced to a truthy boolean before this transform sees it.
  @Transform(({ obj }) => {
    const raw = (obj as Record<string, unknown>).WORKER_ENABLED;
    if (typeof raw === 'string') {
      const v = raw.trim().toLowerCase();
      return !(v === 'false' || v === '0');
    }
    return raw === undefined ? true : Boolean(raw);
  })
  @IsBoolean()
  WORKER_ENABLED: boolean = true;
}

export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  // Drop empty strings so class initializers supply the dev defaults.
  const cleaned = Object.fromEntries(
    Object.entries(config).filter(([, v]) => v !== '' && v !== undefined),
  );
  const validated = plainToInstance(EnvironmentVariables, cleaned, {
    enableImplicitConversion: true,
    exposeDefaultValues: true,
  });
  const errors = validateSync(validated, {
    whitelist: true,
    forbidUnknownValues: false,
  });
  if (errors.length > 0) {
    const details = errors
      .map((e) => Object.values(e.constraints ?? {}).join('; '))
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }
  return validated;
}
