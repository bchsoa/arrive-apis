import { MiddlewareConsumer } from '@nestjs/common';
import { AppModule } from './app.module';
import {
  CorrelationIdMiddleware,
  HttpLoggingMiddleware,
} from '@hsoa/hsoa-library-logging';

describe('AppModule', () => {
  let appModule: AppModule;
  let mockMiddlewareConsumer: {
    apply: jest.Mock;
    forRoutes: jest.Mock;
  };

  beforeEach(() => {
    // Create mock middleware consumer with chainable methods
    mockMiddlewareConsumer = {
      apply: jest.fn().mockReturnThis(),
      forRoutes: jest.fn().mockReturnThis(),
    };

    // Manually instantiate AppModule to test the configure method
    appModule = new AppModule();
  });

  it('should be defined', () => {
    expect(appModule).toBeDefined();
  });

  describe('configure', () => {
    it('should apply CorrelationIdMiddleware and HttpLoggingMiddleware', () => {
      appModule.configure(
        mockMiddlewareConsumer as unknown as MiddlewareConsumer,
      );

      expect(mockMiddlewareConsumer.apply).toHaveBeenCalledWith(
        CorrelationIdMiddleware,
        HttpLoggingMiddleware,
      );
    });

    it('should apply middlewares to all routes', () => {
      appModule.configure(
        mockMiddlewareConsumer as unknown as MiddlewareConsumer,
      );

      expect(mockMiddlewareConsumer.forRoutes).toHaveBeenCalledWith('*');
    });

    it('should chain middleware configuration correctly', () => {
      appModule.configure(
        mockMiddlewareConsumer as unknown as MiddlewareConsumer,
      );

      // Verify the chainable pattern worked
      expect(mockMiddlewareConsumer.apply).toHaveBeenCalledTimes(1);
      expect(mockMiddlewareConsumer.forRoutes).toHaveBeenCalledTimes(1);
    });

    it('should apply both middlewares in sequence', () => {
      appModule.configure(
        mockMiddlewareConsumer as unknown as MiddlewareConsumer,
      );

      // Verify CorrelationIdMiddleware is first, HttpLoggingMiddleware is second
      const middlewares = mockMiddlewareConsumer.apply.mock.calls[0] as [
        typeof CorrelationIdMiddleware,
        typeof HttpLoggingMiddleware,
      ];
      const [firstMiddleware, secondMiddleware] = middlewares;

      expect(firstMiddleware).toBe(CorrelationIdMiddleware);
      expect(secondMiddleware).toBe(HttpLoggingMiddleware);
    });
  });
});
