/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { AxiosError } from 'axios';

/**
 * Logger interface for microservice error handling
 */
export interface MicroserviceErrorLogger {
  warn: (message: string, context?: string) => void;
  error: (message: string, stack?: string, context?: string) => void;
}

/**
 * Context for enhanced microservice error handling
 */
export interface MicroserviceErrorContext {
  /**
   * Description of the operation being performed (e.g., "User lookup", "Agent creation")
   */
  operation?: string;
  /**
   * Identifier for the resource being accessed (e.g., user ID, transaction ID)
   */
  resourceId?: string;
  /**
   * User-friendly error message to return
   */
  userMessage?: string;
  /**
   * Logger instance for recording errors
   */
  logger?: MicroserviceErrorLogger;
  /**
   * Context name for logging (e.g., service name)
   */
  logContext?: string;
  /**
   * Custom handler for 404 Not Found errors
   */
  handleNotFound?: () => never;
  /**
   * Custom handler for 400 Bad Request errors
   */
  handleBadRequest?: () => never;
  /**
   * Custom handler for 401 Unauthorized errors
   */
  handleUnauthorized?: () => never;
  /**
   * Custom handler for 403 Forbidden errors
   */
  handleForbidden?: () => never;
  /**
   * Custom handler for 409 Conflict errors
   */
  handleConflict?: () => never;
}

/**
 * Enhanced error handler for microservice HTTP client calls with logging and custom handlers
 *
 * @param error - The error caught from an HTTP client call
 * @param context - Either a string (for backward compatibility) or context object with custom handlers and logging
 * @throws HttpException - Appropriate NestJS exception based on the error type
 *
 * @example
 * // Simple usage (backward compatible)
 * handleMicroserviceError(error, 'User not found');
 *
 * @example
 * // Enhanced usage with logging and custom handlers
 * handleMicroserviceError(error, {
 *   operation: 'User lookup',
 *   resourceId: userId,
 *   userMessage: 'Failed to retrieve user information',
 *   logger: this.logger,
 *   logContext: ProfileService.name,
 *   handleNotFound: () => {
 *     this.logger.warn(`User ${userId} not found`, ProfileService.name);
 *     throw new NotFoundException('User not found');
 *   },
 * });
 */
export function handleMicroserviceError(
  error: any,
  context?: string | MicroserviceErrorContext,
): never {
  // Backward compatibility: if context is a string, use legacy behavior
  if (typeof context === 'string') {
    return handleMicroserviceErrorLegacy(error, context);
  }

  const ctx = context || {};
  const userMessage = ctx.userMessage || 'An unexpected error occurred';

  // Handle Axios HTTP errors
  if (isAxiosError(error)) {
    const status = error.response?.status || 500;
    const responseData = error.response?.data as any;
    const responseMessage = responseData?.message || error.message;

    // Custom handlers for specific status codes
    if (status === 404 && ctx.handleNotFound) {
      return ctx.handleNotFound();
    }
    if (status === 400 && ctx.handleBadRequest) {
      return ctx.handleBadRequest();
    }
    if (status === 401 && ctx.handleUnauthorized) {
      return ctx.handleUnauthorized();
    }
    if (status === 403 && ctx.handleForbidden) {
      return ctx.handleForbidden();
    }
    if (status === 409 && ctx.handleConflict) {
      return ctx.handleConflict();
    }

    // Logging with context
    if (ctx.logger && ctx.operation && ctx.resourceId) {
      const logLevel = status >= 500 ? 'error' : 'warn';
      const logMessage = `${ctx.operation} failed for ${ctx.resourceId}: ${error.message}`;

      if (logLevel === 'error') {
        ctx.logger.error(logMessage, error.stack, ctx.logContext);
      } else {
        ctx.logger.warn(logMessage, ctx.logContext);
      }
    }

    // Status code mapping
    const message = ctx.userMessage || responseMessage;
    switch (status) {
      case 400:
        throw new BadRequestException(message);
      case 401:
        throw new UnauthorizedException(message);
      case 403:
        throw new ForbiddenException(message);
      case 404:
        throw new NotFoundException(message);
      case 409:
        throw new ConflictException(message);
      case 500:
      case 502:
      case 503:
      case 504:
        // Convert server errors to 503 Service Unavailable for better client handling
        throw new HttpException(message, 503);
      default:
        throw new HttpException(message, status);
    }
  }

  // If it's already a NestJS HttpException, re-throw it
  if (error instanceof HttpException) {
    throw error;
  }

  // Handle unexpected errors
  if (ctx.logger && ctx.operation) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    ctx.logger.error(
      `Unexpected error in ${ctx.operation}: ${errorMessage}`,
      error instanceof Error ? error.stack : undefined,
      ctx.logContext,
    );
  }

  throw new HttpException(userMessage, 500);
}

/**
 * Legacy implementation for backward compatibility
 * @deprecated Use the enhanced version with MicroserviceErrorContext instead
 */
function handleMicroserviceErrorLegacy(
  error: any,
  defaultMessage?: string,
): never {
  // Handle Axios HTTP errors
  if (isAxiosError(error)) {
    const status = error.response?.status;
    const responseData = error.response?.data as any;
    const responseMessage = responseData?.message || error.message;
    const message = defaultMessage || responseMessage;

    switch (status) {
      case 400:
        throw new BadRequestException(message);
      case 401:
        throw new UnauthorizedException(message);
      case 403:
        throw new ForbiddenException(message);
      case 404:
        throw new NotFoundException(message);
      case 409:
        throw new ConflictException(message);
      case 500:
      case 502:
      case 503:
      case 504:
        throw new InternalServerErrorException(
          'Upstream service error: ' + message,
        );
      default:
        throw new HttpException(message, status || 500);
    }
  }

  // If it's already a NestJS HttpException, re-throw it
  if (error instanceof HttpException) {
    throw error;
  }

  // Handle unexpected errors
  const message = defaultMessage || 'An unexpected error occurred';
  throw new InternalServerErrorException(message);
}

/**
 * Type guard to check if an error is an AxiosError
 */
function isAxiosError(error: any): error is AxiosError {
  return error.isAxiosError === true;
}

/**
 * Wraps an async microservice call with automatic error handling
 *
 * @param fn - Async function that calls a microservice
 * @param errorMessage - Optional custom error message
 * @returns The result of the function call
 *
 * @example
 * const transaction = await withMicroserviceErrorHandling(
 *   () => this.transactionClient.findOne(id),
 *   `Transaction ${id} not found`
 * );
 */
export async function withMicroserviceErrorHandling<T>(
  fn: () => Promise<T>,
  errorMessage?: string,
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    handleMicroserviceError(error, errorMessage);
  }
}
