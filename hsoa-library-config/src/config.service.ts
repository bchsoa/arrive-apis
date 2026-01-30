import { Injectable } from '@nestjs/common';
import { ConfigLoader } from './loaders/config-loader';
import {
  GlobalConfig,
  CognitoConfig,
  CognitoSchema,
  AppsUrlConfig,
  AppsUrlSchema,
} from './schemas/global.schema';
import {
  DatabaseConfig,
  DatabaseConfigSchema,
} from './schemas/database.schema';
import {
  DocuSignConfig,
  DocuSignConfigSchema,
} from './schemas/docusign.schema';
import {
  ConsoleLoggingConfig,
  ConsoleLoggingConfigSchema,
  LocalFileLoggingConfig,
  LocalFileLoggingConfigSchema,
  LoggingProvider,
  LoggingProviderConfig,
  LokiConfig,
  LokiConfigSchema,
} from './schemas/logging.schema';
import { PostHogConfig, PostHogConfigSchema } from './schemas/posthog.schema';
import {
  StorageProviderConfig,
  S3ConfigSchema,
  StorageProvider,
} from './schemas/storage.schema';
import {
  EmailProvider,
  EmailProviderConfig,
  SendGridConfigSchema,
  SmtpConfigSchema,
} from './schemas/email.schema';
import { EnvLoader } from './loaders/env-loader';
import { ConfigValidator } from './validation/config-validator';
import {
  SMSProviderConfig,
  SMSProvider,
  TwilioConfig,
  TwilioConfigSchema,
} from './schemas/sms.schema';
import z from 'zod';

@Injectable()
export class ConfigService {
  private readonly globalConfig: GlobalConfig;
  private cognitoConfig?: CognitoConfig;
  private appsUrlConfig?: AppsUrlConfig;

  constructor() {
    this.globalConfig = ConfigLoader.loadGlobalConfig();
  }

  /**
   * Get global configuration
   */
  getGlobal(): GlobalConfig {
    return this.globalConfig;
  }

  /**
   * Get service URL by name
   */
  getServiceUrl(name: keyof GlobalConfig['services']): string {
    return this.globalConfig.services[name].url;
  }

  /**
   * Get service port by name
   */
  getServicePort(name: keyof GlobalConfig['services']): number {
    return this.globalConfig.services[name].port;
  }

  /**
   * Get service URL by name
   */
  getAppServiceUrl(name: keyof GlobalConfig['appServices']): string {
    return this.globalConfig.appServices[name].url;
  }

  /**
   * Get service port by name
   */
  getAppServicePort(name: keyof GlobalConfig['appServices']): number {
    return this.globalConfig.appServices[name].port;
  }

  /**
   * Get app URL by name (lazy-loaded)
   * Only validates app URL env vars when this method is called
   */
  getAppUrl(name: 'agent' | 'buyer'): string {
    // Return cached config if already loaded
    if (this.appsUrlConfig) {
      return this.appsUrlConfig[name];
    }

    // Lazy load apps URL configuration
    const rawConfig = {
      agent: EnvLoader.getString('AGENT_APP_URL'),
      buyer: EnvLoader.getString('BUYER_APP_URL'),
    };

    // Validate and cache the result
    this.appsUrlConfig = ConfigValidator.validateOrExit(
      AppsUrlSchema,
      rawConfig as unknown,
      'Apps',
    );

    return this.appsUrlConfig[name];
  }

  /**
   * Get current service port (legacy method)
   * @deprecated Use getServicePort instead
   */
  getCurrentServicePort(current: keyof GlobalConfig['services']): number {
    return this.getServicePort(current);
  }

