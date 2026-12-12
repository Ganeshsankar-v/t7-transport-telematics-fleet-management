import { randomUUID } from 'crypto';
import { Injectable, Logger } from '@nestjs/common';
import {
  AdaptiveCard,
  TeamsGateway,
  TeamsMessageRef,
  TeamsSendResult,
  TeamsSendTarget,
} from '../interfaces/teams-gateway';

/**
 * Option 2 — Teams Workflows incoming-webhook gateway (no bot, no Entra app).
 *
 * Posts each Adaptive Card to a Workflows "Post to a channel when a webhook
 * request is received" URL. Notify-only: the channel shows the card, but there
 * is no Action.Execute round-trip — reviewers decide in the dashboard.
 *
 * The webhook URL is a bearer capability (anyone holding it can post to the
 * channel). It is treated as a SECRET: it never appears in logs or in any
 * thrown error message.
 */
@Injectable()
export class WebhookTeamsGateway implements TeamsGateway {
  private readonly logger = new Logger(WebhookTeamsGateway.name);
  private updateNoOpLogged = false;

  constructor(private readonly webhookUrl: string) {}

  async sendMessage(
    target: TeamsSendTarget,
    card: AdaptiveCard,
  ): Promise<TeamsSendResult> {
    // The Workflows/Teams message payload shape: a message activity carrying
    // the card as an adaptive-card attachment.
    const payload = {
      type: 'message',
      attachments: [
        {
          contentType: 'application/vnd.microsoft.card.adaptive',
          contentUrl: null,
          content: card,
        },
      ],
    };

    const res = await fetch(this.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      // Throw so the delivery queue retries. The message carries ONLY the
      // status — never the webhook URL (it is a secret).
      throw new Error(
        `Teams webhook delivery failed with status ${res.status}`,
      );
    }

    // Success = any 2xx (Workflows returns 202 Accepted). Webhooks return no
    // message id, so synthesize one for the teams_messages record.
    const teamsMessageId = `webhook-${randomUUID()}`;
    this.logger.log(
      `Webhook delivery accepted (status ${res.status}) -> ${teamsMessageId}`,
    );
    return { teamsMessageId };
  }

  // Incoming-webhook posts cannot be edited: the webhook API is fire-and-forget
  // and gives back no message handle, so a card refresh after a decision is
  // impossible on this path. Resolve as a no-op (callers already treat card
  // refresh as best-effort) and log once at debug.
  updateMessage(ref: TeamsMessageRef, _card: AdaptiveCard): Promise<void> {
    if (!this.updateNoOpLogged) {
      this.updateNoOpLogged = true;
      this.logger.debug(
        `updateMessage is a no-op on the webhook path (ref=${ref.teamsMessageId}); ` +
          'incoming-webhook posts cannot be edited',
      );
    }
    return Promise.resolve();
  }
}
