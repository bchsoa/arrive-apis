import { Module } from '@nestjs/common';
import { EmailController } from './email.controller';
import { EmailService } from './email.service';
import { emailSenderServiceProvider } from './email-sender.provider';
import { EmailTemplateService } from './email-template.service';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [HttpModule],
  controllers: [EmailController],
  providers: [EmailService, emailSenderServiceProvider, EmailTemplateService],
})
export class EmailModule {}
