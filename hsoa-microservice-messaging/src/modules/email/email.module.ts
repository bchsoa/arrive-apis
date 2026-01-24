import { Module } from '@nestjs/common';
import { EmailController } from './email.controller';
import { EmailService } from './email.service';
import { emailSenderServiceProvider } from './email-sender.provider';

@Module({
  controllers: [EmailController],
  providers: [EmailService, emailSenderServiceProvider],
})
export class EmailModule {}
