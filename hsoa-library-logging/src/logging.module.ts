import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@hsoa/hsoa-library-config';
import { LoggerService } from './services/logger.service';
import { CorrelationIdMiddleware } from './middleware/correlation-id.middleware';
import { HttpLoggingMiddleware } from './middleware/http-logging.middleware';
import { loggerProvider } from './providers/logger.provider';
@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    loggerProvider,
    LoggerService,
    CorrelationIdMiddleware,
    HttpLoggingMiddleware,
  ],
  exports: [
    loggerProvider,
    LoggerService,
    CorrelationIdMiddleware,
    HttpLoggingMiddleware,
  ],
})
export class LoggingModule {}
