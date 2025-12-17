import { Injectable } from '@nestjs/common';
import {
  SendSmsRequest,
  SendSmsResponse,
  TwilioStatus,
} from '@hsoa/hsoa-api-messaging';
import * as twilio from 'twilio';

@Injectable()
export class TwilioSmsService {
  async sendSms(payload: SendSmsRequest): Promise<SendSmsResponse> {
    const accountSid: string | undefined = process.env.TWILIO_ACCOUNT_SID;
    const authToken: string | undefined = process.env.TWILIO_AUTH_TOKEN;
    const smsFrom: string | undefined = process.env.TWILIO_SMS_FROM;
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
