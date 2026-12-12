import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hashSync } from 'bcryptjs';
import { DataSource } from 'typeorm';
import { AuthService } from './auth.service';

/**
 * Pure unit test — DataSource/repository and JwtService mocked, no DB. Covers
 * the login branches (happy path, wrong password, unknown email, no hash set,
 * inactive account — all failures share ONE message, no user enumeration) and
 * set-password (bcrypt hash written, dead-session guard).
 */
describe('AuthService', () => {
  // Low cost keeps the test fast; compare() works against any cost.
  const passwordHash = hashSync('correct horse', 4);
  const user = {
    id: 'u-1',
    email: 'ganesan@x.test',
    displayName: 'Ganesan RT',
    isActive: true,
    passwordHash,
  };

  let userRepo: { findOne: jest.Mock; update: jest.Mock };
  let jwt: { signAsync: jest.Mock };
  let service: AuthService;

  beforeEach(() => {
    userRepo = {
      findOne: jest.fn().mockResolvedValue({ ...user }),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    jwt = { signAsync: jest.fn().mockResolvedValue('signed-jwt') };
    const dataSource = {
      getRepository: jest.fn(() => userRepo),
    } as unknown as DataSource;
    service = new AuthService(dataSource, jwt as unknown as JwtService);
  });

  describe('login', () => {
    it('returns a token and the public user shape on valid credentials', async () => {
      const result = await service.login('ganesan@x.test', 'correct horse');

      expect(result).toEqual({
        token: 'signed-jwt',
        user: { id: 'u-1', displayName: 'Ganesan RT', email: 'ganesan@x.test' },
      });
      // Token carries sub + email and a 12h lifetime.
      expect(jwt.signAsync).toHaveBeenCalledWith(
        { sub: 'u-1', email: 'ganesan@x.test' },
        { expiresIn: '12h' },
      );
      // The hash is opted into explicitly (select:false on the entity)…
      expect(userRepo.findOne).toHaveBeenCalledWith({
        where: { email: 'ganesan@x.test' },
        select: ['id', 'email', 'displayName', 'isActive', 'passwordHash'],
      });
      // …and never returned.
      expect(result).not.toHaveProperty('user.passwordHash');
    });

    it('normalizes the email before lookup', async () => {
      await service.login('  Ganesan@X.Test ', 'correct horse');
      expect(userRepo.findOne).toHaveBeenCalledWith(
        expect.objectContaining({ where: { email: 'ganesan@x.test' } }),
      );
    });

    it('rejects a wrong password with 401', async () => {
      await expect(
        service.login('ganesan@x.test', 'wrong password'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rejects an unknown email with 401', async () => {
      userRepo.findOne.mockResolvedValue(null);
      await expect(
        service.login('nobody@x.test', 'correct horse'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rejects a user without a password hash with 401', async () => {
      userRepo.findOne.mockResolvedValue({ ...user, passwordHash: null });
      await expect(
        service.login('ganesan@x.test', 'correct horse'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rejects an inactive user with 401', async () => {
      userRepo.findOne.mockResolvedValue({ ...user, isActive: false });
      await expect(
        service.login('ganesan@x.test', 'correct horse'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('uses the identical message for every failure (no enumeration)', async () => {
      const failures: Promise<unknown>[] = [];
      userRepo.findOne.mockResolvedValueOnce(null);
      failures.push(service.login('nobody@x.test', 'x'));
      userRepo.findOne.mockResolvedValueOnce({ ...user, passwordHash: null });
      failures.push(service.login('ganesan@x.test', 'x'));
      userRepo.findOne.mockResolvedValueOnce({ ...user });
      failures.push(service.login('ganesan@x.test', 'wrong password'));

      const messages = await Promise.all(
        failures.map((p) =>
          p.then(
            () => 'resolved',
            (e: Error) => e.message,
          ),
        ),
      );
      expect(messages).toEqual([
        'Invalid email or password',
        'Invalid email or password',
        'Invalid email or password',
      ]);
    });
  });

  describe('setPassword', () => {
    it('writes a bcrypt hash of the new password for the caller', async () => {
      const result = await service.setPassword('u-1', 'new password 123');

      expect(result).toEqual({ updated: true });
      const [where, patch] = userRepo.update.mock.calls[0] as [
        { id: string },
        { passwordHash: string },
      ];
      expect(where).toEqual({ id: 'u-1' });
      // A bcrypt hash, never the plain text.
      expect(patch.passwordHash).toMatch(/^\$2[aby]\$10\$/);
      expect(patch.passwordHash).not.toContain('new password 123');
    });

    it('throws 401 when the JWT names a user that no longer exists', async () => {
      userRepo.update.mockResolvedValue({ affected: 0 });
      await expect(service.setPassword('u-gone', 'new password 123')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
