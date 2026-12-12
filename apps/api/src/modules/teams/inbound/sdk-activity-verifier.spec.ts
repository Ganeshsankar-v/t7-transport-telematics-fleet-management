import {
  createSign,
  generateKeyPairSync,
  type JsonWebKey,
} from 'node:crypto';
import {
  SdkActivityVerifier,
  SdkActivityVerifierConfig,
} from './sdk-activity-verifier';

/**
 * Unit tests for the Bot Framework JWT validation, using a LOCAL RSA keypair
 * and an injected JWKS — no network, no Microsoft. The remote-JWKS path
 * (login.botframework.com) is tenant-gated and confirmed live once the Entra
 * app/bot exist.
 */
describe('SdkActivityVerifier (node:crypto, local keys)', () => {
  const APP_ID = 'app-123';
  const TENANT = 'tenant-abc';
  const SERVICE_URL = 'https://smba.trafficmanager.net/teams/';
  const config: SdkActivityVerifierConfig = { appId: APP_ID, tenantId: TENANT };

  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const publicJwk = {
    ...(publicKey.export({ format: 'jwk' }) as JsonWebKey),
    kid: 'test-key',
    alg: 'RS256',
  };
  const fetchJwks = () => Promise.resolve([publicJwk]);

  const b64 = (obj: unknown) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url');

  function signToken(overrides: Record<string, unknown> = {}, alg = 'RS256') {
    const now = Math.floor(Date.now() / 1000);
    const header = { alg, typ: 'JWT', kid: 'test-key' };
    const payload = {
      iss: 'https://api.botframework.com',
      aud: APP_ID,
      iat: now,
      exp: now + 300,
      serviceurl: SERVICE_URL,
      ...overrides,
    };
    const signingInput = `${b64(header)}.${b64(payload)}`;
    const signer = createSign('RSA-SHA256');
    signer.update(signingInput);
    const signature = signer.sign(privateKey).toString('base64url');
    return `${signingInput}.${signature}`;
  }

  const activity = {
    type: 'invoke',
    channelData: { tenant: { id: TENANT } },
    serviceUrl: SERVICE_URL,
  };

  const verifier = () => new SdkActivityVerifier(config, fetchJwks);

  it('accepts a valid token and returns the tenant', async () => {
    const res = await verifier().verify(activity, `Bearer ${signToken()}`);
    expect(res).toEqual({ ok: true, tenantId: TENANT });
  });

  it('rejects a tampered payload (signature mismatch)', async () => {
    const token = signToken();
    const [h, , s] = token.split('.');
    const forged = `${h}.${b64({ iss: 'https://api.botframework.com', aud: APP_ID, exp: 9999999999 })}.${s}`;
    const res = await verifier().verify(activity, `Bearer ${forged}`);
    expect(res).toMatchObject({ ok: false, reason: 'invalid token' });
  });

  it('rejects the wrong audience and the wrong issuer', async () => {
    expect(
      (await verifier().verify(activity, `Bearer ${signToken({ aud: 'other' })}`))
        .ok,
    ).toBe(false);
    expect(
      (
        await verifier().verify(
          activity,
          `Bearer ${signToken({ iss: 'https://evil.example.com' })}`,
        )
      ).ok,
    ).toBe(false);
  });

  it('rejects an expired token', async () => {
    const now = Math.floor(Date.now() / 1000);
    const res = await verifier().verify(
      activity,
      `Bearer ${signToken({ exp: now - 3600 })}`,
    );
    expect(res.ok).toBe(false);
  });

  it('rejects non-RS256 algorithms (alg confusion / none)', async () => {
    expect(
      (await verifier().verify(activity, `Bearer ${signToken({}, 'none')}`)).ok,
    ).toBe(false);
    expect(
      (await verifier().verify(activity, `Bearer ${signToken({}, 'HS256')}`)).ok,
    ).toBe(false);
  });

  it('rejects a serviceUrl mismatch between token and activity', async () => {
    const res = await verifier().verify(
      activity,
      `Bearer ${signToken({ serviceurl: 'https://attacker.example.com' })}`,
    );
    expect(res).toMatchObject({ ok: false, reason: 'serviceUrl mismatch' });
  });

  it('rejects an activity from a different tenant', async () => {
    const res = await verifier().verify(
      { ...activity, channelData: { tenant: { id: 'other-tenant' } } },
      `Bearer ${signToken()}`,
    );
    expect(res).toMatchObject({ ok: false, reason: 'tenant mismatch' });
  });

  it('rejects an unknown kid', async () => {
    const v = new SdkActivityVerifier(config, () =>
      Promise.resolve([{ ...publicJwk, kid: 'different-key' }]),
    );
    const res = await v.verify(activity, `Bearer ${signToken()}`);
    expect(res.ok).toBe(false);
  });

  it('fails closed on missing header, empty bearer, or garbage token', async () => {
    const v = verifier();
    expect((await v.verify(activity)).ok).toBe(false);
    expect((await v.verify(activity, 'Bearer   ')).ok).toBe(false);
    expect((await v.verify(activity, 'Bearer not-a-jwt')).ok).toBe(false);
  });

  it('fails closed when no app id is configured', async () => {
    const v = new SdkActivityVerifier(
      { appId: '', tenantId: TENANT },
      fetchJwks,
    );
    expect((await v.verify(activity, `Bearer ${signToken()}`)).ok).toBe(false);
  });
});
