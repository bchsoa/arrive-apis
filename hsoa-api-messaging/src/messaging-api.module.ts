import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { EmailClient } from './http/email.client';
import { SmsClient } from './http/sms.client';
import { EmailOperations } from './api/email/email.operations';
import { SmsOperations } from './api/sms/sms.operations';

@Module({
  imports: [HttpModule],
  controllers: [],
  providers: [],
  exports: [EmailClient, EmailOperations, SmsClient, SmsOperations],
})
export class MessagingApiModule {}
