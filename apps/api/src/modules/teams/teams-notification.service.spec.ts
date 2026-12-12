import {
  TEAMS_DELIVERY_QUEUE,
  TEAMS_DELIVERY_RETRY,
} from './delivery/teams-delivery.types';
import { SendDocumentReviewDto } from './dto/send-document-review.dto';
import { SendNotificationDto } from './dto/send-notification.dto';
import { TeamsNotificationService } from './teams-notification.service';

/**
 * Pure unit test — every dependency is mocked, so no DB and no pg-boss.
 * Verifies routing resolution, message persistence as Queued, and that a
 * delivery job is enqueued with the retry policy and a correlationId.
 */
describe('TeamsNotificationService', () => {
  let channels: { resolveChannel: jest.Mock };
  let messages: { create: jest.Mock; requeue: jest.Mock };
  let logs: { record: jest.Mock };
  let queue: { enqueue: jest.Mock };
  let config: { get: jest.Mock };
  let approvalReads: {
    findRequestKeyById: jest.Mock;
    countsForProject: jest.Mock;
    findDocKeyById: jest.Mock;
  };
  let service: TeamsNotificationService;

  function buildService(cardMode: 'interactive' | 'link') {
    approvalReads = {
      findRequestKeyById: jest.fn().mockResolvedValue('AR-001'),
      countsForProject: jest
        .fn()
        .mockResolvedValue({ pending: 1, approved: 0, rejected: 0 }),
      findDocKeyById: jest.fn().mockResolvedValue('BRD-001'),
    };
    return new TeamsNotificationService(
      channels as never,
      messages as never,
      logs as never,
      queue as never,
      cardMode,
      config as never,
      approvalReads as never,
    );
  }

  beforeEach(() => {
    channels = {
      resolveChannel: jest
        .fn()
        .mockResolvedValue({ channelId: 'C-1', teamId: 'T-1' }),
    };
    messages = {
      create: jest.fn().mockResolvedValue({ id: 'M-1' }),
      requeue: jest.fn(),
    };
    logs = { record: jest.fn().mockResolvedValue({}) };
    queue = { enqueue: jest.fn().mockResolvedValue('job-1') };
    config = {
      get: jest.fn((key: string) =>
        key === 'DASHBOARD_URL' ? 'http://localhost:5173' : undefined,
      ),
    };
    service = buildService('interactive');
  });

  it('sendNotification resolves routing, persists Queued, and enqueues delivery', async () => {
    const dto = {
      projectId: 'P-1',
      notificationType: 'generalNotification',
      payload: { title: 'Scope analysed', text: 'done' },
    } as unknown as SendNotificationDto;

    const result = await service.sendNotification(dto);

    expect(channels.resolveChannel).toHaveBeenCalledWith(
      'P-1',
      'generalNotification',
    );
    expect(messages.create).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: 'P-1', channelId: 'C-1' }),
    );
    expect(queue.enqueue).toHaveBeenCalledWith(
      TEAMS_DELIVERY_QUEUE,
      expect.objectContaining({
        messageId: 'M-1',
        notificationType: 'generalNotification',
        correlationId: expect.any(String),
      }),
      TEAMS_DELIVERY_RETRY,
    );
    expect(logs.record).toHaveBeenCalledWith(
      expect.objectContaining({ deliveryStatus: 'Queued' }),
    );
    expect(result).toEqual({ messageId: 'M-1', status: 'Queued' });
  });

  it('sendDocumentReviewRequest links the document/approval and enqueues', async () => {
    const dto = {
      projectId: 'P-1',
      documentId: 'BRD-001',
      documentTitle: 'BRD',
      version: '1.0',
      contentHash: 'sha256:abc',
      skill: 'business-analysis',
      stage: 'BRD Approval',
      assignee: 'ganesan.rt',
      status: 'Pending Review',
      documentUrl: 'https://example.test/brd',
      approvalRequestId: 'AR-001',
    } as unknown as SendDocumentReviewDto;

    await service.sendDocumentReviewRequest(dto);

    expect(channels.resolveChannel).toHaveBeenCalledWith('P-1', 'documentReview');
    expect(messages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        messageType: 'documentReview',
        relatedDocumentId: 'BRD-001',
        relatedApprovalId: 'AR-001',
      }),
    );
    expect(queue.enqueue).toHaveBeenCalledTimes(1);
    // Interactive mode: the queued card carries Action.Execute buttons.
    const job = queue.enqueue.mock.calls[0][1] as {
      card: { actions: Array<Record<string, unknown>> };
    };
    expect(job.card.actions.some((a) => a.type === 'Action.Execute')).toBe(
      true,
    );
  });

  it("link mode queues the notify-only card with a dashboard deep link and no Action.Execute", async () => {
    service = buildService('link');
    const dto = {
      projectId: 'P-1',
      documentId: 'BRD-001',
      version: '1.0',
      contentHash: 'sha256:abc',
      skill: 'business-analysis',
      stage: 'BRD Approval',
      assignee: 'ganesan.rt',
      status: 'Pending Review',
      documentUrl: 'https://example.test/brd',
      approvalRequestId: 'AR-001',
    } as unknown as SendDocumentReviewDto;

    await service.sendDocumentReviewRequest(dto);

    const job = queue.enqueue.mock.calls[0][1] as {
      card: { actions: Array<Record<string, unknown>> };
    };
    expect(job.card.actions.some((a) => a.type === 'Action.Execute')).toBe(
      false,
    );
    expect(
      job.card.actions.some(
        (a) => a.url === 'http://localhost:5173/teams/approvals?key=AR-001',
      ),
    ).toBe(true);
  });
});
