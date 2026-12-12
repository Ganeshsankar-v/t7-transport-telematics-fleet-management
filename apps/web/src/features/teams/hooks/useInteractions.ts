import { useCallback } from 'react';
import { apiGet } from '../../../shared/api/client';
import { useApiResource } from '../../../shared/api/useApiResource';
import type { InteractionRow } from '../types';

export const INTERACTIONS_PAGE_SIZE = 20;

/** Loads one page of the interaction history, newest first. */
export function useInteractions(page = 1) {
  const loader = useCallback(
    () =>
      apiGet<InteractionRow[]>(
        `/api/v1/teams/interactions?page=${page}&pageSize=${INTERACTIONS_PAGE_SIZE}`,
      ),
    [page],
  );
  return useApiResource(loader);
}
