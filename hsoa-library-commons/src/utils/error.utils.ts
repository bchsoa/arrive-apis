/**
 * Safely extracts an error message from an unknown error value
 * Handles Error instances, objects with message property, and primitives
 *
 * @param error - The error value to extract a message from
 * @returns The error message as a string
 *
 * @example
 * try {
 *   // some operation
 * } catch (error) {
 *   const message = getErrorMessage(error);
 *   logger.error(`Operation failed: ${message}`);
 * }
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }

  return String(error);
}

/**
 * Safely extracts the stack trace from an error
 * Returns undefined if no stack trace is available
 *
 * @param error - The error value to extract a stack trace from
 * @returns The stack trace as a string, or undefined if not available
 */
export function getErrorStack(error: unknown): string | undefined {
  if (error instanceof Error) {
    return error.stack;
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'stack' in error &&
    typeof error.stack === 'string'
  ) {
    return error.stack;
  }

  return undefined;
}

/**
 * Creates a formatted error message with optional context
 *
 * @param message - The main error message
 * @param error - The error that occurred
 * @param context - Optional context to include in the message
 * @returns A formatted error message
 *
 * @example
 * catch (error) {
 *   throw new Error(formatErrorMessage('Failed to process document', error, { documentId: '123' }));
 * }
 */
export function formatErrorMessage(
  message: string,
  error: unknown,
  context?: Record<string, unknown>,
): string {
  const errorMessage = getErrorMessage(error);
  const contextStr = context ? ` - Context: ${JSON.stringify(context)}` : '';
  return `${message}: ${errorMessage}${contextStr}`;
}
