import {
  CorrelationIdGenerator,
  generateCorrelationId,
} from './correlation-id.generator';

describe('CorrelationIdGenerator', () => {
  describe('generate', () => {
    it('should generate a correlation ID with correct prefix', () => {
      const id = CorrelationIdGenerator.generate();
      expect(id).toMatch(/^cid-/);
    });

    it('should generate a correlation ID with correct length', () => {
      const id = CorrelationIdGenerator.generate();
      expect(id.length).toBe(40); // 'cid-' (4) + UUID v7 (36)
    });

    it('should generate unique correlation IDs', () => {
      const id1 = CorrelationIdGenerator.generate();
      const id2 = CorrelationIdGenerator.generate();
      expect(id1).not.toBe(id2);
    });

    it('should generate valid UUIDv7 format', () => {
      const id = CorrelationIdGenerator.generate();
      const uuidPart = id.substring(4); // Remove 'cid-' prefix
      expect(uuidPart).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
    });
  });

  describe('isValid', () => {
    it('should return true for valid correlation ID', () => {
      const validId = CorrelationIdGenerator.generate();
      expect(CorrelationIdGenerator.isValid(validId)).toBe(true);
    });

    it('should return false for ID without cid- prefix', () => {
      expect(
        CorrelationIdGenerator.isValid('550e8400-e29b-41d4-a716-446655440000'),
      ).toBe(false);
    });

    it('should return false for ID with wrong length', () => {
      expect(CorrelationIdGenerator.isValid('cid-123')).toBe(false);
    });

    it('should return false for empty string', () => {
      expect(CorrelationIdGenerator.isValid('')).toBe(false);
    });

    it('should return false for null/undefined', () => {
      expect(CorrelationIdGenerator.isValid(null as any)).toBe(false);
      expect(CorrelationIdGenerator.isValid(undefined as any)).toBe(false);
    });

    it('should return false for ID with correct prefix but wrong length', () => {
      expect(
        CorrelationIdGenerator.isValid('cid-550e8400-e29b-41d4-a716'),
      ).toBe(false);
    });

    it('should return false for ID with correct length but wrong prefix', () => {
      expect(
        CorrelationIdGenerator.isValid(
          'xyz-550e8400-e29b-41d4-a716-446655440000',
        ),
      ).toBe(false);
    });
  });
});

describe('generateCorrelationId', () => {
  it('should generate a valid correlation ID', () => {
    const id = generateCorrelationId();
    expect(CorrelationIdGenerator.isValid(id)).toBe(true);
  });

  it('should return correlation ID with cid- prefix', () => {
    const id = generateCorrelationId();
    expect(id).toMatch(/^cid-/);
  });

  it('should generate unique IDs on multiple calls', () => {
    const ids = new Set([
      generateCorrelationId(),
      generateCorrelationId(),
      generateCorrelationId(),
    ]);
    expect(ids.size).toBe(3);
  });
});
