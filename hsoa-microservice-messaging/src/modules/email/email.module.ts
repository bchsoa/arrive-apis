import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailController } from './email.controller';
import { EmailService } from './email.service';
import { EmailFactory } from './email.factory';
import { SendgridEmailService } from './sendgrid.email.service';

@Module({
  imports: [ConfigModule],
  controllers: [EmailController],
  providers: [EmailFactory, EmailService, SendgridEmailService],
})
export class EmailModule {}
