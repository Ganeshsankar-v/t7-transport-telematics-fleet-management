import { Link } from 'react-router-dom';
import './ViewStates.css';

/** Centered status message used for loading/empty states. */
export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="view-notice" role="status">
      {children}
    </p>
  );
}

/** Error banner with an optional retry handler. */
export function ErrorNotice({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="view-error" role="alert">
      <span>{message}</span>
      {onRetry ? (
        <button type="button" className="btn btn--small" onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </div>
  );
}

/**
 * Shown on JWT-guarded pages when no token is present, instead of letting the
 * request fail with a 401.
 */
export function TokenNotice() {
  return (
    <div className="view-token-notice" role="note">
      <strong>An API token is required.</strong>
      <p>
        This view calls JWT-guarded endpoints.{' '}
        <Link to="/login">Sign in</Link> to continue, or set a raw token under{' '}
        <Link to="/settings">Settings → Advanced (dev)</Link>.
      </p>
    </div>
  );
}
