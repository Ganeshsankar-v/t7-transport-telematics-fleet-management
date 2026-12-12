import { ConfigService } from '@nestjs/config';
import { QueueService } from './queue.service';

/** Test subclass that swaps the real pg-boss for a mock. */
class TestQueueService extends QueueService {
  public mockBoss = {
    start: jest.fn().mockResolvedValue(undefined),
    stop: jest.fn().mockResolvedValue(undefined),
    on: jest.fn(),
  };
  public createCalls = 0;

  protected createBoss(): never {
    this.createCalls++;
    return this.mockBoss as never;
  }
}

function makeService() {
  const config = { get: () => 'postgresql://x' } as unknown as ConfigService;
  return new TestQueueService(config);
}

describe('QueueService', () => {
  it('does not connect at construction (lazy)', () => {
    const svc = makeService();
    expect(svc.isReady()).toBe(false);
    expect(svc.createCalls).toBe(0);
  });

  it('connects on start() and reports ready', async () => {
    const svc = makeService();
    await svc.start();
    expect(svc.mockBoss.start).toHaveBeenCalledTimes(1);
    expect(svc.isReady()).toBe(true);
  });

  it('is idempotent: start() twice connects once', async () => {
    const svc = makeService();
    await svc.start();
    await svc.start();
    expect(svc.mockBoss.start).toHaveBeenCalledTimes(1);
    expect(svc.createCalls).toBe(1);
  });

  it('stop() disconnects and clears ready', async () => {
    const svc = makeService();
    await svc.start();
    await svc.stop();
    expect(svc.mockBoss.stop).toHaveBeenCalledTimes(1);
    expect(svc.isReady()).toBe(false);
  });

  it('onModuleDestroy stops a started queue', async () => {
    const svc = makeService();
    await svc.start();
    await svc.onModuleDestroy();
    expect(svc.mockBoss.stop).toHaveBeenCalledTimes(1);
  });
});
