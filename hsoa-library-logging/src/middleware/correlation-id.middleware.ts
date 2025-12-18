import { Injectable, NestMiddleware } from '@nestjs/common';
import { Response, NextFunction } from 'express';
import {
  generateCorrelationId,
  CorrelationIdGenerator,
} from '../utils/correlation-id.generator';
import { RequestWithCorrelationId } from '../types/express-request';

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(req: RequestWithCorrelationId, res: Response, next: NextFunction) {
    const incomingCorrelationId =
      (req.headers['x-correlation-id'] as string) ||
      (req.headers['correlation-id'] as string);

    req.correlationId =
      incomingCorrelationId &&
      CorrelationIdGenerator.isValid(incomingCorrelationId)
        ? incomingCorrelationId
        : generateCorrelationId();

    res.setHeader('X-Correlation-Id', req.correlationId);
    next();
  }
}
