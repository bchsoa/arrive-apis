import LokiTransport from 'winston-loki';
import { format } from 'winston';
import { getLokiConfig } from './loki-config';
import { ConfigService } from '@hsoa/hsoa-library-config';

export const createLokiTransport = (
  configService: ConfigService,
  serviceName: string,
): LokiTransport | null => {
  const config = getLokiConfig(configService, serviceName);

  if (!config || !config.isConfigured) {
    return null;
  }

  // Construct basicAuth from userName and password
  const basicAuth = `${config.userName}:${config.password}`;

  return new LokiTransport({
    host: config.host,
    basicAuth: basicAuth,
    labels: { app: config.appName },
    json: true,
    level: config.logLevel,
    replaceTimestamp: true,
    format: format.combine(
      format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      format.json(),
    ),
    // onConnectionError: (err) => {
    //   console.error('Loki connection error:', err);
    // },
  });
};
