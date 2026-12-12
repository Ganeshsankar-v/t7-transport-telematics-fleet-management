import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';

function ctx(headers: Record<string, unknown>) {
  const req = { headers };
  return {
    req,
    exec: {
      switchToHttp: () => ({ getRequest: () => req }),
    } as unknown as ExecutionContext,
  };
}

describe('JwtAuthGuard', () => {
  const config = { get: () => 'jwt-secret' } as unknown as ConfigService;

  it('accepts a valid bearer token and attaches the payload', () => {
    const payload = { sub: 'u1', roles: ['DEV'] };
    const jwt = { verify: jest.fn().mockReturnValue(payload) } as unknown as JwtService;
    const guard = new JwtAuthGuard(jwt, config);
    const { req, exec } = ctx({ authorization: 'Bearer good.token' });

    expect(guard.canActivate(exec)).toBe(true);
    expect((req as { user?: unknown }).user).toEqual(payload);
  });

  it('rejects when the header is missing', () => {
    const jwt = { verify: jest.fn() } as unknown as JwtService;
    const guard = new JwtAuthGuard(jwt, config);
    expect(() => guard.canActivate(ctx({}).exec)).toThrow(UnauthorizedException);
  });

  it('rejects a non-bearer scheme', () => {
    const jwt = { verify: jest.fn() } as unknown as JwtService;
    const guard = new JwtAuthGuard(jwt, config);
    expect(() =>
      guard.canActivate(ctx({ authorization: 'Basic abc' }).exec),
    ).toThrow(UnauthorizedException);
  });

  it('rejects when verification throws', () => {
    const jwt = {
      verify: jest.fn(() => {
        throw new Error('bad');
      }),
    } as unknown as JwtService;
    const guard = new JwtAuthGuard(jwt, config);
    expect(() =>
      guard.canActivate(ctx({ authorization: 'Bearer bad.token' }).exec),
    ).toThrow(UnauthorizedException);
  });
});
