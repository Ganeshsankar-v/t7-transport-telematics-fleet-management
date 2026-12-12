import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useApiToken } from './useApiToken';

/**
 * Route guard for the protected shell: without a session token, land on the
 * login screen. (Session expiry mid-use is handled by the auth:expired
 * listener in App, which adds the ?reason=expired hint.)
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { hasToken } = useApiToken();
  if (!hasToken) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}
