import { useCallback, useSyncExternalStore } from 'react';
import {
  API_TOKEN_KEY,
  USER_NAME_KEY,
  getApiToken,
  getUserName,
  setApiTokenValue,
  setUserNameValue,
  subscribeSession,
} from './tokenStore';

function subscribe(listener: () => void): () => void {
  const unsubscribe = subscribeSession(listener);
  // Keep in sync across tabs.
  const onStorage = (e: StorageEvent) => {
    if (e.key === API_TOKEN_KEY || e.key === USER_NAME_KEY) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    unsubscribe();
    window.removeEventListener('storage', onStorage);
  };
}

export interface ApiTokenState {
  /** The current token, or null when none is set. */
  token: string | null;
  /** True when a token is present (the user is signed in). */
  hasToken: boolean;
  /** Display name of the signed-in user, when known. */
  userName: string | null;
  /** Persist a raw token (Settings "Advanced (dev)") or clear it when empty. */
  setToken: (token: string) => void;
  /** Persist the full login session: token + user display name. */
  setSession: (token: string, userName: string) => void;
  /** Sign out: remove the stored token and user name. */
  clearToken: () => void;
}

/**
 * Tiny hook over the persisted session (bearer token + display name). Backed
 * by localStorage via tokenStore; every write notifies subscribers, so all
 * consumers re-render. The token is never logged.
 */
export function useApiToken(): ApiTokenState {
  const token = useSyncExternalStore(subscribe, getApiToken, () => null);
  const userName = useSyncExternalStore(subscribe, getUserName, () => null);

  const setToken = useCallback((next: string) => {
    const trimmed = next.trim();
    setApiTokenValue(trimmed.length > 0 ? trimmed : null);
  }, []);

  const setSession = useCallback((nextToken: string, nextName: string) => {
    setApiTokenValue(nextToken);
    setUserNameValue(nextName);
  }, []);

  const clearToken = useCallback(() => {
    setApiTokenValue(null);
    setUserNameValue(null);
  }, []);

  return {
    token,
    hasToken: Boolean(token),
    userName,
    setToken,
    setSession,
    clearToken,
  };
}
