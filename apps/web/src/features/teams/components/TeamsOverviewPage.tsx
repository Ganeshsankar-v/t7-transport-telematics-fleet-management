import { useApiToken } from '../../../shared/auth/useApiToken';
import { StatusChip } from '../../../shared/ui/StatusChip';
import { ErrorNotice, Notice, TokenNotice } from '../../../shared/ui/ViewStates';
import { HealthCard } from '../../health/components/HealthCard';
import { useTeamsOverview } from '../hooks/useTeamsOverview';
import './teams-pages.css';

export function TeamsOverviewPage() {
  const { hasToken } = useApiToken();
  const state = useTeamsOverview();

  return (
    <div className="teams-page">
      <div className="page-header">
        <div className="page-header__text">
          <h2 className="page-title">Teams Overview</h2>
          <p className="page-subtitle">
            Microsoft Teams integration status for this workspace.
          </p>
        </div>
      </div>

      <div className="teams-overview__cards">
        <section className="teams-card" aria-label="Teams connection">
          <h3 className="teams-card__title">Connection</h3>
          {!hasToken ? (
            <TokenNotice />
          ) : state.status === 'loading' ? (
            <Notice>Checking connection…</Notice>
          ) : state.status === 'error' ? (
            <ErrorNotice message={state.message} onRetry={state.reload} />
          ) : state.data.length === 0 ? (
            <Notice>
              Not configured — no Teams integration has been registered yet.
            </Notice>
          ) : (
            <ul className="teams-card__list">
              {state.data.map((integration) => (
                <li key={integration.id} className="teams-card__row">
                  <StatusChip status={integration.connectionStatus} />
                  <span className="teams-card__tenant">
                    Tenant {integration.tenantId}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <HealthCard />
      </div>
    </div>
  );
}
