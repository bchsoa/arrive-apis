import {
  Injectable,
  LoggerService as NestLoggerService,
  Inject,
} from '@nestjs/common';
import { LOGGER_INJECTION_TOKEN } from '../providers/logger.provider';
import { Logger } from 'winston';

@Injectable()
export class LoggerService implements NestLoggerService {
  constructor(
    @Inject(LOGGER_INJECTION_TOKEN) private readonly logger: Logger,
  ) {}

  log(message: string, context?: string) {
    this.info(message, context);
  }

  info(message: string, context?: string) {
    this.logger.log('info', message, { context });
  }

  error(message: string, trace?: string, context?: string) {
    this.logger.log('error', message, { trace, context });
  }

  warn(message: string, context?: string) {
    this.logger.log('warn', message, { context });
  }

  debug(message: string, context?: string) {
    this.logger.log('debug', message, { context });
  }

  verbose(message: string, context?: string) {
    this.logger.log('verbose', message, { context });
  }

  /**
   * Custom method to log with correlation ID and additional metadata
   */
  logWithCorrelation(
    level: string,
    message: string,
    correlationId?: string,
    meta?: Record<string, unknown>,
  ) {
    this.logger.log(level, message, { correlationId, ...meta });
  }

  /**
   * Log with structured metadata
   */
  logWithMeta(level: string, message: string, meta?: Record<string, unknown>) {
    this.logger.log(level, message, meta);
  }
}
