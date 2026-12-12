import { createHash } from 'crypto';
import { Injectable, Logger } from '@nestjs/common';
import { redact } from '../../../common/redaction';
import {
  AdaptiveCard,
  TeamsGateway,
  TeamsMessageRef,
  TeamsSendResult,
  TeamsSendTarget,
} from '../interfaces/teams-gateway';

/**
 * The default gateway when Teams is not configured, and the one tests use.
 *
 * Sends nothing to Microsoft. It logs a redacted summary and returns a
 * DETERMINISTIC fake message id derived from the target + card, so the same
 * input always yields the same id (handy for assertions and idempotency).
 */
@Injectable()
export class StubTeamsGateway implements TeamsGateway {
  private readonly logger = new Logger(StubTeamsGateway.name);

  sendMessage(
    target: TeamsSendTarget,
    card: AdaptiveCard,
  ): Promise<TeamsSendResult> {
    const teamsMessageId = this.deterministicId('msg', target, card);
    const conversationId =
      target.channelId ??
      target.teamsUserId ??
      this.deterministicId('conv', target, card);
    this.logger.log(
      `STUB sendMessage target=${JSON.stringify(redact(target))} ` +
        `cardType=${String(card['type'] ?? 'AdaptiveCard')} -> ${teamsMessageId}`,
    );
    return Promise.resolve({ teamsMessageId, conversationId });
  }

  updateMessage(ref: TeamsMessageRef, card: AdaptiveCard): Promise<void> {
    this.logger.log(
      `STUB updateMessage ref=${JSON.stringify(redact(ref))} ` +
        `cardType=${String(card['type'] ?? 'AdaptiveCard')}`,
    );
    return Promise.resolve();
  }

  private deterministicId(
    prefix: string,
    target: TeamsSendTarget,
    card: AdaptiveCard,
  ): string {
    const hash = createHash('sha256')
      .update(JSON.stringify({ target, card }))
      .digest('hex')
      .slice(0, 24);
    return `stub-${prefix}-${hash}`;
  }
}
