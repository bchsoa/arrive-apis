import { BadRequestException, Injectable } from '@nestjs/common';
import { SmsFactory } from './sms.factory';
import {
  SendSmsRequest,
  SendSmsResponse,
  SendSmsTemplateRequest,
  SmsTemplate,
} from '@hsoa/hsoa-api-messaging';

@Injectable()
export class SmsService {
  async sendSms(request: SendSmsRequest): Promise<SendSmsResponse> {
    const factory = new SmsFactory();
    const smsSendingService = factory.getMessageService();
    return await smsSendingService.sendSms(request);
  }

  async sendSmsTemplate(
    request: SendSmsTemplateRequest,
  ): Promise<SendSmsResponse> {
    const smsBody = this.setupSmsTemplatePayload(request);
    if (!smsBody || smsBody === '') {
      throw new BadRequestException({
        statusCode: 400,
        message: `SMS body is empty`,
      });
    }
    const sendPayload: SendSmsRequest = {
      smsBody: smsBody,
      smsTo: request.recipient.phone,
    };
    return await this.sendSms(sendPayload);
  }

  setupSmsTemplatePayload(request: SendSmsTemplateRequest): string {
    let smsBody: string;

    if (request.data === undefined) {
      throw new BadRequestException({
        statusCode: 400,
        message: `Payload data not provided`,
      });
    }

    switch (request.template) {
      case SmsTemplate.BUYER_ARRIVE_APP_LINK:
        if (!request.sender) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Sender information not provided`,
          });
        }
        if (!request.data['url'] || request.data['url'] == '') {
          throw new BadRequestException({
            statusCode: 400,
            message: `Url missing from payload data`,
          });
        }
        if (
          !request.data['brokerageName'] ||
          request.data['brokerageName'] === ''
        ) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Brokerage name missing from payload data`,
          });
        }
        smsBody = `${request.sender.firstName} ${request.sender.lastName} from ${request.data['brokerageName']} has sent you a document to sign: ${request.data['url']}`;
        break;

      default:
        throw new BadRequestException({
          statusCode: 400,
          message: `Unsupported message type: ${String(request.template)}`,
        });
    }
    return smsBody;
  }
}
