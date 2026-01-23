import { Injectable, NestMiddleware, Inject } from '@nestjs/common';
import { Response, NextFunction } from 'express';
import { Logger } from 'winston';
import { RequestWithCorrelationId } from '../types/express-request';
import {
  generateCorrelationId,
  CorrelationIdGenerator,
} from '../utils/correlation-id.generator';
import { sanitizeLog } from '../utils/log-sanitizer';
import { LOGGER_INJECTION_TOKEN } from '../providers/logger.provider';

interface RequestWithUser extends RequestWithCorrelationId {
  user?: { userId: string; email?: string };
  rawBody?: Buffer;
}

@Injectable()
export class HttpLoggingMiddleware implements NestMiddleware {
  constructor(
    @Inject(LOGGER_INJECTION_TOKEN) private readonly logger: Logger,
  ) {}

  use(req: RequestWithUser, res: Response, next: NextFunction) {
    const startTime = Date.now();

    // Add or validate correlation ID
    const incomingCorrelationId =
      (req.headers['x-correlation-id'] as string) ||
      (req.headers['correlation-id'] as string);

    const correlationId =
      incomingCorrelationId &&
      CorrelationIdGenerator.isValid(incomingCorrelationId)
        ? incomingCorrelationId
        : generateCorrelationId();

    req.correlationId = correlationId;
    res.setHeader('X-Correlation-Id', correlationId);

    // Sanitize request body and headers before logging
    // Handle both parsed body and rawBody (for signature validation routes)
    const sanitizedBody = req.body
      ? sanitizeLog(req.body)
      : req.rawBody
        ? '[Raw body available for signature validation]'
        : {};
    const sanitizedHeaders = sanitizeLog(req.headers) as Record<string, any>;
    const sanitizedUrl = sanitizeLog(req.url) as string;

    // Log incoming request
    this.logger.log('info', 'Incoming HTTP request', {
      correlationId,
      method: req.method,
      url: sanitizedUrl,
      path: req.path,
      query: sanitizeLog(req.query) as Record<string, any>,
      headers: sanitizedHeaders,
      body: sanitizedBody,
      userId: req.user?.userId,
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'],
    });

    // Log response when finished
    res.on('finish', () => {
      const duration = Date.now() - startTime;

      const logLevel =
        res.statusCode >= 500
          ? 'error'
          : res.statusCode >= 400
            ? 'warn'
            : 'info';
      this.logger.log(logLevel, 'HTTP response', {
        correlationId,
        method: req.method,
        url: sanitizedUrl,
        path: req.path,
        statusCode: res.statusCode,
        duration: `${duration}ms`,
        userId: req.user?.userId,
        responseSize: res.getHeader('content-length'),
      });
    });

    // Handle errors gracefully
    res.on('error', (error: Error) => {
      const duration = Date.now() - startTime;

      this.logger.log('error', 'HTTP response error', {
        correlationId,
        method: req.method,
        url: sanitizedUrl,
        path: req.path,
        statusCode: res.statusCode,
        duration: `${duration}ms`,
        error: error.message,
        stack: error.stack,
        userId: req.user?.userId,
      });
    });

    next();
  }
}
