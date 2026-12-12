/**
 * Plain (non-React) store for the session: the bearer token the API client
 * attaches to requests, and the signed-in user's display name for the header.
 * Both persist in localStorage. The token comes from POST /auth/login (an
 * "Advanced (dev)" raw-token field remains in Settings); it is never logged.
 *
 * Writes notify subscribers, so React consumers (useApiToken) re-render even
 * when the write happens outside React — e.g. the API client self-healing a 401.
 */
export const API_TOKEN_KEY = 'pod.apiToken';
export const USER_NAME_KEY = 'pod.userName';

/** Fired (on window) whenever the API answers 401 — the session is over. */
export const AUTH_EXPIRED_EVENT = 'auth:expired';

type Listener = () => void;
const listeners = new Set<Listener>();

function emit(): void {
  for (const listener of listeners) listener();
}

/** Subscribe to session changes made in this tab. Returns the unsubscribe. */
export function subscribeSession(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getApiToken(): string | null {
  try {
    return localStorage.getItem(API_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setApiTokenValue(token: string | null): void {
  try {
    // Trim pasted tokens: clipboard copies often carry a trailing newline or
    // spaces, which would corrupt the Authorization header and fail verification.
    const cleaned = token?.trim() ?? null;
    if (cleaned) {
      localStorage.setItem(API_TOKEN_KEY, cleaned);
    } else {
      localStorage.removeItem(API_TOKEN_KEY);
    }
  } catch {
    // Storage unavailable (e.g. private mode) — nothing to persist.
  }
  emit();
}

export function getUserName(): string | null {
  try {
    return localStorage.getItem(USER_NAME_KEY);
  } catch {
    return null;
  }
}

export function setUserNameValue(name: string | null): void {
  try {
    const cleaned = name?.trim() ?? null;
    if (cleaned) {
      localStorage.setItem(USER_NAME_KEY, cleaned);
    } else {
      localStorage.removeItem(USER_NAME_KEY);
    }
  } catch {
    // Storage unavailable — nothing to persist.
  }
  emit();
}

/**
 * Transient same-tab marker telling the login screen WHY it was reached (the
 * redirect itself can race between the route guard and the auth:expired
 * listener, losing the ?reason=expired query). Consumed once by LoginPage.
 */
let sessionExpired = false;

export function consumeSessionExpired(): boolean {
  const value = sessionExpired;
  sessionExpired = false;
  return value;
}

/**
 * Self-healing for a bad/expired/corrupted token: wipe the session so no later
 * request re-sends the token, then tell the app (window event) so the router
 * can land on the login screen. Called by the API client on any 401 from an
 * authenticated request — a stale token can never wedge the app.
 */
export function expireSession(): void {
  sessionExpired = true;
  setApiTokenValue(null);
  setUserNameValue(null);
  window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
}
