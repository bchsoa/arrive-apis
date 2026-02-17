import { format, Logger, transports } from 'winston';
import LokiTransport from 'winston-loki';
import { sanitizeLog } from '../utils/log-sanitizer';
import { createLokiTransport } from '../loki/loki-transport';
import { Provider } from '@nestjs/common';
import {
  ConfigService,
  LoggingProvider,
  LokiConfig,
} from '@hsoa/hsoa-library-config';

// Used in @Inject decorator
export const LOGGER_INJECTION_TOKEN = 'LOGGER';

export const loggerProvider: Provider = {
  provide: LOGGER_INJECTION_TOKEN,
  inject: [ConfigService],
  useFactory: (configService: ConfigService) => {
    const loggingConfig = configService.getLoggingConfig();
    const provider = loggingConfig.provider;
    const appName = loggingConfig.appName;
    const logLevel = loggingConfig.logLevel;
    const isProduction = configService.getEnvironment() === 'production';

    const allTransports: Array<
      | transports.ConsoleTransportInstance
      | transports.FileTransportInstance
      | LokiTransport
    > = [];

    // Sanitization format
    const sanitizationFormat = format((info) => {
      if (typeof info.message === 'string') {
        info.message = sanitizeLog(info.message) as string;
      }
      if (info.metadata) {
        info.metadata = sanitizeLog(info.metadata);
      }
      return info;
    })();

    // Custom format for all transports
    const customFormat = format.combine(
      sanitizationFormat,
      format.timestamp({}),
      format.errors({ stack: true }),
      format.metadata(),
      format.json(),
    );

    // Always add console transport for local debugging and kubectl logs
    if (provider == LoggingProvider.CONSOLE || !isProduction) {
      // Console-specific format
      const consoleFormat = format.combine(
        format.timestamp({}),
        format.colorize(),
        format.align(),
        format.printf(
          ({ level, message, timestamp, correlationId, ...meta }) => {
            const correlationIdStr =
              correlationId && typeof correlationId === 'string'
                ? ` [${String(correlationId)}]`
                : '';
            const metaStr = Object.keys(meta).length
              ? JSON.stringify(meta, null, 2)
              : '';
            return `${String(timestamp)} [${appName}] ${String(level)}: ${String(message)}${correlationIdStr} ${metaStr}`.trim();
          },
        ),
      );

      allTransports.push(
        new transports.Console({
          format: consoleFormat,
        }),
      );
    }
    // Local file transport
    if (provider == LoggingProvider.FILE) {
      const cwd = process.cwd();

      allTransports.push(
        // App specific log file
        new transports.File({
          filename: `${cwd}/../logs/${appName ?? 'unspecified-app'}.log`,
          options: {
            flags: 'w',
          },
        }),
        // Combined log file
        new transports.File({
          filename: `${cwd}/../logs/combined.log`,
          options: {
            flags: 'w',
          },
        }),
      );
    }
    // Loki transport
    else if (provider == LoggingProvider.LOKI) {
      const lokiTransport = createLokiTransport(loggingConfig as LokiConfig);
      if (lokiTransport) {
        allTransports.push(lokiTransport);
      }
    }

    return new Logger({
      level: logLevel,
      format: customFormat,
      transports: allTransports,
      defaultMeta: { service: appName },
      exitOnError: false,
    });
  },
};
