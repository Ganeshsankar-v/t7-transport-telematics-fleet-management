import { useCallback } from 'react';
import { apiGet, apiPut } from '../../../shared/api/client';
import { useApiResource } from '../../../shared/api/useApiResource';
import type { TeamsChannel } from '../types';

export interface UpsertChannelInput {
  integrationId: string;
  projectId: string;
  teamId: string;
  channelId: string;
  channelName: string;
  notificationType: string;
}

/** Loads channel mappings and exposes an upsert that reloads on success. */
export function useChannels() {
  const loader = useCallback(
    () => apiGet<TeamsChannel[]>('/api/v1/teams/config/channels'),
    [],
  );
  const state = useApiResource(loader);
  const { reload } = state;

  const saveChannel = useCallback(
    async (input: UpsertChannelInput) => {
      await apiPut<TeamsChannel>('/api/v1/teams/config/channels', input);
      reload();
    },
    [reload],
  );

  return { state, saveChannel };
}
