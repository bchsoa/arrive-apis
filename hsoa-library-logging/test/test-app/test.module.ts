import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { TestController } from './test.controller';
import { TestService } from './test.service';
import { CorrelationIdMiddleware } from '../../src/middleware/correlation-id.middleware';
import { HttpLoggingMiddleware } from '../../src/middleware/http-logging.middleware';
import { LoggerService } from '../../src/services/logger.service';

// Create a mock logger factory that tests can override
export const createMockLogger = () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn(),
});

@Module({
  controllers: [TestController],
  providers: [
    TestService,
    LoggerService,
    {
      provide: 'LOGGER',
      useFactory: createMockLogger,
    },
  ],
})
export class TestAppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, HttpLoggingMiddleware)
      .forRoutes('*');
  }
}
