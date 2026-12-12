import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { SetPasswordDto } from './dto/set-password.dto';
import { AuthenticatedUser, JwtAuthGuard } from './jwt-auth.guard';

/** Standard success envelope (matches the project response shape). */
function ok<T>(data: T) {
  return { success: true, data };
}

/**
 * api/v1/auth — dashboard login.
 *
 * POST /login is public but strictly throttled (credential-stuffing surface,
 * same posture as the public webhook). POST /set-password lets a signed-in
 * user change their own password. Request bodies hold credentials — they are
 * never logged.
 */
@ApiTags('auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // Stricter limit than the global default on this PUBLIC endpoint: a flood
  // here is a brute-force vector. LOGIN_THROTTLE_* let a test pin a tiny limit
  // for a deterministic 429 assertion; default 10 req / 60s.
  @Throttle({
    default: {
      ttl: Number(process.env.LOGIN_THROTTLE_TTL_MS ?? 60_000),
      limit: Number(process.env.LOGIN_THROTTLE_LIMIT ?? 10),
    },
  })
  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto) {
    return ok(await this.auth.login(dto.email, dto.password));
  }

  @Post('set-password')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async setPassword(
    @Body() dto: SetPasswordDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    return ok(await this.auth.setPassword(req.user.sub, dto.password));
  }
}
