import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { API_TOKEN_KEY, USER_NAME_KEY } from '../shared/auth/tokenStore';
import { App } from './App';

beforeEach(() => {
  // HealthCard fetches /health on mount; stub it so the smoke test is offline.
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ json: async () => ({ db: 'down' }) }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

function renderApp(initialEntries: string[] = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <App />
    </MemoryRouter>,
  );
}

it('renders the shell with the signed-in user when a session exists', async () => {
  localStorage.setItem(API_TOKEN_KEY, 'jwt-test');
  localStorage.setItem(USER_NAME_KEY, 'Ganesan RT');
  renderApp();

  expect(
    screen.getByRole('heading', { name: 'AI SDLC Orchestrator' }),
  ).toBeInTheDocument();
  expect(screen.getByText('Ganesan RT')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument();
  // Let the HealthCard's async fetch settle so its state update is flushed
  // inside React's act() scope (avoids the act(...) warning).
  expect(await screen.findByText('Database down')).toBeInTheDocument();
});

it('redirects to the login screen when no session exists', () => {
  renderApp(['/teams/approvals']);

  expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  expect(
    screen.queryByRole('heading', { name: 'AI SDLC Orchestrator' }),
  ).not.toBeInTheDocument();
});

it('self-heals a corrupted token: a 401 clears it and lands on login with the expiry hint', async () => {
  // A stale/corrupted token is stored; the API answers 401.
  localStorage.setItem(API_TOKEN_KEY, 'corrupted-token');
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Invalid or expired token' }),
    }),
  );

  renderApp(['/teams/approvals']);

  expect(
    await screen.findByText('Your session expired — sign in again.'),
  ).toBeInTheDocument();
  expect(localStorage.getItem(API_TOKEN_KEY)).toBeNull();
});
