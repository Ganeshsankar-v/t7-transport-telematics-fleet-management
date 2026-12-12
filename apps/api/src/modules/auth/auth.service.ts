import {
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import { DataSource } from 'typeorm';
import { CORE_DATA_SOURCE } from '../../database/database.module';
import { User } from '../users/entities/user.entity';

/** bcrypt cost factor for newly set passwords. */
const BCRYPT_COST = 10;

/**
 * One message for every login failure — unknown email, wrong password,
 * inactive account or no password set — so responses never reveal whether an
 * email exists (no user enumeration).
 */
const LOGIN_FAILED = 'Invalid email or password';

/** Token lifetime for dashboard sessions. */
const TOKEN_TTL = '12h';

export interface LoginResult {
  token: string;
  user: { id: string; displayName: string; email: string };
}

/**
 * Dashboard email+password authentication. Verifies credentials against
 * users.password_hash (bcrypt) and signs the same JWT shape the guards already
 * verify (sub = users.id, email claim). The hash column is select:false on the
 * entity; this service opts in explicitly and never returns it.
 */
@Injectable()
export class AuthService {
  constructor(
    @Inject(CORE_DATA_SOURCE) private readonly dataSource: DataSource,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, password: string): Promise<LoginResult> {
    const users = this.dataSource.getRepository(User);
    // Explicit select: password_hash is select:false on the entity, so it has
    // to be opted into here. Normalize the email the same way it is stored.
    const user = await users.findOne({
      where: { email: email.trim().toLowerCase() },
      select: ['id', 'email', 'displayName', 'isActive', 'passwordHash'],
    });

    if (!user || !user.isActive || !user.passwordHash) {
      throw new UnauthorizedException(LOGIN_FAILED);
    }

    const matches = await compare(password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedException(LOGIN_FAILED);
    }

    const token = await this.jwt.signAsync(
      { sub: user.id, email: user.email },
      { expiresIn: TOKEN_TTL },
    );
    return {
      token,
      user: { id: user.id, displayName: user.displayName, email: user.email },
    };
  }

  /** Sets (or replaces) the caller's own password. The plain text is never logged. */
  async setPassword(userId: string, password: string): Promise<{ updated: true }> {
    const users = this.dataSource.getRepository(User);
    const passwordHash = await hash(password, BCRYPT_COST);
    const result = await users.update({ id: userId }, { passwordHash });
    if (!result.affected) {
      // The JWT names a user that no longer exists — treat as a dead session.
      throw new UnauthorizedException('Invalid or expired token');
    }
    return { updated: true };
  }
}
