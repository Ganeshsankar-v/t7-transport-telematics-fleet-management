import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPost, ApiError } from '../../shared/api/client';
import { API_TOKEN_KEY, USER_NAME_KEY } from '../../shared/auth/tokenStore';
import { LoginPage } from './LoginPage';

vi.mock('../../shared/api/client', async () => {
  const actual = await vi.importActual('../../shared/api/client');
  return { ...actual, apiPost: vi.fn() };
});

const mockPost = vi.mocked(apiPost);

function renderPage(initialEntries: string[] = ['/login']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<p>Dashboard home</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

function fillAndSubmit(email: string, password: string) {
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: password },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('LoginPage', () => {
  beforeEach(() => {
    mockPost.mockReset();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('signs in: posts the credentials, stores the session and redirects', async () => {
    mockPost.mockResolvedValue({
      data: {
        token: 'jwt-signed',
        user: { id: 'u-1', displayName: 'Ganesan RT', email: 'g@x.test' },
      },
    });

    renderPage();
    fillAndSubmit('g@x.test', 'secret pw');

    await waitFor(() =>
      expect(mockPost).toHaveBeenCalledWith('/api/v1/auth/login', {
        email: 'g@x.test',
        password: 'secret pw',
      }),
    );
    expect(await screen.findByText('Dashboard home')).toBeInTheDocument();
    expect(localStorage.getItem(API_TOKEN_KEY)).toBe('jwt-signed');
    expect(localStorage.getItem(USER_NAME_KEY)).toBe('Ganesan RT');
  });

  it('shows the API error on wrong credentials and stores nothing', async () => {
    mockPost.mockRejectedValue(new ApiError(401, 'Invalid email or password'));

    renderPage();
    fillAndSubmit('g@x.test', 'wrong');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password',
    );
    expect(localStorage.getItem(API_TOKEN_KEY)).toBeNull();
    // Still on the login screen.
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('shows the session-expired hint when reached with ?reason=expired', () => {
    renderPage(['/login?reason=expired']);
    expect(
      screen.getByText('Your session expired — sign in again.'),
    ).toBeInTheDocument();
  });

  it('redirects straight to the dashboard when already signed in', () => {
    localStorage.setItem(API_TOKEN_KEY, 'jwt-existing');
    renderPage();
    expect(screen.getByText('Dashboard home')).toBeInTheDocument();
  });
});
