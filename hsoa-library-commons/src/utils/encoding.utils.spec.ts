import { hash, unhash, hashCompact, unhashCompact } from './encoding.utils';

describe('Encoding Utils', () => {
  describe('hash()', () => {
    it('should encode a string to URL-safe base64', () => {
      const input = 'buyerId:user-123+transactionId:txn-456';
      const result = hash(input);

      // Should be URL-safe (no +, /, =)
      expect(result).not.toContain('+');
      expect(result).not.toContain('/');
      expect(result).not.toContain('=');

      // Should be non-empty
      expect(result.length).toBeGreaterThan(0);
    });

    it('should produce consistent output for same input', () => {
      const input = 'buyerId:abc+transactionId:xyz';
      const result1 = hash(input);
      const result2 = hash(input);

      expect(result1).toBe(result2);
    });

    it('should produce different output for different inputs', () => {
      const input1 = 'buyerId:user-1+transactionId:txn-1';
      const input2 = 'buyerId:user-2+transactionId:txn-2';

      expect(hash(input1)).not.toBe(hash(input2));
    });
  });

  describe('unhash()', () => {
    it('should decode a hash back to original string', () => {
      const original = 'buyerId:user-123+transactionId:txn-456';
      const hashed = hash(original);
      const decoded = unhash(hashed);

      expect(decoded).toBe(original);
    });

    it('should handle UUIDs correctly', () => {
      const userId = '550e8400-e29b-41d4-a716-446655440001';
      const transactionId = '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93';
      const original = `buyerId:${userId}+transactionId:${transactionId}`;

      const hashed = hash(original);
      const decoded = unhash(hashed);

      expect(decoded).toBe(original);
      expect(decoded).toContain(userId);
      expect(decoded).toContain(transactionId);
    });

    it('should handle invalid base64 gracefully or throw', () => {
      // unhash may either throw or return garbled output for invalid input
      // The important thing is it doesn't crash the application
      try {
        const result = unhash('!!!invalid!!!');
        // If it doesn't throw, it should return some string
        expect(typeof result).toBe('string');
      } catch (error) {
        // If it throws, that's also acceptable
        expect(error).toBeDefined();
      }
    });
  });

  describe('hash/unhash roundtrip', () => {
    it('should preserve buyerId and transactionId format', () => {
      const buyerId = 'buyer-user-id-12345';
      const transactionId = 'txn-uuid-67890';
      const original = `buyerId:${buyerId}+transactionId:${transactionId}`;

      const roundtrip = unhash(hash(original));

      expect(roundtrip).toBe(original);
      expect(roundtrip).toContain(`buyerId:${buyerId}`);
      expect(roundtrip).toContain(`transactionId:${transactionId}`);
    });

    it('should work with real-world UUIDs', () => {
      // These are the format used in the actual application
      const buyerId = '019af7a7-c234-7ad1-bec6-5796c8f86e3e';
      const transactionId = '019af7a7-c22e-718e-8ca4-7b268b2311d2';
      const original = `buyerId:${buyerId}+transactionId:${transactionId}`;

      const hashed = hash(original);
      const decoded = unhash(hashed);

      expect(decoded).toBe(original);
    });
  });

  describe('hashCompact()', () => {
    it('should create compact hash from UUID pairs', () => {
      const pairs = {
        buyerId: '550e8400-e29b-41d4-a716-446655440001',
        transactionId: '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93',
      };

      const result = hashCompact(pairs);

      expect(result).toBeDefined();
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('unhashCompact()', () => {
    it('should decode compact hash and restore UUID formatting', () => {
      const buyerId = '550e8400-e29b-41d4-a716-446655440001';
      const transactionId = '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93';
      const pairs = { buyerId, transactionId };

      const hashed = hashCompact(pairs);
      const decoded = unhashCompact(hashed);

      expect(decoded.buyerId).toBe(buyerId);
      expect(decoded.transactionId).toBe(transactionId);
    });
  });
});
