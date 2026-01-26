import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { UserClient } from './http/user.client';
import { CommunicationConsentClient } from './http/communication-consent.client';
import { ConfigModule } from '@hsoa/hsoa-library-config';

@Module({
  imports: [HttpModule, ConfigModule],
  controllers: [],
  providers: [UserClient, CommunicationConsentClient],
  exports: [UserClient, CommunicationConsentClient],
})
export class AuthApiModule {}
