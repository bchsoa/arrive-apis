import { Injectable } from '@nestjs/common';
import { SendSmsRequest, SendSmsResponse } from '@hsoa/hsoa-api-messaging';

@Injectable()
export class TwilioSmsService {
  async sendSms(payload: SendSmsRequest): Promise<SendSmsResponse> {
    const accountSid: string | undefined = process.env.TWILIO_ACCOUNT_SID;
    const authToken: string | undefined = process.env.TWILIO_AUTH_TOKEN;
    const smsFrom: string | undefined = process.env.TWILIO_SMS_FROM;
    const smsClient = require('twilio')(accountSid, authToken);
    const response = new SendSmsResponse();

    await smsClient.messages
      .create({
        body: payload.smsBody,
        to: payload.smsTo, // Text your number
        from: smsFrom, // From a valid Twilio number
      })
      .then((message) => {
        response.status = 200;
        response.smsStatus = message.status;
        response.message = message.message;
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
