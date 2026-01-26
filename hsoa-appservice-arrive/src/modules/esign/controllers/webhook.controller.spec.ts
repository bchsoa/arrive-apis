/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { WebhookController } from './webhook.controller';
import { WebhookValidatorService } from '../services/webhook-validator.service';
import {
  WebhookClient,
  ProcessDocusignWebhookRequest,
} from '@hsoa/hsoa-api-documents';
import { UnauthorizedException } from '@nestjs/common';
import * as common from '@nestjs/common';
import { Request } from 'express';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { PhmLambdaClient } from '../../../clients/phm-lambda.client';

describe('WebhookController', () => {
  let controller: WebhookController;
  let mockWebhookValidator: jest.Mocked<WebhookValidatorService>;
  let mockWebhookClient: jest.Mocked<WebhookClient>;
  let mockLoggerService: jest.Mocked<LoggerService>;
  let mockPhmLambdaClient: jest.Mocked<PhmLambdaClient>;

  beforeEach(async () => {
    mockWebhookValidator = {
      validateSignature: jest.fn(),
    } as any;

    mockWebhookClient = {
      processDocusignWebhook: jest.fn(),
    } as any;

    mockLoggerService = {
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
      verbose: jest.fn(),
    } as any;

    mockPhmLambdaClient = {
      sendMortgageQuestionnaire: jest.fn(),
      fetchAndSendToPhmLambda: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [WebhookController],
      providers: [
        {
          provide: WebhookValidatorService,
          useValue: mockWebhookValidator,
        },
        {
          provide: WebhookClient,
          useValue: mockWebhookClient,
        },
        {
          provide: LoggerService,
          useValue: mockLoggerService,
        },
        {
          provide: PhmLambdaClient,
          useValue: mockPhmLambdaClient,
        },
      ],
    }).compile();

    controller = module.get<WebhookController>(WebhookController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('handleWebhook()', () => {
    const createMockRequest = (
      rawBody: string,
    ): common.RawBodyRequest<Request> => {
      return {
        rawBody: Buffer.from(rawBody),
      } as common.RawBodyRequest<Request>;
    };

    const createMockPayload = (): ProcessDocusignWebhookRequest => ({
      event: 'envelope-completed',
      apiVersion: 'v2.1',
      uri: '/restapi/v2.1/accounts/123/envelopes/abc',
      retryCount: 0,
      generatedDateTime: '2025-12-04T10:00:00.000Z',
      data: {
        accountId: 'account-123',
        userId: 'user-456',
        envelopeSummary: {
          envelopeId: 'envelope-789',
          status: 'completed',
          createdDateTime: '2025-12-04T09:00:00.000Z',
          sentDateTime: '2025-12-04T09:30:00.000Z',
          completedDateTime: '2025-12-04T09:55:00.000Z',
          emailSubject: 'Please sign: Buyer Agency Agreement',
        },
      },
    });

    it('should successfully process webhook with valid signature', async () => {
      const rawBody = JSON.stringify(createMockPayload());
      const mockRequest = createMockRequest(rawBody);
      const mockPayload = createMockPayload();
      const signature = 'valid-signature-hash';

      mockWebhookValidator.validateSignature.mockReturnValue(undefined);
      mockWebhookClient.processDocusignWebhook.mockResolvedValue(undefined);

      const result = await controller.handleWebhook(
        mockRequest,
        mockPayload,
        signature,
      );

      expect(mockWebhookValidator.validateSignature).toHaveBeenCalledWith(
        rawBody,
        signature,
      );
      expect(mockWebhookClient.processDocusignWebhook).toHaveBeenCalledWith(
        mockPayload,
      );
      expect(result).toEqual({
        status: 'accepted',
        envelopeId: 'envelope-789',
        event: 'envelope-completed',
        receievedAt: expect.any(String),
      });
    });

    it('should throw UnauthorizedException when signature validation fails', async () => {
      const rawBody = JSON.stringify(createMockPayload());
      const mockRequest = createMockRequest(rawBody);
      const mockPayload = createMockPayload();
      const invalidSignature = 'invalid-signature';

      mockWebhookValidator.validateSignature.mockImplementation(() => {
        throw new UnauthorizedException('Invalid webhook signature');
      });

      await expect(
        controller.handleWebhook(mockRequest, mockPayload, invalidSignature),
      ).rejects.toThrow(UnauthorizedException);

      expect(mockWebhookValidator.validateSignature).toHaveBeenCalledWith(
        rawBody,
        invalidSignature,
      );
      expect(mockWebhookClient.processDocusignWebhook).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when signature header is missing', async () => {
      const rawBody = JSON.stringify(createMockPayload());
      const mockRequest = createMockRequest(rawBody);
      const mockPayload = createMockPayload();
      const emptySignature = '';

      mockWebhookValidator.validateSignature.mockImplementation(() => {
        throw new UnauthorizedException('Missing signature header');
      });

      await expect(
        controller.handleWebhook(mockRequest, mockPayload, emptySignature),
      ).rejects.toThrow(UnauthorizedException);

      expect(mockWebhookValidator.validateSignature).toHaveBeenCalledWith(
        rawBody,
        emptySignature,
      );
      expect(mockWebhookClient.processDocusignWebhook).not.toHaveBeenCalled();
    });

    it('should handle envelope-sent event', async () => {
      const payload = createMockPayload();
      payload.event = 'envelope-sent';
      payload.data.envelopeSummary.status = 'sent';

      const rawBody = JSON.stringify(payload);
      const mockRequest = createMockRequest(rawBody);
      const signature = 'valid-signature';

      mockWebhookValidator.validateSignature.mockReturnValue(undefined);
      mockWebhookClient.processDocusignWebhook.mockResolvedValue(undefined);

      const result = await controller.handleWebhook(
        mockRequest,
        payload,
        signature,
      );

      expect(result).toEqual({
        status: 'accepted',
        envelopeId: 'envelope-789',
        event: 'envelope-sent',
        receievedAt: expect.any(String),
      });
      expect(mockWebhookClient.processDocusignWebhook).toHaveBeenCalledWith(
        payload,
      );
    });

    it('should handle envelope-declined event', async () => {
      const payload = createMockPayload();
      payload.event = 'envelope-declined';
      payload.data.envelopeSummary.status = 'declined';

      const rawBody = JSON.stringify(payload);
      const mockRequest = createMockRequest(rawBody);
      const signature = 'valid-signature';

      mockWebhookValidator.validateSignature.mockReturnValue(undefined);
      mockWebhookClient.processDocusignWebhook.mockResolvedValue(undefined);

      const result = await controller.handleWebhook(
        mockRequest,
        payload,
        signature,
      );

      expect(result).toEqual({
        status: 'accepted',
        envelopeId: 'envelope-789',
        event: 'envelope-declined',
        receievedAt: expect.any(String),
      });
      expect(mockWebhookClient.processDocusignWebhook).toHaveBeenCalledWith(
        payload,
      );
    });

    it('should handle webhook with retry count', async () => {
      const payload = createMockPayload();
      payload.retryCount = 3;

      const rawBody = JSON.stringify(payload);
      const mockRequest = createMockRequest(rawBody);
      const signature = 'valid-signature';

      mockWebhookValidator.validateSignature.mockReturnValue(undefined);
      mockWebhookClient.processDocusignWebhook.mockResolvedValue(undefined);

      const result = await controller.handleWebhook(
        mockRequest,
        payload,
        signature,
      );

      expect(result.status).toBe('accepted');
      expect(mockWebhookClient.processDocusignWebhook).toHaveBeenCalledWith(
        payload,
      );
    });

    it('should extract raw body from request correctly', async () => {
      const payload = createMockPayload();
      const rawBody = JSON.stringify(payload);
      const mockRequest = createMockRequest(rawBody);
      const signature = 'valid-signature';

      mockWebhookValidator.validateSignature.mockReturnValue(undefined);
      mockWebhookClient.processDocusignWebhook.mockResolvedValue(undefined);

      await controller.handleWebhook(mockRequest, payload, signature);

      expect(mockWebhookValidator.validateSignature).toHaveBeenCalledWith(
        rawBody,
        signature,
      );
    });

    it('should handle request with empty raw body', async () => {
      const mockRequest = {
        rawBody: undefined,
      } as common.RawBodyRequest<Request>;
      const payload = createMockPayload();
      const signature = 'valid-signature';

      mockWebhookValidator.validateSignature.mockReturnValue(undefined);
      mockWebhookClient.processDocusignWebhook.mockResolvedValue(undefined);

      await controller.handleWebhook(mockRequest, payload, signature);

      expect(mockWebhookValidator.validateSignature).toHaveBeenCalledWith(
        '',
        signature,
      );
    });

    it('should forward webhook to document microservice', async () => {
      const rawBody = JSON.stringify(createMockPayload());
      const mockRequest = createMockRequest(rawBody);
      const mockPayload = createMockPayload();
      const signature = 'valid-signature';

      mockWebhookValidator.validateSignature.mockReturnValue(undefined);
      mockWebhookClient.processDocusignWebhook.mockResolvedValue(undefined);

      await controller.handleWebhook(mockRequest, mockPayload, signature);

      expect(mockWebhookClient.processDocusignWebhook).toHaveBeenCalledTimes(1);
      expect(mockWebhookClient.processDocusignWebhook).toHaveBeenCalledWith(
        mockPayload,
      );
    });

    it('should return response with ISO timestamp', async () => {
      const rawBody = JSON.stringify(createMockPayload());
      const mockRequest = createMockRequest(rawBody);
      const mockPayload = createMockPayload();
      const signature = 'valid-signature';

      mockWebhookValidator.validateSignature.mockReturnValue(undefined);
      mockWebhookClient.processDocusignWebhook.mockResolvedValue(undefined);

      const result = await controller.handleWebhook(
        mockRequest,
        mockPayload,
        signature,
      );

      expect(result.receievedAt).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
      );
    });

    it('should include envelope ID in response', async () => {
      const rawBody = JSON.stringify(createMockPayload());
      const mockRequest = createMockRequest(rawBody);
      const mockPayload = createMockPayload();
      const signature = 'valid-signature';

      mockWebhookValidator.validateSignature.mockReturnValue(undefined);
      mockWebhookClient.processDocusignWebhook.mockResolvedValue(undefined);

      const result = await controller.handleWebhook(
        mockRequest,
        mockPayload,
        signature,
      );

      expect(result.envelopeId).toBe('envelope-789');
    });

    it('should include event type in response', async () => {
      const rawBody = JSON.stringify(createMockPayload());
      const mockRequest = createMockRequest(rawBody);
      const mockPayload = createMockPayload();
      const signature = 'valid-signature';

      mockWebhookValidator.validateSignature.mockReturnValue(undefined);
      mockWebhookClient.processDocusignWebhook.mockResolvedValue(undefined);

      const result = await controller.handleWebhook(
        mockRequest,
        mockPayload,
        signature,
      );

      expect(result.event).toBe('envelope-completed');
    });

    it('should validate signature before forwarding webhook', async () => {
      const rawBody = JSON.stringify(createMockPayload());
      const mockRequest = createMockRequest(rawBody);
      const mockPayload = createMockPayload();
      const signature = 'valid-signature';

      const validationOrder: string[] = [];

      mockWebhookValidator.validateSignature.mockImplementation(() => {
        validationOrder.push('validate');
      });

      mockWebhookClient.processDocusignWebhook.mockImplementation(() => {
        validationOrder.push('forward');
        return Promise.resolve();
      });

      await controller.handleWebhook(mockRequest, mockPayload, signature);

      expect(validationOrder).toEqual(['validate', 'forward']);
    });
  });
});
