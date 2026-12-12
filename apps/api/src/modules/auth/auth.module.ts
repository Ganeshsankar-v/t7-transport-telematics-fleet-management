import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { ServiceTokenGuard } from './service-token.guard';

/**
 * Exposes the auth guards as injectable providers (guards are applied per
 * route; routes opt in with @UseGuards) and the dashboard login endpoints
 * (POST /auth/login, POST /auth/set-password). Relies on the global
 * DatabaseModule (CORE_DATA_SOURCE) for the users repository.
 */
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, RolesGuard, ServiceTokenGuard],
  exports: [JwtAuthGuard, RolesGuard, ServiceTokenGuard, JwtModule],
})
export class AuthModule {}
