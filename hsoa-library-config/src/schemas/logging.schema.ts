import { z } from 'zod';

/**
 * Logging provider types
 */
export enum LoggingProvider {
  CONSOLE = 'console',
  FILE = 'file',
  LOKI = 'loki',
}

export const LoggingConfigSchema = z.object({
  provider: z.nativeEnum(LoggingProvider),
  appName: z.string(),
  logLevel: z.string(),
});

/**
 * Console logging configuration schema
 */
export const ConsoleLoggingConfigSchema = LoggingConfigSchema.extend({
  provider: z.literal(LoggingProvider.CONSOLE),
});

/**
 * Local file logging configuration schema
 */
export const LocalFileLoggingConfigSchema = LoggingConfigSchema.extend({
  provider: z.literal(LoggingProvider.FILE),
});

/**
 * Loki configuration schema
 */
export const LokiConfigSchema = LoggingConfigSchema.extend({
  provider: z.literal(LoggingProvider.LOKI),
  host: z.string().optional(),
  userName: z.string().optional(),
  password: z.string().optional(),
  // Optional labels for filtering in Grafana
  namespace: z.string().optional(),
  env: z.string().optional(),
});

/**
 * Type definitions
 */
export type LoggingConfig = z.infer<typeof LoggingConfigSchema>;
export type ConsoleLoggingConfig = z.infer<typeof ConsoleLoggingConfigSchema>;
export type LocalFileLoggingConfig = z.infer<
  typeof LocalFileLoggingConfigSchema
>;
export type LokiConfig = z.infer<typeof LokiConfigSchema>;

/**
 * Union type for all provider configs
 */
export type LoggingProviderConfig =
  | ConsoleLoggingConfig
  | LocalFileLoggingConfig
  | LokiConfig;
