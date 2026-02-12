import {
  FileLoggingConfig,
  LoggingConfig,
  LoggingProvider,
  LokiConfig,
} from './schemas/logging.config';
import {
  S3Config,
  StorageConfig,
  StorageProvider,
} from './schemas/storage.config';
import {
  EmailConfig,
  EmailProvider,
  SendGridConfig,
  SmtpConfig,
} from './schemas/email.config';
import { SMSConfig, SMSProvider, TwilioConfig } from './schemas/sms.config';
import { DatabaseConfig } from './schemas/database.config';
import { DocuSignConfig } from './schemas/docusign.config';
import {
  CorePostHogConfig,
  EnabledPostHogConfig,
} from './schemas/posthog.config';
import { CognitoConfig } from './schemas/cognito.config';
import { GlobalConfig } from './schemas/global.config';
import { ArriveServiceConfig } from './schemas/arrive.config';
import { AuthServiceConfig } from './schemas/auth.config';
import { ServiceConfigKey } from './schemas/services.config';
import { AppsConfigKey } from './schemas/apps.config';
import path from 'path';
import { existsSync } from 'fs';
import { configDotenv } from 'dotenv';

export type ConfigKey =
  | 'logging'
  | 'storage'
  | 'email'
  | 'sms'
  | 'database'
  | 'docusign'
  | 'posthog'
  | 'cognito'
  | 'global'
  | 'arriveService'
  | 'authService';

type LoadedConfigs = Record<ConfigKey, object | undefined>;

export class ConfigService {
  private loadedConfigs: LoadedConfigs = {} as LoadedConfigs;

  constructor() {
    this.loadEnv();
  }

  private loadEnv() {
    const envPath = path.resolve(process.cwd(), '.env');

    if (existsSync(envPath)) {
      console.log(`Loading environment from: ${envPath}`);
      configDotenv({
        path: envPath,
      });
    } else {
      console.log('No .env file found, using system environment variables');
    }
  }

  // ===========================
  // Main Config Getters
  // ===========================

  /**
   * Get global configuration
   */
  getGlobalConfig(serviceName?: string): GlobalConfig {
    if (!this.loadedConfigs['global']) {
      const globalConfig = new GlobalConfig();
      globalConfig.loadFromEnv(serviceName);

      this.loadedConfigs['global'] = globalConfig;
    }

    return this.loadedConfigs['global'] as GlobalConfig;
  }

  /**
   * Get database configuration
   */
  getDatabaseConfig(serviceName?: string): DatabaseConfig {
    if (!this.loadedConfigs['database']) {
      const databaseConfig = new DatabaseConfig();
      databaseConfig.loadFromEnv(serviceName);

      this.loadedConfigs['database'] = databaseConfig;
    }

    return this.loadedConfigs['database'] as DatabaseConfig;
  }

  /**
   * Get DocuSign configuration
   */
  getDocuSignConfig(serviceName?: string): DocuSignConfig {
    if (!this.loadedConfigs['docusign']) {
      const docusignConfig = new DocuSignConfig();
      docusignConfig.loadFromEnv(serviceName);

      this.loadedConfigs['docusign'] = docusignConfig;
    }

    return this.loadedConfigs['docusign'] as DocuSignConfig;
  }

  /**
   * Get logging configuration
   */
  getLoggingConfig(serviceName?: string): LoggingConfig {
    if (!this.loadedConfigs['logging']) {
      let loggingConfig = new LoggingConfig();
      loggingConfig.loadFromEnv(serviceName);
      // handle provider logic
      switch (loggingConfig.provider) {
        case LoggingProvider.FILE:
          loggingConfig = new FileLoggingConfig();
          break;
        case LoggingProvider.LOKI:
          loggingConfig = new LokiConfig();
          break;
      }

      loggingConfig.loadFromEnv(serviceName);

      this.loadedConfigs['logging'] = loggingConfig;
    }

    return this.loadedConfigs['logging'] as LoggingConfig;
  }

  /**
   * Get storage configuration
   */
  getStorageConfig(serviceName?: string): StorageConfig {
    if (!this.loadedConfigs['storage']) {
      let storageConfig = new StorageConfig();
      storageConfig.loadFromEnv(serviceName);

      switch (storageConfig.provider) {
        case StorageProvider.S3:
          storageConfig = new S3Config();
      }

      storageConfig.loadFromEnv(serviceName);

      this.loadedConfigs['storage'] = storageConfig;
    }

    return this.loadedConfigs['storage'] as StorageConfig;
  }

