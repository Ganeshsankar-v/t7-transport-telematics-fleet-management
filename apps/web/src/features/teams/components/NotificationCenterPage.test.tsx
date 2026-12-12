import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiPost } from '../../../shared/api/client';
import { API_TOKEN_KEY } from '../../../shared/auth/tokenStore';
import { NotificationCenterPage } from './NotificationCenterPage';

vi.mock('../../../shared/api/client', async () => {
  const actual = await vi.importActual('../../../shared/api/client');
  return { ...actual, apiGet: vi.fn(), apiPost: vi.fn() };
});

const mockGet = vi.mocked(apiGet);
const mockPost = vi.mocked(apiPost);

function renderPage() {
  return render(
    <MemoryRouter>
      <NotificationCenterPage />
    </MemoryRouter>,
  );
}

describe('NotificationCenterPage', () => {
  beforeEach(() => {
    localStorage.setItem(API_TOKEN_KEY, 'jwt-test');
    mockGet.mockReset();
    mockPost.mockReset();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('shows a loading state then renders rows', async () => {
    mockGet.mockResolvedValue({
      data: [
        {
          id: 'm-1',
          projectId: 'p-1',
          messageType: 'documentReview',
          channelId: 'C-1',
          messageStatus: 'Sent',
          sentAt: '2026-01-01T00:00:00.000Z',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      meta: { total: 1 },
    });

    renderPage();
    expect(screen.getByText('Loading messages…')).toBeInTheDocument();

    expect(await screen.findByText('documentReview')).toBeInTheDocument();
    expect(screen.getByText('Sent')).toBeInTheDocument();
  });

  it('shows the empty state when there are no messages', async () => {
    mockGet.mockResolvedValue({ data: [], meta: { total: 0 } });
    renderPage();
    expect(
      await screen.findByText('No messages have been sent yet.'),
    ).toBeInTheDocument();
  });

  it('shows an error state when the load fails', async () => {
    mockGet.mockRejectedValue(new Error('boom'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('boom');
  });

  it('calls the retry endpoint when a failed row is retried', async () => {
    mockGet.mockResolvedValue({
      data: [
        {
          id: 'm-2',
          projectId: 'p-1',
          messageType: 'notification',
          channelId: 'C-9',
          messageStatus: 'Failed',
          sentAt: null,
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      meta: { total: 1 },
    });
    mockPost.mockResolvedValue({ data: { id: 'm-2' } });

    renderPage();
    const retryBtn = await screen.findByRole('button', { name: 'Retry' });
    fireEvent.click(retryBtn);

    await waitFor(() =>
      expect(mockPost).toHaveBeenCalledWith(
        '/api/v1/teams/notifications/m-2/retry',
      ),
    );
  });

  it('shows a token notice when no API token is set', async () => {
    localStorage.clear();
    mockGet.mockResolvedValue({ data: [], meta: { total: 0 } });
    renderPage();
    expect(
      await screen.findByText(/An API token is required/),
    ).toBeInTheDocument();
  });
});
