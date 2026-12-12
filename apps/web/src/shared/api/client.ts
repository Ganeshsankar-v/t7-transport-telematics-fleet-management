import { API_URL } from '../../config/env';
import { expireSession, getApiToken } from '../auth/tokenStore';

/** Error thrown for any non-2xx response or envelope failure. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Backend success envelope: { success: true, data, meta? }. */
interface Envelope<T> {
  success: boolean;
  data: T;
  meta?: Record<string, unknown>;
}

/** Parsed response: the data plus any pagination meta. */
export interface ApiResult<T> {
  data: T;
  meta?: Record<string, unknown>;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<ApiResult<T>> {
  const headers: Record<string, string> = { Accept: 'application/json' };

  // Attach the admin bearer token for JWT-guarded routes. Never logged.
  const token = getApiToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const init: RequestInit = { method, headers };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new ApiError(0, 'Network error — the API is unreachable.');
  }

  let parsed: Envelope<T> | { message?: string } | null = null;
  try {
    parsed = (await res.json()) as Envelope<T>;
  } catch {
    parsed = null;
  }

  if (!res.ok) {
    // 401 on an authenticated request means the stored token is expired,
    // revoked or corrupted. Self-heal: clear it and announce the expiry so the
    // app lands on the login screen instead of erroring on every page. A 401
    // without a token (e.g. a failed login attempt) is left to the caller.
    if (res.status === 401 && token) {
      expireSession();
    }
    const message =
      (parsed as { message?: string } | null)?.message ??
      `Request failed (${res.status}).`;
    throw new ApiError(res.status, message);
  }

  const envelope = parsed as Envelope<T> | null;
  if (!envelope || envelope.success !== true) {
    throw new ApiError(res.status, 'Unexpected response shape from the API.');
  }

  return { data: envelope.data, meta: envelope.meta };
}

/** A downloaded file: the blob plus the server-suggested filename, if any. */
export interface ApiFileResult {
  blob: Blob;
  filename: string | null;
}

/**
 * Authenticated binary GET (e.g. document downloads). Sends the same bearer
 * token as JSON requests but returns the raw blob instead of parsing the
 * envelope. The filename comes from the Content-Disposition header.
 */
export async function apiGetBlob(path: string): Promise<ApiFileResult> {
  const headers: Record<string, string> = {};
  const token = getApiToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { method: 'GET', headers });
  } catch {
    throw new ApiError(0, 'Network error — the API is unreachable.');
  }

  if (!res.ok) {
    if (res.status === 401 && token) {
      expireSession();
    }
    throw new ApiError(res.status, `Download failed (${res.status}).`);
  }

  const disposition = res.headers.get('content-disposition') ?? '';
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? null;
  return { blob: await res.blob(), filename };
}

export function apiGet<T>(path: string): Promise<ApiResult<T>> {
  return request<T>('GET', path);
}

export function apiPost<T>(path: string, body?: unknown): Promise<ApiResult<T>> {
  return request<T>('POST', path, body);
}

export function apiPut<T>(path: string, body?: unknown): Promise<ApiResult<T>> {
  return request<T>('PUT', path, body);
}
