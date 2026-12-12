import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useApiToken } from '../shared/auth/useApiToken';
import { Icon, type IconName } from '../shared/ui/Icon';

/** Sidebar entries. `end` keeps `/` from matching every Teams route. */
const NAV_ITEMS: ReadonlyArray<{
  label: string;
  to: string;
  end: boolean;
  icon: IconName;
}> = [
  { label: 'Dashboard', to: '/', end: true, icon: 'dashboard' },
  { label: 'Teams Overview', to: '/teams', end: true, icon: 'overview' },
  { label: 'Channel Config', to: '/teams/channels', end: false, icon: 'channels' },
  { label: 'Reviewer Config', to: '/teams/reviewers', end: false, icon: 'reviewers' },
  {
    label: 'Notification Center',
    to: '/teams/notifications',
    end: false,
    icon: 'notifications',
  },
  { label: 'Approval Center', to: '/teams/approvals', end: false, icon: 'approvals' },
  {
    label: 'Interaction History',
    to: '/teams/interactions',
    end: false,
    icon: 'history',
  },
  { label: 'Settings', to: '/settings', end: false, icon: 'settings' },
];

type AppLayoutProps = {
  children: ReactNode;
};

/**
 * Protected shell: topbar (brand, signed-in user, log out), sidebar navigation
 * with icons and active states. ≤768px the sidebar becomes a drawer behind the
 * menu button, with a scrim that closes it.
 */
export function AppLayout({ children }: AppLayoutProps) {
  const [navOpen, setNavOpen] = useState(false);
  const { userName, clearToken } = useApiToken();
  const navigate = useNavigate();

  const handleLogout = () => {
    clearToken();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <button
          type="button"
          className="app-header__menu-button"
          aria-label="Open navigation"
          aria-expanded={navOpen}
          onClick={() => setNavOpen((open) => !open)}
        >
          <Icon name="menu" className="app-sidebar__icon" />
        </button>
        <div className="app-header__brand">
          <span className="app-header__mark" aria-hidden="true">
            AI
          </span>
          <h1 className="app-header__title">AI SDLC Orchestrator</h1>
        </div>
        <div className="app-user">
          {userName ? <span className="app-user__name">{userName}</span> : null}
          <button type="button" className="btn btn--small" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      {navOpen ? (
        <button
          type="button"
          className="app-scrim"
          aria-label="Close navigation"
          onClick={() => setNavOpen(false)}
        />
      ) : null}

      <nav
        className={navOpen ? 'app-sidebar app-sidebar--open' : 'app-sidebar'}
        aria-label="Primary"
      >
        <ul className="app-sidebar__nav">
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive
                    ? 'app-sidebar__item app-sidebar__item--active'
                    : 'app-sidebar__item'
                }
                onClick={() => setNavOpen(false)}
              >
                <Icon name={item.icon} className="app-sidebar__icon" />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <main className="app-main">{children}</main>
    </div>
  );
}
