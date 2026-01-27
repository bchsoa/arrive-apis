import { Module } from '@nestjs/common';
import { EmailController } from './email.controller';
import { EmailService } from './email.service';
import { emailSenderServiceProvider } from './email-sender.provider';
import { EmailTemplateService } from './email-template.service';

@Module({
  controllers: [EmailController],
  providers: [EmailService, emailSenderServiceProvider, EmailTemplateService],
})
export class EmailModule {}
