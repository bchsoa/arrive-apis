import LokiTransport from 'winston-loki';
import { format } from 'winston';
import { getLokiConfig } from './loki-config';
import { ConfigService } from '@hsoa/hsoa-library-config';

export const createLokiTransport = (
  configService: ConfigService,
  serviceName: string,
): LokiTransport | null => {
  const config = getLokiConfig(configService, serviceName);
  if (!config.isEnabled) {
    return null;
  }

  // Construct basicAuth from userName and password
  // Non-null assertions safe here - fields are guaranteed when isEnabled=true
  const basicAuth = `${config.userName}:${config.password}`;

  // Build labels for Grafana filtering
  const labels: Record<string, string> = { app: config.appName! };
  if (config.namespace) labels.namespace = config.namespace;
  if (config.env) labels.env = config.env;

  return new LokiTransport({
    host: config.host!,
    basicAuth: basicAuth,
    labels,
    json: true,
    level: config.logLevel,
    replaceTimestamp: true,
    format: format.combine(
      format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      format.json(),
    ),
    onConnectionError: (err) => {
      console.error('Loki connection error:', err);
    },
  });
};