  /**
   * Get Cognito configuration (lazy-loaded)
   * Only validates Cognito env vars when this method is called
   */
  getCognito(): CognitoConfig {
    // Return cached config if already loaded
    if (this.cognitoConfig) {
      return this.cognitoConfig;
    }

    // Lazy load Cognito configuration
    const cognitoUserPoolId = EnvLoader.getString('COGNITO_USER_POOL_ID');
    const cognitoRegion = EnvLoader.getString('COGNITO_REGION');

    const rawConfig = {
      userPoolId: cognitoUserPoolId,
      clientId: EnvLoader.getString('COGNITO_APP_CLIENT_ID'),
      region: cognitoRegion,
      authority: `https://cognito-idp.${cognitoRegion}.amazonaws.com/${cognitoUserPoolId}`,
    };

    // Validate and cache the result
    this.cognitoConfig = ConfigValidator.validateOrExit(
      CognitoSchema,
      rawConfig as unknown,
      'Cognito',
    );

    return this.cognitoConfig;
  }

  /**
   * Get environment
   */
  getEnvironment() {
    return this.globalConfig.environment;
  }

  /**
   * Load and validate database configuration
   */
  getDatabaseConfig(serviceName: string): DatabaseConfig {
    const rawConfig = {
      host: EnvLoader.getString('DATABASE_HOST', 'localhost'),
      port: EnvLoader.parseInt('DATABASE_PORT', 5432),
      name: EnvLoader.getString('DATABASE_NAME', 'hsoa_db'),
      schema: EnvLoader.getString('DATABASE_SCHEMA'),
      user: EnvLoader.getString('DATABASE_USER', 'admin'),
      password: EnvLoader.getString('DATABASE_PASSWORD', 'admin'),
      ssl: EnvLoader.parseBoolean('DATABASE_SSL', false),
      synchronize: EnvLoader.parseBoolean('DATABASE_SYNCHRONIZE', false),
      logging: EnvLoader.parseBoolean('DATABASE_LOGGING', false),
    };

    return ConfigValidator.validateOrExit(
      DatabaseConfigSchema,
      rawConfig as unknown,
      serviceName,
    );
  }

  /**
   * Load and validate DocuSign configuration
   */
  getDocuSignConfig(serviceName: string): DocuSignConfig {
    const rawConfig = {
      integrationKey: EnvLoader.getString('DOCUSIGN_INTEGRATION_KEY'),
      userId: EnvLoader.getString('DOCUSIGN_USER_ID'),
      authServer: EnvLoader.getString('DOCUSIGN_AUTH_SERVER'),
      apiHost: EnvLoader.getString('DOCUSIGN_API_HOST'),
      apiVersion: EnvLoader.getString('DOCUSIGN_API_VERSION', 'v2/'),
      scopes: EnvLoader.getArray('DOCUSIGN_SCOPES', [
        'signature',
        'impersonation',
      ]),
      redirectUri: EnvLoader.getString(
        'DOCUSIGN_REDIRECT_URI',
        'http://localhost:3000',
      ),
      privateKeyBase64: EnvLoader.getString('DOCUSIGN_PRIVATE_KEY_BASE64'),
      baaTemplateId: EnvLoader.getString('DOCUSIGN_BAA_TEMPLATE_ID'),
      phmLambdaUrl: EnvLoader.getString(
        'PHM_LAMBDA_URL',
        'https://42iscjdbxb.execute-api.us-east-1.amazonaws.com/dev/',
      ),
      phmLambdaApiKey: EnvLoader.getString(
        'PHM_LAMBDA_API_KEY',
        '1ecD8hMyEYOc1ThHTCHn1NIJYShvQtc68ZTWBsi1',
      ),
      numCoBuyersAllowed: EnvLoader.parseInt(
        'DOCUSIGN_NUM_COBUYERS_ALLOWED',
        1,
      ),
    };

    return ConfigValidator.validateOrExit(
      DocuSignConfigSchema,
      rawConfig as unknown,
      serviceName,
    );
  }

