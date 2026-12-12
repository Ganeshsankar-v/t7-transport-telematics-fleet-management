import { useCallback } from 'react';
import { apiGet, apiPost } from '../../../shared/api/client';
import { useApiResource } from '../../../shared/api/useApiResource';
import type { TeamsMessage } from '../types';

export const MESSAGES_PAGE_SIZE = 20;

/** Loads one page of the message log and exposes a retry for failed messages. */
export function useNotifications(page = 1) {
  const loader = useCallback(
    () =>
      apiGet<TeamsMessage[]>(
        `/api/v1/teams/messages?page=${page}&pageSize=${MESSAGES_PAGE_SIZE}`,
      ),
    [page],
  );
  const state = useApiResource(loader);
  const { reload } = state;

  const retry = useCallback(
    async (id: string) => {
      await apiPost<TeamsMessage>(`/api/v1/teams/notifications/${id}/retry`);
      reload();
    },
    [reload],
  );

  return { state, retry };
}
