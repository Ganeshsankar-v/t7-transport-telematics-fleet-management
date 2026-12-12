import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { ProjectDeliveryModeProvider } from './project-delivery-mode.provider';

/** Builds a provider whose Project lookup and config value are mocked. */
const build = (
  project: { code: string } | null,
  configValue?: string,
): ProjectDeliveryModeProvider => {
  const dataSource = {
    getRepository: jest.fn(() => ({
      findOne: jest.fn().mockResolvedValue(project),
    })),
  } as unknown as DataSource;
  const config = {
    get: jest.fn(() => configValue),
  } as unknown as ConfigService;
  return new ProjectDeliveryModeProvider(dataSource, config);
};

describe('ProjectDeliveryModeProvider', () => {
  it('resolves team when the project code maps to team', async () => {
    const provider = build(
      { code: 'SDLC' },
      '{"SDLC":"team","ACME":"solo"}',
    );
    await expect(provider.resolveMode('p-1')).resolves.toBe('team');
  });

  it('resolves solo when the project code maps to solo', async () => {
    const provider = build({ code: 'ACME' }, '{"ACME":"solo"}');
    await expect(provider.resolveMode('p-2')).resolves.toBe('solo');
  });

  it('fail-safes to solo when the code is absent from the config', async () => {
    const provider = build({ code: 'OTHER' }, '{"SDLC":"team"}');
    await expect(provider.resolveMode('p-3')).resolves.toBe('solo');
  });

  it('fail-safes to solo when no config is set', async () => {
    const provider = build({ code: 'SDLC' }, undefined);
    await expect(provider.resolveMode('p-4')).resolves.toBe('solo');
  });

  it('fail-safes to solo for an unknown project', async () => {
    const provider = build(null, '{"SDLC":"team"}');
    await expect(provider.resolveMode('p-404')).resolves.toBe('solo');
  });

  it('fail-safes to solo when the config JSON is unparseable', async () => {
    const provider = build({ code: 'SDLC' }, '{not json');
    await expect(provider.resolveMode('p-5')).resolves.toBe('solo');
  });

  it('treats any non-"team" value as solo', async () => {
    const provider = build({ code: 'SDLC' }, '{"SDLC":"hybrid"}');
    await expect(provider.resolveMode('p-6')).resolves.toBe('solo');
  });
});
