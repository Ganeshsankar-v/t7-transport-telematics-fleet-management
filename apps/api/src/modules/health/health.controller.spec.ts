import { DataSource } from 'typeorm';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('reports db:up when the datasource answers SELECT 1', async () => {
    const dataSource = {
      isInitialized: true,
      query: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    } as unknown as DataSource;
    const controller = new HealthController(dataSource);

    await expect(controller.check()).resolves.toEqual({ status: 'ok', db: 'up' });
    expect(dataSource.query).toHaveBeenCalledWith('SELECT 1');
  });

  it('initializes a lazy datasource before probing', async () => {
    const initialize = jest.fn().mockResolvedValue(undefined);
    const dataSource = {
      isInitialized: false,
      initialize,
      query: jest.fn().mockResolvedValue([{}]),
    } as unknown as DataSource;
    const controller = new HealthController(dataSource);

    await expect(controller.check()).resolves.toEqual({ status: 'ok', db: 'up' });
    expect(initialize).toHaveBeenCalledTimes(1);
  });

  it('reports db:down (still 200) when connecting throws', async () => {
    const dataSource = {
      isInitialized: false,
      initialize: jest.fn().mockRejectedValue(new Error('ECONNREFUSED')),
      query: jest.fn(),
    } as unknown as DataSource;
    const controller = new HealthController(dataSource);

    await expect(controller.check()).resolves.toEqual({
      status: 'ok',
      db: 'down',
    });
  });

  it('reports db:down when the query throws', async () => {
    const dataSource = {
      isInitialized: true,
      query: jest.fn().mockRejectedValue(new Error('connection lost')),
    } as unknown as DataSource;
    const controller = new HealthController(dataSource);

    await expect(controller.check()).resolves.toEqual({
      status: 'ok',
      db: 'down',
    });
  });
});
