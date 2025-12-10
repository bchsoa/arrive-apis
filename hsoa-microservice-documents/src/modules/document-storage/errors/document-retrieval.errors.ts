import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Base error for document retrieval operations
 */
export class DocumentRetrievalError extends HttpException {
  constructor(
    message: string,
    status: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
  ) {
    super(message, status);
    this.name = 'DocumentRetrievalError';
  }
}

/**
 * Thrown when DocuSign API call fails
 */
export class DocuSignApiError extends DocumentRetrievalError {
  constructor(
    message: string,
    public readonly originalError?: unknown,
  ) {
    super(`DocuSign API error: ${message}`, HttpStatus.BAD_GATEWAY);
    this.name = 'DocuSignApiError';
  }
}

/**
 * Thrown when document validation fails
 */
export class DocumentValidationError extends DocumentRetrievalError {
  constructor(message: string) {
    super(`Document validation failed: ${message}`, HttpStatus.BAD_REQUEST);
    this.name = 'DocumentValidationError';
  }
}

/**
 * Thrown when document is not found in DocuSign
 */
export class DocumentNotFoundError extends DocumentRetrievalError {
  constructor(envelopeId: string, documentId: string) {
    super(
      `Document not found: envelopeId=${envelopeId}, documentId=${documentId}`,
      HttpStatus.NOT_FOUND,
    );
    this.name = 'DocumentNotFoundError';
  }
}
