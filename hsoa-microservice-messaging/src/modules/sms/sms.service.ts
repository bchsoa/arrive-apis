import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  SendSmsRequest,
  SendSmsResponse,
  SendSmsTemplateRequest,
  SmsTemplate,
} from '@hsoa/hsoa-api-messaging';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import type { SmsSenderService } from './sms-sender.service';
import { SMS_SENDER_SERVICE_INJECTION_TOKEN } from './sms-sender.provider';

@Injectable()
export class SmsService {
  constructor(
    private readonly logger: LoggerService,
    @Inject(SMS_SENDER_SERVICE_INJECTION_TOKEN)
    private readonly smsSenderService: SmsSenderService,
  ) {}

  async sendSms(request: SendSmsRequest): Promise<SendSmsResponse> {
    const smsSenderService = this.smsSenderService;
    return await smsSenderService.sendSms(request);
  }

  async sendSmsTemplate(
    request: SendSmsTemplateRequest,
  ): Promise<SendSmsResponse> {
    const smsBody = this.setupSmsTemplatePayload(request);
    const sendPayload: SendSmsRequest = {
      smsBody: smsBody,
      smsTo: request.recipient.phone,
    };
    return await this.sendSms(sendPayload);
  }

  setupSmsTemplatePayload(request: SendSmsTemplateRequest): string {
    let smsBody: string;

    if (request.data === undefined) {
      this.logger.error(
        'Payload data is required for templated SMS messages',
        undefined,
        SmsService.name,
      );
      throw new BadRequestException({
        statusCode: 400,
        message: `Payload data is required for templated SMS messages`,
      });
    }

    switch (request.template) {
      case SmsTemplate.BUYER_ARRIVE_APP_LINK:
        if (
          !request.sender ||
          !request.sender.firstName ||
          !request.sender.lastName
        ) {
          this.logger.error(
            `Sender information is required for SMS template ${String(request.template)}`,
            undefined,
            SmsService.name,
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Sender information is required for SMS template ${String(request.template)}`,
          });
        }
        if (!request.data['url'] || request.data['url'] == '') {
          this.logger.error(
            `Url is required in payload data for SMS template ${String(request.template)}`,
            undefined,
            SmsService.name,
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Url is required in payload data for SMS template ${String(request.template)}`,
          });
        }
        if (
          !request.data['brokerageName'] ||
          request.data['brokerageName'] === ''
        ) {
          this.logger.error(
            `Brokerage name is required in payload data for SMS template ${String(request.template)}`,
            undefined,
            SmsService.name,
          );
          throw new BadRequestException({
            statusCode: 400,
            message: `Brokerage name is required in payload data for SMS template ${String(request.template)}`,
          });
        }
        smsBody = `${request.sender.firstName} ${request.sender.lastName} from ${request.data['brokerageName']} has sent you a document to sign: ${request.data['url']}`;
        break;

      default:
        this.logger.error(
          `Unsupported SMS message type: ${String(request.template)}`,
          undefined,
          SmsService.name,
        );
        throw new BadRequestException({
          statusCode: 400,
          message: `Unsupported SMS message template: ${String(request.template)}`,
        });
    }
    return smsBody;
  }
}
