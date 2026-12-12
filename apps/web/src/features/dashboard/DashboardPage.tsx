import { Link } from 'react-router-dom';
import { HealthCard } from '../health/components/HealthCard';
import { Icon, type IconName } from '../../shared/ui/Icon';
import '../teams/components/teams-pages.css';
import './DashboardPage.css';

const SHORTCUTS: ReadonlyArray<{
  label: string;
  description: string;
  to: string;
  icon: IconName;
}> = [
  {
    label: 'Approval Center',
    description: 'Decide pending document approvals.',
    to: '/teams/approvals',
    icon: 'approvals',
  },
  {
    label: 'Notification Center',
    description: 'Outbound Teams messages and delivery status.',
    to: '/teams/notifications',
    icon: 'notifications',
  },
  {
    label: 'Interaction History',
    description: 'Card actions and commands received from Teams.',
    to: '/teams/interactions',
    icon: 'history',
  },
];

/** Root overview: system health plus shortcuts into the Teams section. */
export function DashboardPage() {
  return (
    <div className="teams-page">
      <div className="page-header">
        <div className="page-header__text">
          <h2 className="page-title">Dashboard</h2>
          <p className="page-subtitle">
            Approvals, notifications and Teams activity for this workspace.
          </p>
        </div>
      </div>

      <HealthCard />

      <div className="dashboard-shortcuts">
        {SHORTCUTS.map((s) => (
          <Link key={s.to} to={s.to} className="dashboard-shortcut">
            <Icon name={s.icon} className="dashboard-shortcut__icon" />
            <span className="dashboard-shortcut__label">{s.label}</span>
            <span className="dashboard-shortcut__description">
              {s.description}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
