import { Logger, Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ACTIVITY_VERIFIER, ActivityVerifier } from './activity-verifier';
import { SdkActivityVerifier } from './sdk-activity-verifier';
import { StubActivityVerifier } from './stub-activity-verifier';

/**
 * Selects the active inbound verifier at module init, mirroring
 * teams-gateway.provider.ts:
 *   - SdkActivityVerifier when TEAMS_ENABLED is true AND app id + tenant are
 *     present (real Entra/Bot JWT validation);
 *   - StubActivityVerifier otherwise (the safe default — accepts activities,
 *     performs no crypto; nothing real can reach the endpoint when disabled).
 */
export const activityVerifierProvider: Provider = {
  provide: ACTIVITY_VERIFIER,
  inject: [ConfigService],
  useFactory: (config: ConfigService): ActivityVerifier => {
    const logger = new Logger('ActivityVerifierProvider');
    const enabled = config.get<boolean>('TEAMS_ENABLED') === true;
    const appId = config.get<string>('TEAMS_APP_ID');
    const tenantId = config.get<string>('TEAMS_TENANT_ID');

    if (enabled && appId && tenantId) {
      logger.log('Teams enabled with credentials — using SdkActivityVerifier');
      return new SdkActivityVerifier({ appId, tenantId });
    }

    if (enabled) {
      logger.warn(
        'TEAMS_ENABLED is true but app id / tenant are incomplete — ' +
          'falling back to StubActivityVerifier (inbound auth not enforced)',
      );
    } else {
      logger.log('Teams disabled — using StubActivityVerifier');
    }
    return new StubActivityVerifier();
  },
};
