/**
 * The sole auth seam for INBOUND Teams activities. The webhook endpoint has no
 * app guard — this verifier is the auth. It validates that an incoming activity
 * genuinely came from the Bot Framework / Entra for our app before any decision
 * is processed.
 *
 * Swappable like the outbound gateway: a permissive stub in tests and when
 * Teams is disabled, the real JWT-validating implementation when Teams is
 * enabled and credentials are present.
 */

/** A raw inbound Teams Bot activity (we read only the fields we need). */
export interface InboundActivity {
  type?: string;
  name?: string;
  id?: string;
  channelData?: { tenant?: { id?: string } };
  /** Bot Framework callback URL the token is bound to (serviceurl claim). */
  serviceUrl?: string;
  conversation?: { id?: string };
  from?: { id?: string; aadObjectId?: string };
  text?: string;
  value?: Record<string, unknown>;
  replyToId?: string;
  [key: string]: unknown;
}

export interface VerifyResult {
  ok: boolean;
  tenantId?: string;
  reason?: string;
}

export interface ActivityVerifier {
  /**
   * @param activity   the inbound activity body
   * @param authHeader the Authorization header value (bearer JWT) if present
   */
  verify(activity: InboundActivity, authHeader?: string): Promise<VerifyResult>;
}

/** DI token for the active inbound verifier (stub or SDK, decided at init). */
export const ACTIVITY_VERIFIER = 'ACTIVITY_VERIFIER';
