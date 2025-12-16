import { Module } from '@nestjs/common';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';
import { BrokerageApiModule } from '@hsoa/hsoa-api-brokerage';
import { APP_INTERCEPTOR } from '@nestjs/core';
import {
  AuthContextService,
  AuthContextInterceptor,
  AuthModule,
} from '@hsoa/hsoa-library-auth';

@Module({
  imports: [AuthApiModule, BrokerageApiModule, AuthModule],
  controllers: [ProfileController],
  providers: [
    ProfileService,
    AuthContextService,
    {
      provide: APP_INTERCEPTOR,
      useClass: AuthContextInterceptor,
    },
  ],
})
export class ProfileModule {}