  /**
   * Load and validate logging configuration
   */
  getLoggingConfig(serviceName?: string): LoggingProviderConfig {
    const provider = EnvLoader.getString(
      'LOGGING_PROVIDER',
      LoggingProvider.CONSOLE,
    ).toLocaleLowerCase();

    const baseRawConfig = {
      appName: EnvLoader.getString('APP_NAME', 'hsoa-app'),
      logLevel: EnvLoader.getString('LOG_LEVEL', 'info'),
    };

    // if serviceName is not provided (eg: in a lib) use logger config app name or default to unknown
    const serviceOrAppName =
      serviceName ?? baseRawConfig.appName ?? 'Unknown App';

    let rawConfig: LoggingProviderConfig | undefined;
    let configSchema: z.ZodObject<any> | undefined;

    if (provider == LoggingProvider.CONSOLE.valueOf()) {
      const consoleConfig: ConsoleLoggingConfig = {
        provider: LoggingProvider.CONSOLE,

        ...baseRawConfig,
      };
      rawConfig = consoleConfig;
      configSchema = ConsoleLoggingConfigSchema;
    } else if (provider == LoggingProvider.FILE.valueOf()) {
      const localFileConfig: LocalFileLoggingConfig = {
        provider: LoggingProvider.FILE,

        ...baseRawConfig,
      };
      rawConfig = localFileConfig;
      configSchema = LocalFileLoggingConfigSchema;
    } else if (provider == LoggingProvider.LOKI.valueOf()) {
      const lokiConfig: LokiConfig = {
        provider: LoggingProvider.LOKI,
        host: EnvLoader.getString('LOKI_HOST'),
        userName: EnvLoader.getString('LOKI_USERNAME'),
        password: EnvLoader.getString('LOKI_PASSWORD'),
        namespace: EnvLoader.getOptionalString('NAMESPACE'),
        env: EnvLoader.getOptionalString('ENV'),

        ...baseRawConfig,
      };
      rawConfig = lokiConfig;
      configSchema = LokiConfigSchema;
    }

    if (rawConfig && configSchema) {
      return ConfigValidator.validateOrExit(
        configSchema,
        rawConfig as unknown,
        serviceOrAppName,
      ) as LoggingProviderConfig;
    }

    throw new Error(`Unsupported logging provider: ${provider}`);
  }

  /**
   * Load and validate storage configuration
   */
  getStorageConfig(serviceName: string): StorageProviderConfig {
    const provider = EnvLoader.getString(
      'STORAGE_PROVIDER',
      's3',
    ) as StorageProvider;

    if (provider === StorageProvider.S3) {
      const endpoint = process.env.AWS_S3_ENDPOINT;
      const sessionToken = process.env.AWS_SESSION_TOKEN;

      const rawConfig = {
        provider: StorageProvider.S3,
        accessKeyId: EnvLoader.getString('AWS_ACCESS_KEY_ID'),
        secretAccessKey: EnvLoader.getString('AWS_SECRET_ACCESS_KEY'),
        region: EnvLoader.getString('AWS_REGION', 'us-east-1'),
        defaultBucket: EnvLoader.getString('AWS_S3_BUCKET'),
        forcePathStyle: EnvLoader.parseBoolean(
          'AWS_S3_FORCE_PATH_STYLE',
          false,
        ),
        signedUrlExpiration: EnvLoader.parseInt(
          'AWS_S3_SIGNED_URL_EXPIRATION',
          3600,
        ),
        signingSecret: EnvLoader.getString('STORAGE_SIGNING_SECRET'),
        ...(endpoint && { endpoint }),
        ...(sessionToken && { sessionToken }),
      };

      return ConfigValidator.validateOrExit(
        S3ConfigSchema,
        rawConfig as unknown,
        serviceName,
      ) as StorageProviderConfig;
    }

    throw new Error(`Unsupported storage provider: ${provider}`);
  }

