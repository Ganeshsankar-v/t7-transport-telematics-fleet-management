import { Injectable, Logger } from '@nestjs/common';
import {
  ActivityVerifier,
  InboundActivity,
  VerifyResult,
} from './activity-verifier';

/**
 * Permissive verifier used in tests and whenever Teams is not configured.
 *
 * Performs NO cryptographic validation — it accepts every activity and echoes
 * the tenant id carried in channelData. This is the safe default because, with
 * Teams disabled, nothing real can reach the endpoint anyway; it keeps the
 * pipeline exercisable without a registered tenant/Entra app.
 */
@Injectable()
export class StubActivityVerifier implements ActivityVerifier {
  private readonly logger = new Logger(StubActivityVerifier.name);

  verify(activity: InboundActivity): Promise<VerifyResult> {
    const tenantId = activity.channelData?.tenant?.id;
    this.logger.debug(
      `STUB verify type=${String(activity.type)} id=${String(activity.id)} ` +
        `tenant=${String(tenantId)} -> ok`,
    );
    return Promise.resolve({ ok: true, tenantId });
  }
}
