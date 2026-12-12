import { BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { RecoveryEvent } from './entities/recovery-event.entity';
import { RecoveryNotificationService } from './recovery-notification.service';
import { RecoveryService } from './recovery.service';
import {
  AdvanceRecoveryDto,
} from './dto/advance-recovery.dto';
import { IngestFailureDto } from './dto/ingest-failure.dto';
import { RecoveryStatus, STATUS_NOTIFICATION } from './recovery.types';

/**
 * Phase F — end-to-end VALIDATION of the failure-recovery orchestrator
 * (ADR-003 / WS35, request §9 "simulate 10 scenarios").
 *
 * SIMULATED, NOT LIVE. These scenarios drive the REAL state machine and the
 * REAL `RecoveryService` through full failure lifecycles, but the DataSource is
 * an in-memory double and the Teams pipeline is a spy — no Postgres, no Docker,
 * no network, no real client data (synthetic failure text only; Rule 05). What
 * they prove is exactly the orchestration contract: the allowed transitions,
 * the retry cap + escalation, idempotent dedup, the approval-gate stop and the
 * Teams events fired. The DEV/QA/OPS *work* inside each stage (real lint, tests,
 * Docker rebuild, scans) is proven by its own tooling at run time with quoted
 * evidence, per the `failure-recovery` skill — it is NOT simulated here.
 */
describe('Recovery orchestration — 10 end-to-end scenarios (simulated)', () => {
  let eventRepo: { findOne: jest.Mock; find: jest.Mock };
  let notifications: { notify: jest.Mock };
  let config: { get: jest.Mock };
  let service: RecoveryService;
  let byId: Map<string, RecoveryEvent>;
  let byEventId: Map<string, RecoveryEvent>;
  let recoveryWrites: number;
  let auditWrites: number;
  let idSeq: number;

  beforeEach(() => {
    byId = new Map();
    byEventId = new Map();
    recoveryWrites = 0;
    auditWrites = 0;
    idSeq = 0;

    const isRecoveryRow = (v: Record<string, unknown>) =>
      typeof v?.failureType === 'string' && typeof v?.source === 'string';

    const manager = {
      create: (_e: unknown, v: Record<string, unknown>) => v,
      save: (value: Record<string, unknown>) => {
        if (isRecoveryRow(value)) {
          if (!value.id) value.id = `rec-${++idSeq}`;
          byId.set(value.id as string, value as unknown as RecoveryEvent);
          byEventId.set(
            value.eventId as string,
            value as unknown as RecoveryEvent,
          );
          recoveryWrites += 1;
        } else {
          auditWrites += 1;
        }
        return Promise.resolve(value);
      },
    };

    eventRepo = {
      findOne: jest.fn(({ where }: { where: Record<string, string> }) => {
        if (where.id) return Promise.resolve(byId.get(where.id) ?? null);
        if (where.eventId)
          return Promise.resolve(byEventId.get(where.eventId) ?? null);
        return Promise.resolve(null);
      }),
      find: jest.fn().mockResolvedValue([]),
    };
    notifications = { notify: jest.fn().mockResolvedValue(undefined) };
    config = { get: jest.fn().mockReturnValue(undefined) }; // default cap = 3

    const dataSource = {
      getRepository: jest.fn((entity: { name: string }) => {
        if (entity.name === 'RecoveryEvent') return eventRepo;
        throw new Error(`unexpected repo ${entity.name}`);
      }),
      transaction: jest.fn((cb: (m: unknown) => Promise<unknown>) =>
        cb(manager),
      ),
    };

    service = new RecoveryService(
      dataSource as unknown as DataSource,
      notifications as unknown as RecoveryNotificationService,
      config as unknown as ConfigService,
    );
  });

  // --- helpers ---------------------------------------------------------------

  /** Named Teams events fired so far, in order (via STATUS_NOTIFICATION). */
  const firedEvents = (): Array<string | undefined> =>
    notifications.notify.mock.calls.map(
      ([, status]: [RecoveryEvent, RecoveryStatus]) =>
        STATUS_NOTIFICATION[status]?.event,
    );

  /** Ingest one failure, then walk the given advance steps, asserting each lands. */
  async function run(
    ingestDto: IngestFailureDto,
    steps: Array<AdvanceRecoveryDto & { expect?: RecoveryStatus }>,
  ): Promise<RecoveryEvent> {
    const event = await service.ingest(ingestDto);
    expect(event.status).toBe('DETECTED');
    for (const step of steps) {
      const { expect: want, ...dto } = step;
      const r = await service.advance(event.id, dto);
      expect(r.status).toBe(want ?? dto.status);
    }
    return event;
  }

  /** The forward "happy path" advance steps from ANALYZING through the approval gate. */
  const toApprovalGate = (): Array<AdvanceRecoveryDto> => [
    { status: 'ANALYZING', evidence: 'RCA: root cause identified (synthetic)' },
    { status: 'DEV_IN_PROGRESS', evidence: 'fix scoped to failing item' },
    {
      status: 'DEV_COMPLETED',
      evidence: 'lint + unit tests pass (quoted at run time)',
      branchRef: 'fix/DEF-sim-1',
      prRef: 'https://github.com/o/r/pull/1',
    },
    { status: 'QA_IN_PROGRESS', evidence: 'QA started (synthetic data only)' },
    { status: 'QA_PASSED', evidence: 'QA report: PASS (report path quoted)' },
    { status: 'DEVOPS_IN_PROGRESS', evidence: 'DevOps validation started' },
    {
      status: 'DEPLOYMENT_READY',
      evidence: 'image rebuilt, health checks green, scans clean',
    },
    { status: 'APPROVAL_PENDING', evidence: 'deployment-readiness report attached' },
  ];

  // --- Scenario 1 ------------------------------------------------------------
  it('S1 Docker build failure (CI) → full recovery, STOPS at the approval gate', async () => {
    const event = await run(
      {
        eventId: 'ci:o/r:101:1:ci-api',
        projectId: 'SDLC',
        source: 'ci',
        failureType: 'docker_build',
        summary: 'docker build failed: ERROR failed to solve',
      },
      toApprovalGate(),
    );

    expect(event.status).toBe('APPROVAL_PENDING');
    expect(event.attempt).toBe(0); // first-time fix, no retry
    expect(event.responsibleRole).toBe('OPS');

    // The machine forbids skipping the human approval record: you cannot jump
    // APPROVAL_PENDING -> COMPLETED. COMPLETED is only reachable via APPROVED,
    // and APPROVED is the human approver's explicit, recorded action (the skill
    // forbids the AI from recording it) — not something automation reaches on
    // its own by walking the happy path.
    await expect(
      service.advance(event.id, { status: 'COMPLETED' }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(firedEvents()).toEqual([
      'failureDetected',
      'rootCauseIdentified',
      'devTriggered',
      'devCompleted',
      'qaStarted',
      'qaPassed',
      'devopsStarted',
      'deploymentReady',
      'approvalRequired',
    ]);
  });

  // --- Scenario 2 ------------------------------------------------------------
  it('S2 Compile failure (local) → dev build fails once, retries, recovers (attempt 1)', async () => {
    const event = await run(
      {
        eventId: 'local:sess:compile:abc',
        projectId: 'SDLC',
        source: 'local',
        failureType: 'compile',
      },
      [
        { status: 'ANALYZING' },
        { status: 'DEV_IN_PROGRESS' },
        { status: 'BUILD_FAILED', evidence: 'tsc still failing' },
        { status: 'DEV_IN_PROGRESS', evidence: 'retry' }, // retry -> attempt 1
        { status: 'DEV_COMPLETED', prRef: 'https://github.com/o/r/pull/2' },
        { status: 'QA_IN_PROGRESS' },
        { status: 'QA_PASSED' },
        { status: 'DEVOPS_IN_PROGRESS' },
        { status: 'DEPLOYMENT_READY' },
        { status: 'APPROVAL_PENDING' },
      ],
    );

    expect(event.status).toBe('APPROVAL_PENDING');
    expect(event.attempt).toBe(1); // one retry consumed
    expect(firedEvents()).toContain('approvalRequired');
  });

  // --- Scenario 3 ------------------------------------------------------------
  it('S3 Dependency install failure (local) → recovers to the approval gate', async () => {
    const event = await run(
      {
        eventId: 'local:sess:dependency:def',
        projectId: 'SDLC',
        source: 'local',
        failureType: 'dependency',
      },
      toApprovalGate(),
    );
    expect(event.status).toBe('APPROVAL_PENDING');
    expect(event.attempt).toBe(0);
  });

  // --- Scenario 4 ------------------------------------------------------------
  it('S4 Unit-test failure (CI) → QA catches a regression, loops back to DEV, then passes', async () => {
    const event = await run(
      {
        eventId: 'ci:o/r:140:1:ci-api',
        projectId: 'SDLC',
        source: 'ci',
        failureType: 'unit_test',
      },
      [
        { status: 'ANALYZING' },
        { status: 'DEV_IN_PROGRESS' },
        { status: 'DEV_COMPLETED', prRef: 'https://github.com/o/r/pull/4' },
        { status: 'QA_IN_PROGRESS' },
        { status: 'QA_FAILED', evidence: 'regression in adjacent module' },
        { status: 'DEV_IN_PROGRESS', evidence: 'rework' }, // retry -> attempt 1
        { status: 'DEV_COMPLETED' },
        { status: 'QA_IN_PROGRESS' },
        { status: 'QA_PASSED' },
        { status: 'DEVOPS_IN_PROGRESS' },
        { status: 'DEPLOYMENT_READY' },
        { status: 'APPROVAL_PENDING' },
      ],
    );

    expect(event.status).toBe('APPROVAL_PENDING');
    expect(event.attempt).toBe(1);
    expect(firedEvents()).toContain('qaFailed'); // the FAIL was announced
  });

  // --- Scenario 5 ------------------------------------------------------------
  it('S5 API / integration-test failure (CI) → recovers to the approval gate', async () => {
    const event = await run(
      {
        eventId: 'ci:o/r:155:1:ci-api',
        projectId: 'SDLC',
        source: 'ci',
        failureType: 'integration',
      },
      toApprovalGate(),
    );
    expect(event.status).toBe('APPROVAL_PENDING');
  });

  // --- Scenario 6 ------------------------------------------------------------
  it('S6 Security-scan failure (CI) → recovers; QA re-checks security before pass', async () => {
    const event = await run(
      {
        eventId: 'ci:o/r:160:1:ci-api',
        projectId: 'SDLC',
        source: 'ci',
        failureType: 'security',
        summary: 'npm audit: 1 high vulnerability',
      },
      toApprovalGate(),
    );
    expect(event.status).toBe('APPROVAL_PENDING');
    expect(event.failureType).toBe('security');
  });

  // --- Scenario 7 ------------------------------------------------------------
  it('S7 External CI/CD pipeline failure (GitHub Actions ingress) → recovers', async () => {
    // The composite action POSTs with source=ci / failureType=ci_cd; the hook
    // never claims to monitor this — Actions does (request §3).
    const event = await run(
      {
        eventId: 'ci:o/r:170:2:ci-web', // run_attempt 2 — a re-run dedupes on this id
        projectId: 'SDLC',
        source: 'ci',
        failureType: 'ci_cd',
      },
      toApprovalGate(),
    );
    expect(event.status).toBe('APPROVAL_PENDING');
    expect(event.source).toBe('ci');
  });

  // --- Scenario 8 ------------------------------------------------------------
  it('S8 Staging deployment failure (deploy) → DevOps validation fails, loops back, recovers', async () => {
    const event = await run(
      {
        eventId: 'deploy:o/r:180:1:api:staging',
        projectId: 'SDLC',
        source: 'deploy',
        failureType: 'deployment',
      },
      [
        { status: 'ANALYZING' },
        { status: 'DEV_IN_PROGRESS' },
        { status: 'DEV_COMPLETED' },
        { status: 'QA_IN_PROGRESS' },
        { status: 'QA_PASSED' },
        { status: 'DEVOPS_IN_PROGRESS' },
        { status: 'BUILD_FAILED', evidence: 'container failed health check on staging' },
        { status: 'DEV_IN_PROGRESS', evidence: 'fix startup config' }, // retry -> 1
        { status: 'DEV_COMPLETED' },
        { status: 'QA_IN_PROGRESS' },
        { status: 'QA_PASSED' },
        { status: 'DEVOPS_IN_PROGRESS' },
        { status: 'DEPLOYMENT_READY' },
        { status: 'APPROVAL_PENDING' },
      ],
    );
    expect(event.status).toBe('APPROVAL_PENDING');
    expect(event.attempt).toBe(1);
  });

  // --- Scenario 9 ------------------------------------------------------------
  it('S9 Health-check failure (health) → retries exhaust the cap, ESCALATES (loop prevention §7)', async () => {
    const event = await service.ingest({
      eventId: 'health:o/r:190:probe:api:staging',
      projectId: 'SDLC',
      source: 'health',
      failureType: 'health_check',
    });

    // Drive three failed attempts; the 4th retry would exceed cap 3 -> ESCALATED.
    const cycle: AdvanceRecoveryDto[] = [
      { status: 'ANALYZING' },
      { status: 'DEV_IN_PROGRESS' },
      { status: 'BUILD_FAILED' },
      { status: 'DEV_IN_PROGRESS' }, // retry -> 1
      { status: 'BUILD_FAILED' },
      { status: 'DEV_IN_PROGRESS' }, // retry -> 2
      { status: 'BUILD_FAILED' },
      { status: 'DEV_IN_PROGRESS' }, // retry -> 3
      { status: 'BUILD_FAILED' },
    ];
    for (const step of cycle) await service.advance(event.id, step);

    // The 4th retry (would be attempt 4 > cap 3) is forced to ESCALATED.
    const escalated = await service.advance(event.id, {
      status: 'DEV_IN_PROGRESS',
    });
    expect(escalated.status).toBe('ESCALATED');
    expect(escalated.attempt).toBe(4);
    expect(firedEvents()).toContain('manualIntervention');

    // Terminal — no further transition, no restart to dodge the cap.
    await expect(
      service.advance(event.id, { status: 'DEV_IN_PROGRESS' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  // --- Scenario 10 -----------------------------------------------------------
  it('S10 Governance & safety guards — dedup, illegal transitions, approval gate, BLOCKED re-entry', async () => {
    // (a) Idempotent ingress: the same eventId never starts a second recovery.
    const first = await service.ingest({
      eventId: 'ci:o/r:200:1:ci-api',
      projectId: 'SDLC',
      source: 'ci',
      failureType: 'unit_test',
    });
    const writesAfterFirst = recoveryWrites;
    const notifyAfterFirst = notifications.notify.mock.calls.length;
    const dup = await service.ingest({
      eventId: 'ci:o/r:200:1:ci-api', // replayed CI callback
      projectId: 'SDLC',
      source: 'ci',
      failureType: 'unit_test',
    });
    expect(dup.id).toBe(first.id);
    expect(recoveryWrites).toBe(writesAfterFirst); // no second write
    expect(notifications.notify.mock.calls.length).toBe(notifyAfterFirst); // no second notice

    // (b) Illegal transition (skipping stages) is rejected AND not written.
    const beforeIllegal = recoveryWrites + auditWrites;
    await expect(
      service.advance(first.id, { status: 'QA_PASSED' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(recoveryWrites + auditWrites).toBe(beforeIllegal); // nothing persisted

    // (c) Out-of-scope fix → BLOCKED, then a human re-enters the lifecycle.
    await service.advance(first.id, { status: 'ANALYZING' });
    const blocked = await service.advance(first.id, {
      status: 'BLOCKED',
      evidence: 'fix needs new scope — raised a CR candidate to the BA',
    });
    expect(blocked.status).toBe('BLOCKED');
    const resumed = await service.advance(first.id, { status: 'DEV_IN_PROGRESS' });
    expect(resumed.status).toBe('DEV_IN_PROGRESS');
    expect(resumed.attempt).toBe(0); // re-entry from BLOCKED is not a retry
  });
});
