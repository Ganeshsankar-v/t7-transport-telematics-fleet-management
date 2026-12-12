/**
 * The sole seam to Microsoft Teams. Everything outbound goes through this
 * interface so the real SDK can be swapped for a deterministic stub in tests
 * and when Teams is not configured.
 */

/** Where a proactive message is sent. */
export interface TeamsSendTarget {
  /** Channel id (channel-scoped notification). */
  channelId?: string;
  /** Team id the channel belongs to. */
  teamId?: string;
  /** Teams user id (direct/1:1 notification). */
  teamsUserId?: string;
  /** Tenant the target lives in. */
  tenantId?: string;
}

/** Reference to a previously-sent message, for updates. */
export interface TeamsMessageRef {
  teamsMessageId: string;
  conversationId?: string;
}

/** An Adaptive Card JSON payload. */
export type AdaptiveCard = Record<string, unknown>;

export interface TeamsSendResult {
  teamsMessageId: string;
  conversationId?: string;
}

export interface TeamsGateway {
  sendMessage(
    target: TeamsSendTarget,
    card: AdaptiveCard,
  ): Promise<TeamsSendResult>;
  updateMessage(ref: TeamsMessageRef, card: AdaptiveCard): Promise<void>;
}

/** DI token for the active gateway (stub or SDK, decided at module init). */
export const TEAMS_GATEWAY = 'TEAMS_GATEWAY';
