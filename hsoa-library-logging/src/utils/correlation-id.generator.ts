import { uuidv7 } from 'uuidv7';

export class CorrelationIdGenerator {
  static generate(): string {
    return `cid-${uuidv7()}`;
  }

  static isValid(correlationId: string): boolean {
    return !!(
      correlationId &&
      correlationId.startsWith('cid-') &&
      correlationId.length === 40
    );
  }
}

export const generateCorrelationId = (): string => {
  return CorrelationIdGenerator.generate();
};
