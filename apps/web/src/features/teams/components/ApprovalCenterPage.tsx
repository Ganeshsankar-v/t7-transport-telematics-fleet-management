import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiGetBlob, apiPost } from '../../../shared/api/client';
import { useApiToken } from '../../../shared/auth/useApiToken';
import { DataTable, type DataTableColumn } from '../../../shared/ui/DataTable';
import { DateCell } from '../../../shared/ui/DateCell';
import { Modal } from '../../../shared/ui/Modal';
import { Pagination } from '../../../shared/ui/Pagination';
import { TableSkeleton } from '../../../shared/ui/Skeleton';
import { StatusChip } from '../../../shared/ui/StatusChip';
import { useToast } from '../../../shared/ui/toastContext';
import { ErrorNotice, Notice, TokenNotice } from '../../../shared/ui/ViewStates';
import { useApprovals, APPROVALS_PAGE_SIZE } from '../hooks/useApprovals';
import { APPROVAL_STATUS_FILTERS, type ApprovalRow } from '../types';
import './teams-pages.css';

/** The decisions offered in the dashboard (webhook/no-bot approval path). */
const DECISION_ACTIONS = [
  { verb: 'approve', label: 'Approve' },
  { verb: 'reject', label: 'Reject' },
  { verb: 'changes', label: 'Request changes' },
] as const;

type DecisionVerb = (typeof DECISION_ACTIONS)[number]['verb'];

interface DecisionDraft {
  requestKey: string;
  verb: DecisionVerb;
}

function labelFor(verb: DecisionVerb): string {
  return DECISION_ACTIONS.find((d) => d.verb === verb)?.label ?? verb;
}

export function ApprovalCenterPage() {
  const { hasToken } = useApiToken();
  const toast = useToast();
  const [status, setStatus] = useState<string>('');
  const [page, setPage] = useState(1);
  const state = useApprovals(status || null, page);

  // Deep link from the notify-only Teams card: ?key=AR-xxx filters to that row.
  const [searchParams, setSearchParams] = useSearchParams();
  const keyFilter = searchParams.get('key');

  // Decision modal state (one open draft at a time).
  const [draft, setDraft] = useState<DecisionDraft | null>(null);
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const openDraft = (requestKey: string, verb: DecisionVerb) => {
    setDraft({ requestKey, verb });
    setComment('');
    setCommentError(null);
  };

  const closeDraft = () => {
    setDraft(null);
    setComment('');
    setCommentError(null);
  };

  // Fetches the actual document (bearer-authenticated) and hands the blob to
  // the browser as a download — reviewers never need GitHub or raw markdown.
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const openDocument = async (requestKey: string) => {
    setDownloadingKey(requestKey);
    try {
      const { blob, filename } = await apiGetBlob(
        `/api/v1/teams/approvals/${requestKey}/document`,
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename ?? `${requestKey}-document`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not open the document.',
      );
    } finally {
      setDownloadingKey(null);
    }
  };

  const submitDecision = async () => {
    if (!draft) return;
    const trimmed = comment.trim();
    if (draft.verb !== 'approve' && !trimmed) {
      setCommentError('A comment is required for this decision.');
      return;
    }
    setCommentError(null);
    setSubmitting(true);
    try {
      const result = await apiPost<{ approvalRequestId: string; status: string }>(
        `/api/v1/teams/approvals/${draft.requestKey}/decision`,
        { verb: draft.verb, ...(trimmed ? { comment: trimmed } : {}) },
      );
      toast.success(
        `Decision recorded on ${draft.requestKey}: ${result.data.status}.`,
      );
      closeDraft();
      state.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The decision failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const rows =
    state.status === 'ready'
      ? keyFilter
        ? state.data.filter((a) => a.requestKey === keyFilter)
        : state.data
      : [];
  const total =
    state.status === 'ready' && typeof state.meta?.total === 'number'
      ? state.meta.total
      : null;

  const columns: DataTableColumn<ApprovalRow>[] = [
    { header: 'Request', render: (a) => a.requestKey },
    { header: 'Status', render: (a) => <StatusChip status={a.status} /> },
    { header: 'Assigned to', render: (a) => a.assignedTo },
    { header: 'Decided by', render: (a) => a.decidedBy ?? '—' },
    { header: 'Created', render: (a) => <DateCell value={a.createdAt} /> },
    { header: 'Decided', render: (a) => <DateCell value={a.decidedAt} /> },
    {
      header: 'Actions',
      isActions: true,
      render: (a) => (
        <span className="approval-actions">
          <button
            type="button"
            className="btn btn--small"
            disabled={downloadingKey === a.requestKey}
            onClick={() => void openDocument(a.requestKey)}
          >
            Open document
          </button>
          {a.status === 'Pending Review'
            ? DECISION_ACTIONS.map(({ verb, label }) => (
                <button
                  key={verb}
                  type="button"
                  className="btn btn--small"
                  onClick={() => openDraft(a.requestKey, verb)}
                >
                  {label}
                </button>
              ))
            : null}
        </span>
      ),
    },
  ];

  return (
    <div className="teams-page">
      <div className="page-header">
        <div className="page-header__text">
          <h2 className="page-title">Approval Center</h2>
          <p className="page-subtitle">
            Document approval requests routed through Teams. Pending requests
            can be decided here.
          </p>
        </div>
      </div>

      {!hasToken ? (
        <TokenNotice />
      ) : (
        <>
          <div className="teams-toolbar">
            <label className="teams-toolbar__field">
              Status
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by status"
              >
                <option value="">All</option>
                {APPROVAL_STATUS_FILTERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {keyFilter ? (
            <div className="teams-banner" role="status">
              <span>
                Showing {keyFilter} — opened from a Teams notification.
              </span>
              <button
                type="button"
                className="teams-chip__clear"
                onClick={() => setSearchParams({})}
              >
                clear
              </button>
            </div>
          ) : null}

          {state.status === 'loading' ? (
            <TableSkeleton label="Loading approvals…" rows={6} />
          ) : state.status === 'error' ? (
            <ErrorNotice message={state.message} onRetry={state.reload} />
          ) : rows.length === 0 ? (
            <Notice>No approval requests match this filter.</Notice>
          ) : (
            <>
              <DataTable
                columns={columns}
                rows={rows}
                rowKey={(a) => a.requestKey}
                highlightKey={keyFilter}
              />
              <Pagination
                page={page}
                pageSize={APPROVALS_PAGE_SIZE}
                total={keyFilter ? null : total}
                onPageChange={setPage}
              />
            </>
          )}
        </>
      )}

      {draft ? (
        <Modal
          title={`${labelFor(draft.verb)} — ${draft.requestKey}`}
          onClose={closeDraft}
        >
          {/* Let the reviewer read the actual document before deciding. */}
          <button
            type="button"
            className="btn btn--small"
            disabled={downloadingKey === draft.requestKey}
            onClick={() => void openDocument(draft.requestKey)}
          >
            Open document
          </button>
          <label className="decision-box__field">
            Comment {draft.verb === 'approve' ? '(optional)' : '(required)'}
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              /* Focus the first field of the just-opened dialog. */
              autoFocus
            />
          </label>
          {commentError ? (
            <p className="decision-box__error" role="alert">
              {commentError}
            </p>
          ) : null}
          <div className="decision-box__actions">
            <button
              type="button"
              className="btn btn--primary"
              disabled={submitting}
              onClick={() => void submitDecision()}
            >
              {submitting ? 'Submitting…' : 'Submit decision'}
            </button>
            <button
              type="button"
              className="btn"
              disabled={submitting}
              onClick={closeDraft}
            >
              Cancel
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
