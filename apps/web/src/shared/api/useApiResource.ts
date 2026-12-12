import { useCallback, useEffect, useState } from 'react';
import { type ApiResult } from './client';

export type ResourceState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T; meta?: Record<string, unknown> };

/**
 * Plain fetch-on-mount hook (same posture as useHealth): calls the loader,
 * exposes loading/error/ready states and a reload(). The loader is expected to
 * be a stable reference (wrap call-site closures in useCallback).
 */
export function useApiResource<T>(
  loader: () => Promise<ApiResult<T>>,
): ResourceState<T> & { reload: () => void } {
  const [state, setState] = useState<ResourceState<T>>({ status: 'loading' });
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });

    loader()
      .then((result) => {
        if (cancelled) return;
        setState({
          status: 'ready',
          data: result.data,
          meta: result.meta,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Something went wrong loading this view.';
        setState({ status: 'error', message });
      });

    return () => {
      cancelled = true;
    };
  }, [loader, nonce]);

  return { ...state, reload };
}
