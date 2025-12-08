import { EnvLoader } from './env-loader';
import { ConfigValidator } from '../validation/config-validator';
import { GlobalConfigSchema, GlobalConfig } from '../schemas/global.schema';

export class ConfigLoader {
  /**
   * Load global configuration from environment
   */
  static loadGlobalConfig(): GlobalConfig {
    // Load .env file first
    EnvLoader.load();

    const rawConfig = {
      environment: process.env.NODE_ENV || 'development',
      services: {
        arrive: {
          url: EnvLoader.getString(
            'ARRIVE_SERVICE_URL',
            'http://localhost:3000',
          ),
          port: EnvLoader.parseInt('ARRIVE_SERVICE_PORT', 3000),
        },
        auth: {
          url: EnvLoader.getString('AUTH_SERVICE_URL', 'http://localhost:3001'),
          port: EnvLoader.parseInt('AUTH_SERVICE_PORT', 3001),
        },
        brokerage: {
          url: EnvLoader.getString(
            'BROKERAGE_SERVICE_URL',
            'http://localhost:3100',
          ),
          port: EnvLoader.parseInt('BROKERAGE_SERVICE_PORT', 3100),
        },
        consumer: {
          url: EnvLoader.getString(
            'CONSUMER_SERVICE_URL',
            'http://localhost:3101',
          ),
          port: EnvLoader.parseInt('CONSUMER_SERVICE_PORT', 3101),
        },
        messaging: {
          url: EnvLoader.getString(
            'MESSAGING_SERVICE_URL',
            'http://localhost:3102',
          ),
          port: EnvLoader.parseInt('MESSAGING_SERVICE_PORT', 3102),
        },
        documents: {
          url: EnvLoader.getString(
            'DOCUMENTS_SERVICE_URL',
            'http://localhost:3103',
          ),
          port: EnvLoader.parseInt('DOCUMENTS_SERVICE_PORT', 3103),
        },
      },
      appServices: {
        agent: {
          url: EnvLoader.getString('AGENT_APP_URL', 'http://localhost:5173'),
          port: EnvLoader.parseInt('AGENT_APP_PORT', 5173),
        },
        buyer: {
          url: EnvLoader.getString('BUYER_APP_URL', 'http://localhost:5174'),
          port: EnvLoader.parseInt('BUYER_APP_PORT', 5174),
        },
      },
    };

    return ConfigValidator.validateOrExit(
      GlobalConfigSchema,
      rawConfig as unknown,
      'Global',
    );
  }
}
