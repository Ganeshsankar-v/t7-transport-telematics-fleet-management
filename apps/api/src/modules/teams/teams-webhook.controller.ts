import {
  Body,
  Controller,
  Headers,
  HttpCode,
  Inject,
  Logger,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  ACTIVITY_VERIFIER,
  ActivityVerifier,
  InboundActivity,
} from './inbound/activity-verifier';
import { TeamsCommandService } from './teams-command.service';
import { TeamsInteractionService } from './teams-interaction.service';

/** Adaptive Card Action.Execute response shape (see note below). */
const CARD_ACTION_RESPONSE_TYPE = 'application/vnd.microsoft.card.adaptive';

/**
 * Inbound Teams webhook. There is intentionally NO app guard here — the
 * ActivityVerifier IS the auth: it validates the Bot Framework / Entra JWT
 * before any decision is processed. When Teams is disabled the stub verifier
 * accepts everything (nothing real can reach this endpoint anyway).
 *
 * Routing:
 *   - invoke + name 'adaptiveCard/action' -> card action; responds with an
 *     invoke response carrying the refreshed Adaptive Card.
 *   - message                             -> parse text, dispatch; responds
 *     with a plain message activity (confirmation).
 *
 * Card-action response shape: Teams expects an invoke response body of
 *   { statusCode, type, value }
 * where type is 'application/vnd.microsoft.card.adaptive' and value is the
 * Adaptive Card to render in place. (The alternative documented type is
 * 'application/vnd.microsoft.activity.message' for a plain text result.) The
 * exact shape is isolated here so a future tenant wiring can adjust it in one
 * place.
 */
@ApiExcludeController()
@Controller({ path: 'teams', version: '1' })
export class TeamsWebhookController {
  private readonly logger = new Logger(TeamsWebhookController.name);

  constructor(
    @Inject(ACTIVITY_VERIFIER) private readonly verifier: ActivityVerifier,
    private readonly interactions: TeamsInteractionService,
    private readonly commands: TeamsCommandService,
  ) {}

  // Stricter limit than the global default on this PUBLIC, unauthenticated-at-
  // the-guard-level endpoint (it is verifier-authed, not APP_GUARD-authed): a
  // flood here is an abuse / DoS vector. WEBHOOK_THROTTLE_* let a test pin a
  // tiny limit for a deterministic 429 assertion; default 20 req / 60s.
  @Throttle({
    default: {
      ttl: Number(process.env.WEBHOOK_THROTTLE_TTL_MS ?? 60_000),
      limit: Number(process.env.WEBHOOK_THROTTLE_LIMIT ?? 20),
    },
  })
  @Post('activities')
  @HttpCode(200)
  async handleActivity(
    @Body() activity: InboundActivity,
    @Headers('authorization') authHeader?: string,
  ): Promise<unknown> {
    const verdict = await this.verifier.verify(activity, authHeader);
    if (!verdict.ok) {
      this.logger.warn(
        `Rejected inbound activity: ${verdict.reason ?? 'verification failed'}`,
      );
      throw new UnauthorizedException(
        verdict.reason ?? 'activity verification failed',
      );
    }

    if (
      activity.type === 'invoke' &&
      activity.name === 'adaptiveCard/action'
    ) {
      const result = await this.interactions.processCardAction(activity);
      return {
        statusCode: 200,
        type: CARD_ACTION_RESPONSE_TYPE,
        value: result.card ?? {
          type: 'AdaptiveCard',
          $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
          version: '1.5',
          body: [{ type: 'TextBlock', text: result.message, wrap: true }],
        },
      };
    }

    if (activity.type === 'message') {
      const parsed = this.commands.parse(activity.text ?? '');
      const text = await this.dispatchText(activity, parsed);
      return { type: 'message', text };
    }

    // Any other activity type (conversationUpdate, typing, …): acknowledge.
    return { type: 'message', text: '' };
  }

  /** Dispatches a parsed text message and returns the confirmation text. */
  private async dispatchText(
    activity: InboundActivity,
    parsed: ReturnType<TeamsCommandService['parse']>,
  ): Promise<string> {
    switch (parsed.kind) {
      case 'help':
        return (
          'Commands: APPROVE <id>, REJECT <id> - <reason>, ' +
          'CHANGES <id> - <reason>, QUESTION <id> - <reason>, ' +
          'HOLD <id> - <reason>, STATUS <id>, HELP.'
        );
      case 'status':
        return `Status lookups are not yet available for ${parsed.requestKey}.`;
      case 'ambiguous':
        return `Which request? Use "${parsed.verb.toUpperCase()} <request-id>".`;
      case 'error':
        return parsed.message;
      case 'ignore':
        return '';
      case 'command': {
        const result = await this.interactions.processTextCommand(
          activity,
          parsed,
        );
        return result.message;
      }
      default:
        return '';
    }
  }
}
