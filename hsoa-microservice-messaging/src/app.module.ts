import { Module } from '@nestjs/common';
import { EmailModule } from './modules/email/email.module';
import { SmsModule } from './modules/sms/sms.module';
import { ConfigModule } from '@hsoa/hsoa-library-config';

@Module({
  imports: [ConfigModule, EmailModule, SmsModule],
})
export class AppModule {}
