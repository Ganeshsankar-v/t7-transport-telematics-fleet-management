import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

export interface AuthenticatedUser {
  sub: string;
  roles?: string[];
  [key: string]: unknown;
}

/**
 * Verifies a Bearer JWT with @nestjs/jwt and attaches the payload to
 * request.user. Throws 401 when the header is missing or the token is invalid.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const token = this.extractBearer(req);
    if (!token) {
      throw new UnauthorizedException('Missing bearer token');
    }
    try {
      const payload = this.jwt.verify<AuthenticatedUser>(token, {
        secret: this.config.get<string>('JWT_SECRET'),
      });
      (req as Request & { user: AuthenticatedUser }).user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  private extractBearer(req: Request): string | undefined {
    const auth = req.headers.authorization;
    if (!auth) return undefined;
    const [scheme, value] = auth.split(' ');
    return scheme?.toLowerCase() === 'bearer' ? value : undefined;
  }
}
