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
 * Handles errors from microservice HTTP client calls and transforms them
 * into appropriate NestJS HTTP exceptions.
 *
 * @param error - The error caught from an HTTP client call
 * @param defaultMessage - Optional default message if no specific message is available
 * @throws HttpException - Appropriate NestJS exception based on the error type
 */
export function handleMicroserviceError(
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
        // Pass through the error with original status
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