  /**
   * Get email configuration
   */
  getEmailConfig(serviceName?: string): EmailConfig {
    if (!this.loadedConfigs['email']) {
      let emailConfig = new EmailConfig();
      emailConfig.loadFromEnv(serviceName);

      switch (emailConfig.provider) {
        case EmailProvider.SENDGRID:
          emailConfig = new SendGridConfig();
          break;
        case EmailProvider.SMTP:
          emailConfig = new SmtpConfig();
          break;
      }

      emailConfig.loadFromEnv(serviceName);

      this.loadedConfigs['email'] = emailConfig;
    }

    return this.loadedConfigs['email'] as EmailConfig;
  }

  /**
   * Get SMS configuration
   */
  getSMSConfig(serviceName?: string): SMSConfig {
    if (!this.loadedConfigs['sms']) {
      let smsConfig = new SMSConfig();
      smsConfig.loadFromEnv(serviceName);

      switch (smsConfig.provider) {
        case SMSProvider.TWILIO:
          smsConfig = new TwilioConfig();
          break;
      }

      smsConfig.loadFromEnv(serviceName);

      this.loadedConfigs['sms'] = smsConfig;
    }

    return this.loadedConfigs['sms'] as SMSConfig;
  }

  /**
   * Get PostHog configuration
   */
  getPostHogConfig(serviceName?: string): EnabledPostHogConfig | null {
    if (!this.loadedConfigs['posthog']) {
      let posthogConfig = new CorePostHogConfig();
      posthogConfig.loadFromEnv(serviceName);

      // post hog is optional
      if (!posthogConfig.apiKey) {
        return null;
      }

      posthogConfig = new EnabledPostHogConfig();
      posthogConfig.loadFromEnv(serviceName);

      this.loadedConfigs['posthog'] = posthogConfig;
    }

    return this.loadedConfigs['posthog'] as EnabledPostHogConfig;
  }

  /**
   * Get Cognito configuration
   */
  getCognitoConfig(serviceName?: string): CognitoConfig {
    if (!this.loadedConfigs['cognito']) {
      const cognitoConfig = new CognitoConfig();
      cognitoConfig.loadFromEnv(serviceName);

      this.loadedConfigs['cognito'] = cognitoConfig;
    }

    return this.loadedConfigs['cognito'] as CognitoConfig;
  }

  /**
   * Get Arrive service configuration
   */
  getArriveServiceConfig(serviceName?: string): ArriveServiceConfig {
    if (!this.loadedConfigs['arriveService']) {
      const arriveServiceConfig = new ArriveServiceConfig();
      arriveServiceConfig.loadFromEnv(serviceName);

      this.loadedConfigs['arriveService'] = arriveServiceConfig;
    }

    return this.loadedConfigs['arriveService'] as ArriveServiceConfig;
  }

  /**
   * Get Auth service configuration
   */
  getAuthServiceConfig(serviceName?: string): AuthServiceConfig {
    if (!this.loadedConfigs['authService']) {
      const authServiceConfig = new AuthServiceConfig();
      authServiceConfig.loadFromEnv(serviceName);

      this.loadedConfigs['authService'] = authServiceConfig;
    }

    return this.loadedConfigs['authService'] as AuthServiceConfig;
  }

  // ===========================
  // Helper Methods
  // ===========================

  /**
   * Get service URL by name
   */
  getServiceUrl(name: ServiceConfigKey): string {
    return this.getGlobalConfig().services[name].url;
  }

  /**
   * Get service port by name
   */
  getServicePort(name: ServiceConfigKey): number {
    return this.getGlobalConfig().services[name].port;
  }

  /**
   * Get app service URL by name
   */
  getAppServiceUrl(name: AppsConfigKey): string {
    return this.getGlobalConfig().appServices[name].url;
  }

  /**
   * Get app service port by name
   */
  getAppServicePort(name: AppsConfigKey): number {
    return this.getGlobalConfig().appServices[name].port;
  }

  /**
   * Get app URL by name
   * Only validates app URL env vars when this method is called
   */
  getAppUrl(name: AppsConfigKey): string {
    return this.getGlobalConfig().appServices[name].url;
  }

  /**
   * Get environment
   */
  getEnvironment(): string {
    return this.getGlobalConfig().environment;
  }

  /**
   * Get current service port (legacy method)
   * @deprecated Use getServicePort instead
   */
  getCurrentServicePort(current: ServiceConfigKey): number {
    return this.getServicePort(current);
  }

  /**
   * Generic get method for backward compatibility
   * @deprecated Use specific getters instead
   */
  get<T>(path: string): T | undefined {
    /* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access */
    return path
      .split('.')
      .reduce((obj: any, key) => obj?.[key], this.getGlobalConfig()) as T;
    /* eslint-enable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access */
  }
}
