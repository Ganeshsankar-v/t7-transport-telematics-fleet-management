import { useEffect, useState } from 'react';
import { API_URL } from '../../../config/env';

export type HealthState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ok'; db: 'up' | 'down' };

/**
 * Fetches GET /health from the API. Phase-0 uses a direct fetch; once the
 * generated api-client package exists, this moves onto TanStack Query.
 */
export function useHealth(): HealthState {
  const [state, setState] = useState<HealthState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;

    fetch(`${API_URL}/health`)
      .then((res) => res.json() as Promise<{ db?: 'up' | 'down' }>)
      .then((body) => {
        if (cancelled) return;
        setState({ status: 'ok', db: body.db === 'up' ? 'up' : 'down' });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
