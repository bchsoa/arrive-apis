import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './auth/jwt.strategy';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { ConfigModule } from '@hsoa/hsoa-library-config';
import { AuthApiModule } from '@hsoa/hsoa-api-auth/dist';
import { AuthContextMiddleware } from './auth/middleware/auth-context.middleware';
import { AuthContextService } from './auth/services/auth-context.service';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    ConfigModule,
    AuthApiModule,
  ],
  providers: [
    JwtStrategy,
    JwtAuthGuard,
    AuthContextMiddleware,
    AuthContextService,
  ],
  exports: [
    PassportModule,
    JwtAuthGuard,
    AuthContextMiddleware,
    AuthContextService,
  ],
})
export class AuthModule {}
