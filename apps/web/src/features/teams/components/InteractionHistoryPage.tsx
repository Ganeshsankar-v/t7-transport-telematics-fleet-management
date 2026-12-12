import { useState } from 'react';
import { useApiToken } from '../../../shared/auth/useApiToken';
import { DataTable, type DataTableColumn } from '../../../shared/ui/DataTable';
import { DateCell } from '../../../shared/ui/DateCell';
import { Pagination } from '../../../shared/ui/Pagination';
import { TableSkeleton } from '../../../shared/ui/Skeleton';
import { StatusChip } from '../../../shared/ui/StatusChip';
import { ErrorNotice, Notice, TokenNotice } from '../../../shared/ui/ViewStates';
import { useInteractions, INTERACTIONS_PAGE_SIZE } from '../hooks/useInteractions';
import type { InteractionRow } from '../types';
import './teams-pages.css';

const COLUMNS: DataTableColumn<InteractionRow>[] = [
  { header: 'User', render: (i) => i.teamsUserId },
  { header: 'Type', render: (i) => i.interactionType },
  { header: 'Status', render: (i) => <StatusChip status={i.processingStatus} /> },
  { header: 'Approval', render: (i) => i.approvalRequestId ?? '—' },
  { header: 'Created', render: (i) => <DateCell value={i.createdAt} /> },
];

export function InteractionHistoryPage() {
  const { hasToken } = useApiToken();
  const [page, setPage] = useState(1);
  const state = useInteractions(page);

  const total =
    state.status === 'ready' && typeof state.meta?.total === 'number'
      ? state.meta.total
      : null;

  return (
    <div className="teams-page">
      <div className="page-header">
        <div className="page-header__text">
          <h2 className="page-title">Interaction History</h2>
          <p className="page-subtitle">
            Inbound card actions and text commands received from Teams.
          </p>
        </div>
      </div>

      {!hasToken ? (
        <TokenNotice />
      ) : state.status === 'loading' ? (
        <TableSkeleton label="Loading interactions…" rows={6} />
      ) : state.status === 'error' ? (
        <ErrorNotice message={state.message} onRetry={state.reload} />
      ) : state.data.length === 0 ? (
        <Notice>No interactions recorded yet.</Notice>
      ) : (
        <>
          <DataTable columns={COLUMNS} rows={state.data} rowKey={(i) => i.id} />
          <Pagination
            page={page}
            pageSize={INTERACTIONS_PAGE_SIZE}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
