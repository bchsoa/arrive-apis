import { SendSmsRequest } from './input/send.sms.request';
import { SendSmsResponse } from './output/send.sms.response';
import { SendSmsTemplateRequest } from './input/send.sms-template.request';

export abstract class SmsOperations {
  abstract sendSms(request: SendSmsRequest): Promise<SendSmsResponse>;
  abstract sendSmsTemplate(
    request: SendSmsTemplateRequest,
  ): Promise<SendSmsResponse>;
}
