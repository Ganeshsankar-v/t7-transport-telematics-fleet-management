import { describe, expect, it, vi } from 'vitest';
import { BackendClient } from '../src/client.js';
import { TOOL_NAMES, tools } from '../src/tools.js';

/** Builds a BackendClient whose get/post are spies returning `data`. */
function fakeClient(data: unknown = { ok: true }) {
  const client = new BackendClient(
    { apiUrl: 'http://backend', serviceToken: 't' },
    vi.fn(),
  );
  const get = vi.spyOn(client, 'get').mockResolvedValue(data as never);
  const post = vi.spyOn(client, 'post').mockResolvedValue(data as never);
  return { client, get, post };
}

function tool(name: string) {
  const t = tools.find((x) => x.name === name);
  if (!t) throw new Error(`tool ${name} not found`);
  return t;
}

function parse(result: { content: { text: string }[] }) {
  return JSON.parse(result.content[0].text);
}

describe('tool registry', () => {
  it('registers exactly the 10 expected tools', () => {
    expect(TOOL_NAMES).toEqual([
      'send_notification',
      'send_document_review_request',
      'send_approval_request',
      'send_status_update',
      'send_error_notification',
      'get_approval_status',
      'get_pending_human_response',
      'request_human_clarification',
      'get_clarification_response',
      'get_workflow_state',
    ]);
  });

  it('every tool has a description and a non-empty input schema', () => {
    for (const t of tools) {
      expect(t.description.length).toBeGreaterThan(0);
      expect(Object.keys(t.inputSchema).length).toBeGreaterThan(0);
      expect(typeof t.handler).toBe('function');
    }
  });
});

describe('send_notification', () => {
  it('POSTs to /notifications with the payload', async () => {
    const { client, post } = fakeClient({ messageId: 'M-1', status: 'Queued' });
    const res = await tool('send_notification').handler(
      { projectId: 'p1', notificationType: 'qaReport', payload: { title: 'x' } },
      client,
    );
    expect(post).toHaveBeenCalledWith('/api/v1/teams/notifications', {
      projectId: 'p1',
      notificationType: 'qaReport',
      payload: { title: 'x' },
    });
    expect(parse(res)).toEqual({ messageId: 'M-1', status: 'Queued' });
    expect(res.isError).toBeUndefined();
  });

  it('includes channelId only when provided', async () => {
    const { client, post } = fakeClient();
    await tool('send_notification').handler(
      { projectId: 'p1', notificationType: 'qaReport', payload: {}, channelId: 'C-9' },
      client,
    );
    expect(post).toHaveBeenCalledWith('/api/v1/teams/notifications', {
      projectId: 'p1',
      notificationType: 'qaReport',
      payload: {},
      channelId: 'C-9',
    });
  });
});

describe('send_document_review_request / send_approval_request', () => {
  const input = {
    projectId: 'p1',
    documentId: 'd1',
    version: 'v1.0',
    contentHash: 'h1',
    skill: 'hld',
    stage: 'HLD',
    assignee: 'alice',
    status: 'Pending Review',
    documentUrl: 'http://doc',
    approvalRequestId: 'ar1',
  };

  it('both POST to /review-requests with the same shape', async () => {
    for (const name of ['send_document_review_request', 'send_approval_request']) {
      const { client, post } = fakeClient({ messageId: 'M-2', status: 'Queued' });
      await tool(name).handler(input, client);
      expect(post).toHaveBeenCalledWith('/api/v1/teams/review-requests', input);
    }
  });
});

describe('send_status_update', () => {
  it('POSTs a generalNotification card', async () => {
    const { client, post } = fakeClient();
    await tool('send_status_update').handler(
      { projectId: 'p1', title: 'Build', status: 'green', detail: 'all good' },
      client,
    );
    expect(post).toHaveBeenCalledWith('/api/v1/teams/notifications', {
      projectId: 'p1',
      notificationType: 'generalNotification',
      payload: { title: 'Build', status: 'green', text: 'all good' },
    });
  });

  it('omits text when no detail', async () => {
    const { client, post } = fakeClient();
    await tool('send_status_update').handler(
      { projectId: 'p1', title: 'Build', status: 'green' },
      client,
    );
    expect(post).toHaveBeenCalledWith('/api/v1/teams/notifications', {
      projectId: 'p1',
      notificationType: 'generalNotification',
      payload: { title: 'Build', status: 'green' },
    });
  });
});

describe('send_error_notification', () => {
  it('POSTs an errorNotification card with optional context/correlationId', async () => {
    const { client, post } = fakeClient();
    await tool('send_error_notification').handler(
      {
        projectId: 'p1',
        title: 'Boom',
        message: 'it broke',
        context: 'delivery',
        correlationId: 'c-1',
      },
      client,
    );
    expect(post).toHaveBeenCalledWith('/api/v1/teams/notifications', {
      projectId: 'p1',
      notificationType: 'errorNotification',
      payload: {
        title: 'Boom',
        message: 'it broke',
        context: 'delivery',
        correlationId: 'c-1',
      },
    });
  });
});

