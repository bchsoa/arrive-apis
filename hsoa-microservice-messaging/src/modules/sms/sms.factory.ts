import { TwilioSmsService } from './twilio.sms.service';

export class SmsFactory {
  getMessageService(): TwilioSmsService | null | undefined {
    const smsProvider: string | undefined = process.env.SMS_PROVIDER;
    switch (smsProvider?.toLocaleLowerCase()) {
      case 'twilio':
        return new TwilioSmsService();
      default:
        return null;
    }
  }
}
