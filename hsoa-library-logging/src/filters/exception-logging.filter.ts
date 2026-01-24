import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Logger } from 'winston';
import { RequestWithCorrelationId } from '../types/express-request';
import { sanitizeLog } from '../utils/log-sanitizer';
import { LOGGER_INJECTION_TOKEN } from '../providers/logger.provider';

interface RequestWithUser extends Request {
  user?: { userId: string };
  correlationId?: string;
}

@Catch()
export class ExceptionLoggingFilter implements ExceptionFilter {
  constructor(
    @Inject(LOGGER_INJECTION_TOKEN) private readonly logger: Logger,
  ) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithCorrelationId>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    // Get the response - could be a string or an object
    const exceptionResponse =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal server error';

    let message = 'Internal server error';
    if (typeof exceptionResponse === 'string') {
      message = exceptionResponse;
    } else if (
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null &&
      'message' in exceptionResponse &&
      typeof exceptionResponse.message === 'string'
    ) {
      message = exceptionResponse.message;
    }

    // Sanitize the full exception response if it's an object
    const sanitizedExceptionResponse =
      typeof exceptionResponse === 'object'
        ? sanitizeLog(exceptionResponse)
        : exceptionResponse;

    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message,
      correlationId: request.correlationId,
    };

    // Type the request properly
    const typedRequest = request as RequestWithUser;

    // Safely clone body and query, handling circular references
    let safeBody: Record<string, unknown> = {};
    let safeQuery: Record<string, unknown> = {};

    try {
      safeBody = typedRequest.body
        ? (JSON.parse(JSON.stringify(typedRequest.body)) as Record<
            string,
            unknown
          >)
        : {};
    } catch {
      // Handle circular references or other serialization errors
      safeBody = { error: 'Unable to serialize body (circular reference)' };
    }

    try {
      safeQuery = typedRequest.query
        ? (JSON.parse(JSON.stringify(typedRequest.query)) as Record<
            string,
            unknown
          >)
        : {};
    } catch {
      // Handle circular references or other serialization errors
      safeQuery = { error: 'Unable to serialize query (circular reference)' };
    }

    // Log the exception with context
    this.logger.error('HTTP Exception', {
      correlationId: typedRequest.correlationId,
      statusCode: status,
      method: typedRequest.method,
      url: typedRequest.url,
      path: typedRequest.url,
      errorMessage: message,
      message,
      exceptionResponse: sanitizedExceptionResponse,
      stack: exception instanceof Error ? exception.stack : undefined,
      userId: typedRequest.user?.userId,
      body: sanitizeLog(safeBody) as Record<string, any>,
      query: sanitizeLog(safeQuery) as Record<string, any>,
      headers: sanitizeLog(typedRequest.headers) as Record<string, any>,
    });

    response.status(status).json(errorResponse);
  }
}
