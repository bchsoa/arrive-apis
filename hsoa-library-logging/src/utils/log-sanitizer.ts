export class LogSanitizer {
  /**
   * PII patterns to mask in logs
   */
  private static readonly PII_PATTERNS = {
    email: /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/gi,
    ssn: /\b\d{3}-\d{2}-\d{4}\b/g,
    phone:
      /\b(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}\b/g,
    creditCard: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
    apiKey: /(api[_-]?key|apikey|x-api-key)\s*[:=]\s*([^\s]+)/gi,
    password: /(password|passwd|pwd)\s*[:=]\s*([^\s"']+)/gi,
    token: /(authorization|bearer|token)\s*[:=]\s*(.+)/gi,
  };

  /**
   * Sanitizes a string by masking PII patterns
   */
  static sanitizeString(input: string | undefined): string {
    if (!input) {
      return '';
    }
    if (typeof input !== 'string') {
      return '';
    }

    // Attempt to decode URI components to catch encoded PII - Only decode when the string appears to contain URI-encoded sequences
    if (/%[0-9A-Fa-f]{2}/.test(input)) {
      try {
        input = decodeURIComponent(input);
      } catch {
        // If decoding fails, proceed without decoding
      }
    }

    // Truncate overly long strings to prevent expensive polynomial regex processing delays
    if (input.length > 1000) {
      input = input.substring(0, 985) + '... [TRUNCATED]';
    }

    let sanitized = input;

    // Mask emails
    sanitized = sanitized.replace(
      LogSanitizer.PII_PATTERNS.email,
      '[REDACTED_EMAIL]',
    );

    // Mask SSNs
    sanitized = sanitized.replace(
      LogSanitizer.PII_PATTERNS.ssn,
      '[REDACTED_SSN]',
    );

    // Mask credit cards (before phone numbers to avoid false matches)
    sanitized = sanitized.replace(
      LogSanitizer.PII_PATTERNS.creditCard,
      '[REDACTED_CARD]',
    );

    // Mask phone numbers
    sanitized = sanitized.replace(
      LogSanitizer.PII_PATTERNS.phone,
      '[REDACTED_PHONE]',
    );

    // Mask API keys
    sanitized = sanitized.replace(
      LogSanitizer.PII_PATTERNS.apiKey,
      '$1=[REDACTED_API_KEY]',
    );

    // Mask passwords
    sanitized = sanitized.replace(
      LogSanitizer.PII_PATTERNS.password,
      '$1=[REDACTED_PASSWORD]',
    );

    // Mask tokens
    sanitized = sanitized.replace(
      LogSanitizer.PII_PATTERNS.token,
      '$1=[REDACTED_TOKEN]',
    );
    return sanitized;
  }

  /**
   * Recursively sanitizes an object by masking PII in string values
   */
  static sanitizeObject(
    obj: Record<string, any> | undefined,
  ): Record<string, any> {
    if (!obj) {
      return {};
    }
    if (typeof obj !== 'object' || Array.isArray(obj)) {
      return {};
    }

    const sanitized: Record<string, any> = {};

    for (const [key, value] of Object.entries(obj)) {
      // For sensitive keys, use specific redaction markers based on key name
      if (LogSanitizer.isSensitiveKey(key)) {
        sanitized[key] = LogSanitizer.getRedactionMarkerForKey(key);
        continue;
      }

      if (typeof value === 'string') {
        sanitized[key] = LogSanitizer.sanitizeString(value);
      } else if (Array.isArray(value)) {
        sanitized[key] = value.map((item) =>
          typeof item === 'object'
            ? LogSanitizer.sanitizeObject(item)
            : LogSanitizer.sanitizeString(item),
        );
      } else if (typeof value === 'object' && value !== null) {
        sanitized[key] = LogSanitizer.sanitizeObject(value);
      } else if (typeof value === 'number') {
        sanitized[key] = value;
      } else if (typeof value === 'boolean') {
        sanitized[key] = value;
      } else if (typeof value === 'bigint') {
        sanitized[key] = value;
      } else if (typeof value === 'undefined') {
        sanitized[key] = value;
      } else {
        sanitized[key] = null;
      }
    }
    return sanitized;
  }

  /**
   * Checks if a key name suggests sensitive data
   */
  private static isSensitiveKey(key: string): boolean {
    const sensitiveKeys = [
      'password',
      'passwd',
      'pwd',
      'secret',
      'apikey',
      'api_key',
      'token',
      'accesstoken',
      'refreshtoken',
      'authorization',
      'ssn',
      'creditcard',
      'creditCardNumber',
      'dob',
      'dateofbirth',
      'dateOfBirth',
    ];

    return sensitiveKeys.some((sensitiveKey) =>
      key.toLowerCase().includes(sensitiveKey),
    );
  }

  /**
   * Gets the appropriate redaction marker for a sensitive key
   */
  private static getRedactionMarkerForKey(key: string): string {
    const lowerKey = key.toLowerCase();

    if (
      lowerKey.includes('password') ||
      lowerKey.includes('passwd') ||
      lowerKey.includes('pwd')
    ) {
      return '[REDACTED_PASSWORD]';
    }
    if (
      lowerKey.includes('token') ||
      lowerKey.includes('authorization') ||
      lowerKey.includes('bearer')
    ) {
      return '[REDACTED_TOKEN]';
    }
    if (lowerKey.includes('apikey') || lowerKey.includes('api_key')) {
      return '[REDACTED_API_KEY]';
    }
    if (lowerKey.includes('secret')) {
      return '[REDACTED_SECRET]';
    }
    if (lowerKey.includes('ssn')) {
      return '[REDACTED_SSN]';
    }
    if (lowerKey.includes('creditcard')) {
      return '[REDACTED_CARD]';
    }

    return '[REDACTED]';
  }
}

export const sanitizeLog = (
  input: string | Record<string, any> | undefined,
): string | Record<string, any> => {
  if (typeof input === 'string') {
    return LogSanitizer.sanitizeString(input);
  }
  return LogSanitizer.sanitizeObject(input);
};
