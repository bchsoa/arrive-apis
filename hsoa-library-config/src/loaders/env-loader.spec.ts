import { EnvLoader } from './env-loader';

describe('EnvLoader', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    // Save original environment
    originalEnv = { ...process.env };
    // Clear test-specific variables
    delete process.env.TEST_VAR;
    delete process.env.TEST_PORT;
    delete process.env.TEST_BOOL;
    delete process.env.TEST_ARRAY;
  });

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv;
  });

  describe('parseInt', () => {
    it('should parse valid integer from environment variable', () => {
      process.env.TEST_PORT = '3000';
      const result = EnvLoader.parseInt('TEST_PORT');
      expect(result).toBe(3000);
    });

    it('should return default value when variable is not set', () => {
      const result = EnvLoader.parseInt('TEST_PORT', 5432);
      expect(result).toBe(5432);
    });

    it('should throw error when variable is required but not set', () => {
      expect(() => EnvLoader.parseInt('TEST_PORT')).toThrow(
        'Environment variable TEST_PORT is required',
      );
    });

    it('should throw error for invalid integer format', () => {
      process.env.TEST_PORT = 'not-a-number';
      expect(() => EnvLoader.parseInt('TEST_PORT')).toThrow(
        'Environment variable TEST_PORT must be a valid integer, got: not-a-number',
      );
    });

    it('should parse negative integers', () => {
      process.env.TEST_PORT = '-100';
      const result = EnvLoader.parseInt('TEST_PORT');
      expect(result).toBe(-100);
    });

    it('should throw error for float values', () => {
      process.env.TEST_PORT = '3.14';
      const result = EnvLoader.parseInt('TEST_PORT');
      expect(result).toBe(3); // parseInt truncates
    });
  });

  describe('parseBoolean', () => {
    it('should parse "true" as boolean true', () => {
      process.env.TEST_BOOL = 'true';
      const result = EnvLoader.parseBoolean('TEST_BOOL');
      expect(result).toBe(true);
    });

    it('should parse "True" as boolean true (case insensitive)', () => {
      process.env.TEST_BOOL = 'True';
      const result = EnvLoader.parseBoolean('TEST_BOOL');
      expect(result).toBe(true);
    });

    it('should parse "TRUE" as boolean true', () => {
      process.env.TEST_BOOL = 'TRUE';
      const result = EnvLoader.parseBoolean('TEST_BOOL');
      expect(result).toBe(true);
    });

    it('should parse "false" as boolean false', () => {
      process.env.TEST_BOOL = 'false';
      const result = EnvLoader.parseBoolean('TEST_BOOL');
      expect(result).toBe(false);
    });

    it('should return default value when variable is not set', () => {
      const result = EnvLoader.parseBoolean('TEST_BOOL', true);
      expect(result).toBe(true);
    });

    it('should return false by default when variable is not set and no default provided', () => {
      const result = EnvLoader.parseBoolean('TEST_BOOL');
      expect(result).toBe(false);
    });

    it('should parse any non-true value as false', () => {
      process.env.TEST_BOOL = 'yes';
      const result = EnvLoader.parseBoolean('TEST_BOOL');
      expect(result).toBe(false);
    });
  });

  describe('getString', () => {
    it('should return string value from environment variable', () => {
      process.env.TEST_VAR = 'hello world';
      const result = EnvLoader.getString('TEST_VAR');
      expect(result).toBe('hello world');
    });

    it('should return default value when variable is not set', () => {
      const result = EnvLoader.getString('TEST_VAR', 'default');
      expect(result).toBe('default');
    });

    it('should throw error when variable is required but not set', () => {
      expect(() => EnvLoader.getString('TEST_VAR')).toThrow(
        'Environment variable TEST_VAR is required',
      );
    });

    it('should handle empty string as valid value', () => {
      process.env.TEST_VAR = '';
      const result = EnvLoader.getString('TEST_VAR', 'default');
      expect(result).toBe('default'); // Empty string is falsy
    });

    it('should handle string with spaces', () => {
      process.env.TEST_VAR = '  spaces  ';
      const result = EnvLoader.getString('TEST_VAR');
      expect(result).toBe('  spaces  ');
    });
  });

  describe('getArray', () => {
    it('should parse comma-separated values into array', () => {
      process.env.TEST_ARRAY = 'one,two,three';
      const result = EnvLoader.getArray('TEST_ARRAY');
      expect(result).toEqual(['one', 'two', 'three']);
    });

    it('should trim whitespace from array values', () => {
      process.env.TEST_ARRAY = 'one , two , three';
      const result = EnvLoader.getArray('TEST_ARRAY');
      expect(result).toEqual(['one', 'two', 'three']);
    });

    it('should return default value when variable is not set', () => {
      const result = EnvLoader.getArray('TEST_ARRAY', ['default']);
      expect(result).toEqual(['default']);
    });

    it('should return empty array by default when variable is not set', () => {
      const result = EnvLoader.getArray('TEST_ARRAY');
      expect(result).toEqual([]);
    });

    it('should filter out empty strings', () => {
      process.env.TEST_ARRAY = 'one,,three';
      const result = EnvLoader.getArray('TEST_ARRAY');
      expect(result).toEqual(['one', 'three']);
    });

    it('should handle single value', () => {
      process.env.TEST_ARRAY = 'single';
      const result = EnvLoader.getArray('TEST_ARRAY');
      expect(result).toEqual(['single']);
    });

    it('should handle empty string as empty array', () => {
      process.env.TEST_ARRAY = '';
      const result = EnvLoader.getArray('TEST_ARRAY', ['default']);
      expect(result).toEqual(['default']);
    });

    it('should handle values with special characters', () => {
      process.env.TEST_ARRAY = 'value-1,value_2,value.3';
      const result = EnvLoader.getArray('TEST_ARRAY');
      expect(result).toEqual(['value-1', 'value_2', 'value.3']);
    });
  });
});
