import { useState } from 'react';
import { useApiToken } from '../../../shared/auth/useApiToken';
import { DataTable, type DataTableColumn } from '../../../shared/ui/DataTable';
import { DateCell } from '../../../shared/ui/DateCell';
import { Pagination } from '../../../shared/ui/Pagination';
import { TableSkeleton } from '../../../shared/ui/Skeleton';
import { StatusChip } from '../../../shared/ui/StatusChip';
import { ErrorNotice, Notice, TokenNotice } from '../../../shared/ui/ViewStates';
import { useNotifications, MESSAGES_PAGE_SIZE } from '../hooks/useNotifications';
import type { TeamsMessage } from '../types';
import './teams-pages.css';

export function NotificationCenterPage() {
  const { hasToken } = useApiToken();
  const [page, setPage] = useState(1);
  const { state, retry } = useNotifications(page);
  const [retrying, setRetrying] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);

  const onRetry = async (id: string) => {
    setRetrying(id);
    setRetryError(null);
    try {
      await retry(id);
    } catch (err) {
      setRetryError(err instanceof Error ? err.message : 'Retry failed.');
    } finally {
      setRetrying(null);
    }
  };

  const total =
    state.status === 'ready' && typeof state.meta?.total === 'number'
      ? state.meta.total
      : null;

  const columns: DataTableColumn<TeamsMessage>[] = [
    { header: 'Type', render: (m) => m.messageType },
    { header: 'Status', render: (m) => <StatusChip status={m.messageStatus} /> },
    { header: 'Channel', render: (m) => m.channelId ?? '—' },
    { header: 'Created', render: (m) => <DateCell value={m.createdAt} /> },
    {
      header: 'Action',
      isActions: true,
      render: (m) =>
        m.messageStatus === 'Failed' ? (
          <button
            type="button"
            className="btn btn--small"
            disabled={retrying === m.id}
            onClick={() => void onRetry(m.id)}
          >
            {retrying === m.id ? 'Retrying…' : 'Retry'}
          </button>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <div className="teams-page">
      <div className="page-header">
        <div className="page-header__text">
          <h2 className="page-title">Notification Center</h2>
          <p className="page-subtitle">
            Outbound Teams messages and their delivery status.
          </p>
        </div>
      </div>

      {!hasToken ? (
        <TokenNotice />
      ) : state.status === 'loading' ? (
        <TableSkeleton label="Loading messages…" rows={6} />
      ) : state.status === 'error' ? (
        <ErrorNotice message={state.message} onRetry={state.reload} />
      ) : state.data.length === 0 ? (
        <Notice>No messages have been sent yet.</Notice>
      ) : (
        <>
          {retryError ? <ErrorNotice message={retryError} /> : null}
          <DataTable columns={columns} rows={state.data} rowKey={(m) => m.id} />
          <Pagination
            page={page}
            pageSize={MESSAGES_PAGE_SIZE}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
