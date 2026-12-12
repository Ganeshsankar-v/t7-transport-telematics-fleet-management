import { Injectable, Logger } from '@nestjs/common';
import {
  AdaptiveCard,
  TeamsGateway,
  TeamsMessageRef,
  TeamsSendResult,
  TeamsSendTarget,
} from '../interfaces/teams-gateway';

/** Credentials the SDK gateway needs to authenticate as the bot/app. */
export interface SdkTeamsGatewayConfig {
  appId: string;
  appPassword: string;
  tenantId: string;
  /** Teams service base URL. Defaults to the public cloud endpoint. */
  serviceUrl?: string;
}

/**
 * Real Microsoft Teams gateway. Performs a proactive send via the
 * @microsoft/teams.api client.
 *
 * The SDK is imported LAZILY (dynamic import inside the methods) so that merely
 * constructing this class — or booting the app with Teams disabled — never
 * pulls the SDK in. The provider only selects this gateway when Teams is
 * enabled and credentials are present, so the import path runs only then.
 *
 * Proactive messaging into a channel uses the conversation client to create an
 * activity carrying the Adaptive Card attachment and returns the resulting
 * Teams message id + conversation id.
 */
@Injectable()
export class SdkTeamsGateway implements TeamsGateway {
  private readonly logger = new Logger(SdkTeamsGateway.name);

  constructor(private readonly config: SdkTeamsGatewayConfig) {}

  async sendMessage(
    target: TeamsSendTarget,
    card: AdaptiveCard,
  ): Promise<TeamsSendResult> {
    const { Client, cardAttachment } = await this.loadSdk();
    const client = this.buildClient(Client);

    const conversationId = target.channelId ?? target.teamsUserId;
    if (!conversationId) {
      throw new Error(
        'SdkTeamsGateway.sendMessage: target needs a channelId or teamsUserId',
      );
    }

    const activity = {
      type: 'message',
      attachments: [cardAttachment('adaptive', card)],
    };

    const sent = (await client.conversations
      .activities(conversationId)
      .create(activity)) as { id?: string };

    const teamsMessageId = sent?.id;
    if (!teamsMessageId) {
      throw new Error('SdkTeamsGateway.sendMessage: no message id returned');
    }
    this.logger.log(`Sent Teams message ${teamsMessageId}`);
    return { teamsMessageId, conversationId };
  }

  async updateMessage(ref: TeamsMessageRef, card: AdaptiveCard): Promise<void> {
    const { Client, cardAttachment } = await this.loadSdk();
    const client = this.buildClient(Client);

    const conversationId = ref.conversationId;
    if (!conversationId) {
      throw new Error(
        'SdkTeamsGateway.updateMessage: ref needs a conversationId',
      );
    }
    await client.conversations.activities(conversationId).update(
      ref.teamsMessageId,
      {
        type: 'message',
        attachments: [cardAttachment('adaptive', card)],
      },
    );
    this.logger.log(`Updated Teams message ${ref.teamsMessageId}`);
  }

  /**
   * Builds an authenticated client. Credentials come from config; the client
   * handles token acquisition against the configured tenant.
   */
  private buildClient(ClientCtor: SdkClientCtor): SdkClient {
    return new ClientCtor({
      clientId: this.config.appId,
      clientSecret: this.config.appPassword,
      tenantId: this.config.tenantId,
      serviceUrl: this.config.serviceUrl,
    }) as unknown as SdkClient;
  }

  /** Dynamic import keeps the SDK out of the boot path when Teams is off. */
  private async loadSdk(): Promise<SdkModule> {
    return (await import('@microsoft/teams.api')) as unknown as SdkModule;
  }
}

// Minimal structural types for the parts of the SDK we touch. The SDK ships its
// own types; these keep this file compilable without a hard type dependency and
// document exactly which surface we rely on.
type SdkClientCtor = new (options: Record<string, unknown>) => unknown;

interface SdkActivitiesClient {
  create(activity: unknown): Promise<unknown>;
  update(id: string, activity: unknown): Promise<unknown>;
}

interface SdkClient {
  conversations: {
    activities(conversationId: string): SdkActivitiesClient;
  };
}

interface SdkModule {
  Client: SdkClientCtor;
  cardAttachment(kind: string, card: AdaptiveCard): unknown;
}
