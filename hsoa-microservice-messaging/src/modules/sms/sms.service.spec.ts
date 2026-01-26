import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { SmsService } from './sms.service';
import { SendSmsTemplateRequest, SmsTemplate } from '@hsoa/hsoa-api-messaging';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { smsSenderServiceProvider } from './sms-sender.provider';

describe('SmsService', () => {
  let service: SmsService;
  let mockLogger: jest.Mocked<LoggerService>;
  let mockConfigService: jest.Mocked<ConfigService>;

  const createMockConfigService = () => ({
    getSMSConfig: jest.fn().mockReturnValue({
      provider: 'twilio',
      accountSID: 'test-sid',
      authToken: 'test-auth-token',
      from: 'test-from',
    }),
  });

  beforeEach(async () => {
    mockLogger = {
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
      verbose: jest.fn(),
    } as unknown as jest.Mocked<LoggerService>;

    mockConfigService =
      createMockConfigService() as unknown as jest.Mocked<ConfigService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SmsService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        smsSenderServiceProvider,
        {
          provide: LoggerService,
          useValue: mockLogger,
        },
      ],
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

      it('should return non-empty smsBody with content', () => {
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

        expect(result).toBeDefined();
        expect(result).not.toBe('');
        expect(result.length).toBeGreaterThan(0);
        expect(result.trim().length).toBeGreaterThan(0);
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
          'Sender information is required for SMS template BUYER_ARRIVE_APP_LINK',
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
          'Url is required in payload data for SMS template BUYER_ARRIVE_APP_LINK',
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
          'Url is required in payload data for SMS template BUYER_ARRIVE_APP_LINK',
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
          'Brokerage name is required in payload data for SMS template BUYER_ARRIVE_APP_LINK',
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
          'Brokerage name is required in payload data for SMS template BUYER_ARRIVE_APP_LINK',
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
          'Payload data is required for templated SMS messages',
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
          'Unsupported SMS message template: UNSUPPORTED_TEMPLATE',
        );
      });
    });
  });
});
