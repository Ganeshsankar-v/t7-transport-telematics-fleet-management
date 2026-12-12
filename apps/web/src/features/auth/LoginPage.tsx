import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { apiPost } from '../../shared/api/client';
import { consumeSessionExpired } from '../../shared/auth/tokenStore';
import { useApiToken } from '../../shared/auth/useApiToken';
import './LoginPage.css';

interface LoginResponse {
  token: string;
  user: { id: string; displayName: string; email: string };
}

/**
 * Email + password sign-in (POST /auth/login). Stores the session token and
 * the user's display name, then returns to the dashboard. Reached with
 * ?reason=expired when a 401 self-healed a stale token.
 */
export function LoginPage() {
  const { hasToken, setSession } = useApiToken();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Shown for the ?reason=expired deep link AND for the transient marker set
  // by the 401 self-healing (the redirect query can be lost in a guard race).
  const [expired, setExpired] = useState(
    searchParams.get('reason') === 'expired',
  );
  useEffect(() => {
    if (consumeSessionExpired()) setExpired(true);
  }, []);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Already signed in — nothing to do here.
  if (hasToken) {
    return <Navigate to="/" replace />;
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const result = await apiPost<LoginResponse>('/api/v1/auth/login', {
        email: email.trim(),
        password,
      });
      setSession(result.data.token, result.data.user.displayName);
      navigate('/', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Sign-in failed. Check your connection and try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={(e) => void onSubmit(e)}>
        <div className="login-card__brand">
          <span className="app-header__mark" aria-hidden="true">
            AI
          </span>
          <span className="login-card__product">AI SDLC Orchestrator</span>
        </div>
        <h1 className="login-card__title">Sign in</h1>

        {expired ? (
          <p className="login-card__notice" role="status">
            Your session expired — sign in again.
          </p>
        ) : null}

        <label className="login-card__field">
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="login-card__field">
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error ? (
          <p className="login-card__error" role="alert">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          className="btn btn--primary login-card__submit"
          disabled={submitting || email.trim().length === 0 || password.length === 0}
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="login-card__hint">
          No account password yet? Ask an administrator to set one with the
          set-password tool.
        </p>
      </form>
    </main>
  );
}
