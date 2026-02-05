import {
  extractKeyValuePairs,
  extractBuyerUserIdAndTransaction,
  formatBuyerAndTransaction,
} from './id-extraction.utils';

describe('ID Extraction Utils', () => {
  describe('extractKeyValuePairs()', () => {
    it('should parse key-value pairs separated by +', () => {
      const data = 'key1:value1+key2:value2';
      const result = extractKeyValuePairs(data);

      expect(result).toEqual({
        key1: 'value1',
        key2: 'value2',
      });
    });

    it('should handle single key-value pair', () => {
      const data = 'singleKey:singleValue';
      const result = extractKeyValuePairs(data);

      expect(result).toEqual({ singleKey: 'singleValue' });
    });

    it('should handle UUID values', () => {
      const data =
        'buyerId:550e8400-e29b-41d4-a716-446655440001+transactionId:5b3f4a01-2a9f-4635-9ac6-f79c62b68b93';
      const result = extractKeyValuePairs(data);

      expect(result.buyerId).toBe('550e8400-e29b-41d4-a716-446655440001');
      expect(result.transactionId).toBe('5b3f4a01-2a9f-4635-9ac6-f79c62b68b93');
    });

    it('should throw error for invalid format (missing value)', () => {
      expect(() => extractKeyValuePairs('key1:')).toThrow();
    });

    it('should throw error for invalid format (missing key)', () => {
      expect(() => extractKeyValuePairs(':value1')).toThrow();
    });
  });

  describe('extractBuyerAndTransaction()', () => {
    it('should extract buyerId and transactionId from formatted string', () => {
      const data = 'buyerId:user-123-abc+transactionId:txn-456-def';
      const [buyerId, transactionId] = extractBuyerUserIdAndTransaction(data);

      expect(buyerId).toBe('user-123-abc');
      expect(transactionId).toBe('txn-456-def');
    });

    it('should work with real UUID format', () => {
      const userId = '550e8400-e29b-41d4-a716-446655440001';
      const txnId = '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93';
      const data = `buyerId:${userId}+transactionId:${txnId}`;

      const [buyerId, transactionId] = extractBuyerUserIdAndTransaction(data);

      expect(buyerId).toBe(userId);
      expect(transactionId).toBe(txnId);
    });

    it('should throw error when buyerId is missing', () => {
      const data = 'transactionId:txn-123';
      expect(() => extractBuyerUserIdAndTransaction(data)).toThrow(
        'Missing buyerId',
      );
    });

    it('should throw error when transactionId is missing', () => {
      const data = 'buyerId:user-123';
      expect(() => extractBuyerUserIdAndTransaction(data)).toThrow(
        'Missing transactionId',
      );
    });

    it('should extract buyerId as userId (not partyId) - contract test', () => {
      // This test documents that buyerId in the hash is expected to be
      // the USER's ID from the auth service, NOT the party's ID from brokerage.
      // This is critical for the buyer app flow to work correctly.
      const userId = 'auth-user-uuid-12345'; // This is from auth.users table
      const transactionId = 'brokerage-txn-uuid-67890';
      const data = `buyerId:${userId}+transactionId:${transactionId}`;

      const [extractedBuyerId] = extractBuyerUserIdAndTransaction(data);

      // buyerId should be the userId, enabling lookup of the buyer's auth record
      expect(extractedBuyerId).toBe(userId);
    });
  });

  describe('formatBuyerAndTransaction()', () => {
    it('should create formatted string from buyerId and transactionId', () => {
      const buyerId = 'user-123';
      const transactionId = 'txn-456';

      const result = formatBuyerAndTransaction(buyerId, transactionId);

      expect(result).toBe('buyerId:user-123+transactionId:txn-456');
    });

    it('should work with UUIDs', () => {
      const buyerId = '550e8400-e29b-41d4-a716-446655440001';
      const transactionId = '5b3f4a01-2a9f-4635-9ac6-f79c62b68b93';

      const result = formatBuyerAndTransaction(buyerId, transactionId);

      expect(result).toBe(`buyerId:${buyerId}+transactionId:${transactionId}`);
    });

    it('should produce output that extractBuyerAndTransaction can parse', () => {
      const buyerId = 'original-buyer-id';
      const transactionId = 'original-txn-id';

      const formatted = formatBuyerAndTransaction(buyerId, transactionId);
      const [extractedBuyer, extractedTxn] =
        extractBuyerUserIdAndTransaction(formatted);

      expect(extractedBuyer).toBe(buyerId);
      expect(extractedTxn).toBe(transactionId);
    });
  });

  describe('Integration: hash format contract', () => {
    // These tests document the expected format of the buyer deep link hash.
    // Any changes to this format will break the buyer app flow.

    it('should use buyerId key (not partyId) in the format', () => {
      const data = 'buyerId:some-user-id+transactionId:some-txn-id';
      const result = extractKeyValuePairs(data);

      // The key is "buyerId", referring to the auth user ID
      expect(result).toHaveProperty('buyerId');
      expect(result).not.toHaveProperty('partyId');
    });

    it('should maintain backwards compatibility with existing hashes', () => {
      // Format: buyerId:<userId>+transactionId:<transactionId>
      // This format is used in emails sent to buyers
      const existingFormat =
        'buyerId:019af7a7-c234-7ad1-bec6-5796c8f86e3e+transactionId:019af7a7-c22e-718e-8ca4-7b268b2311d2';

      const [buyerId, transactionId] =
        extractBuyerUserIdAndTransaction(existingFormat);

      expect(buyerId).toBe('019af7a7-c234-7ad1-bec6-5796c8f86e3e');
      expect(transactionId).toBe('019af7a7-c22e-718e-8ca4-7b268b2311d2');
    });
  });
});
