import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { MicroserviceErrorResponse } from './microservice-error.model';
import { MicroserviceErrorLogger } from './microservice-error.handler';

/**
 * Request interface with optional correlation ID
 */
interface RequestWithCorrelationId extends Request {
  correlationId?: string;
}

/**
 * Configuration options for GlobalExceptionFilter
 */
export interface GlobalExceptionFilterOptions {
  /**
   * Name of the service (used in error responses)
   */
  serviceName: string;

  /**
   * Optional logger for error logging
   */
  logger?: MicroserviceErrorLogger;

  /**
   * Whether to include stack traces in response (default: false in production)
   */
  includeStackTrace?: boolean;
}

/**
 * Global exception filter that transforms all exceptions into standardized
 * MicroserviceErrorResponse format.
 *
 * Features:
 * - Catches all exceptions across the microservice
 * - Transforms to MicroserviceErrorResponse format
 * - Parses and formats validation errors from class-validator
 * - Logs errors with full context
 * - Supports error chaining from downstream services
 * - Adds request correlation IDs for distributed tracing
 *
 * @example
 * // In main.ts
 * app.useGlobalFilters(
 *   new GlobalExceptionFilter({
 *     serviceName: 'hsoa-microservice-brokerage',
 *     logger: app.get(LoggerService),
 *   })
 * );
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly serviceName: string;
  private readonly logger?: MicroserviceErrorLogger;
  private readonly includeStackTrace: boolean;

  constructor(options: GlobalExceptionFilterOptions) {
    this.serviceName = options.serviceName;
    this.logger = options.logger;
    this.includeStackTrace =
      options.includeStackTrace ?? process.env.NODE_ENV !== 'production';
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithCorrelationId>();

    // Determine status code
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    // Build the standardized error response
    const errorResponse = this.buildErrorResponse(exception, status, request);

    // Log the error
    this.logError(exception, errorResponse, request);

    // Send the response
    response.status(status).json(errorResponse);
  }

  /**
   * Builds a standardized MicroserviceErrorResponse from the exception
   */
  private buildErrorResponse(
    exception: unknown,
    status: number,
    request: RequestWithCorrelationId,
  ): MicroserviceErrorResponse {
    let message = 'Internal server error';
    let errorName = 'InternalServerErrorException';
    let validationErrors: MicroserviceErrorResponse['validationErrors'];
    let cause: MicroserviceErrorResponse['cause'];
    let originalError: string | undefined;

    if (exception instanceof HttpException) {
      const exceptionResponse = exception.getResponse();
      errorName = exception.constructor.name;

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object' && exceptionResponse) {
        const responseObj = exceptionResponse as any;

        // Extract message
        if (typeof responseObj.message === 'string') {
          message = responseObj.message;
        } else if (Array.isArray(responseObj.message)) {
          // class-validator returns an array of messages
          message = responseObj.message.join('; ');
        }

        // Parse validation errors from class-validator
        if (Array.isArray(responseObj.message)) {
          validationErrors = this.parseValidationErrors(responseObj.message);
        }

        // Preserve error chain from downstream services
        if (responseObj.cause) {
          cause = responseObj.cause;
        }

        // Preserve original error message
        if (responseObj.originalError) {
          originalError = responseObj.originalError;
        }

        // If this exception already has validation errors structured
        if (responseObj.validationErrors) {
          validationErrors = responseObj.validationErrors;
        }
      }
    } else if (exception instanceof Error) {
      message = exception.message;
      errorName = exception.constructor.name;
      originalError = exception.message;
    }

    const errorResponse: MicroserviceErrorResponse = {
      statusCode: status,
      message,
      error: errorName,
      timestamp: new Date().toISOString(),
      path: request.url,
      service: this.serviceName,
      requestId: request.correlationId,
    };

    // Add optional fields only if they exist
    if (validationErrors) {
      errorResponse.validationErrors = validationErrors;
    }
    if (cause) {
      errorResponse.cause = cause;
    }
    if (originalError && originalError !== message) {
      errorResponse.originalError = originalError;
    }

    return errorResponse;
  }

  /**
   * Parses class-validator error messages into structured validation errors
   */
  private parseValidationErrors(
    messages: any[],
  ): MicroserviceErrorResponse['validationErrors'] {
    // class-validator typically returns messages like:
    // "property must be a string"
    // "property should not be empty"
    // We'll try to parse these into structured format

    const validationErrors: NonNullable<
      MicroserviceErrorResponse['validationErrors']
    > = [];

    for (const msg of messages) {
      if (typeof msg === 'string') {
        // Try to extract property name from message
        // Format: "propertyName <constraint description>"
        const match = msg.match(/^(\w+)\s+(.+)$/);
        if (match) {
          validationErrors.push({
            property: match[1],
            constraints: {
              validation: match[2],
            },
          });
        } else {
          // Fallback: use entire message
          validationErrors.push({
            property: 'unknown',
            constraints: {
              validation: msg,
            },
          });
        }
      } else if (typeof msg === 'object' && msg.property && msg.constraints) {
        // If already structured (from nested validation)
        validationErrors.push(msg);
      }
    }

    return validationErrors.length > 0 ? validationErrors : undefined;
  }

  /**
   * Logs the error with full context
   */
  private logError(
    exception: unknown,
    errorResponse: MicroserviceErrorResponse,
    request: RequestWithCorrelationId,
  ): void {
    if (!this.logger) {
      return;
    }

    const logLevel = errorResponse.statusCode >= 500 ? 'error' : 'warn';
    const logMessage = `${request.method} ${request.url} - ${errorResponse.statusCode} ${errorResponse.message}`;

    const logContext = {
      service: this.serviceName,
      correlationId: request.correlationId,
      statusCode: errorResponse.statusCode,
      method: request.method,
      url: request.url,
      path: request.url,
      errorName: errorResponse.error,
      message: errorResponse.message,
      validationErrors: errorResponse.validationErrors,
      cause: errorResponse.cause,
      stack:
        this.includeStackTrace && exception instanceof Error
          ? exception.stack
          : undefined,
    };

    if (logLevel === 'error') {
      this.logger.error(
        logMessage,
        JSON.stringify(logContext, null, 2),
        this.serviceName,
      );
    } else {
      this.logger.warn(logMessage, this.serviceName);
    }

    // Log validation errors in a readable format
    if (errorResponse.validationErrors?.length && this.logger) {
      this.logger.warn('Validation Errors:', this.serviceName);
      errorResponse.validationErrors.forEach((ve) => {
        const constraints = Object.values(ve.constraints).join(', ');
        this.logger!.warn(
          `  - ${ve.property}: ${constraints}`,
          this.serviceName,
        );
      });
    }
  }
}
