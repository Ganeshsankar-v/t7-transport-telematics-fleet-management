import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet } from '../../../shared/api/client';
import { API_TOKEN_KEY } from '../../../shared/auth/tokenStore';
import { TeamsOverviewPage } from './TeamsOverviewPage';

vi.mock('../../../shared/api/client', async () => {
  const actual = await vi.importActual('../../../shared/api/client');
  return { ...actual, apiGet: vi.fn() };
});

const mockGet = vi.mocked(apiGet);

function renderPage() {
  return render(
    <MemoryRouter>
      <TeamsOverviewPage />
    </MemoryRouter>,
  );
}

const integration = {
  id: 'i-1',
  tenantId: 'tenant-abc',
  teamsAppId: 'app-1',
  connectionStatus: 'Connected' as const,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('TeamsOverviewPage', () => {
  beforeEach(() => {
    localStorage.setItem(API_TOKEN_KEY, 'jwt-test');
    mockGet.mockReset();
    // HealthCard fetches /health directly; stub it so the page test is offline.
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ json: async () => ({ db: 'up' }) }),
    );
  });

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('renders a connected integration with its tenant', async () => {
    mockGet.mockResolvedValue({ data: [integration] });
    renderPage();
    expect(screen.getByText('Checking connection…')).toBeInTheDocument();
    expect(await screen.findByText('Connected')).toBeInTheDocument();
    expect(screen.getByText('Tenant tenant-abc')).toBeInTheDocument();
  });

  it('shows the not-configured state when there are no integrations', async () => {
    mockGet.mockResolvedValue({ data: [] });
    renderPage();
    expect(await screen.findByText(/Not configured/)).toBeInTheDocument();
  });

  it('shows an error state when the load fails', async () => {
    mockGet.mockRejectedValue(new Error('unreachable'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('unreachable');
  });

  it('shows a token notice when no API token is set', async () => {
    localStorage.clear();
    mockGet.mockResolvedValue({ data: [] });
    renderPage();
    expect(
      await screen.findByText(/An API token is required/),
    ).toBeInTheDocument();
  });
});
