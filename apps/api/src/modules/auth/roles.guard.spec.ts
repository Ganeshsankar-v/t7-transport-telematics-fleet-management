import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

function ctx(user: unknown): ExecutionContext {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('allows when no roles are required', () => {
    const reflector = { getAllAndOverride: () => undefined } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(ctx({ roles: [] }))).toBe(true);
  });

  it('allows when the user has a required role', () => {
    const reflector = {
      getAllAndOverride: () => ['PM', 'BA'],
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(ctx({ roles: ['DEV', 'BA'] }))).toBe(true);
  });

  it('forbids when the user lacks every required role', () => {
    const reflector = { getAllAndOverride: () => ['PM'] } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(() => guard.canActivate(ctx({ roles: ['DEV'] }))).toThrow(
      ForbiddenException,
    );
  });

  it('forbids when the user has no roles', () => {
    const reflector = { getAllAndOverride: () => ['PM'] } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(() => guard.canActivate(ctx(undefined))).toThrow(ForbiddenException);
  });
});
