import { useState } from 'react';
import { useApiToken } from '../../../shared/auth/useApiToken';
import { DataTable, type DataTableColumn } from '../../../shared/ui/DataTable';
import { TableSkeleton } from '../../../shared/ui/Skeleton';
import { StatusChip } from '../../../shared/ui/StatusChip';
import { ErrorNotice, Notice, TokenNotice } from '../../../shared/ui/ViewStates';
import { useReviewers, type UpsertReviewerInput } from '../hooks/useReviewers';
import type { ReviewerMapping } from '../types';
import './teams-pages.css';

const COLUMNS: DataTableColumn<ReviewerMapping>[] = [
  { header: 'Application user', render: (r) => r.applicationUserId },
  { header: 'Teams user', render: (r) => r.teamsUserId },
  { header: 'Tenant', render: (r) => r.tenantId },
  {
    header: 'Active',
    render: (r) => (
      <StatusChip status={r.isActive ? 'Connected' : 'Disconnected'} />
    ),
  },
];

const EMPTY: UpsertReviewerInput = {
  applicationUserId: '',
  teamsUserId: '',
  tenantId: '',
};

export function ReviewerConfigPage() {
  const { hasToken } = useApiToken();
  const { state, saveReviewer } = useReviewers();
  const [form, setForm] = useState<UpsertReviewerInput>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const onChange =
    (field: keyof UpsertReviewerInput) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      await saveReviewer(form);
      setForm(EMPTY);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="teams-page">
      <div className="page-header">
        <div className="page-header__text">
          <h2 className="page-title">Reviewer Configuration</h2>
          <p className="page-subtitle">
            Map application users to their Teams identities.
          </p>
        </div>
      </div>

      {!hasToken ? (
        <TokenNotice />
      ) : (
        <>
          {state.status === 'loading' ? (
            <TableSkeleton label="Loading reviewers…" rows={4} />
          ) : state.status === 'error' ? (
            <ErrorNotice message={state.message} onRetry={state.reload} />
          ) : state.data.length === 0 ? (
            <Notice>No reviewer mappings configured yet.</Notice>
          ) : (
            <DataTable columns={COLUMNS} rows={state.data} rowKey={(r) => r.id} />
          )}

          <form className="teams-form" onSubmit={onSubmit}>
            <h3 className="teams-form__title">Add / update reviewer</h3>
            <div className="teams-form__grid">
              <label>
                Application user ID
                <input
                  value={form.applicationUserId}
                  onChange={onChange('applicationUserId')}
                  required
                />
              </label>
              <label>
                Teams user ID
                <input
                  value={form.teamsUserId}
                  onChange={onChange('teamsUserId')}
                  required
                />
              </label>
              <label>
                Tenant ID
                <input
                  value={form.tenantId}
                  onChange={onChange('tenantId')}
                  required
                />
              </label>
            </div>
            {saveError ? <ErrorNotice message={saveError} /> : null}
            <button
              type="submit"
              className="btn btn--primary"
              disabled={saving}
            >
              {saving ? 'Saving…' : 'Save reviewer'}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
