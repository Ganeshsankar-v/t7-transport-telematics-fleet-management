import { Request } from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthenticatedUser } from './jwt-auth.guard';

/**
 * Thin-controller unit test: the envelope shape and the delegation — login
 * forwards the credentials, set-password targets the CALLER's own user id
 * (from the verified JWT), never a body-supplied one.
 */
describe('AuthController', () => {
  const loginResult = {
    token: 'signed-jwt',
    user: { id: 'u-1', displayName: 'Ganesan RT', email: 'g@x.test' },
  };

  let auth: { login: jest.Mock; setPassword: jest.Mock };
  let controller: AuthController;

  beforeEach(() => {
    auth = {
      login: jest.fn().mockResolvedValue(loginResult),
      setPassword: jest.fn().mockResolvedValue({ updated: true }),
    };
    controller = new AuthController(auth as unknown as AuthService);
  });

  it('login wraps the service result in the success envelope', async () => {
    const result = await controller.login({
      email: 'g@x.test',
      password: 'pw',
    });

    expect(auth.login).toHaveBeenCalledWith('g@x.test', 'pw');
    expect(result).toEqual({ success: true, data: loginResult });
  });

  it('set-password uses the JWT subject as the target user', async () => {
    const req = { user: { sub: 'u-1' } } as Request & {
      user: AuthenticatedUser;
    };

    const result = await controller.setPassword({ password: 'new password 123' }, req);

    expect(auth.setPassword).toHaveBeenCalledWith('u-1', 'new password 123');
    expect(result).toEqual({ success: true, data: { updated: true } });
  });
});
