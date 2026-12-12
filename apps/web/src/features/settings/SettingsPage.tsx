import { useState } from 'react';
import { useApiToken } from '../../shared/auth/useApiToken';
import '../teams/components/teams-pages.css';

/**
 * Settings. Sign-in is the normal way to get a session (POST /auth/login);
 * the raw-token field below is the dev/break-glass path only.
 */
export function SettingsPage() {
  const { hasToken, userName, setToken, clearToken } = useApiToken();
  const [value, setValue] = useState('');

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setToken(value);
    setValue('');
  };

  return (
    <div className="teams-page">
      <div className="page-header">
        <div className="page-header__text">
          <h2 className="page-title">Settings</h2>
          <p className="page-subtitle">Session and developer options.</p>
        </div>
      </div>

      <section className="teams-form" aria-label="Session">
        <h3 className="teams-form__title">Session</h3>
        <p className="page-subtitle">
          {hasToken
            ? `Signed in${userName ? ` as ${userName}` : ''}.`
            : 'Not signed in.'}
        </p>
        <button
          type="button"
          className="btn"
          disabled={!hasToken}
          onClick={clearToken}
        >
          Sign out
        </button>
      </section>

      <form className="teams-form" onSubmit={onSubmit}>
        <h3 className="teams-form__title">Advanced (dev)</h3>
        <p className="page-subtitle">
          Paste a raw bearer JWT instead of signing in — for development and
          service tokens only. It is kept in this browser and attached to
          JWT-guarded requests; it is never logged.
        </p>
        <label>
          Bearer token
          <input
            type="password"
            value={value}
            placeholder={hasToken ? 'A token is already set' : 'Paste JWT'}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        <div className="teams-toolbar">
          <button
            type="submit"
            className="btn btn--primary"
            disabled={value.trim().length === 0}
          >
            Save token
          </button>
        </div>
      </form>
    </div>
  );
}
