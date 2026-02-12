import { Injectable } from '@nestjs/common';
import {
  SendSmsRequest,
  SendSmsResponse,
  TwilioStatus,
} from '@hsoa/hsoa-api-messaging';
import * as twilio from 'twilio';
import { ConfigService, TwilioConfig } from '@hsoa/hsoa-library-config';
import { SmsSenderService } from './sms-sender.service';

@Injectable()
export class TwilioSenderService implements SmsSenderService {
  constructor(private readonly configService: ConfigService) {
    this.configService.getSMSConfig('messaging');
  }

  async sendSms(payload: SendSmsRequest): Promise<SendSmsResponse> {
    const twilioConfig = this.configService.getSMSConfig(
      'messaging',
    ) as TwilioConfig;

    const accountSid = twilioConfig.accountSID;
    const authToken = twilioConfig.authToken;
    const smsFrom = twilioConfig.from;

    const smsClient = twilio.default(accountSid, authToken);
    const response = new SendSmsResponse();

    await smsClient.messages
      .create({
        body: payload.smsBody,
        to: payload.smsTo, // Text your number
        from: smsFrom, // From a valid Twilio number
      })
      .then((message) => {
        response.status = 200;
        response.smsStatus =
          TwilioStatus[message.status as keyof typeof TwilioStatus];
        response.message = message.body;
      })
      .catch((error) => {
        response.status = error.status;
        response.message = error.message;
        response.code = error.code;
        response.moreInfo = error.moreInfo;
      });
    return response;
  }
}
