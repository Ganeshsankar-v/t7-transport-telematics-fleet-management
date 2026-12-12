import { useCallback } from 'react';
import { apiGet } from '../../../shared/api/client';
import { useApiResource } from '../../../shared/api/useApiResource';
import type { TeamsIntegration } from '../types';

/** Loads the Teams integration rows for the overview connection status. */
export function useTeamsOverview() {
  const loader = useCallback(
    () => apiGet<TeamsIntegration[]>('/api/v1/teams/config/integration'),
    [],
  );
  return useApiResource(loader);
}
