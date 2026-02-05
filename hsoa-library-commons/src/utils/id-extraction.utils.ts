/**
 * Parses a formatted string containing key-value pairs separated by + signs.
 * Format: "key1:value1+key2:value2"
 *
 * @param data - The formatted string to parse
 * @returns Object with extracted key-value pairs
 *
 * @example
 * const data = "buyerId:927c23d5-f6ea-4e99-b116-9352b93aeb24+transactionId:5b3f4a01-2a9f-4635-9ac6-f79c62b68b93";
 * const result = extractKeyValuePairs(data);
 * // { buyerId: "927c23d5-f6ea-4e99-b116-9352b93aeb24", transactionId: "5b3f4a01-2a9f-4635-9ac6-f79c62b68b93" }
 */
export function extractKeyValuePairs(data: string): Record<string, string> {
  const pairs = data.split('+');
  const result: Record<string, string> = {};

  for (const pair of pairs) {
    const [key, value] = pair.split(':');
    if (!key || !value) {
      throw new Error(`Invalid key-value pair format: "${pair}"`);
    }
    result[key] = value;
  }

  return result;
}

/**
 * Extracts buyerId and transactionId from a formatted string.
 *
 * @param data - String in format "buyerId:uuid+transactionId:uuid"
 * @returns Tuple with [buyerId, transactionId]
 * @throws Error if buyerId or transactionId is missing
 *
 * @example
 * const data = "buyerId:927c23d5-f6ea-4e99-b116-9352b93aeb24+transactionId:5b3f4a01-2a9f-4635-9ac6-f79c62b68b93";
 * const [buyerId, transactionId] = extractBuyerAndTransaction(data);
 */
export function extractBuyerUserIdAndTransaction(
  data: string,
): [string, string] {
  const pairs = extractKeyValuePairs(data);

  const buyerUserId = pairs['buyerId']; // this is actually the buyers user id
  const transactionId = pairs['transactionId'];

  if (!buyerUserId) {
    throw new Error('Missing buyerId in data');
  }

  if (!transactionId) {
    throw new Error('Missing transactionId in data');
  }

  return [buyerUserId, transactionId];
}

/**
 * Creates a formatted string from buyerId and transactionId.
 *
 * @param buyerId - The buyer UUID
 * @param transactionId - The transaction UUID
 * @returns Formatted string "buyerId:uuid+transactionId:uuid"
 *
 * @example
 * const formatted = formatBuyerAndTransaction(
 *   "927c23d5-f6ea-4e99-b116-9352b93aeb24",
 *   "5b3f4a01-2a9f-4635-9ac6-f79c62b68b93"
 * );
 * // "buyerId:927c23d5-f6ea-4e99-b116-9352b93aeb24+transactionId:5b3f4a01-2a9f-4635-9ac6-f79c62b68b93"
 */
export function formatBuyerAndTransaction(
  buyerId: string,
  transactionId: string,
): string {
  return `buyerId:${buyerId}+transactionId:${transactionId}`;
}