describe('get_approval_status', () => {
  it('GETs /approvals/:key and returns the view', async () => {
    const view = {
      requestKey: 'AR-001',
      status: 'Approved',
      decidedBy: 'u1',
      decidedAt: null,
      comment: null,
    };
    const { client, get } = fakeClient(view);
    const res = await tool('get_approval_status').handler(
      { approvalRequestKey: 'AR-001' },
      client,
    );
    expect(get).toHaveBeenCalledWith('/api/v1/teams/approvals/AR-001');
    expect(parse(res)).toEqual(view);
  });

  it('url-encodes the key', async () => {
    const { client, get } = fakeClient({});
    await tool('get_approval_status').handler(
      { approvalRequestKey: 'AR 1/2' },
      client,
    );
    expect(get).toHaveBeenCalledWith('/api/v1/teams/approvals/AR%201%2F2');
  });
});

describe('get_pending_human_response', () => {
  it('GETs /pending without a filter', async () => {
    const { client, get } = fakeClient([]);
    await tool('get_pending_human_response').handler({}, client);
    expect(get).toHaveBeenCalledWith('/api/v1/teams/pending');
  });

  it('GETs /pending with projectId filter', async () => {
    const { client, get } = fakeClient([]);
    await tool('get_pending_human_response').handler({ projectId: 'p1' }, client);
    expect(get).toHaveBeenCalledWith('/api/v1/teams/pending?projectId=p1');
  });
});

describe('request_human_clarification', () => {
  it('POSTs a clarification card', async () => {
    const { client, post } = fakeClient();
    await tool('request_human_clarification').handler(
      {
        projectId: 'p1',
        title: 'Need input',
        documentTitle: 'HLD',
        question: 'Which region?',
        askedBy: 'bot',
        documentUrl: 'http://doc',
      },
      client,
    );
    expect(post).toHaveBeenCalledWith('/api/v1/teams/notifications', {
      projectId: 'p1',
      notificationType: 'clarification',
      payload: {
        title: 'Need input',
        documentTitle: 'HLD',
        question: 'Which region?',
        askedBy: 'bot',
        documentUrl: 'http://doc',
      },
    });
  });
});

describe('get_clarification_response', () => {
  it('reports open=true when status is Clarification Required', async () => {
    const { client, get } = fakeClient({
      requestKey: 'AR-5',
      status: 'Clarification Required',
      comment: 'what region?',
    });
    const res = await tool('get_clarification_response').handler(
      { approvalRequestKey: 'AR-5' },
      client,
    );
    expect(get).toHaveBeenCalledWith('/api/v1/teams/approvals/AR-5');
    expect(parse(res)).toEqual({
      requestKey: 'AR-5',
      status: 'Clarification Required',
      comment: 'what region?',
      open: true,
    });
  });

  it('reports open=false once answered', async () => {
    const { client } = fakeClient({
      requestKey: 'AR-5',
      status: 'Approved',
      comment: null,
    });
    const res = await tool('get_clarification_response').handler(
      { approvalRequestKey: 'AR-5' },
      client,
    );
    expect(parse(res).open).toBe(false);
  });
});

describe('get_workflow_state', () => {
  it('GETs /workflow/:projectId and returns the checkpoint', async () => {
    const state = {
      id: 'ws-1',
      projectId: 'p-1',
      currentStage: 'BRD',
      stageStatus: 'Approved',
      approvalRequestId: 'ar-1',
    };
    const { client, get } = fakeClient(state);
    const res = await tool('get_workflow_state').handler(
      { projectId: 'p-1' },
      client,
    );
    expect(get).toHaveBeenCalledWith('/api/v1/teams/workflow/p-1');
    expect(parse(res)).toEqual(state);
    expect(res.isError).toBeUndefined();
  });

  it('url-encodes the project id and rejects missing input', async () => {
    const { client, get } = fakeClient({});
    await tool('get_workflow_state').handler({ projectId: 'p 1/2' }, client);
    expect(get).toHaveBeenCalledWith('/api/v1/teams/workflow/p%201%2F2');

    const res = await tool('get_workflow_state').handler({}, client);
    expect(res.isError).toBe(true);
    expect(res.content[0].text).toContain('Invalid input');
  });
});

describe('error paths', () => {
  it('returns isError on invalid input (missing required field)', async () => {
    const { client, post } = fakeClient();
    const res = await tool('send_notification').handler({ projectId: 'p1' }, client);
    expect(res.isError).toBe(true);
    expect(res.content[0].text).toContain('Invalid input');
    expect(post).not.toHaveBeenCalled();
  });

  it('returns isError with a safe message when the backend throws', async () => {
    const { client } = fakeClient();
    vi.spyOn(client, 'get').mockRejectedValue(
      new (await import('../src/client.js')).BackendError(
        'Backend GET /api/v1/teams/approvals/AR-1 returned 404: not found',
        404,
      ),
    );
    const res = await tool('get_approval_status').handler(
      { approvalRequestKey: 'AR-1' },
      client,
    );
    expect(res.isError).toBe(true);
    expect(res.content[0].text).toContain('404');
    expect(res.content[0].text).not.toContain('service-token');
  });
});
