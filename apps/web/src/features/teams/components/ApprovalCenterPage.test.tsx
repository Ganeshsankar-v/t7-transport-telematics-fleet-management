import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiPost, ApiError } from '../../../shared/api/client';
import { API_TOKEN_KEY } from '../../../shared/auth/tokenStore';
import { ToastProvider } from '../../../shared/ui/Toast';
import { ApprovalCenterPage } from './ApprovalCenterPage';

vi.mock('../../../shared/api/client', async () => {
  const actual = await vi.importActual('../../../shared/api/client');
  return { ...actual, apiGet: vi.fn(), apiPost: vi.fn() };
});

const mockGet = vi.mocked(apiGet);
const mockPost = vi.mocked(apiPost);

// The page reports decision outcomes through toasts, so it needs the provider.
function renderPage(initialEntries: string[] = ['/teams/approvals']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>
        <ApprovalCenterPage />
      </ToastProvider>
    </MemoryRouter>,
  );
}

const row = {
  requestKey: 'AR-001',
  projectId: 'p-1',
  status: 'Approved',
  assignedTo: 'u-1',
  decidedBy: 'u-9',
  decidedAt: '2026-01-02T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const pendingRow = {
  ...row,
  requestKey: 'AR-002',
  status: 'Pending Review',
  decidedBy: null,
  decidedAt: null,
};

describe('ApprovalCenterPage', () => {
  beforeEach(() => {
    localStorage.setItem(API_TOKEN_KEY, 'jwt-test');
    mockGet.mockReset();
    mockPost.mockReset();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('loads then renders approval rows', async () => {
    mockGet.mockResolvedValue({ data: [row], meta: { total: 1 } });
    renderPage();
    expect(screen.getByText('Loading approvals…')).toBeInTheDocument();
    expect(await screen.findByText('AR-001')).toBeInTheDocument();
    // First call has no status filter.
    expect(mockGet).toHaveBeenCalledWith(
      '/api/v1/teams/approvals?page=1&pageSize=20',
    );
  });

  it('refetches with the status filter when changed', async () => {
    mockGet.mockResolvedValue({ data: [row], meta: { total: 1 } });
    renderPage();
    await screen.findByText('AR-001');

    fireEvent.change(screen.getByLabelText('Filter by status'), {
      target: { value: 'Rejected' },
    });

    await waitFor(() =>
      expect(mockGet).toHaveBeenCalledWith(
        '/api/v1/teams/approvals?page=1&pageSize=20&status=Rejected',
      ),
    );
  });

  it('shows the empty state when no approvals match', async () => {
    mockGet.mockResolvedValue({ data: [], meta: { total: 0 } });
    renderPage();
    expect(
      await screen.findByText('No approval requests match this filter.'),
    ).toBeInTheDocument();
  });

  it('shows an error state when the load fails', async () => {
    mockGet.mockRejectedValue(new Error('load failed'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('load failed');
  });

  it('shows a token notice when no API token is set', async () => {
    localStorage.clear();
    mockGet.mockResolvedValue({ data: [], meta: { total: 0 } });
    renderPage();
    expect(
      await screen.findByText(/An API token is required/),
    ).toBeInTheDocument();
  });

  it('approve posts the decision and refetches the list', async () => {
    mockGet.mockResolvedValue({ data: [pendingRow], meta: { total: 1 } });
    mockPost.mockResolvedValue({
      data: { approvalRequestId: 'ar-2', status: 'Approved' },
    });
    renderPage();
    await screen.findByText('AR-002');
    const getCallsBefore = mockGet.mock.calls.length;

    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit decision' }));

    await waitFor(() =>
      expect(mockPost).toHaveBeenCalledWith(
        '/api/v1/teams/approvals/AR-002/decision',
        { verb: 'approve' },
      ),
    );
    expect(
      await screen.findByText('Decision recorded on AR-002: Approved.'),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(mockGet.mock.calls.length).toBeGreaterThan(getCallsBefore),
    );
  });

  it('reject without a comment shows validation and does NOT post', async () => {
    mockGet.mockResolvedValue({ data: [pendingRow], meta: { total: 1 } });
    renderPage();
    await screen.findByText('AR-002');

    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit decision' }));

    expect(
      await screen.findByText('A comment is required for this decision.'),
    ).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();
  });

  it('renders the API error message when the decision is forbidden (403)', async () => {
    mockGet.mockResolvedValue({ data: [pendingRow], meta: { total: 1 } });
    mockPost.mockRejectedValue(
      new ApiError(
        403,
        'You are not authorized to decide on this approval request.',
      ),
    );
    renderPage();
    await screen.findByText('AR-002');

    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit decision' }));

    expect(
      await screen.findByText(
        'You are not authorized to decide on this approval request.',
      ),
    ).toBeInTheDocument();
  });

  it('Open document fetches the file with the bearer token and downloads the blob', async () => {
    mockGet.mockResolvedValue({ data: [pendingRow], meta: { total: 1 } });
    const blob = new Blob(['doc-bytes']);
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({
        'content-disposition': 'attachment; filename="BRD_v1.0.docx"',
      }),
      blob: () => Promise.resolve(blob),
    } as unknown as Response);
    const createObjectURL = vi.fn(() => 'blob:doc-url');
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    renderPage();
    await screen.findByText('AR-002');
    fireEvent.click(screen.getByRole('button', { name: 'Open document' }));

    await waitFor(() => expect(createObjectURL).toHaveBeenCalledWith(blob));
    const [url, init] = fetchSpy.mock.calls[0];
    expect(String(url)).toContain('/api/v1/teams/approvals/AR-002/document');
    expect(
      (init?.headers as Record<string, string>).Authorization,
    ).toBe('Bearer jwt-test');
    expect(clickSpy).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:doc-url');

    fetchSpy.mockRestore();
    clickSpy.mockRestore();
  });

  it('the decision modal also offers Open document', async () => {
    mockGet.mockResolvedValue({ data: [pendingRow], meta: { total: 1 } });
    renderPage();
    await screen.findByText('AR-002');

    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));

    // One in the row, one in the just-opened modal.
    expect(
      screen.getAllByRole('button', { name: 'Open document' }),
    ).toHaveLength(2);
  });

  it('deep link ?key= filters to that request and clears via the chip', async () => {
    mockGet.mockResolvedValue({
      data: [row, pendingRow],
      meta: { total: 2 },
    });
    renderPage(['/teams/approvals?key=AR-002']);

    expect(await screen.findByText('AR-002')).toBeInTheDocument();
    expect(screen.queryByText('AR-001')).not.toBeInTheDocument();
    expect(screen.getByText(/Showing AR-002/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'clear' }));
    expect(await screen.findByText('AR-001')).toBeInTheDocument();
  });
});
