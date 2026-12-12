import { StreamableFile } from '@nestjs/common';
import { Readable } from 'stream';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ServiceTokenGuard } from '../auth/service-token.guard';
import { SendNotificationDto } from './dto/send-notification.dto';
import { TeamsController } from './teams.controller';

/** Guards are attached via @UseGuards; Nest stores them under '__guards__'. */
function guardsOf(method: (...args: never[]) => unknown): unknown[] {
  return (Reflect.getMetadata('__guards__', method) as unknown[]) ?? [];
}

describe('TeamsController', () => {
  let notifications: {
    sendNotification: jest.Mock;
    sendDocumentReviewRequest: jest.Mock;
    requeue: jest.Mock;
  };
  let messages: { list: jest.Mock };
  let channels: { listChannels: jest.Mock };
  let approvalReads: {
    findByKey: jest.Mock;
    listPending: jest.Mock;
    listApprovals: jest.Mock;
  };
  let interactionReads: { list: jest.Mock };
  let dashboardDecisions: { decide: jest.Mock };
  let documentFiles: { getFile: jest.Mock };
  let workflow: { getState: jest.Mock };
  let controller: TeamsController;

  beforeEach(() => {
    notifications = {
      sendNotification: jest
        .fn()
        .mockResolvedValue({ messageId: 'M-1', status: 'Queued' }),
      sendDocumentReviewRequest: jest.fn(),
      requeue: jest.fn(),
    };
    messages = { list: jest.fn().mockResolvedValue({ rows: [], total: 0 }) };
    channels = { listChannels: jest.fn().mockResolvedValue([]) };
    approvalReads = {
      findByKey: jest.fn().mockResolvedValue({
        requestKey: 'AR-001',
        status: 'Approved',
        decidedBy: 'u-1',
        decidedAt: null,
        comment: null,
      }),
      listPending: jest.fn().mockResolvedValue([]),
      listApprovals: jest
        .fn()
        .mockResolvedValue({ rows: [], total: 0 }),
    };
    interactionReads = {
      list: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
    };
    dashboardDecisions = {
      decide: jest
        .fn()
        .mockResolvedValue({ approvalRequestId: 'ar-1', status: 'Approved' }),
    };
    documentFiles = {
      getFile: jest.fn().mockResolvedValue({
        stream: Readable.from(['doc']),
        filename: 'BRD_v1.0.docx',
        contentType:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      }),
    };
    workflow = {
      getState: jest.fn().mockResolvedValue({
        id: 'ws-1',
        projectId: 'p-1',
        currentStage: 'BRD',
        stageStatus: 'Approved',
        approvalRequestId: 'ar-1',
      }),
    };
    controller = new TeamsController(
      notifications as never,
      messages as never,
      channels as never,
      approvalReads as never,
      interactionReads as never,
      dashboardDecisions as never,
      documentFiles as never,
      workflow as never,
      {} as never, // workspaceDecisions — covered in teams-workspace-decision.service.spec.ts
    );
  });

  it('sendNotification delegates to the service and wraps the result', async () => {
    const dto = { projectId: 'P-1' } as unknown as SendNotificationDto;
    const res = await controller.sendNotification(dto);
    expect(notifications.sendNotification).toHaveBeenCalledWith(dto);
    expect(res).toEqual({ success: true, data: { messageId: 'M-1', status: 'Queued' } });
  });

  it('listMessages returns rows with pagination meta', async () => {
    const res = await controller.listMessages({ page: 1, pageSize: 20 } as never);
    expect(messages.list).toHaveBeenCalledWith(1, 20);
    expect(res).toEqual({
      success: true,
      data: [],
      meta: { page: 1, pageSize: 20, total: 0 },
    });
  });

  it('getApproval delegates to the read service and wraps the result', async () => {
    const res = await controller.getApproval('AR-001');
    expect(approvalReads.findByKey).toHaveBeenCalledWith('AR-001');
    expect(res).toEqual({
      success: true,
      data: {
        requestKey: 'AR-001',
        status: 'Approved',
        decidedBy: 'u-1',
        decidedAt: null,
        comment: null,
      },
    });
  });

  it('getPending passes the optional projectId filter through', async () => {
    const res = await controller.getPending({ projectId: 'P-9' });
    expect(approvalReads.listPending).toHaveBeenCalledWith('P-9');
    expect(res).toEqual({ success: true, data: [] });
  });

  it('listApprovals passes status + pagination and wraps with meta', async () => {
    const res = await controller.listApprovals({
      page: 1,
      pageSize: 20,
      status: 'Approved',
    } as never);
    expect(approvalReads.listApprovals).toHaveBeenCalledWith(
      1,
      20,
      'Approved',
    );
    expect(res).toEqual({
      success: true,
      data: [],
      meta: { page: 1, pageSize: 20, total: 0 },
    });
  });

  it('listInteractions returns rows with pagination meta', async () => {
    const res = await controller.listInteractions({
      page: 2,
      pageSize: 10,
    } as never);
    expect(interactionReads.list).toHaveBeenCalledWith(2, 10);
    expect(res).toEqual({
      success: true,
      data: [],
      meta: { page: 2, pageSize: 10, total: 0 },
    });
  });

  it('decideApproval passes the key, JWT user and dto to the decision service', async () => {
    const dto = { verb: 'approve' } as never;
    const req = { user: { sub: 'u-1' } } as never;

    const res = await controller.decideApproval('AR-001', dto, req);

    expect(dashboardDecisions.decide).toHaveBeenCalledWith(
      'AR-001',
      { sub: 'u-1' },
      dto,
    );
    expect(res).toEqual({
      success: true,
      data: { approvalRequestId: 'ar-1', status: 'Approved' },
    });
  });

  it('downloadApprovalDocument streams the file with type + attachment headers', async () => {
    const res = await controller.downloadApprovalDocument('AR-001');

    expect(documentFiles.getFile).toHaveBeenCalledWith('AR-001');
    expect(res).toBeInstanceOf(StreamableFile);
    expect(res.options).toEqual({
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      disposition: 'attachment; filename="BRD_v1.0.docx"',
    });
  });

  it('getWorkflowState wraps the checkpoint row in the envelope', async () => {
    const res = await controller.getWorkflowState('p-1');

    expect(workflow.getState).toHaveBeenCalledWith('p-1');
    expect(res).toEqual({
      success: true,
      data: {
        id: 'ws-1',
        projectId: 'p-1',
        currentStage: 'BRD',
        stageStatus: 'Approved',
        approvalRequestId: 'ar-1',
      },
    });
  });

  it('guards skill routes with ServiceTokenGuard and config routes with JwtAuthGuard', () => {
    expect(guardsOf(TeamsController.prototype.sendNotification)).toContain(
      ServiceTokenGuard,
    );
    expect(guardsOf(TeamsController.prototype.sendReviewRequest)).toContain(
      ServiceTokenGuard,
    );
    expect(guardsOf(TeamsController.prototype.getApproval)).toContain(
      ServiceTokenGuard,
    );
    expect(guardsOf(TeamsController.prototype.getPending)).toContain(
      ServiceTokenGuard,
    );
    expect(guardsOf(TeamsController.prototype.listMessages)).toContain(
      JwtAuthGuard,
    );
    expect(guardsOf(TeamsController.prototype.getIntegration)).toContain(
      JwtAuthGuard,
    );
    expect(guardsOf(TeamsController.prototype.listApprovals)).toContain(
      JwtAuthGuard,
    );
    expect(guardsOf(TeamsController.prototype.listInteractions)).toContain(
      JwtAuthGuard,
    );
    expect(guardsOf(TeamsController.prototype.decideApproval)).toContain(
      JwtAuthGuard,
    );
    expect(
      guardsOf(TeamsController.prototype.downloadApprovalDocument),
    ).toContain(JwtAuthGuard);
    expect(guardsOf(TeamsController.prototype.getWorkflowState)).toContain(
      ServiceTokenGuard,
    );
  });
});
