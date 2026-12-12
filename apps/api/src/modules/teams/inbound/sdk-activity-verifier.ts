import {
  createPublicKey,
  type JsonWebKey,
  verify as cryptoVerify,
} from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import {
  ActivityVerifier,
  InboundActivity,
  VerifyResult,
} from './activity-verifier';

/** Credentials the SDK verifier needs to validate inbound tokens. */
export interface SdkActivityVerifierConfig {
  appId: string;
  tenantId: string;
}

/** Test seam: supply JWKS keys locally instead of fetching Microsoft's. */
export type JwksFetcher = () => Promise<JsonWebKey[]>;

/**
 * Bot Framework metadata. Connector-service tokens sent to a bot's messaging
 * endpoint are issued by the Bot Framework STS: issuer api.botframework.com,
 * signing keys published via the OpenID metadata document below, audience = the
 * bot's Entra app id. (Emulator/local-dev tokens use a different issuer and are
 * deliberately NOT accepted — production posture.)
 */
const OPENID_METADATA_URL =
  'https://login.botframework.com/v1/.well-known/openidconfiguration';
const EXPECTED_ISSUER = 'https://api.botframework.com';
const CLOCK_TOLERANCE_S = 300;

interface JwkWithMeta extends JsonWebKey {
  kid?: string;
  alg?: string;
}

/**
 * Real inbound-activity verifier: validates the Bot Framework JWT on the
 * Authorization header — RS256 signature against Microsoft's published JWKS
 * (kid lookup), issuer, audience (our app id), exp/nbf — then the serviceUrl
 * claim against the activity and the activity tenant against our tenant.
 *
 * Implemented on node:crypto (CJS-native; jose v6 is ESM-only and clashes with
 * the Jest CJS runtime). crypto does the cryptography; the claim checks are
 * explicit below and unit-tested with locally-signed tokens. FAILS CLOSED on
 * any doubt. Live confirmation against Microsoft-issued tokens happens once
 * the Entra app + Azure Bot exist (docs/deployment/teams-entra-setup.md).
 */
@Injectable()
export class SdkActivityVerifier implements ActivityVerifier {
  private readonly logger = new Logger(SdkActivityVerifier.name);
  private cachedKeys?: JwkWithMeta[];

  constructor(
    private readonly config: SdkActivityVerifierConfig,
    private readonly fetchJwks?: JwksFetcher,
  ) {}

  async verify(
    activity: InboundActivity,
    authHeader?: string,
  ): Promise<VerifyResult> {
    if (!this.config.appId) {
      return { ok: false, reason: 'verifier not configured (no app id)' };
    }
    if (!authHeader) {
      return { ok: false, reason: 'missing Authorization header' };
    }
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return { ok: false, reason: 'empty bearer token' };
    }

    try {
      const payload = await this.validateJwt(token);
      if (!payload) {
        return { ok: false, reason: 'invalid token' };
      }

      // Bot Framework binds the token to the service URL it calls back on.
      const serviceUrlClaim = payload['serviceurl'] as string | undefined;
      if (
        serviceUrlClaim &&
        activity.serviceUrl &&
        trimSlash(serviceUrlClaim) !== trimSlash(activity.serviceUrl)
      ) {
        return { ok: false, reason: 'serviceUrl mismatch' };
      }

      // Tenant guard: the activity's tenant must be OUR tenant.
      const activityTenant = activity.channelData?.tenant?.id;
      if (
        this.config.tenantId &&
        activityTenant &&
        activityTenant !== this.config.tenantId
      ) {
        return { ok: false, reason: 'tenant mismatch' };
      }

      return { ok: true, tenantId: activityTenant ?? this.config.tenantId };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Inbound JWT validation failed: ${message}`);
      return { ok: false, reason: 'invalid token' };
    }
  }

  /** Full RS256 JWT validation; returns the payload or undefined (reject). */
  private async validateJwt(
    token: string,
  ): Promise<Record<string, unknown> | undefined> {
    const parts = token.split('.');
    if (parts.length !== 3) return undefined;
    const [headerB64, payloadB64, signatureB64] = parts;

    const header = parseB64Json(headerB64);
    const payload = parseB64Json(payloadB64);
    if (!header || !payload) return undefined;

    // Algorithm allowlist: Bot Framework signs RS256. Never trust other algs
    // (and never 'none') — prevents algorithm-confusion attacks.
    if (header['alg'] !== 'RS256') return undefined;

    const kid = header['kid'] as string | undefined;
    const jwk = await this.findKey(kid);
    if (!jwk) return undefined;

    const key = createPublicKey({ key: jwk as JsonWebKey, format: 'jwk' });
    const valid = cryptoVerify(
      'RSA-SHA256',
      Buffer.from(`${headerB64}.${payloadB64}`),
      key,
      Buffer.from(signatureB64, 'base64url'),
    );
    if (!valid) return undefined;

    // Claims: issuer, audience, expiry/not-before (with clock tolerance).
    if (payload['iss'] !== EXPECTED_ISSUER) return undefined;
    const aud = payload['aud'];
    const audOk = Array.isArray(aud)
      ? aud.includes(this.config.appId)
      : aud === this.config.appId;
    if (!audOk) return undefined;

    const now = Math.floor(Date.now() / 1000);
    const exp = payload['exp'] as number | undefined;
    const nbf = payload['nbf'] as number | undefined;
    if (typeof exp !== 'number' || now > exp + CLOCK_TOLERANCE_S)
      return undefined;
    if (typeof nbf === 'number' && now < nbf - CLOCK_TOLERANCE_S)
      return undefined;

    return payload;
  }

  /** Looks up the signing key by kid (cached; refetched once on a miss). */
  private async findKey(kid?: string): Promise<JwkWithMeta | undefined> {
    const match = (keys: JwkWithMeta[]) =>
      kid ? keys.find((k) => k.kid === kid) : undefined;

    if (this.cachedKeys) {
      const hit = match(this.cachedKeys);
      if (hit) return hit;
    }
    // Miss or no cache: (re)load — handles Microsoft's key rotation.
    this.cachedKeys = await this.loadKeys();
    return match(this.cachedKeys);
  }

  private async loadKeys(): Promise<JwkWithMeta[]> {
    if (this.fetchJwks) {
      return (await this.fetchJwks()) as JwkWithMeta[];
    }
    const metaRes = await fetch(OPENID_METADATA_URL);
    if (!metaRes.ok) {
      throw new Error(
        `failed to load Bot Framework OpenID metadata (HTTP ${metaRes.status})`,
      );
    }
    const meta = (await metaRes.json()) as { jwks_uri?: string };
    if (!meta.jwks_uri) {
      throw new Error('Bot Framework OpenID metadata has no jwks_uri');
    }
    const jwksRes = await fetch(meta.jwks_uri);
    if (!jwksRes.ok) {
      throw new Error(`failed to load JWKS (HTTP ${jwksRes.status})`);
    }
    const jwks = (await jwksRes.json()) as { keys?: JwkWithMeta[] };
    return jwks.keys ?? [];
  }
}

function parseB64Json(b64: string): Record<string, unknown> | undefined {
  try {
    return JSON.parse(Buffer.from(b64, 'base64url').toString('utf8')) as Record<
      string,
      unknown
    >;
  } catch {
    return undefined;
  }
}

function trimSlash(value: string): string {
  return value.replace(/\/+$/, '');
}
