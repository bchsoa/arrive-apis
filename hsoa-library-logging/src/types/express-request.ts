import { Request } from 'express';

/**
 * Extended Express Request interface with correlation ID for distributed tracing
 */
export interface RequestWithCorrelationId extends Request {
  correlationId?: string;
}
