import { WebhookTeamsGateway } from './webhook-teams.gateway';

/**
 * Pure unit test — global fetch is mocked, nothing leaves the process.
 * Covers the Workflows payload shape, 2xx success, non-2xx throwing (so the
 * delivery queue retries) and that the secret URL never leaks into errors.
 */
describe('WebhookTeamsGateway', () => {
  const SECRET_URL = 'https://prod.westus.logic.azure.com/workflows/abc/run';
  const card = { type: 'AdaptiveCard', version: '1.5', body: [] };
  let fetchMock: jest.Mock;
  let gateway: WebhookTeamsGateway;

  beforeEach(() => {
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    gateway = new WebhookTeamsGateway(SECRET_URL);
  });

  it('POSTs the card in the Workflows message/attachments shape', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 202 });

    await gateway.sendMessage({ channelId: 'C-1' }, card);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(SECRET_URL);
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe(
      'application/json',
    );
    expect(JSON.parse(init.body as string)).toEqual({
      type: 'message',
      attachments: [
        {
          contentType: 'application/vnd.microsoft.card.adaptive',
          contentUrl: null,
          content: card,
        },
      ],
    });
  });

  it('returns a synthesized webhook-<uuid> message id on 2xx (202)', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 202 });

    const result = await gateway.sendMessage({ channelId: 'C-1' }, card);

    expect(result.teamsMessageId).toMatch(/^webhook-[0-9a-f-]{36}$/);
    expect(result.conversationId).toBeUndefined();
  });

  it('throws on non-2xx so the delivery queue retries', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 429 });

    await expect(gateway.sendMessage({ channelId: 'C-1' }, card)).rejects.toThrow(
      'status 429',
    );
  });

  it('never includes the webhook URL in the thrown error message', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 });

    const err: unknown = await gateway
      .sendMessage({ channelId: 'C-1' }, card)
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).not.toContain(SECRET_URL);
    expect((err as Error).message).not.toContain('logic.azure.com');
  });

  it('updateMessage is a resolving no-op (webhooks cannot edit posts)', async () => {
    await expect(
      gateway.updateMessage({ teamsMessageId: 'webhook-x' }, card),
    ).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
