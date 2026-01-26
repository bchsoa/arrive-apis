import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './auth/jwt.strategy';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { ConfigModule } from '@hsoa/hsoa-library-config';
import { LoggingModule } from '@hsoa/hsoa-library-logging';
import { AuthApiModule } from '@hsoa/hsoa-api-auth/dist';
import { CommonsModule } from '@hsoa/hsoa-library-commons';
import { AuthContextInterceptor } from './auth/interceptors/auth-context.interceptor';
import { AuthContextService } from './auth/services/auth-context.service';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    CommonsModule,
    ConfigModule,
    AuthApiModule,
    LoggingModule,
  ],
  providers: [
    JwtStrategy,
    JwtAuthGuard,
    AuthContextInterceptor,
    AuthContextService,
  ],
  exports: [
    PassportModule,
    JwtAuthGuard,
    AuthContextInterceptor,
    AuthContextService,
  ],
})
export class AuthModule {}
