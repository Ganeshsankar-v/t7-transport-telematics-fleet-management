import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiGet, apiPost } from './client';
import { API_TOKEN_KEY } from '../auth/tokenStore';

function mockFetch(
  impl: (url: string, init?: RequestInit) => Partial<Response>,
) {
  const fn = vi.fn((url: string, init?: RequestInit) =>
    Promise.resolve(impl(url, init) as Response),
  );
  vi.stubGlobal('fetch', fn);
  return fn;
}

function jsonResponse(body: unknown, ok = true, status = 200): Partial<Response> {
  return { ok, status, json: async () => body };
}

describe('api client', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('parses the { success, data, meta } envelope', async () => {
    mockFetch(() =>
      jsonResponse({
        success: true,
        data: [{ id: '1' }],
        meta: { total: 1 },
      }),
    );

    const result = await apiGet<{ id: string }[]>('/api/v1/teams/messages');
    expect(result.data).toEqual([{ id: '1' }]);
    expect(result.meta).toEqual({ total: 1 });
  });

  it('throws an ApiError with status on a non-2xx response', async () => {
    mockFetch(() => jsonResponse({ message: 'Nope' }, false, 401));

    await expect(apiGet('/api/v1/teams/messages')).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      message: 'Nope',
    });
    await expect(apiGet('/api/v1/teams/messages')).rejects.toBeInstanceOf(
      ApiError,
    );
  });

  it('attaches the Bearer header when a token is set', async () => {
    localStorage.setItem(API_TOKEN_KEY, 'jwt-abc');
    const fn = mockFetch(() => jsonResponse({ success: true, data: null }));

    await apiGet('/api/v1/teams/messages');

    const init = fn.mock.calls[0][1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer jwt-abc');
  });

  it('omits the Authorization header when no token is set', async () => {
    const fn = mockFetch(() => jsonResponse({ success: true, data: null }));

    await apiGet('/api/v1/teams/messages');

    const init = fn.mock.calls[0][1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBeUndefined();
  });

  it('self-heals a 401 on an authenticated request: clears the token and fires auth:expired', async () => {
    localStorage.setItem(API_TOKEN_KEY, 'stale-jwt');
    const expired = vi.fn();
    window.addEventListener('auth:expired', expired);
    mockFetch(() =>
      jsonResponse({ message: 'Invalid or expired token' }, false, 401),
    );

    await expect(apiGet('/api/v1/teams/messages')).rejects.toMatchObject({
      status: 401,
    });

    expect(localStorage.getItem(API_TOKEN_KEY)).toBeNull();
    expect(expired).toHaveBeenCalledTimes(1);
    window.removeEventListener('auth:expired', expired);
  });

  it('leaves a 401 without a token (e.g. failed login) to the caller', async () => {
    const expired = vi.fn();
    window.addEventListener('auth:expired', expired);
    mockFetch(() =>
      jsonResponse({ message: 'Invalid email or password' }, false, 401),
    );

    await expect(
      apiPost('/api/v1/auth/login', { email: 'a@b.c', password: 'x' }),
    ).rejects.toMatchObject({ status: 401, message: 'Invalid email or password' });

    expect(expired).not.toHaveBeenCalled();
    window.removeEventListener('auth:expired', expired);
  });

  it('sends a JSON body on POST and reports success', async () => {
    const fn = mockFetch(() =>
      jsonResponse({ success: true, data: { ok: true } }),
    );

    const result = await apiPost<{ ok: boolean }>('/api/v1/teams/x', {
      a: 1,
    });

    const init = fn.mock.calls[0][1] as RequestInit;
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ a: 1 }));
    expect(result.data).toEqual({ ok: true });
  });
});
