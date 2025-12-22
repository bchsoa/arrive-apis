import { CorrelationIdMiddleware } from './correlation-id.middleware';
import { Response, NextFunction } from 'express';
import { RequestWithCorrelationId } from '../types/express-request';
import { CorrelationIdGenerator } from '../utils/correlation-id.generator';

describe('CorrelationIdMiddleware', () => {
  let middleware: CorrelationIdMiddleware;
  let mockRequest: Partial<RequestWithCorrelationId>;
  let mockResponse: Partial<Response>;
  let nextFunction: NextFunction;

  beforeEach(() => {
    middleware = new CorrelationIdMiddleware();

    mockRequest = {
      headers: {},
    };

    mockResponse = {
      setHeader: jest.fn(),
    };

    nextFunction = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('use', () => {
    it('should generate new correlation ID when no header is present', () => {
      middleware.use(
        mockRequest as RequestWithCorrelationId,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockRequest.correlationId).toBeDefined();
      expect(mockRequest.correlationId).toMatch(/^cid-/);
      expect(CorrelationIdGenerator.isValid(mockRequest.correlationId!)).toBe(
        true,
      );
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'X-Correlation-Id',
        mockRequest.correlationId,
      );
      expect(nextFunction).toHaveBeenCalledTimes(1);
    });

    it('should use incoming x-correlation-id header if valid', () => {
      const validId = CorrelationIdGenerator.generate();
      mockRequest.headers = {
        'x-correlation-id': validId,
      };

      middleware.use(
        mockRequest as RequestWithCorrelationId,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockRequest.correlationId).toBe(validId);
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'X-Correlation-Id',
        validId,
      );
      expect(nextFunction).toHaveBeenCalledTimes(1);
    });

    it('should use incoming correlation-id header if valid', () => {
      const validId = CorrelationIdGenerator.generate();
      mockRequest.headers = {
        'correlation-id': validId,
      };

      middleware.use(
        mockRequest as RequestWithCorrelationId,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockRequest.correlationId).toBe(validId);
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'X-Correlation-Id',
        validId,
      );
      expect(nextFunction).toHaveBeenCalledTimes(1);
    });

    it('should prefer x-correlation-id over correlation-id header', () => {
      const xCorrId = CorrelationIdGenerator.generate();
      const corrId = CorrelationIdGenerator.generate();

      mockRequest.headers = {
        'x-correlation-id': xCorrId,
        'correlation-id': corrId,
      };

      middleware.use(
        mockRequest as RequestWithCorrelationId,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockRequest.correlationId).toBe(xCorrId);
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'X-Correlation-Id',
        xCorrId,
      );
    });

    it('should generate new ID when incoming correlation ID is invalid', () => {
      mockRequest.headers = {
        'x-correlation-id': 'invalid-id-format',
      };

      middleware.use(
        mockRequest as RequestWithCorrelationId,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockRequest.correlationId).toBeDefined();
      expect(mockRequest.correlationId).toMatch(/^cid-/);
      expect(mockRequest.correlationId).not.toBe('invalid-id-format');
      expect(CorrelationIdGenerator.isValid(mockRequest.correlationId!)).toBe(
        true,
      );
      expect(nextFunction).toHaveBeenCalledTimes(1);
    });

    it('should generate new ID when incoming correlation ID has wrong prefix', () => {
      const wrongPrefixId =
        'xyz-' + CorrelationIdGenerator.generate().substring(4);
      mockRequest.headers = {
        'x-correlation-id': wrongPrefixId,
      };

      middleware.use(
        mockRequest as RequestWithCorrelationId,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockRequest.correlationId).toBeDefined();
      expect(mockRequest.correlationId).toMatch(/^cid-/);
      expect(mockRequest.correlationId).not.toBe(wrongPrefixId);
    });

    it('should generate new ID when incoming correlation ID has wrong length', () => {
      mockRequest.headers = {
        'x-correlation-id': 'cid-123',
      };

      middleware.use(
        mockRequest as RequestWithCorrelationId,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockRequest.correlationId).toBeDefined();
      expect(mockRequest.correlationId).toMatch(/^cid-/);
      expect(mockRequest.correlationId).not.toBe('cid-123');
      expect(mockRequest.correlationId?.length).toBe(40);
    });

    it('should set X-Correlation-Id response header', () => {
      middleware.use(
        mockRequest as RequestWithCorrelationId,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'X-Correlation-Id',
        mockRequest.correlationId,
      );
    });

    it('should call next() to continue middleware chain', () => {
      middleware.use(
        mockRequest as RequestWithCorrelationId,
        mockResponse as Response,
        nextFunction,
      );

      expect(nextFunction).toHaveBeenCalledTimes(1);
      expect(nextFunction).toHaveBeenCalledWith();
    });

    it('should handle empty string correlation ID', () => {
      mockRequest.headers = {
        'x-correlation-id': '',
      };

      middleware.use(
        mockRequest as RequestWithCorrelationId,
        mockResponse as Response,
        nextFunction,
      );

      expect(mockRequest.correlationId).toBeDefined();
      expect(mockRequest.correlationId).toMatch(/^cid-/);
      expect(CorrelationIdGenerator.isValid(mockRequest.correlationId!)).toBe(
        true,
      );
    });

    it('should generate unique correlation IDs across multiple requests', () => {
      const ids = new Set<string>();

      for (let i = 0; i < 10; i++) {
        const req: Partial<RequestWithCorrelationId> = { headers: {} };
        const res: Partial<Response> = { setHeader: jest.fn() };
        const next = jest.fn();

        middleware.use(req as RequestWithCorrelationId, res as Response, next);

        ids.add(req.correlationId!);
      }

      expect(ids.size).toBe(10);
    });
  });
});
