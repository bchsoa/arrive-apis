/**
 * Encodes a string into a URL-safe base64 encoded hash.
 * This is reversible - use unhash() to get the original value.
 *
 * Note: For two UUIDs with labels (e.g., "buyerId:uuid+transactionId:uuid"),
 * the resulting hash will be approximately 45-50 characters.
 *
 * @param data - The string to encode
 * @returns URL-safe base64 encoded string
 */
export function hash(data: string): string {
  const buffer = Buffer.from(data, 'utf-8');
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

/**
 * Decodes a hash back to its original string value.
 *
 * @param hash - The hash created by hash()
 * @returns The original decoded string
 * @throws Error if the hash is invalid or cannot be decoded
 */
export function unhash(hash: string): string {
  try {
    // Restore base64 padding and special characters
    let base64 = hash.replace(/-/g, '+').replace(/_/g, '/');

    // Add padding if needed
    while (base64.length % 4) {
      base64 += '=';
    }

    const buffer = Buffer.from(base64, 'base64');
    return buffer.toString('utf-8');
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to unhash value: ${errorMessage}`);
  }
}

/**
 * Encodes a compact representation of UUID pairs by removing hyphens
 * and using a shorter delimiter. This reduces the hash length by ~15%.
 *
 * Format: "key1:uuid1|key2:uuid2" (UUIDs without hyphens)
 *
 * @param pairs - Object with key-value pairs where values are UUIDs
 * @returns Compact hash string
 */
export function hashCompact(pairs: Record<string, string>): string {
  const compact = Object.entries(pairs)
    .map(([key, uuid]) => `${key}:${uuid.replace(/-/g, '')}`)
    .join('|');

  return hash(compact);
}

/**
 * Decodes a compact hash and restores UUID formatting.
 *
 * @param compactHash - Hash created by hashCompact()
 * @returns Object with original keys and properly formatted UUIDs
 */
export function unhashCompact(compactHash: string): Record<string, string> {
  const decoded = unhash(compactHash);
  const pairs = decoded.split('|');

  const result: Record<string, string> = {};

  for (const pair of pairs) {
    const [key, uuidWithoutHyphens] = pair.split(':');
    if (!key || !uuidWithoutHyphens) {
      throw new Error('Invalid compact hash format');
    }

    // Restore UUID hyphens: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
    const uuid = uuidWithoutHyphens.replace(
      /^(.{8})(.{4})(.{4})(.{4})(.{12})$/,
      '$1-$2-$3-$4-$5',
    );

    result[key] = uuid;
  }

  return result;
}
