import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ServiceTokenGuard, SERVICE_TOKEN_HEADER } from './service-token.guard';

function ctx(headers: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ headers }) }),
  } as unknown as ExecutionContext;
}

describe('ServiceTokenGuard', () => {
  const config = { get: () => 'secret-token' } as unknown as ConfigService;
  const guard = new ServiceTokenGuard(config);

  it('allows a matching token', () => {
    expect(guard.canActivate(ctx({ [SERVICE_TOKEN_HEADER]: 'secret-token' }))).toBe(
      true,
    );
  });

  it('rejects a wrong token', () => {
    expect(() =>
      guard.canActivate(ctx({ [SERVICE_TOKEN_HEADER]: 'nope' })),
    ).toThrow(UnauthorizedException);
  });

  it('rejects a missing token', () => {
    expect(() => guard.canActivate(ctx({}))).toThrow(UnauthorizedException);
  });
});
