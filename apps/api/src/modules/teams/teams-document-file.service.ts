import { createReadStream, existsSync } from 'fs';
import { basename, dirname, extname, join, resolve, sep } from 'path';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Readable } from 'stream';
import { TeamsApprovalReadService } from './teams-approval-read.service';

/** A resolved, readable document file ready to stream to the reviewer. */
export interface ApprovalDocumentFile {
  stream: Readable;
  filename: string;
  contentType: string;
}

/** Content types by extension; anything unknown streams as octet-stream. */
const CONTENT_TYPES: Record<string, string> = {
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.pdf': 'application/pdf',
  '.md': 'text/markdown',
  '.txt': 'text/plain',
  '.html': 'text/html',
  '.json': 'application/json',
};

/**
 * Serves the ACTUAL document behind an approval request so reviewers never
 * need GitHub or raw markdown. Resolution: approval request (by key) →
 * document_versions.storage_path/filename → absolute path under the repo
 * root. When a sibling `.docx` (same basename) exists on disk it is preferred
 * over the stored file. Path-traversal safe: the resolved path must stay
 * inside the repo root or the file is treated as missing.
 */
@Injectable()
export class TeamsDocumentFileService {
  private readonly logger = new Logger(TeamsDocumentFileService.name);

  constructor(
    private readonly approvalReads: TeamsApprovalReadService,
    private readonly config: ConfigService,
  ) {}

  async getFile(requestKey: string): Promise<ApprovalDocumentFile> {
    // 404 (from the read service) if the approval or its version is missing.
    const ref = await this.approvalReads.findDocumentFileByKey(requestKey);

    const root = this.repoRoot();
    const stored = resolve(root, ref.storagePath, ref.filename);
    if (!stored.startsWith(root + sep)) {
      // A storage_path/filename escaping the repo root is never served.
      this.logger.warn(
        `Refused document path outside repo root for ${requestKey}`,
      );
      throw new NotFoundException(`Document file for ${requestKey} not found`);
    }

    const path = this.preferDocxSibling(stored);
    if (!existsSync(path)) {
      throw new NotFoundException(`Document file for ${requestKey} not found`);
    }

    const ext = extname(path).toLowerCase();
    return {
      stream: createReadStream(path),
      filename: basename(path),
      contentType: CONTENT_TYPES[ext] ?? 'application/octet-stream',
    };
  }

  /** Same basename with .docx wins when it exists next to the stored file. */
  private preferDocxSibling(stored: string): string {
    if (extname(stored).toLowerCase() === '.docx') {
      return stored;
    }
    const sibling = join(
      dirname(stored),
      `${basename(stored, extname(stored))}.docx`,
    );
    return existsSync(sibling) ? sibling : stored;
  }

  /**
   * The repo root that storage_path is relative to: REPO_ROOT env when set,
   * else the nearest ancestor of the working directory containing `.git`
   * (the API runs from apps/api in this monorepo).
   */
  private repoRoot(): string {
    const configured = this.config.get<string>('REPO_ROOT');
    if (configured) {
      return resolve(configured);
    }
    let dir = process.cwd();
    for (;;) {
      if (existsSync(join(dir, '.git'))) {
        return dir;
      }
      const parent = dirname(dir);
      if (parent === dir) {
        return process.cwd();
      }
      dir = parent;
    }
  }
}
