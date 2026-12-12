import { loadConfig, type TeamsMcpConfig } from './config.js';

/** The standard backend envelope: { success, data } (meta is ignored here). */
interface Envelope<T> {
  success: boolean;
  data: T;
  meta?: unknown;
}

/**
 * Thrown when the backend call fails. The message is always safe to surface to
 * the model and to logs — it never contains the service token.
 */
export class BackendError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'BackendError';
  }
}

/**
 * Thin HTTP client over the NestJS Teams backend.
 *
 * - Sends the service token in the x-service-token header.
 * - Parses the { success, data } envelope and returns `data`.
 * - Throws a clean BackendError on non-2xx or malformed responses.
 * - NEVER includes the token in error messages, logs or thrown errors.
 */
export class BackendClient {
  private readonly config: TeamsMcpConfig;
  private readonly fetchImpl: typeof fetch;

  constructor(config: TeamsMcpConfig = loadConfig(), fetchImpl: typeof fetch = fetch) {
    this.config = config;
    this.fetchImpl = fetchImpl;
  }

  /** GET <path>, parse the envelope, return data. */
  get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  /** POST <path> with a JSON body, parse the envelope, return data. */
  post<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  private async request<T>(
    method: 'GET' | 'POST',
    path: string,
    body?: unknown,
  ): Promise<T> {
    if (!this.config.serviceToken) {
      throw new BackendError(
        'TEAMS_SERVICE_TOKEN is not set — cannot call the Teams backend.',
      );
    }

    const url = `${this.config.apiUrl}${path}`;
    const headers: Record<string, string> = {
      'x-service-token': this.config.serviceToken,
    };
    if (body !== undefined) {
      headers['content-type'] = 'application/json';
    }

    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (err) {
      // Network-level failure. Surface the cause message but never the token.
      const reason = err instanceof Error ? err.message : 'unknown error';
      throw new BackendError(`Request to ${method} ${path} failed: ${reason}`);
    }

    const text = await response.text();

    if (!response.ok) {
      throw new BackendError(
        `Backend ${method} ${path} returned ${response.status}: ${summarize(text)}`,
        response.status,
      );
    }

    let parsed: Envelope<T>;
    try {
      parsed = JSON.parse(text) as Envelope<T>;
    } catch {
      throw new BackendError(
        `Backend ${method} ${path} returned an unparseable response.`,
        response.status,
      );
    }

    if (!parsed || parsed.success !== true) {
      throw new BackendError(
        `Backend ${method} ${path} did not return a success envelope.`,
        response.status,
      );
    }

    return parsed.data;
  }
}

/** Trims a backend error body to a short, safe single line. */
function summarize(text: string): string {
  const trimmed = text.replace(/\s+/g, ' ').trim();
  return trimmed.length > 300 ? `${trimmed.slice(0, 300)}…` : trimmed;
}
