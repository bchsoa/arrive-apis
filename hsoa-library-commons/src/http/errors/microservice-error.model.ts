/**
 * Standard error response format from microservices
 *
 * This interface defines the expected structure of error responses
 * from all microservices to enable consistent error handling and
 * debugging across service boundaries.
 */
export interface MicroserviceErrorResponse {
  /**
   * HTTP status code (e.g., 400, 404, 500)
   */
  statusCode: number;

  /**
   * Human-readable error message
   */
  message: string;

  /**
   * Error type/name (e.g., "BadRequestException", "NotFoundException")
   */
  error: string;

  /**
   * ISO timestamp when error occurred
   */
  timestamp?: string;

  /**
   * Request path that caused the error
   */
  path?: string;

  /**
   * Name of the service that generated this error
   */
  service?: string;

  /**
   * Original error message from the root cause
   * (e.g., database error, external service error)
   */
  originalError?: string;

  /**
   * Validation errors from class-validator
   */
  validationErrors?: Array<{
    property: string;
    constraints: Record<string, string>;
    value?: any;
  }>;

  /**
   * Nested error from a downstream service
   * Enables error chaining across multiple microservices
   */
  cause?: MicroserviceErrorResponse;

  /**
   * Request correlation ID for tracing across services
   */
  requestId?: string;
}
