import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

export const SERVICE_TOKEN_HEADER = 'x-service-token';

/**
 * Guards trusted service-to-service calls: the caller must send the shared
 * SERVICE_TOKEN in the x-service-token header.
 */
@Injectable()
export class ServiceTokenGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const header = req.headers[SERVICE_TOKEN_HEADER];
    const provided = Array.isArray(header) ? header[0] : header;
    const expected = this.config.get<string>('SERVICE_TOKEN');

    if (!provided || !expected || provided !== expected) {
      throw new UnauthorizedException('Invalid service token');
    }
    return true;
  }
}
