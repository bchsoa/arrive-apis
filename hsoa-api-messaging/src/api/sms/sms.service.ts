import { SendSmsRequest } from './input/send.sms.request';
import { SendSmsResponse } from './output/send.sms.response';
import { SendSmsTemplateRequest } from './input/send.sms-template.request';

export abstract class SmsService {
  abstract sendSms(payload: SendSmsRequest): Promise<SendSmsResponse>;
  abstract sendSmsTemplate(
    payload: SendSmsTemplateRequest,
  ): Promise<SendSmsResponse>;
}
