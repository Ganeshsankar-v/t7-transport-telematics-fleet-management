import { useHealth } from '../hooks/useHealth';
import './HealthCard.css';

function label(state: ReturnType<typeof useHealth>): {
  text: string;
  tone: 'up' | 'down' | 'unknown';
} {
  switch (state.status) {
    case 'loading':
      return { text: 'Checking…', tone: 'unknown' };
    case 'error':
      return { text: 'API unreachable', tone: 'down' };
    case 'ok':
      return state.db === 'up'
        ? { text: 'Database up', tone: 'up' }
        : { text: 'Database down', tone: 'down' };
  }
}

/** Shows live API + database health from GET /health. */
export function HealthCard() {
  const state = useHealth();
  const { text, tone } = label(state);

  return (
    <section className="health-card" aria-label="System health">
      <h3 className="health-card__title">System health</h3>
      <p className="health-card__status">
        <span
          className={`health-card__dot health-card__dot--${tone}`}
          aria-hidden="true"
        />
        <span role="status">{text}</span>
      </p>
    </section>
  );
}
