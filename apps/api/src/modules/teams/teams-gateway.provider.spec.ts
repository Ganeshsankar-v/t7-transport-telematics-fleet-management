import { ConfigService } from '@nestjs/config';
import { SdkTeamsGateway } from './gateway/sdk-teams.gateway';
import { StubTeamsGateway } from './gateway/stub-teams.gateway';
import { WebhookTeamsGateway } from './gateway/webhook-teams.gateway';
import {
  resolveTeamsMode,
  teamsCardModeProvider,
  teamsGatewayProvider,
} from './teams-gateway.provider';

/**
 * Pure unit test — ConfigService mocked. Verifies the documented 3-way
 * selection order (sdk > webhook > stub) and that the card mode is derived
 * from the same resolver (webhook => 'link', everything else 'interactive').
 */
describe('teams gateway / card-mode providers', () => {
  function configWith(values: Record<string, unknown>): ConfigService {
    return {
      get: jest.fn((key: string) => values[key]),
    } as unknown as ConfigService;
  }

  const botCreds = {
    TEAMS_ENABLED: true,
    TEAMS_APP_ID: 'app',
    TEAMS_TENANT_ID: 'tenant',
    TEAMS_APP_PASSWORD: 'secret',
  };

  type Factory<T> = (config: ConfigService) => T;
  const gatewayFactory = (
    teamsGatewayProvider as unknown as { useFactory: Factory<unknown> }
  ).useFactory;
  const cardModeFactory = (
    teamsCardModeProvider as unknown as { useFactory: Factory<string> }
  ).useFactory;

  it('selects sdk when TEAMS_ENABLED and full credentials are present', () => {
    const config = configWith({ ...botCreds, TEAMS_WEBHOOK_URL: 'https://x' });
    expect(resolveTeamsMode(config)).toBe('sdk');
    expect(gatewayFactory(config)).toBeInstanceOf(SdkTeamsGateway);
    expect(cardModeFactory(config)).toBe('interactive');
  });

  it('selects webhook when the bot path is not fully configured but TEAMS_WEBHOOK_URL is set', () => {
    const config = configWith({
      TEAMS_ENABLED: false,
      TEAMS_WEBHOOK_URL: 'https://example.test/hook',
    });
    expect(resolveTeamsMode(config)).toBe('webhook');
    expect(gatewayFactory(config)).toBeInstanceOf(WebhookTeamsGateway);
    expect(cardModeFactory(config)).toBe('link');
  });

  it('falls back to webhook when TEAMS_ENABLED is true but credentials are incomplete', () => {
    const config = configWith({
      TEAMS_ENABLED: true,
      TEAMS_APP_ID: 'app',
      TEAMS_WEBHOOK_URL: 'https://example.test/hook',
    });
    expect(resolveTeamsMode(config)).toBe('webhook');
    expect(gatewayFactory(config)).toBeInstanceOf(WebhookTeamsGateway);
  });

  it('selects stub when neither bot credentials nor a webhook URL exist', () => {
    const config = configWith({ TEAMS_ENABLED: false });
    expect(resolveTeamsMode(config)).toBe('stub');
    expect(gatewayFactory(config)).toBeInstanceOf(StubTeamsGateway);
    expect(cardModeFactory(config)).toBe('interactive');
  });
});
