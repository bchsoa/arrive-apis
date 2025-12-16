import { InternalServerErrorException } from '@nestjs/common';
import { TwilioSmsService } from './twilio.sms.service';

export class SmsFactory {
  getMessageService(): TwilioSmsService {
    const smsProvider: string | undefined = process.env.SMS_PROVIDER;
    switch (smsProvider?.toLocaleLowerCase()) {
      case 'twilio':
        return new TwilioSmsService();
      default:
        throw new InternalServerErrorException(
          `Unsupported SMS provider: "${smsProvider}"`,
        );
    }
  }
}
