import { z, ZodError } from 'zod';

export class ConfigValidator {
  /**
   * Validate configuration against a Zod schema
   * Throws detailed error if validation fails
   */
  static validate<T>(
    schema: z.ZodSchema<T>,
    data: unknown,
    serviceName: string,
  ): T {
    try {
      return schema.parse(data);
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.errors
          .map((err) => {
            const path = err.path.join('.');
            return `  - ${path}: ${err.message}`;
          })
          .join('\n');

        throw new Error(
          `\n❌ Configuration validation failed for ${serviceName}:\n${errors}\n\n` +
            `Please check your .env file and environment variables.`,
        );
      }
      throw error;
    }
  }

  /**
   * Validate and return config with helpful error message
   */
  static validateOrExit<T>(
    schema: z.ZodSchema<T>,
    data: unknown,
    serviceName: string,
  ): T {
    try {
      return this.validate(schema, data, serviceName);
    } catch (error) {
      console.error((error as Error).message);
      process.exit(1);
    }
  }
}