  /**
   * Load and validate email configuration
   */
  getEmailConfig(serviceName: string): EmailProviderConfig {
    const provider = EnvLoader.getString(
      'EMAIL_PROVIDER',
      EmailProvider.SENDGRID,
    ).toLocaleLowerCase();

    if (provider == EmailProvider.SENDGRID.valueOf()) {
      const rawConfig = {
        provider: EmailProvider.SENDGRID,
        // required
        apiKey: EnvLoader.getString('SENDGRID_API_KEY'),
        senderEmail: EnvLoader.getString('SENDGRID_SENDER_EMAIL'),
        senderFirstName: EnvLoader.getString('SENDGRID_SENDER_FIRSTNAME'),
        senderLastName: EnvLoader.getString('SENDGRID_SENDER_LASTNAME'),
        arriveUnsubscribeGroupId: EnvLoader.parseInt(
          'SENDGRID_ARRIVE_UNSUBSCRIBE_GROUP_ID',
        ),
        baaEmailTemplateId: EnvLoader.getString(
          'SENDGRID_BAA_EMAIL_TEMPLATE_ID',
        ),
        baaCompletedAgentEmailTemplateId: EnvLoader.getString(
          'SENDGRID_BAA_COMPLETED_AGENT_EMAIL_TEMPLATE_ID',
        ),
        baaCompletedBuyerEmailTemplateId: EnvLoader.getString(
          'SENDGRID_BAA_COMPLETED_BUYER_EMAIL_TEMPLATE_ID',
        ),
      };

      return ConfigValidator.validateOrExit(
        SendGridConfigSchema,
        rawConfig as unknown,
        serviceName,
      );
    }

    if (provider == EmailProvider.SMTP.valueOf()) {
      const rawConfig = {
        provider: EmailProvider.SMTP,
        host: EnvLoader.getString('SMTP_HOST'),
        port: EnvLoader.parseInt('SMTP_PORT'),
        secure: EnvLoader.parseBoolean('SMTP_SECURE', false),
        senderEmail: EnvLoader.getString('SMTP_SENDER_EMAIL'),
        senderFirstName: EnvLoader.getString('SMTP_SENDER_FIRSTNAME'),
        senderLastName: EnvLoader.getString('SMTP_SENDER_LASTNAME'),
        username: EnvLoader.getOptionalString('SMTP_USERNAME'),
        password: EnvLoader.getOptionalString('SMTP_PASSWORD'),
      };

      return ConfigValidator.validateOrExit(
        SmtpConfigSchema,
        rawConfig,
        serviceName,
      );
    }

    throw new Error(`Unsupported email provider: ${provider}`);
  }

  /**
   * Load and validate SMS configuration
   */
  getSMSConfig(serviceName: string): SMSProviderConfig {
    const provider = EnvLoader.getString(
      'SMS_PROVIDER',
      SMSProvider.TWILIO,
    ).toLocaleLowerCase();

    if (provider == SMSProvider.TWILIO.valueOf()) {
      const rawConfig: TwilioConfig = {
        provider: SMSProvider.TWILIO,
        accountSID: EnvLoader.getString('TWILIO_ACCOUNT_SID'),
        authToken: EnvLoader.getString('TWILIO_AUTH_TOKEN'),
        from: EnvLoader.getString('TWILIO_SMS_FROM'),
      };

      return ConfigValidator.validateOrExit(
        TwilioConfigSchema,
        rawConfig,
        serviceName,
      );
    }

    throw new Error(`Unsupported sms provider: ${provider}`);
  }

  /**
   * Load and validate PostHog configuration
   */
  getPostHogConfig(serviceName: string): PostHogConfig | null {
    // Return null if API key is not configured (PostHog is optional)
    const apiKey = process.env.POSTHOG_API_KEY;
    if (!apiKey) {
      return null;
    }

    const rawConfig = {
      enabled: EnvLoader.parseBoolean('POSTHOG_ENABLED', true),
      apiKey,
      host: EnvLoader.getString('POSTHOG_HOST', 'https://us.i.posthog.com'),
      flushAt: EnvLoader.parseInt('POSTHOG_FLUSH_AT', 1),
      flushInterval: EnvLoader.parseInt('POSTHOG_FLUSH_INTERVAL', 0),
    };

    return ConfigValidator.validateOrExit(
      PostHogConfigSchema,
      rawConfig as unknown,
      serviceName,
    );
  }

  /**
   * Generic get method for backward compatibility
   * @deprecated Use specific getters instead
   */
  get<T>(path: string): T | undefined {
    /* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access */
    return path
      .split('.')
      .reduce((obj: any, key) => obj?.[key], this.globalConfig) as T;
    /* eslint-enable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access */
  }
}
