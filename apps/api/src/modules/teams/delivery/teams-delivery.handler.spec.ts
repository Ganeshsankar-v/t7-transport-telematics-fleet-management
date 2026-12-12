import { TeamsDeliveryHandler } from './teams-delivery.handler';
import { TEAMS_DELIVERY_RETRY, TeamsDeliveryJob } from './teams-delivery.types';

/**
 * Pure unit test of the delivery handler's logic (no pg-boss, no DB).
 * Success -> message Sent + Delivered log; failure -> Failed log + rethrow;
 * exhausted retries -> DeadLettered log + markFailed.
 */
describe('TeamsDeliveryHandler', () => {
  const job: TeamsDeliveryJob = {
    messageId: 'M-1',
    notificationType: 'documentReview',
    target: { channelId: 'C-1' },
    card: { type: 'AdaptiveCard' },
    correlationId: 'corr-1',
    projectId: 'P-1',
  };

  let gateway: { sendMessage: jest.Mock; updateMessage: jest.Mock };
  let messages: { markSent: jest.Mock; markFailed: jest.Mock };
  let logs: { record: jest.Mock };
  let handler: TeamsDeliveryHandler;

  beforeEach(() => {
    gateway = { sendMessage: jest.fn(), updateMessage: jest.fn() };
    messages = {
      markSent: jest.fn().mockResolvedValue(undefined),
      markFailed: jest.fn().mockResolvedValue(undefined),
    };
    logs = { record: jest.fn().mockResolvedValue({}) };
    handler = new TeamsDeliveryHandler(
      gateway as never,
      messages as never,
      logs as never,
    );
  });

  it('on success marks the message Sent and logs Delivered', async () => {
    gateway.sendMessage.mockResolvedValue({
      teamsMessageId: 'tm-1',
      conversationId: 'conv-1',
    });

    await handler.handle(job, 0);

    expect(gateway.sendMessage).toHaveBeenCalledWith(job.target, job.card);
    expect(messages.markSent).toHaveBeenCalledWith('M-1', 'tm-1', 'conv-1');
    expect(logs.record).toHaveBeenCalledWith(
      expect.objectContaining({
        deliveryStatus: 'Delivered',
        correlationId: 'corr-1',
        retryCount: 0,
      }),
    );
    expect(messages.markFailed).not.toHaveBeenCalled();
  });

  it('on a non-terminal failure logs Failed and rethrows (so pg-boss retries)', async () => {
    gateway.sendMessage.mockRejectedValue(new Error('boom'));

    await expect(handler.handle(job, 0)).rejects.toThrow('boom');

    expect(messages.markFailed).not.toHaveBeenCalled();
    expect(logs.record).toHaveBeenCalledWith(
      expect.objectContaining({
        deliveryStatus: 'Failed',
        retryCount: 1,
        errorMessage: 'boom',
      }),
    );
  });

  it('once retries are exhausted logs DeadLettered and marks the message Failed', async () => {
    gateway.sendMessage.mockRejectedValue(new Error('still down'));

    await expect(
      handler.handle(job, TEAMS_DELIVERY_RETRY.retryLimit),
    ).rejects.toThrow('still down');

    expect(messages.markFailed).toHaveBeenCalledWith('M-1');
    expect(logs.record).toHaveBeenCalledWith(
      expect.objectContaining({ deliveryStatus: 'DeadLettered' }),
    );
  });
});
