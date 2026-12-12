import { useCallback } from 'react';
import { apiGet } from '../../../shared/api/client';
import { useApiResource } from '../../../shared/api/useApiResource';
import type { ApprovalRow } from '../types';

export const APPROVALS_PAGE_SIZE = 20;

/**
 * Loads one page of the approval list, optionally filtered by status. A new
 * status or page produces a new loader reference, so the resource refetches.
 */
export function useApprovals(status: string | null, page = 1) {
  const loader = useCallback(() => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(APPROVALS_PAGE_SIZE),
    });
    if (status) params.set('status', status);
    return apiGet<ApprovalRow[]>(`/api/v1/teams/approvals?${params.toString()}`);
  }, [status, page]);
  return useApiResource(loader);
}
