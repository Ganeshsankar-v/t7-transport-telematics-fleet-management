import { useCallback } from 'react';
import { apiGet, apiPut } from '../../../shared/api/client';
import { useApiResource } from '../../../shared/api/useApiResource';
import type { ReviewerMapping } from '../types';

export interface UpsertReviewerInput {
  applicationUserId: string;
  teamsUserId: string;
  tenantId: string;
}

/** Loads reviewer mappings and exposes an upsert that reloads on success. */
export function useReviewers() {
  const loader = useCallback(
    () => apiGet<ReviewerMapping[]>('/api/v1/teams/config/reviewers'),
    [],
  );
  const state = useApiResource(loader);
  const { reload } = state;

  const saveReviewer = useCallback(
    async (input: UpsertReviewerInput) => {
      await apiPut<ReviewerMapping>('/api/v1/teams/config/reviewers', input);
      reload();
    },
    [reload],
  );

  return { state, saveReviewer };
}
