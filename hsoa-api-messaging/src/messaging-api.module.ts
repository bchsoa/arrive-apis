import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { EmailClient } from './http/email.client';
import { SmsClient } from './http/sms.client';
import { ConfigModule } from '@hsoa/hsoa-library-config';

@Module({
  imports: [HttpModule, ConfigModule],
  controllers: [],
  providers: [EmailClient, SmsClient],
  exports: [EmailClient, SmsClient],
})
export class MessagingApiModule {}
