import { useEffect } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AppLayout } from './AppLayout';
import { LoginPage } from '../features/auth/LoginPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { ApprovalCenterPage } from '../features/teams/components/ApprovalCenterPage';
import { ChannelConfigPage } from '../features/teams/components/ChannelConfigPage';
import { InteractionHistoryPage } from '../features/teams/components/InteractionHistoryPage';
import { NotificationCenterPage } from '../features/teams/components/NotificationCenterPage';
import { ReviewerConfigPage } from '../features/teams/components/ReviewerConfigPage';
import { TeamsOverviewPage } from '../features/teams/components/TeamsOverviewPage';
import { AUTH_EXPIRED_EVENT } from '../shared/auth/tokenStore';
import { RequireAuth } from '../shared/auth/RequireAuth';
import { ToastProvider } from '../shared/ui/Toast';
import './App.css';

/**
 * Routes: a public /login plus the protected shell (everything else). The API
 * client clears a rejected token and fires auth:expired; the listener here
 * lands the user on the login screen with a "session expired" hint — a stale
 * token can never wedge the app.
 */
export function App() {
  const navigate = useNavigate();

  useEffect(() => {
    const onExpired = () =>
      navigate('/login?reason=expired', { replace: true });
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [navigate]);

  return (
    <ToastProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/*"
          element={
            <RequireAuth>
              <AppLayout>
                <Routes>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/teams" element={<TeamsOverviewPage />} />
                  <Route path="/teams/channels" element={<ChannelConfigPage />} />
                  <Route path="/teams/reviewers" element={<ReviewerConfigPage />} />
                  <Route
                    path="/teams/notifications"
                    element={<NotificationCenterPage />}
                  />
                  <Route path="/teams/approvals" element={<ApprovalCenterPage />} />
                  <Route
                    path="/teams/interactions"
                    element={<InteractionHistoryPage />}
                  />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AppLayout>
            </RequireAuth>
          }
        />
      </Routes>
    </ToastProvider>
  );
}
