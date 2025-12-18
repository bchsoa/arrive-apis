import { LogSanitizer, sanitizeLog } from './log-sanitizer';

describe('LogSanitizer', () => {
  describe('sanitizeString', () => {
    it('should mask email addresses', () => {
      const input = 'Contact me at john.doe@example.com for details';
      const result = LogSanitizer.sanitizeString(input);
      expect(result).toBe('Contact me at [REDACTED_EMAIL] for details');
    });

    it('should mask multiple email addresses', () => {
      const input = 'Send to john@test.com and jane@test.com';
      const result = LogSanitizer.sanitizeString(input);
      expect(result).toBe('Send to [REDACTED_EMAIL] and [REDACTED_EMAIL]');
    });

    it('should mask SSN numbers', () => {
      const input = 'SSN: 123-45-6789';
      const result = LogSanitizer.sanitizeString(input);
      expect(result).toBe('SSN: [REDACTED_SSN]');
    });

    it('should mask phone numbers with hyphens', () => {
      const input = 'Call 555-123-4567 for assistance';
      const result = LogSanitizer.sanitizeString(input);
      expect(result).toBe('Call [REDACTED_PHONE] for assistance');
    });

    it('should mask phone numbers with dots', () => {
      const input = 'Phone: 555.123.4567';
      const result = LogSanitizer.sanitizeString(input);
      expect(result).toBe('Phone: [REDACTED_PHONE]');
    });

    it('should mask phone numbers without separators', () => {
      const input = 'Mobile: 5551234567';
      const result = LogSanitizer.sanitizeString(input);
      expect(result).toBe('Mobile: [REDACTED_PHONE]');
    });

    it('should mask credit card numbers', () => {
      const input = 'Card: 4532-1234-5678-9010';
      const result = LogSanitizer.sanitizeString(input);
      expect(result).toBe('Card: [REDACTED_CARD]');
    });

    it('should mask credit card numbers with spaces', () => {
      const input = 'Card: 4532 1234 5678 9010';
      const result = LogSanitizer.sanitizeString(input);
      expect(result).toBe('Card: [REDACTED_CARD]');
    });

    it('should mask credit card numbers without separators', () => {
      const input = 'Card: 4532123456789010';
      const result = LogSanitizer.sanitizeString(input);
      expect(result).toBe('Card: [REDACTED_CARD]');
    });

    it('should mask API keys', () => {
      const input = 'api_key=abc123xyz';
      const result = LogSanitizer.sanitizeString(input);
      expect(result).toBe('api_key=[REDACTED_API_KEY]');
    });

    it('should mask API keys with different formats', () => {
      const input1 = 'apikey: secret123';
      const input2 = 'x-api-key=mykey456';
      expect(LogSanitizer.sanitizeString(input1)).toBe(
        'apikey=[REDACTED_API_KEY]',
      );
      expect(LogSanitizer.sanitizeString(input2)).toBe(
        'x-api-key=[REDACTED_API_KEY]',
      );
    });

    it('should mask passwords', () => {
      const input = 'password=mySecretPass123';
      const result = LogSanitizer.sanitizeString(input);
      expect(result).toBe('password=[REDACTED_PASSWORD]');
    });

    it('should mask passwords with different formats', () => {
      const input1 = 'passwd: secret';
      const input2 = 'pwd=test123';
      expect(LogSanitizer.sanitizeString(input1)).toBe(
        'passwd=[REDACTED_PASSWORD]',
      );
      expect(LogSanitizer.sanitizeString(input2)).toBe(
        'pwd=[REDACTED_PASSWORD]',
      );
    });

    it('should mask bearer tokens', () => {
      const input =
        'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9';
      const result = LogSanitizer.sanitizeString(input);
      expect(result).toBe('Authorization=[REDACTED_TOKEN]');
    });

    it('should mask tokens', () => {
      const input = 'token=abc123xyz789';
      const result = LogSanitizer.sanitizeString(input);
      expect(result).toBe('token=[REDACTED_TOKEN]');
    });

    it('should return empty string for undefined input', () => {
      const result = LogSanitizer.sanitizeString(undefined);
      expect(result).toBe('');
    });

    it('should return original string if no PII found', () => {
      const input = 'This is a safe string with no PII';
      const result = LogSanitizer.sanitizeString(input);
      expect(result).toBe(input);
    });

    it('should handle non-string input gracefully', () => {
      const result = LogSanitizer.sanitizeString(123 as any);
      expect(result).toBe('');
    });
  });

  describe('sanitizeObject', () => {
    it('should sanitize string values in object', () => {
      const input = {
        name: 'John',
        email: 'john@example.com',
        phone: '555-123-4567',
      };
      const result = LogSanitizer.sanitizeObject(input);
      expect(result).toEqual({
        name: 'John',
        email: '[REDACTED_EMAIL]',
        phone: '[REDACTED_PHONE]',
      });
    });

    it('should redact sensitive keys entirely', () => {
      const input = {
        username: 'john',
        password: 'secret123',
        apiKey: 'abc123',
      };
      const result = LogSanitizer.sanitizeObject(input);
      expect(result).toEqual({
        username: 'john',
        password: '[REDACTED_PASSWORD]',
        apiKey: '[REDACTED_API_KEY]',
      });
    });

    it('should handle nested objects', () => {
      const input = {
        user: {
          name: 'Jane',
          email: 'jane@test.com',
          credentials: {
            password: 'secret',
          },
        },
      };
      const result = LogSanitizer.sanitizeObject(input);
      expect(result).toEqual({
        user: {
          name: 'Jane',
          email: '[REDACTED_EMAIL]',
          credentials: {
            password: '[REDACTED_PASSWORD]',
          },
        },
      });
    });

    it('should handle arrays of strings', () => {
      const input = {
        emails: ['test1@example.com', 'test2@example.com'],
      };
      const result = LogSanitizer.sanitizeObject(input);
      expect(result).toEqual({
        emails: ['[REDACTED_EMAIL]', '[REDACTED_EMAIL]'],
      });
    });

    it('should handle arrays of objects', () => {
      const input = {
        users: [
          { name: 'John', email: 'john@test.com' },
          { name: 'Jane', email: 'jane@test.com' },
        ],
      };
      const result = LogSanitizer.sanitizeObject(input);
      expect(result).toEqual({
        users: [
          { name: 'John', email: '[REDACTED_EMAIL]' },
          { name: 'Jane', email: '[REDACTED_EMAIL]' },
        ],
      });
    });

    it('should preserve number values', () => {
      const input = {
        age: 30,
        count: 100,
      };
      const result = LogSanitizer.sanitizeObject(input);
      expect(result).toEqual({
        age: 30,
        count: 100,
      });
    });

    it('should preserve boolean values', () => {
      const input = {
        active: true,
        verified: false,
      };
      const result = LogSanitizer.sanitizeObject(input);
      expect(result).toEqual({
        active: true,
        verified: false,
      });
    });

    it('should handle null values', () => {
      const input = {
        data: null,
      };
      const result = LogSanitizer.sanitizeObject(input);
      expect(result).toEqual({
        data: null,
      });
    });

    it('should handle undefined values', () => {
      const input = {
        data: undefined,
      };
      const result = LogSanitizer.sanitizeObject(input);
      expect(result).toEqual({
        data: undefined,
      });
    });

    it('should return empty object for undefined input', () => {
      const result = LogSanitizer.sanitizeObject(undefined);
      expect(result).toEqual({});
    });

    it('should return empty object for non-object input', () => {
      const result = LogSanitizer.sanitizeObject('string' as any);
      expect(result).toEqual({});
    });

    it('should redact all variations of sensitive keys', () => {
      const input = {
        password: 'pass',
        passwd: 'pass',
        pwd: 'pass',
        secret: 'sec',
        apikey: 'key',
        api_key: 'key',
        token: 'tok',
        accessToken: 'tok',
        refreshToken: 'tok',
        authorization: 'auth',
        ssn: '123-45-6789',
        creditCard: '1234567890123456',
        creditCardNumber: '1234567890123456',
        dob: '1990-01-01',
        dateOfBirth: '1990-01-01',
        dateofbirth: '1990-01-01',
      };
      const result = LogSanitizer.sanitizeObject(input);

      // All values should be redacted with specific markers
      Object.entries(result).forEach(([key, value]) => {
        if (key === 'ssn') {
          expect(value).toBe('[REDACTED_SSN]');
        } else if (key === 'creditCard' || key === 'creditCardNumber') {
          expect(value).toBe('[REDACTED_CARD]');
        } else if (key === 'password' || key === 'passwd' || key === 'pwd') {
          expect(value).toBe('[REDACTED_PASSWORD]');
        } else if (key === 'secret') {
          expect(value).toBe('[REDACTED_SECRET]');
        } else if (key === 'apikey' || key === 'api_key') {
          expect(value).toBe('[REDACTED_API_KEY]');
        } else if (
          key === 'token' ||
          key === 'accessToken' ||
          key === 'refreshToken'
        ) {
          expect(value).toBe('[REDACTED_TOKEN]');
        } else if (key === 'authorization') {
          expect(value).toBe('[REDACTED_TOKEN]');
        } else if (
          key === 'dob' ||
          key === 'dateOfBirth' ||
          key === 'dateofbirth'
        ) {
          expect(value).toBe('[REDACTED]');
        }
      });
    });

    it('should handle bigint values', () => {
      const input = {
        bigNumber: BigInt(9007199254740991),
      };
      const result = LogSanitizer.sanitizeObject(input);
      expect(result).toEqual({
        bigNumber: BigInt(9007199254740991),
      });
    });
  });
});

