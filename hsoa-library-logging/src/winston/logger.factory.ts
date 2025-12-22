import { transports, Logger, format } from 'winston';
import { createLokiTransport } from '../loki/loki-transport';
import LokiTransport from 'winston-loki';
import { sanitizeLog } from '../utils/log-sanitizer';
import { ConfigService } from '@hsoa/hsoa-library-config';

export const LoggerFactory = (
  appName: string,
  logLevel: string,
  configService?: ConfigService,
): Logger => {
  const isProduction = process.env.NODE_ENV === 'production';
  const allTransports: Array<
    transports.ConsoleTransportInstance | LokiTransport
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
    format.timestamp({ format: 'iso' }),
    format.errors({ stack: true }),
    format.metadata(),
    format.json(),
  );

  // Console-specific format
  const consoleFormat = format.combine(
    format.timestamp({ format: 'iso8601' }),
    format.colorize(),
    format.align(),
    format.printf(({ level, message, timestamp, correlationId, ...meta }) => {
      const correlationIdStr =
        correlationId && typeof correlationId === 'string'
          ? ` [${String(correlationId)}]`
          : '';
      const metaStr = Object.keys(meta).length
        ? JSON.stringify(meta, null, 2)
        : '';
      return `${String(timestamp)} [${appName}] ${String(level)}: ${String(message)}${correlationIdStr} ${metaStr}`.trim();
    }),
  );

  if (isProduction && configService) {
    const lokiTransport = createLokiTransport(configService, appName);
    if (lokiTransport) {
      allTransports.push(lokiTransport);
    }
  } else {
    allTransports.push(
      new transports.Console({
        level: 'debug',
        format: consoleFormat,
      }),
    );
  }

  return new Logger({
    level: process.env.LOG_LEVEL || logLevel || 'info',
    format: customFormat,
    transports: allTransports,
    defaultMeta: { service: appName },
    exitOnError: false,
  });
};

export default LoggerFactory;
