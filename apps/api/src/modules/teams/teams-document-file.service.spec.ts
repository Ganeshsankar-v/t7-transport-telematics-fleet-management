import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createReadStream, existsSync } from 'fs';
import { TeamsApprovalReadService } from './teams-approval-read.service';
import { TeamsDocumentFileService } from './teams-document-file.service';

// Partial mock: typeorm's transitive deps (glob/path-scurry) need the real fs
// surface at import time, so only the two functions the service uses are faked.
jest.mock('fs', () => ({
  ...jest.requireActual<typeof import('fs')>('fs'),
  createReadStream: jest.fn(),
  existsSync: jest.fn(),
}));

const mockExists = existsSync as jest.Mock;
const mockStream = createReadStream as jest.Mock;

/**
 * Pure unit test — the read service and fs are mocked, no disk and no DB.
 * REPO_ROOT is pinned via the (mocked) ConfigService so paths are stable.
 */
describe('TeamsDocumentFileService', () => {
  const ROOT = '/repo';
  let approvalReads: { findDocumentFileByKey: jest.Mock };
  let service: TeamsDocumentFileService;

  beforeEach(() => {
    mockExists.mockReset();
    mockStream.mockReset().mockReturnValue('stream-handle');
    approvalReads = {
      findDocumentFileByKey: jest.fn().mockResolvedValue({
        storagePath: 'docs/requirements',
        filename: 'BRD_v1.0.md',
      }),
    };
    const config = {
      get: jest.fn((key: string) => (key === 'REPO_ROOT' ? ROOT : undefined)),
    } as unknown as ConfigService;
    service = new TeamsDocumentFileService(
      approvalReads as unknown as TeamsApprovalReadService,
      config,
    );
  });

  it('prefers the sibling .docx when it exists on disk', async () => {
    mockExists.mockImplementation(
      (p: string) => p === `${ROOT}/docs/requirements/BRD_v1.0.docx`,
    );

    const file = await service.getFile('AR-001');

    expect(approvalReads.findDocumentFileByKey).toHaveBeenCalledWith('AR-001');
    expect(mockStream).toHaveBeenCalledWith(
      `${ROOT}/docs/requirements/BRD_v1.0.docx`,
    );
    expect(file).toEqual({
      stream: 'stream-handle',
      filename: 'BRD_v1.0.docx',
      contentType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
  });

  it('serves the stored file when no .docx sibling exists', async () => {
    mockExists.mockImplementation(
      (p: string) => p === `${ROOT}/docs/requirements/BRD_v1.0.md`,
    );

    const file = await service.getFile('AR-001');

    expect(mockStream).toHaveBeenCalledWith(
      `${ROOT}/docs/requirements/BRD_v1.0.md`,
    );
    expect(file.filename).toBe('BRD_v1.0.md');
    expect(file.contentType).toBe('text/markdown');
  });

  it('serves a stored .docx directly (no sibling lookup)', async () => {
    approvalReads.findDocumentFileByKey.mockResolvedValue({
      storagePath: 'docs/scope',
      filename: 'Scope.docx',
    });
    mockExists.mockImplementation(
      (p: string) => p === `${ROOT}/docs/scope/Scope.docx`,
    );

    const file = await service.getFile('AR-002');

    expect(file.filename).toBe('Scope.docx');
    expect(mockExists).not.toHaveBeenCalledWith(
      `${ROOT}/docs/scope/Scope.docx.docx`,
    );
  });

  it('falls back to octet-stream for unknown extensions', async () => {
    approvalReads.findDocumentFileByKey.mockResolvedValue({
      storagePath: 'docs',
      filename: 'diagram.bin',
    });
    mockExists.mockImplementation((p: string) => p === `${ROOT}/docs/diagram.bin`);

    const file = await service.getFile('AR-003');
    expect(file.contentType).toBe('application/octet-stream');
  });

  it('404s when neither the stored file nor a .docx sibling exists', async () => {
    mockExists.mockReturnValue(false);
    await expect(service.getFile('AR-001')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(mockStream).not.toHaveBeenCalled();
  });

  it('404s on a path-traversal storage path (never reads outside the root)', async () => {
    approvalReads.findDocumentFileByKey.mockResolvedValue({
      storagePath: '../../etc',
      filename: 'passwd',
    });
    mockExists.mockReturnValue(true);

    await expect(service.getFile('AR-666')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(mockStream).not.toHaveBeenCalled();
  });

  it('propagates the 404 from the read service (unknown approval)', async () => {
    approvalReads.findDocumentFileByKey.mockRejectedValue(
      new NotFoundException('Approval request AR-404 not found'),
    );
    await expect(service.getFile('AR-404')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
