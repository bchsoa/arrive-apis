import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@hsoa/hsoa-library-config';
import { LoggerService } from './services/logger.service';
import { CorrelationIdMiddleware } from './middleware/correlation-id.middleware';
import { HttpLoggingMiddleware } from './middleware/http-logging.middleware';
import { LoggerFactory } from './winston/logger.factory';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'LOGGER',
      useFactory: (configService: ConfigService) => {
        const appName = process.env.APP_NAME || 'hsoa-app';
        const logLevel = process.env.LOG_LEVEL || 'info';
        return LoggerFactory(appName, logLevel, configService);
      },
      inject: [ConfigService],
    },
    LoggerService,
    CorrelationIdMiddleware,
    HttpLoggingMiddleware,
  ],
  exports: [
    'LOGGER',
    LoggerService,
    CorrelationIdMiddleware,
    HttpLoggingMiddleware,
  ],
})
export class LoggingModule {}
