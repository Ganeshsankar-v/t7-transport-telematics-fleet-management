import { Logger, Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SdkTeamsGateway } from './gateway/sdk-teams.gateway';
import { StubTeamsGateway } from './gateway/stub-teams.gateway';
import { WebhookTeamsGateway } from './gateway/webhook-teams.gateway';
import { TEAMS_GATEWAY, TeamsGateway } from './interfaces/teams-gateway';

/** The three outbound delivery modes the module can boot in. */
export type TeamsMode = 'sdk' | 'webhook' | 'stub';

/**
 * How review cards are built: 'interactive' carries Action.Execute buttons
 * (bot and stub paths), 'link' is notify-only with a dashboard deep link
 * (webhook path — no bot means no in-chat actions).
 */
export type TeamsCardMode = 'interactive' | 'link';

/** DI token for the resolved card mode (see teamsCardModeProvider). */
export const TEAMS_CARD_MODE = 'TEAMS_CARD_MODE';

/**
 * Single source of truth for the outbound selection order:
 *   1. TEAMS_ENABLED=true AND all bot credentials present -> 'sdk'
 *      (the bot path, unchanged — it always wins when fully configured);
 *   2. else TEAMS_WEBHOOK_URL set -> 'webhook'
 *      (Option 2: Workflows incoming webhook, notify-only cards,
 *      approvals decided in the dashboard);
 *   3. else -> 'stub' (the safe default — no Microsoft calls).
 *
 * Both the gateway provider and the card-mode provider call this, so the
 * transport and the card shape can never disagree.
 */
export function resolveTeamsMode(config: ConfigService): TeamsMode {
  const enabled = config.get<boolean>('TEAMS_ENABLED') === true;
  const appId = config.get<string>('TEAMS_APP_ID');
  const tenantId = config.get<string>('TEAMS_TENANT_ID');
  const appPassword = config.get<string>('TEAMS_APP_PASSWORD');

  if (enabled && appId && tenantId && appPassword) {
    return 'sdk';
  }
  if (config.get<string>('TEAMS_WEBHOOK_URL')) {
    return 'webhook';
  }
  return 'stub';
}

/**
 * Selects the active Teams gateway at module init (selection order documented
 * on resolveTeamsMode). This runs once at boot. The SDK itself is still
 * imported lazily inside SdkTeamsGateway, so selecting it here does not pull
 * the SDK into the boot path unless/until a message is actually sent.
 */
export const teamsGatewayProvider: Provider = {
  provide: TEAMS_GATEWAY,
  inject: [ConfigService],
  useFactory: (config: ConfigService): TeamsGateway => {
    const logger = new Logger('TeamsGatewayProvider');
    const mode = resolveTeamsMode(config);

    if (mode === 'sdk') {
      logger.log('Teams enabled with credentials — using SdkTeamsGateway');
      return new SdkTeamsGateway({
        appId: config.get<string>('TEAMS_APP_ID') as string,
        appPassword: config.get<string>('TEAMS_APP_PASSWORD') as string,
        tenantId: config.get<string>('TEAMS_TENANT_ID') as string,
      });
    }

    if (config.get<boolean>('TEAMS_ENABLED') === true) {
      logger.warn(
        'TEAMS_ENABLED is true but credentials are incomplete — ' +
          'the bot path is unavailable (falling through to webhook/stub)',
      );
    }

    if (mode === 'webhook') {
      // Never log the URL itself — it is a bearer-capability secret.
      logger.log(
        'TEAMS_WEBHOOK_URL is set — using WebhookTeamsGateway (notify-only)',
      );
      return new WebhookTeamsGateway(
        config.get<string>('TEAMS_WEBHOOK_URL') as string,
      );
    }

    logger.log('Teams disabled — using StubTeamsGateway');
    return new StubTeamsGateway();
  },
};

/**
 * Resolves the review-card mode from the SAME selection logic as the gateway:
 * webhook mode means notify-only 'link' cards (no Action.Execute — there is no
 * bot to receive them); sdk and stub modes keep the 'interactive' card.
 */
export const teamsCardModeProvider: Provider = {
  provide: TEAMS_CARD_MODE,
  inject: [ConfigService],
  useFactory: (config: ConfigService): TeamsCardMode =>
    resolveTeamsMode(config) === 'webhook' ? 'link' : 'interactive',
};
