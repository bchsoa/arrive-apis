import { HttpLoggingMiddleware } from './http-logging.middleware';
import { Response, NextFunction } from 'express';
import { Logger } from 'winston';
import { RequestWithCorrelationId } from '../types/express-request';

interface RequestWithUser extends RequestWithCorrelationId {
  user?: { id: string; email?: string };
}

describe('HttpLoggingMiddleware', () => {
  let middleware: HttpLoggingMiddleware;
  let mockLogger: jest.Mocked<Logger>;
  let mockRequest: Partial<RequestWithUser>;
  let mockResponse: Partial<Response>;
  let nextFunction: NextFunction;
  let finishCallback: ((this: Response) => void) | undefined;
  let errorCallback: ((this: Response, err: Error) => void) | undefined;

  beforeEach(() => {
    mockLogger = {
      log: jest.fn() as jest.MockedFunction<
        (level: string, message: string, meta?: any) => Logger
      >,
      info: jest.fn() as jest.MockedFunction<
        (message: string, meta?: any) => Logger
      >,
      warn: jest.fn() as jest.MockedFunction<
        (message: string, meta?: any) => Logger
      >,
      error: jest.fn() as jest.MockedFunction<
        (message: string, meta?: any) => Logger
      >,
      debug: jest.fn() as jest.MockedFunction<
        (message: string, meta?: any) => Logger
      >,
    } as unknown as jest.Mocked<Logger>;

    middleware = new HttpLoggingMiddleware(mockLogger);

    mockRequest = {
      method: 'GET',
      url: '/api/test',
      path: '/api/test',
      headers: {},
      query: {},
      body: {},
      ip: '127.0.0.1',
      socket: {
        remoteAddress: '127.0.0.1',
      } as unknown as Partial<RequestWithUser>['socket'],
    };

    mockResponse = {
      statusCode: 200,
      setHeader: jest.fn(),
      getHeader: jest.fn(),
      on: jest.fn((event: string, callback: any) => {
        if (event === 'finish') {
          finishCallback = callback;
        } else if (event === 'error') {
          errorCallback = callback;
        }
        return mockResponse as Response;
      }),
    };

    nextFunction = jest.fn();
    finishCallback = undefined;
    errorCallback = undefined;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('correlation ID handling', () => {
    it('should generate new correlation ID when no header is present', () => {
      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockRequest.correlationId).toBeDefined();
      expect(mockRequest.correlationId).toMatch(/^cid-/);
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'X-Correlation-Id',
        mockRequest.correlationId,
      );
    });

    it('should use incoming correlation ID if valid', () => {
      const validId = 'cid-550e8400-e29b-41d4-a716-446655440000';
      mockRequest.headers = {
        'x-correlation-id': validId,
      };

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockRequest.correlationId).toBe(validId);
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'X-Correlation-Id',
        validId,
      );
    });

    it('should generate new ID if incoming correlation ID is invalid', () => {
      mockRequest.headers = {
        'x-correlation-id': 'invalid-id',
      };

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockRequest.correlationId).toBeDefined();
      expect(mockRequest.correlationId).toMatch(/^cid-/);
      expect(mockRequest.correlationId).not.toBe('invalid-id');
    });
  });

  describe('request logging', () => {
    it('should log incoming request with correlation ID', () => {
      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockLogger.log).toHaveBeenCalledWith(
        'info',
        'Incoming HTTP request',
        expect.objectContaining({
          correlationId: mockRequest.correlationId,
          method: 'GET',
          url: '/api/test',
          path: '/api/test',
          query: {},
          body: {},
          ip: '127.0.0.1',
        }),
      );
    });

    it('should sanitize request body before logging', () => {
      mockRequest.body = {
        username: 'john',
        password: 'secret123',
        email: 'john@test.com',
      };

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      const logCall = (
        mockLogger.log.mock.calls[0] as unknown as [string, string, any]
      )[2];
      expect(logCall.body.password).toBe('[REDACTED_PASSWORD]');
      expect(logCall.body.email).toBe('[REDACTED_EMAIL]');
      expect(logCall.body.username).toBe('john');
    });

    it('should log user information if present', () => {
      mockRequest.user = {
        id: 'user-123',
        email: 'user@test.com',
      };

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockLogger.log).toHaveBeenCalledWith(
        'info',
        'Incoming HTTP request',
        expect.objectContaining({
          userId: 'user-123',
          userEmail: 'user@test.com',
        }),
      );
    });

    it('should log user-agent header', () => {
      mockRequest.headers = {
        'user-agent': 'Mozilla/5.0',
      };

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockLogger.log).toHaveBeenCalledWith(
        'info',
        'Incoming HTTP request',
        expect.objectContaining({
          userAgent: 'Mozilla/5.0',
        }),
      );
    });

    it('should use socket.remoteAddress when req.ip is not available', () => {
      delete (mockRequest as any).ip;
      mockRequest.socket = {
        remoteAddress: '192.168.1.1',
      } as unknown as Partial<RequestWithUser>['socket'];

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockLogger.log).toHaveBeenCalledWith(
        'info',
        'Incoming HTTP request',
        expect.objectContaining({
          ip: '192.168.1.1',
        }),
      );
    });

    it('should handle empty request body', () => {
      mockRequest.body = undefined;

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      const logCall = (
        mockLogger.log.mock.calls[0] as unknown as [string, string, any]
      )[2];
      expect(logCall.body).toEqual({});
    });
  });

  describe('response logging', () => {
    it('should log successful response with info level', () => {
      mockResponse.statusCode = 200;

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      // Simulate response finish
      finishCallback?.call(mockResponse as Response);

      expect(mockLogger.log).toHaveBeenCalledWith(
        'info',
        'HTTP response',
        expect.objectContaining({
          correlationId: mockRequest.correlationId,
          method: 'GET',
          url: '/api/test',
          path: '/api/test',
          statusCode: 200,
          duration: expect.stringMatching(/^\d+ms$/),
        }),
      );
    });

    it('should log 4xx response with warn level', () => {
      mockResponse.statusCode = 404;

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      finishCallback?.call(mockResponse as Response);

      expect(mockLogger.log).toHaveBeenCalledWith(
        'warn',
        'HTTP response',
        expect.objectContaining({
          statusCode: 404,
        }),
      );
    });

    it('should log 5xx response with error level', () => {
      mockResponse.statusCode = 500;

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      finishCallback?.call(mockResponse as Response);

      expect(mockLogger.log).toHaveBeenCalledWith(
        'error',
        'HTTP response',
        expect.objectContaining({
          statusCode: 500,
        }),
      );
    });

    it('should include response duration in milliseconds', () => {
      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      // Simulate delay
      jest.useFakeTimers();
      finishCallback?.call(mockResponse as Response);

      const logCall = mockLogger.log.mock.calls.find(
        (call) =>
          (call as unknown as [string, string, any])[1] === 'HTTP response',
      ) as unknown as [string, string, any] | undefined;
      expect(logCall).toBeDefined();
      expect(logCall![2].duration).toMatch(/^\d+ms$/);
    });

    it('should include content-length if available', () => {
      (mockResponse.getHeader as jest.Mock).mockReturnValue('1234');

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      finishCallback?.call(mockResponse as Response);

      expect(mockLogger.log).toHaveBeenCalledWith(
        'info',
        'HTTP response',
        expect.objectContaining({
          responseSize: '1234',
        }),
      );
    });

    it('should include user information in response log', () => {
      mockRequest.user = {
        id: 'user-123',
        email: 'user@test.com',
      };

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      finishCallback?.call(mockResponse as Response);

      expect(mockLogger.log).toHaveBeenCalledWith(
        'info',
        'HTTP response',
        expect.objectContaining({
          userId: 'user-123',
          userEmail: 'user@test.com',
        }),
      );
    });
  });

  describe('error handling', () => {
    it('should log response errors', () => {
      const error = new Error('Connection lost');

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      errorCallback?.call(mockResponse as Response, error);

      expect(mockLogger.log).toHaveBeenCalledWith(
        'error',
        'HTTP response error',
        expect.objectContaining({
          correlationId: mockRequest.correlationId,
          method: 'GET',
          url: '/api/test',
          path: '/api/test',
          error: 'Connection lost',
          stack: error.stack,
        }),
      );
    });

    it('should include duration in error log', () => {
      const error = new Error('Test error');

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      errorCallback?.call(mockResponse as Response, error);

      expect(mockLogger.log).toHaveBeenCalledWith(
        'error',
        'HTTP response error',
        expect.objectContaining({
          duration: expect.stringMatching(/^\d+ms$/),
        }),
      );
    });

    it('should include user ID in error log', () => {
      const error = new Error('Test error');
      mockRequest.user = { id: 'user-123' };

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      errorCallback?.call(mockResponse as Response, error);

      expect(mockLogger.log).toHaveBeenCalledWith(
        'error',
        'HTTP response error',
        expect.objectContaining({
          userId: 'user-123',
        }),
      );
    });
  });

  describe('middleware chain', () => {
    it('should call next() to continue middleware chain', () => {
      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      expect(nextFunction).toHaveBeenCalledTimes(1);
    });

    it('should register finish event listener', () => {
      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockResponse.on).toHaveBeenCalledWith(
        'finish',
        expect.any(Function),
      );
    });

    it('should register error event listener', () => {
      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockResponse.on).toHaveBeenCalledWith(
        'error',
        expect.any(Function),
      );
    });
  });

  describe('edge cases', () => {
    it('should handle requests without user', () => {
      mockRequest.user = undefined;

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      const logCall = (
        mockLogger.log.mock.calls[0] as unknown as [string, string, any]
      )[2];
      expect(logCall.userId).toBeUndefined();
      expect(logCall.userEmail).toBeUndefined();
    });

    it('should handle user without email', () => {
      mockRequest.user = { id: 'user-123' };

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      const logCall = (
        mockLogger.log.mock.calls[0] as unknown as [string, string, any]
      )[2];
      expect(logCall.userId).toBe('user-123');
      expect(logCall.userEmail).toBeUndefined();
    });

    it('should handle missing query params', () => {
      mockRequest.query = undefined;

      middleware.use(
        mockRequest as RequestWithUser,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockLogger.log).toHaveBeenCalledWith(
        'info',
        'Incoming HTTP request',
        expect.objectContaining({
          query: {},
        }),
      );
    });
  });
});