describe('sanitizeLog', () => {
  it('should sanitize string input', () => {
    const input = 'Email: test@example.com';
    const result = sanitizeLog(input);
    expect(result).toBe('Email: [REDACTED_EMAIL]');
  });

  it('should sanitize object input', () => {
    const input = {
      email: 'test@example.com',
      password: 'secret',
    };
    const result = sanitizeLog(input);
    expect(result).toEqual({
      email: '[REDACTED_EMAIL]',
      password: '[REDACTED_PASSWORD]',
    });
  });

  it('should handle undefined input', () => {
    const result = sanitizeLog(undefined);
    expect(result).toEqual({});
  });

  it('should handle complex nested structures', () => {
    const input = {
      requestData: {
        user: {
          email: 'john@test.com',
          password: 'secret123',
          profile: {
            phone: '555-123-4567',
            ssn: '123-45-6789',
          },
        },
        apiKeys: ['key1-abc', 'key2-def'],
      },
    };

    const result = sanitizeLog(input) as {
      requestData: {
        user: {
          email: string;
          password: string;
          profile: {
            phone: string;
            ssn: string;
          };
        };
        apiKeys: string[];
      };
    };

    expect(result.requestData.user.email).toBe('[REDACTED_EMAIL]');
    expect(result.requestData.user.password).toBe('[REDACTED_PASSWORD]');
    expect(result.requestData.user.profile.phone).toBe('[REDACTED_PHONE]');
    expect(result.requestData.user.profile.ssn).toBe('[REDACTED_SSN]');
  });
});
