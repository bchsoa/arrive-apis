import { IsEnum, IsIn, IsOptional, IsString } from 'class-validator';
import { ConfigSchema, EnvVar } from './config-schema';
import { IsValue } from '@hsoa/hsoa-library-commons';

/**
 * Logging provider types
 */
export enum LoggingProvider {
  CONSOLE = 'console',
  FILE = 'file',
  LOKI = 'loki',
}

export const LOG_LEVELS = [
  'silly',
  'debug',
  'verbose',
  'info',
  'warn',
  'error',
];

export class LoggingConfig extends ConfigSchema {
  @IsEnum(LoggingProvider)
  @EnvVar('LOGGING_PROVIDER', LoggingProvider.CONSOLE)
  provider: LoggingProvider;

  @IsString()
  @EnvVar('APP_NAME', 'hsoa-app')
  appName: string;

  @IsString()
  @IsIn(LOG_LEVELS, {
    message: `LOG_LEVEL must be one of the following: ${LOG_LEVELS.toString()}`,
  })
  @EnvVar('LOG_LEVEL', 'info')
  logLevel: string;
}

/**
 * Console logging configuration
 */
export class ConsoleLoggingConfig extends LoggingConfig {
  @IsValue(LoggingProvider.CONSOLE)
  provider: LoggingProvider = LoggingProvider.CONSOLE;
}

/**
 * Local file logging configuration
 */
export class FileLoggingConfig extends LoggingConfig {
  @IsValue(LoggingProvider.FILE)
  provider: LoggingProvider = LoggingProvider.FILE;

  @IsString()
  @EnvVar('LOG_FOLDER', './logs')
  logsFolder: string;
}

/**
 * Loki configuration
 */
export class LokiConfig extends LoggingConfig {
  @IsValue(LoggingProvider.LOKI)
  provider: LoggingProvider = LoggingProvider.LOKI;

  @IsString()
  @EnvVar('LOKI_HOST')
  host!: string;

  @IsString()
  @EnvVar('LOKI_USERNAME')
  userName: string;

  @IsString()
  @EnvVar('LOKI_PASSWORD')
  password: string;

  @IsString()
  @IsOptional()
  @EnvVar('NAMESPACE')
  namespace?: string; // Optional labels for filtering in Grafana

  @IsString()
  @IsOptional()
  @EnvVar('ENV')
  env?: string; // Optional labels for filtering in Grafana
}
