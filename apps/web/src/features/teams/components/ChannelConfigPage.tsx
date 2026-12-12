import { useState } from 'react';
import { useApiToken } from '../../../shared/auth/useApiToken';
import { DataTable, type DataTableColumn } from '../../../shared/ui/DataTable';
import { TableSkeleton } from '../../../shared/ui/Skeleton';
import { StatusChip } from '../../../shared/ui/StatusChip';
import { ErrorNotice, Notice, TokenNotice } from '../../../shared/ui/ViewStates';
import { useChannels, type UpsertChannelInput } from '../hooks/useChannels';
import type { TeamsChannel } from '../types';
import './teams-pages.css';

const COLUMNS: DataTableColumn<TeamsChannel>[] = [
  { header: 'Project', render: (c) => c.projectId },
  { header: 'Notification type', render: (c) => c.notificationType },
  { header: 'Channel', render: (c) => c.channelName },
  { header: 'Team', render: (c) => c.teamId },
  {
    header: 'Active',
    render: (c) => (
      <StatusChip status={c.isActive ? 'Connected' : 'Disconnected'} />
    ),
  },
];

const EMPTY: UpsertChannelInput = {
  integrationId: '',
  projectId: '',
  teamId: '',
  channelId: '',
  channelName: '',
  notificationType: '',
};

export function ChannelConfigPage() {
  const { hasToken } = useApiToken();
  const { state, saveChannel } = useChannels();
  const [form, setForm] = useState<UpsertChannelInput>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const onChange =
    (field: keyof UpsertChannelInput) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      await saveChannel(form);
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
          <h2 className="page-title">Channel Configuration</h2>
          <p className="page-subtitle">
            Map a project and notification type to a Teams channel.
          </p>
        </div>
      </div>

      {!hasToken ? (
        <TokenNotice />
      ) : (
        <>
          {state.status === 'loading' ? (
            <TableSkeleton label="Loading channels…" rows={4} />
          ) : state.status === 'error' ? (
            <ErrorNotice message={state.message} onRetry={state.reload} />
          ) : state.data.length === 0 ? (
            <Notice>No channel mappings configured yet.</Notice>
          ) : (
            <DataTable columns={COLUMNS} rows={state.data} rowKey={(c) => c.id} />
          )}

          <form className="teams-form" onSubmit={onSubmit}>
            <h3 className="teams-form__title">Add / update mapping</h3>
            <div className="teams-form__grid">
              <label>
                Integration ID
                <input
                  value={form.integrationId}
                  onChange={onChange('integrationId')}
                  required
                />
              </label>
              <label>
                Project ID
                <input
                  value={form.projectId}
                  onChange={onChange('projectId')}
                  required
                />
              </label>
              <label>
                Team ID
                <input
                  value={form.teamId}
                  onChange={onChange('teamId')}
                  required
                />
              </label>
              <label>
                Channel ID
                <input
                  value={form.channelId}
                  onChange={onChange('channelId')}
                  required
                />
              </label>
              <label>
                Channel name
                <input
                  value={form.channelName}
                  onChange={onChange('channelName')}
                  required
                />
              </label>
              <label>
                Notification type
                <input
                  value={form.notificationType}
                  onChange={onChange('notificationType')}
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
              {saving ? 'Saving…' : 'Save mapping'}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
