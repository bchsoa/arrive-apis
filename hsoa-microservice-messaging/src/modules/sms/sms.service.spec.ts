import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { SmsService } from './sms.service';
import { SendSmsTemplateRequest, SmsTemplate } from '@hsoa/hsoa-api-messaging';

describe('SmsService', () => {
  let service: SmsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SmsService],
    }).compile();

    service = module.get<SmsService>(SmsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('setupSmsTemplatePayload', () => {
    describe('BUYER_ARRIVE_APP_LINK template', () => {
      it('should generate correct SMS body with all required fields', () => {
        const request: SendSmsTemplateRequest = {
          template: SmsTemplate.BUYER_ARRIVE_APP_LINK,
          recipient: {
            firstName: 'John',
            lastName: 'Buyer',
            phone: '+15551234567',
          },
          sender: {
            firstName: 'Jane',
            lastName: 'Agent',
            phone: '+15559876543',
          },
          data: {
            url: 'https://example.com/document/123',
            brokerageName: 'ABC Realty',
          },
        };

        const result = service.setupSmsTemplatePayload(request);

        expect(result).toBe(
          'Jane Agent from ABC Realty has sent you a document to sign: https://example.com/document/123',
        );
      });

      it('should throw BadRequestException when sender is missing', () => {
        const request: SendSmsTemplateRequest = {
          template: SmsTemplate.BUYER_ARRIVE_APP_LINK,
          recipient: {
            firstName: 'John',
            lastName: 'Buyer',
            phone: '+15551234567',
          },
          data: {
            url: 'https://example.com/document/123',
            brokerageName: 'ABC Realty',
          },
        };

        expect(() => service.setupSmsTemplatePayload(request)).toThrow(
          BadRequestException,
        );
        expect(() => service.setupSmsTemplatePayload(request)).toThrow(
          'Sender information not provided',
        );
      });

      it('should throw BadRequestException when URL is missing from data', () => {
        const request: SendSmsTemplateRequest = {
          template: SmsTemplate.BUYER_ARRIVE_APP_LINK,
          recipient: {
            firstName: 'John',
            lastName: 'Buyer',
            phone: '+15551234567',
          },
          sender: {
            firstName: 'Jane',
            lastName: 'Agent',
            phone: '+15559876543',
          },
          data: {
            brokerageName: 'ABC Realty',
          },
        };

        expect(() => service.setupSmsTemplatePayload(request)).toThrow(
          BadRequestException,
        );
        expect(() => service.setupSmsTemplatePayload(request)).toThrow(
          'Url missing from payload data',
        );
      });

      it('should throw BadRequestException when URL is empty string', () => {
        const request: SendSmsTemplateRequest = {
          template: SmsTemplate.BUYER_ARRIVE_APP_LINK,
          recipient: {
            firstName: 'John',
            lastName: 'Buyer',
            phone: '+15551234567',
          },
          sender: {
            firstName: 'Jane',
            lastName: 'Agent',
            phone: '+15559876543',
          },
          data: {
            url: '',
            brokerageName: 'ABC Realty',
          },
        };

        expect(() => service.setupSmsTemplatePayload(request)).toThrow(
          BadRequestException,
        );
        expect(() => service.setupSmsTemplatePayload(request)).toThrow(
          'Url missing from payload data',
        );
      });

      it('should throw BadRequestException when brokerageName is missing from data', () => {
        const request: SendSmsTemplateRequest = {
          template: SmsTemplate.BUYER_ARRIVE_APP_LINK,
          recipient: {
            firstName: 'John',
            lastName: 'Buyer',
            phone: '+15551234567',
          },
          sender: {
            firstName: 'Jane',
            lastName: 'Agent',
            phone: '+15559876543',
          },
          data: {
            url: 'https://example.com/document/123',
          },
        };

        expect(() => service.setupSmsTemplatePayload(request)).toThrow(
          BadRequestException,
        );
        expect(() => service.setupSmsTemplatePayload(request)).toThrow(
          'Brokerage name missing from payload data',
        );
      });

      it('should throw BadRequestException when brokerageName is empty string', () => {
        const request: SendSmsTemplateRequest = {
          template: SmsTemplate.BUYER_ARRIVE_APP_LINK,
          recipient: {
            firstName: 'John',
            lastName: 'Buyer',
            phone: '+15551234567',
          },
          sender: {
            firstName: 'Jane',
            lastName: 'Agent',
            phone: '+15559876543',
          },
          data: {
            url: 'https://example.com/document/123',
            brokerageName: '',
          },
        };

        expect(() => service.setupSmsTemplatePayload(request)).toThrow(
          BadRequestException,
        );
        expect(() => service.setupSmsTemplatePayload(request)).toThrow(
          'Brokerage name missing from payload data',
        );
      });
    });

    describe('validation for all templates', () => {
      it('should throw BadRequestException when data is undefined', () => {
        const request: SendSmsTemplateRequest = {
          template: SmsTemplate.BUYER_ARRIVE_APP_LINK,
          recipient: {
            firstName: 'John',
            lastName: 'Buyer',
            phone: '+15551234567',
          },
          sender: {
            firstName: 'Jane',
            lastName: 'Agent',
            phone: '+15559876543',
          },
        };

        expect(() => service.setupSmsTemplatePayload(request)).toThrow(
          BadRequestException,
        );
        expect(() => service.setupSmsTemplatePayload(request)).toThrow(
          'Payload data not provided',
        );
      });

      it('should throw BadRequestException for unsupported template type', () => {
        const request: SendSmsTemplateRequest = {
          template: 'UNSUPPORTED_TEMPLATE' as SmsTemplate,
          recipient: {
            firstName: 'John',
            lastName: 'Buyer',
            phone: '+15551234567',
          },
          sender: {
            firstName: 'Jane',
            lastName: 'Agent',
            phone: '+15559876543',
          },
          data: {
            url: 'https://example.com/document/123',
            brokerageName: 'ABC Realty',
          },
        };

        expect(() => service.setupSmsTemplatePayload(request)).toThrow(
          BadRequestException,
        );
        expect(() => service.setupSmsTemplatePayload(request)).toThrow(
          'Unsupported message type: UNSUPPORTED_TEMPLATE',
        );
      });
    });
  });
});
