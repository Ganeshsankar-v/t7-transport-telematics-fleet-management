import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import PgBoss from 'pg-boss';

/**
 * Thin wrapper over pg-boss.
 *
 * Does NOT connect at construction / module init — pg-boss is instantiated
 * lazily and only connects when start() is called, so the app boots without a
 * database. isReady() is a cheap health probe that never touches the DB.
 */
@Injectable()
export class QueueService implements OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private boss: PgBoss | null = null;
  private started = false;

  constructor(private readonly config: ConfigService) {}

  /** Connects pg-boss. Call this explicitly (e.g. from a worker bootstrap). */
  async start(): Promise<void> {
    if (this.started) return;
    const connectionString = this.config.get<string>('DATABASE_URL');
    this.boss = this.createBoss(connectionString);
    this.boss.on('error', (err) => this.logger.error('pg-boss error', err));
    await this.boss.start();
    this.started = true;
    this.logger.log('pg-boss started');
  }

  /** True once start() has connected successfully. Does not hit the database. */
  isReady(): boolean {
    return this.started;
  }

  /**
   * Returns the started pg-boss instance, starting it first if needed. Used by
   * the worker bootstrap to register handlers (boss.work) and schedules
   * (boss.schedule). Throws if the connection could not be established.
   */
  async getBoss(): Promise<PgBoss> {
    if (!this.started) {
      await this.start();
    }
    if (!this.boss) {
      throw new Error('Queue not available');
    }
    return this.boss;
  }

  /**
   * Publishes a job onto a named queue. Starts pg-boss on first use (lazy), so
   * callers need not manage the connection. Returns the pg-boss job id.
   *
   * `options` is passed straight through to pg-boss send() — e.g. retryLimit,
   * retryDelay, retryBackoff for the delivery queue.
   */
  async enqueue<T extends object>(
    queueName: string,
    data: T,
    options: PgBoss.SendOptions = {},
  ): Promise<string | null> {
    if (!this.started) {
      await this.start();
    }
    if (!this.boss) {
      throw new Error('Queue not available');
    }
    return this.boss.send(queueName, data, options);
  }

  async stop(): Promise<void> {
    if (this.boss && this.started) {
      await this.boss.stop();
      this.started = false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.stop();
  }

  /** Isolated for testability (mocked in unit tests). */
  protected createBoss(connectionString?: string): PgBoss {
    return new PgBoss({ connectionString });
  }
}
