import { Module } from '@nestjs/common';
import { SmsController } from './sms.controller';
import { SmsService } from './sms.service';
import { smsSenderServiceProvider } from './sms-sender.provider';

@Module({
  controllers: [SmsController],
  providers: [SmsService, smsSenderServiceProvider],
})
export class SmsModule {}
