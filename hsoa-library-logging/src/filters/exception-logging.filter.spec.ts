import { ExceptionLoggingFilter } from './exception-logging.filter';
import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response } from 'express';
import { Logger } from 'winston';
import { RequestWithCorrelationId } from '../types/express-request';

interface RequestWithUser extends RequestWithCorrelationId {
  user?: { userId: string; email?: string };
}

describe('ExceptionLoggingFilter', () => {
  let filter: ExceptionLoggingFilter;
  let mockLogger: jest.Mocked<Logger>;
  let mockArgumentsHost: jest.Mocked<ArgumentsHost>;
  let mockRequest: Partial<RequestWithUser>;
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    mockLogger = {
      error: jest.fn() as jest.MockedFunction<
        (message: string, meta?: any) => Logger
      >,
      warn: jest.fn() as jest.MockedFunction<
        (message: string, meta?: any) => Logger
      >,
      info: jest.fn() as jest.MockedFunction<
        (message: string, meta?: any) => Logger
      >,
      debug: jest.fn() as jest.MockedFunction<
        (message: string, meta?: any) => Logger
      >,
    } as unknown as jest.Mocked<Logger>;

    filter = new ExceptionLoggingFilter(mockLogger);

    mockRequest = {
      url: '/api/test',
      method: 'POST',
      correlationId: 'cid-550e8400-e29b-41d4-a716-446655440000',
      body: { username: 'test' },
      query: { filter: 'active' },
      user: undefined,
    };

    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    const mockHttpContext = {
      getRequest: jest.fn().mockReturnValue(mockRequest),
      getResponse: jest.fn().mockReturnValue(mockResponse),
    };

    mockArgumentsHost = {
      switchToHttp: jest.fn().mockReturnValue(mockHttpContext),
      getArgByIndex: jest.fn(),
      getArgs: jest.fn(),
      getType: jest.fn(),
      switchToRpc: jest.fn(),
      switchToWs: jest.fn(),
    } as unknown as jest.Mocked<ArgumentsHost>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('catch', () => {
    it('should handle HttpException and return correct status', () => {
      const exception = new HttpException('Not Found', HttpStatus.NOT_FOUND);

      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: HttpStatus.NOT_FOUND,
          message: 'Not Found',
          path: '/api/test',
          method: 'POST',
          correlationId: 'cid-550e8400-e29b-41d4-a716-446655440000',
          timestamp: expect.any(String),
        }),
      );
    });

    it('should handle non-HttpException and return 500', () => {
      const exception = new Error('Database connection failed');

      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.status).toHaveBeenCalledWith(
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Internal server error',
        }),
      );
    });

    it('should log exception with correlation ID', () => {
      const exception = new HttpException(
        'Bad Request',
        HttpStatus.BAD_REQUEST,
      );

      filter.catch(exception, mockArgumentsHost);

      expect(mockLogger.error).toHaveBeenCalledWith(
        'HTTP Exception',
        expect.objectContaining({
          correlationId: 'cid-550e8400-e29b-41d4-a716-446655440000',
          statusCode: HttpStatus.BAD_REQUEST,
          method: 'POST',
          url: '/api/test',
          message: 'Bad Request',
        }),
      );
    });

    it('should include stack trace in error log', () => {
      const exception = new Error('Test error');

      filter.catch(exception, mockArgumentsHost);

      expect(mockLogger.error).toHaveBeenCalledWith(
        'HTTP Exception',
        expect.objectContaining({
          stack: exception.stack,
        }),
      );
    });

    it('should include request body in error log', () => {
      const exception = new HttpException(
        'Validation Error',
        HttpStatus.BAD_REQUEST,
      );
      mockRequest.body = { username: 'test', email: 'test@example.com' };

      filter.catch(exception, mockArgumentsHost);

      expect(mockLogger.error).toHaveBeenCalledWith(
        'HTTP Exception',
        expect.objectContaining({
          body: { username: 'test', email: '[REDACTED_EMAIL]' },
        }),
      );
    });

    it('should include query params in error log', () => {
      const exception = new HttpException(
        'Bad Request',
        HttpStatus.BAD_REQUEST,
      );
      mockRequest.query = { filter: 'active', page: '1' };

      filter.catch(exception, mockArgumentsHost);

      expect(mockLogger.error).toHaveBeenCalledWith(
        'HTTP Exception',
        expect.objectContaining({
          query: { filter: 'active', page: '1' },
        }),
      );
    });

    it('should include user ID when present', () => {
      const exception = new HttpException('Forbidden', HttpStatus.FORBIDDEN);
      mockRequest.user = { userId: 'user-123' };

      filter.catch(exception, mockArgumentsHost);

      expect(mockLogger.error).toHaveBeenCalledWith(
        'HTTP Exception',
        expect.objectContaining({
          userId: 'user-123',
        }),
      );
    });

    it('should handle request without user', () => {
      const exception = new HttpException(
        'Unauthorized',
        HttpStatus.UNAUTHORIZED,
      );
      mockRequest.user = undefined;

      filter.catch(exception, mockArgumentsHost);

      const logCall = (
        mockLogger.error.mock.calls[0] as unknown as [string, any]
      )[1];
      expect(logCall.userId).toBeUndefined();
    });

    it('should handle request without body', () => {
      const exception = new HttpException(
        'Bad Request',
        HttpStatus.BAD_REQUEST,
      );
      mockRequest.body = undefined;

      filter.catch(exception, mockArgumentsHost);

      expect(mockLogger.error).toHaveBeenCalledWith(
        'HTTP Exception',
        expect.objectContaining({
          body: {},
        }),
      );
    });

    it('should handle request without query', () => {
      const exception = new HttpException(
        'Bad Request',
        HttpStatus.BAD_REQUEST,
      );
      mockRequest.query = undefined;

      filter.catch(exception, mockArgumentsHost);

      expect(mockLogger.error).toHaveBeenCalledWith(
        'HTTP Exception',
        expect.objectContaining({
          query: {},
        }),
      );
    });

    it('should return timestamp in ISO format', () => {
      const exception = new HttpException('Test', HttpStatus.BAD_REQUEST);
      const beforeTime = new Date().toISOString();

      filter.catch(exception, mockArgumentsHost);

      const afterTime = new Date().toISOString();
      const responseCall = (mockResponse.json as jest.Mock).mock
        .calls[0][0] as {
        timestamp: string;
      };

      expect(responseCall.timestamp).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
      );
      expect(responseCall.timestamp >= beforeTime).toBe(true);
      expect(responseCall.timestamp <= afterTime).toBe(true);
    });

    it('should handle different HTTP status codes', () => {
      const testCases = [
        {
          exception: new HttpException('OK', HttpStatus.OK),
          expectedStatus: HttpStatus.OK,
        },
        {
          exception: new HttpException('Created', HttpStatus.CREATED),
          expectedStatus: HttpStatus.CREATED,
        },
        {
          exception: new HttpException('Bad Request', HttpStatus.BAD_REQUEST),
          expectedStatus: HttpStatus.BAD_REQUEST,
        },
        {
          exception: new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED),
          expectedStatus: HttpStatus.UNAUTHORIZED,
        },
        {
          exception: new HttpException('Forbidden', HttpStatus.FORBIDDEN),
          expectedStatus: HttpStatus.FORBIDDEN,
        },
        {
          exception: new HttpException('Not Found', HttpStatus.NOT_FOUND),
          expectedStatus: HttpStatus.NOT_FOUND,
        },
        {
          exception: new HttpException(
            'Internal Server Error',
            HttpStatus.INTERNAL_SERVER_ERROR,
          ),
          expectedStatus: HttpStatus.INTERNAL_SERVER_ERROR,
        },
      ];

      testCases.forEach(({ exception, expectedStatus }) => {
        jest.clearAllMocks();
        filter.catch(exception, mockArgumentsHost);
        expect(mockResponse.status).toHaveBeenCalledWith(expectedStatus);
      });
    });

    it('should handle unknown exception types', () => {
      const exception = { message: 'Something went wrong' };

      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.status).toHaveBeenCalledWith(
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
      expect(mockLogger.error).toHaveBeenCalledWith(
        'HTTP Exception',
        expect.objectContaining({
          message: 'Internal server error',
          stack: undefined,
        }),
      );
    });

    it('should handle exception without correlation ID', () => {
      const exception = new HttpException('Error', HttpStatus.BAD_REQUEST);
      mockRequest.correlationId = undefined;

      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          correlationId: undefined,
        }),
      );
    });

    it('should properly serialize request body and query', () => {
      const exception = new HttpException('Error', HttpStatus.BAD_REQUEST);
      mockRequest.body = { nested: { value: 123 }, array: [1, 2, 3] };
      mockRequest.query = { filter: 'test' };

      filter.catch(exception, mockArgumentsHost);

      expect(mockLogger.error).toHaveBeenCalledWith(
        'HTTP Exception',
        expect.objectContaining({
          body: { nested: { value: 123 }, array: ['', '', ''] },
          query: { filter: 'test' },
        }),
      );
    });

    it('should handle circular references in request body', () => {
      const exception = new HttpException('Error', HttpStatus.BAD_REQUEST);
      interface CircularObject {
        name: string;
        self?: CircularObject;
      }
      const circularObj: CircularObject = { name: 'test' };
      circularObj.self = circularObj;
      mockRequest.body = circularObj;

      // Should not throw error
      expect(() => filter.catch(exception, mockArgumentsHost)).not.toThrow();
    });
  });
});
