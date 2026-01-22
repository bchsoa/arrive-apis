import { SendSmsRequest, SendSmsResponse } from '@hsoa/hsoa-api-messaging';

export interface SmsSenderService {
  sendSms(payload: SendSmsRequest): Promise<SendSmsResponse>;
}
