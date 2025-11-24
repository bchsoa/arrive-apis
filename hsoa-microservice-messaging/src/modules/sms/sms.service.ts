import { Injectable } from '@nestjs/common';
import { SmsFactory } from './sms.factory';
import {
  SendSmsRequest,
  SendSmsResponse,
  SendSmsTemplateRequest,
} from '@hsoa/hsoa-api-messaging';

@Injectable()
export class SmsService {
  async sendSms(request: SendSmsRequest): Promise<SendSmsResponse> {
    const factory = new SmsFactory();
    const smsSendingService = factory.getMessageService();
    if (!smsSendingService) {
      throw new Error('Sms service not available');
    }

    return await smsSendingService.sendSms(request);
  }

  async sendSmsTemplate(
    request: SendSmsTemplateRequest,
  ): Promise<SendSmsResponse> {
    const factory = new SmsFactory();
    const smsSendingService = factory.getMessageService();
    if (!smsSendingService) {
      throw new Error('Sms service not available');
    }

    let smsBody: string = '';
    switch (request.template) {
      case 'BUYER_ARRIVE_APP_LINK':
        if (!request.data) {
          throw new Error(`Payload data not provided`);
        }
        if (!request.data['url']) {
          throw new Error(`url missing from payload data`);
        }
        const arriveUrl = request.data['url'] ?? '';
        smsBody = `Welcome to Arrive ${request.recipient.firstName}! Please click the link to access your account: ${arriveUrl}`;
        break;
      default:
        throw new Error(`Unsupported message type: ${request.template}`);
    }

    const sendPayload: SendSmsRequest = {
      smsBody: smsBody,
      smsTo: request.recipient.phone,
    };
    return await this.sendSms(sendPayload);
  }
}
