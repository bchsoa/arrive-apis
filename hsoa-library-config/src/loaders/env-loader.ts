import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

export class EnvLoader {
  /**
   * Load .env file from the service directory
   * Looks for .env in the current working directory
   */
  static load(): void {
    const envPath = path.resolve(process.cwd(), '.env');

    if (fs.existsSync(envPath)) {
      console.log(`Loading environment from: ${envPath}`);
      dotenv.config({ path: envPath });
    } else {
      console.log('No .env file found, using system environment variables');
    }
  }

  /**
   * Parse environment variable as integer with validation
   */
  static parseInt(key: string, defaultValue?: number): number {
    const value = process.env[key];
    if (!value) {
      if (defaultValue !== undefined) return defaultValue;
      throw new Error(`Environment variable ${key} is required`);
    }

    const parsed = parseInt(value, 10);
    if (isNaN(parsed)) {
      throw new Error(
        `Environment variable ${key} must be a valid integer, got: ${value}`,
      );
    }

    return parsed;
  }

  /**
   * Parse environment variable as boolean
   */
  static parseBoolean(key: string, defaultValue = false): boolean {
    const value = process.env[key];
    if (!value) return defaultValue;

    return value.toLowerCase() === 'true';
  }

  /**
   * Get required string value
   */
  static getString(key: string, defaultValue?: string): string {
    const value = process.env[key];
    if (!value) {
      if (defaultValue !== undefined) return defaultValue;
      throw new Error(`Environment variable ${key} is required`);
    }
    return value;
  }

  /**
   * Get optional string value
   */
  static getOptionalString(
    key: string,
    defaultValue?: string,
  ): string | undefined {
    const value = process.env[key];
    if (!value) {
      if (defaultValue !== undefined) return defaultValue;
    }
    return value;
  }

  /**
   * Get array from comma-separated string
   */
  static getArray(key: string, defaultValue: string[] = []): string[] {
    const value = process.env[key];
    if (!value) return defaultValue;

    return value
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }
}
