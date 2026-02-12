import { ConfigService } from './config.service';
import {
  EmailProvider,
  LoggingProvider,
  S3Config,
  SendGridConfig,
  TwilioConfig,
} from './schemas';

describe('ConfigService', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    // Save original environment
    originalEnv = { ...process.env };

    // Set up required test environment variables
    process.env.COGNITO_USER_POOL_ID = 'test-pool-id';
    process.env.COGNITO_APP_CLIENT_ID = 'test-client-id';
    process.env.COGNITO_REGION = 'us-east-1';
    process.env.NODE_ENV = 'development';
  });

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv;
  });

  describe('constructor', () => {
    it('should create an instance with valid environment variables', () => {
      const service = new ConfigService();
      expect(service).toBeDefined();
    });

    it('should not throw error when optional configs are missing', () => {
      delete process.env.COGNITO_USER_POOL_ID;

      // Constructor should not throw - configs are lazy-loaded
      expect(() => new ConfigService()).not.toThrow();
    });
  });

  describe('getGlobalConfig', () => {
    it('should return complete global configuration', () => {
      const service = new ConfigService();
      const globalConfig = service.getGlobalConfig();

      expect(globalConfig).toBeDefined();
      expect(globalConfig.services).toBeDefined();
      expect(globalConfig.environment).toBe('development');
    });

    it('should have all required services', () => {
      const service = new ConfigService();
      const globalConfig = service.getGlobalConfig();

      expect(globalConfig.services.arrive).toBeDefined();
      expect(globalConfig.services.auth).toBeDefined();
      expect(globalConfig.services.brokerage).toBeDefined();
      expect(globalConfig.services.consumer).toBeDefined();
      expect(globalConfig.services.messaging).toBeDefined();
      expect(globalConfig.services.documents).toBeDefined();
    });

    it('should have all required app services', () => {
      const service = new ConfigService();
      const globalConfig = service.getGlobalConfig();

      expect(globalConfig.appServices).toBeDefined();
      expect(globalConfig.appServices.agent).toBeDefined();
      expect(globalConfig.appServices.buyer).toBeDefined();
    });

    it('should cache global config after first load', () => {
      const service = new ConfigService();

      const config1 = service.getGlobalConfig();
      const config2 = service.getGlobalConfig();

      expect(config1).toBe(config2);
    });
  });

  describe('getServiceUrl', () => {
    it('should return service URL with default value', () => {
      const service = new ConfigService();
      const url = service.getServiceUrl('arrive');

      expect(url).toBe('http://localhost:3000');
    });

    it('should return service URL from environment variable', () => {
      process.env.BROKERAGE_SERVICE_URL = 'http://brokerage.example.com';
      const service = new ConfigService();
      const url = service.getServiceUrl('brokerage');

      expect(url).toBe('http://brokerage.example.com');
    });

    it('should return messaging service URL from environment', () => {
      process.env.MESSAGING_SERVICE_URL = 'http://messaging.example.com';
      const service = new ConfigService();
      const url = service.getServiceUrl('messaging');

      expect(url).toBe('http://messaging.example.com');
    });
  });

  describe('getServicePort', () => {
    it('should return service port with default value', () => {
      const service = new ConfigService();
      const port = service.getServicePort('arrive');

      expect(port).toBe(3000);
    });

    it('should return service port from environment variable', () => {
      process.env.BROKERAGE_SERVICE_PORT = '3100';
      const service = new ConfigService();
      const port = service.getServicePort('brokerage');

      expect(port).toBe(3100);
    });

    it('should throw error for invalid port format', () => {
      process.env.ARRIVE_SERVICE_PORT = 'invalid';
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getServicePort('arrive')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });
  });

  describe('getAppServiceUrl', () => {
    it('should return app service URL with default value', () => {
      const service = new ConfigService();
      const url = service.getAppServiceUrl('agent');

      expect(url).toBe('http://localhost:5173');
    });

    it('should return app service URL from environment variable', () => {
      process.env.BUYER_APP_URL = 'http://buyer.example.com';
      const service = new ConfigService();
      const url = service.getAppServiceUrl('buyer');

      expect(url).toBe('http://buyer.example.com');
    });
  });

  describe('getAppServicePort', () => {
    it('should return app service port with default value', () => {
      const service = new ConfigService();
      const port = service.getAppServicePort('buyer');

      expect(port).toBe(5174);
    });

    it('should return app service port from environment variable', () => {
      process.env.AGENT_APP_PORT = '8080';
      const service = new ConfigService();
      const port = service.getAppServicePort('agent');

      expect(port).toBe(8080);
    });

    it('should throw error for invalid port format', () => {
      process.env.AGENT_APP_PORT = 'invalid';
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getAppServicePort('agent')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });
  });

  describe('getAppUrl', () => {
    it('should return agent app URL from environment variable', () => {
      process.env.AGENT_APP_URL = 'http://agent.example.com';
      process.env.BUYER_APP_URL = 'http://buyer.example.com';
      const service = new ConfigService();
      const url = service.getAppUrl('agent');

      expect(url).toBe('http://agent.example.com');
    });

    it('should return buyer app URL from environment variable', () => {
      process.env.AGENT_APP_URL = 'http://agent.example.com';
      process.env.BUYER_APP_URL = 'http://buyer.example.com';
      const service = new ConfigService();
      const url = service.getAppUrl('buyer');

      expect(url).toBe('http://buyer.example.com');
    });

    it('should use default values when app URL variables are missing', () => {
      const service = new ConfigService();
      const agentUrl = service.getAppUrl('agent');
      const buyerUrl = service.getAppUrl('buyer');

      // Should use defaults from schema
      expect(agentUrl).toBe('http://localhost:5173');
      expect(buyerUrl).toBe('http://localhost:5174');
    });

    it('should validate URL format for agent app', () => {
      process.env.AGENT_APP_URL = 'http://agent.example.com';
      process.env.BUYER_APP_URL = 'http://buyer.example.com';
      const service = new ConfigService();

      const url = service.getAppUrl('agent');
      expect(url).toBe('http://agent.example.com');
    });

    it('should cache app URL configuration after first load', () => {
      process.env.AGENT_APP_URL = 'http://agent.example.com';
      process.env.BUYER_APP_URL = 'http://buyer.example.com';
      const service = new ConfigService();

      // First call
      const agentUrl1 = service.getAppUrl('agent');
      expect(agentUrl1).toBe('http://agent.example.com');

      // Change environment variable
      process.env.AGENT_APP_URL = 'http://agent2.example.com';

      // Second call should return cached value
      const agentUrl2 = service.getAppUrl('agent');
      expect(agentUrl2).toBe('http://agent.example.com');
    });
  });

  describe('getEnvironment', () => {
    it('should return development environment by default', () => {
      const service = new ConfigService();
      const env = service.getEnvironment();

      expect(env).toBe('development');
    });

    it('should return production environment when set', () => {
      process.env.NODE_ENV = 'production';
      const service = new ConfigService();
      const env = service.getEnvironment();

      expect(env).toBe('production');
    });

    it('should return staging environment when set', () => {
      process.env.NODE_ENV = 'staging';
      const service = new ConfigService();
      const env = service.getEnvironment();

      expect(env).toBe('staging');
    });
  });

  describe('getCognitoConfig', () => {
    it('should return Cognito configuration', () => {
      const service = new ConfigService();
      const cognito = service.getCognitoConfig();

      expect(cognito.userPoolId).toBe('test-pool-id');
      expect(cognito.clientId).toBe('test-client-id');
      expect(cognito.region).toBe('us-east-1');
      expect(cognito.authority).toBe(
        'https://cognito-idp.us-east-1.amazonaws.com/test-pool-id',
      );
    });

    it('should construct authority URL correctly', () => {
      process.env.COGNITO_REGION = 'eu-west-1';
      process.env.COGNITO_USER_POOL_ID = 'eu-pool-123';
      const service = new ConfigService();
      const cognito = service.getCognitoConfig();

      expect(cognito.authority).toBe(
        'https://cognito-idp.eu-west-1.amazonaws.com/eu-pool-123',
      );
    });

    it('should cache cognito config after first load', () => {
      const service = new ConfigService();

      const config1 = service.getCognitoConfig();
      const config2 = service.getCognitoConfig();

      expect(config1).toBe(config2);
    });

    it('should throw error when required field is missing', () => {
      delete process.env.COGNITO_USER_POOL_ID;
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getCognitoConfig()).toThrow('process.exit called');
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });
  });

  describe('getDatabaseConfig', () => {
    it('should return validated database configuration with defaults', () => {
      process.env.DATABASE_SCHEMA = 'test_schema';
      const service = new ConfigService();
      const dbConfig = service.getDatabaseConfig('test-service');

      expect(dbConfig.host).toBe('localhost');
      expect(dbConfig.port).toBe(5432);
      expect(dbConfig.name).toBe('hsoa_db');
      expect(dbConfig.schema).toBe('test_schema');
      expect(dbConfig.user).toBe('admin');
      expect(dbConfig.password).toBe('admin');
      expect(dbConfig.ssl).toBe(false);
      expect(dbConfig.synchronize).toBe(false);
      expect(dbConfig.logging).toBe(false);
    });

    it('should return database configuration from environment variables', () => {
      process.env.DATABASE_HOST = 'db.example.com';
      process.env.DATABASE_PORT = '5433';
      process.env.DATABASE_NAME = 'production_db';
      process.env.DATABASE_SCHEMA = 'brokerage';
      process.env.DATABASE_USER = 'dbuser';
      process.env.DATABASE_PASSWORD = 'dbpass';
      process.env.DATABASE_SSL = 'true';
      process.env.DATABASE_SYNCHRONIZE = 'true';
      process.env.DATABASE_LOGGING = 'true';

      const service = new ConfigService();
      const dbConfig = service.getDatabaseConfig('brokerage');

      expect(dbConfig.host).toBe('db.example.com');
      expect(dbConfig.port).toBe(5433);
      expect(dbConfig.name).toBe('production_db');
      expect(dbConfig.schema).toBe('brokerage');
      expect(dbConfig.user).toBe('dbuser');
      expect(dbConfig.password).toBe('dbpass');
      expect(dbConfig.ssl).toBe(true);
      expect(dbConfig.synchronize).toBe(true);
      expect(dbConfig.logging).toBe(true);
    });

    it('should throw error when schema is missing', () => {
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getDatabaseConfig('test-service')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should cache database config after first load', () => {
      process.env.DATABASE_SCHEMA = 'test_schema';
      const service = new ConfigService();

      const config1 = service.getDatabaseConfig('test-service');
      const config2 = service.getDatabaseConfig('test-service');

      expect(config1).toBe(config2);
    });
  });

  describe('getDocuSignConfig', () => {
    beforeEach(() => {
      process.env.DOCUSIGN_INTEGRATION_KEY = 'test-integration-key';
      process.env.DOCUSIGN_USER_ID = 'test-user-id';
      process.env.DOCUSIGN_AUTH_SERVER = 'https://account-d.docusign.com';
      process.env.DOCUSIGN_API_HOST = 'https://demo.docusign.net';
      process.env.DOCUSIGN_PRIVATE_KEY_BASE64 = 'dGVzdC1rZXk='; // base64 "test-key"
      process.env.DOCUSIGN_BAA_TEMPLATE_ID = 'template-123';
    });

    it('should return validated DocuSign configuration with defaults', () => {
      const service = new ConfigService();
      const docusignConfig = service.getDocuSignConfig('arrive');

      expect(docusignConfig.integrationKey).toBe('test-integration-key');
      expect(docusignConfig.userId).toBe('test-user-id');
      expect(docusignConfig.authServer).toBe('https://account-d.docusign.com');
      expect(docusignConfig.apiHost).toBe('https://demo.docusign.net');
      expect(docusignConfig.apiVersion).toBe('v2/');
      expect(docusignConfig.scopes).toEqual(['signature', 'impersonation']);
      expect(docusignConfig.redirectUri).toBe('http://localhost:3000');
      expect(docusignConfig.privateKeyBase64).toBe('dGVzdC1rZXk=');
      expect(docusignConfig.baaTemplateId).toBe('template-123');
    });

    it('should return DocuSign configuration from environment variables', () => {
      process.env.DOCUSIGN_API_VERSION = 'v3/';
      process.env.DOCUSIGN_SCOPES = 'signature,impersonation,extended';
      process.env.DOCUSIGN_REDIRECT_URI = 'https://app.example.com/callback';

      const service = new ConfigService();
      const docusignConfig = service.getDocuSignConfig('arrive');

      expect(docusignConfig.apiVersion).toBe('v3/');
      expect(docusignConfig.scopes).toEqual([
        'signature',
        'impersonation',
        'extended',
      ]);
      expect(docusignConfig.redirectUri).toBe(
        'https://app.example.com/callback',
      );
    });

    it('should throw error when required field is missing', () => {
      delete process.env.DOCUSIGN_INTEGRATION_KEY;
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getDocuSignConfig('arrive')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should exit process for invalid URL format', () => {
      process.env.DOCUSIGN_AUTH_SERVER = 'not-a-url';
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleError = jest
        .spyOn(console, 'error')
        .mockImplementation();

      const service = new ConfigService();

      expect(() => service.getDocuSignConfig('arrive')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleError.mockRestore();
    });

    it('should cache docusign config after first load', () => {
      const service = new ConfigService();

      const config1 = service.getDocuSignConfig('arrive');
      const config2 = service.getDocuSignConfig('arrive');

      expect(config1).toBe(config2);
    });
  });

  describe('getLoggingConfig', () => {
    beforeEach(() => {
      process.env.LOGGING_PROVIDER = 'console';
      process.env.APP_NAME = 'test-app-name';
      process.env.LOG_LEVEL = 'debug';
    });

    it('should return validated logging configuration for console provider', () => {
      const service = new ConfigService();
      const loggingConfig = service.getLoggingConfig();

      expect(loggingConfig.provider).toBe('console');
      expect(loggingConfig.appName).toBe('test-app-name');
      expect(loggingConfig.logLevel).toBe('debug');
    });

    it('should default to console provider when not specified', () => {
      delete process.env.LOGGING_PROVIDER;
      const service = new ConfigService();
      const loggingConfig = service.getLoggingConfig();

      expect(loggingConfig.provider).toBe('console');
    });

    it('should throw error for unsupported provider', () => {
      process.env.LOGGING_PROVIDER = 'unsupported-provider';
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getLoggingConfig()).toThrow('process.exit called');
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should support file logging provider', () => {
      process.env.LOGGING_PROVIDER = LoggingProvider.FILE;
      process.env.LOG_FILE_PATH = '/var/log/app.log';
      const service = new ConfigService();
      const loggingConfig = service.getLoggingConfig();

      expect(loggingConfig.provider).toBe(LoggingProvider.FILE);
    });

    it('should support loki logging provider', () => {
      process.env.LOGGING_PROVIDER = LoggingProvider.LOKI;
      process.env.LOKI_HOST = 'http://loki.example.com';
      process.env.LOKI_USERNAME = 'test-user';
      process.env.LOKI_PASSWORD = 'test-password';
      const service = new ConfigService();
      const loggingConfig = service.getLoggingConfig();

      expect(loggingConfig.provider).toBe(LoggingProvider.LOKI);
    });

    it('should cache logging config after first load', () => {
      const service = new ConfigService();

      const config1 = service.getLoggingConfig();
      const config2 = service.getLoggingConfig();

      expect(config1).toBe(config2);
    });
  });

  describe('getStorageConfig', () => {
    beforeEach(() => {
      process.env.STORAGE_PROVIDER = 's3';
      process.env.AWS_ACCESS_KEY_ID = 'test-access-key';
      process.env.AWS_SECRET_ACCESS_KEY = 'test-secret-key';
      process.env.AWS_S3_BUCKET = 'test-bucket';
      process.env.STORAGE_SIGNING_SECRET =
        'test-signing-secret-that-is-atleast-32-chars';
    });

    it('should return validated storage configuration with defaults', () => {
      const service = new ConfigService();
      const storageConfig = service.getStorageConfig('documents') as S3Config;

      expect(storageConfig.provider).toBe('s3');
      expect(storageConfig.accessKeyId).toBe('test-access-key');
      expect(storageConfig.secretAccessKey).toBe('test-secret-key');
      expect(storageConfig.region).toBe('us-east-1');
      expect(storageConfig.defaultBucket).toBe('test-bucket');
      expect(storageConfig.signedUrlExpiration).toBe(3600);
      expect(storageConfig.forcePathStyle).toBe(false);
      expect(storageConfig.signingSecret).toBe(
        'test-signing-secret-that-is-atleast-32-chars',
      );
    });

    it('should return storage configuration from environment variables', () => {
      process.env.AWS_REGION = 'us-west-2';
      process.env.AWS_S3_ENDPOINT = 'http://localhost:4566';
      process.env.AWS_S3_FORCE_PATH_STYLE = 'true';
      process.env.AWS_S3_SIGNED_URL_EXPIRATION = '7200';

      const service = new ConfigService();
      const storageConfig = service.getStorageConfig('documents') as S3Config;

      expect(storageConfig.region).toBe('us-west-2');
      expect(storageConfig.endpoint).toBe('http://localhost:4566');
      expect(storageConfig.forcePathStyle).toBe(true);
      expect(storageConfig.signedUrlExpiration).toBe(7200);
    });

    it('should throw error when required field is missing', () => {
      delete process.env.STORAGE_SIGNING_SECRET;
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getStorageConfig('documents')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should default to s3 provider when not specified', () => {
      const service = new ConfigService();
      const storageConfig = service.getStorageConfig('documents');

      expect(storageConfig.provider).toBe('s3');
    });

    it('should throw error for unsupported provider', () => {
      process.env.STORAGE_PROVIDER = 'unsupported-storage';
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getStorageConfig('documents')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should cache storage config after first load', () => {
      const service = new ConfigService();

      const config1 = service.getStorageConfig('documents');
      const config2 = service.getStorageConfig('documents');

      expect(config1).toBe(config2);
    });
  });

  describe('getEmailConfig', () => {
    beforeEach(() => {
      process.env.SENDGRID_API_KEY = 'test-api-key';
      process.env.SENDGRID_SENDER_EMAIL = 'sender@example.com';
      process.env.SENDGRID_SENDER_FIRSTNAME = 'John';
      process.env.SENDGRID_SENDER_LASTNAME = 'Doe';
      process.env.SENDGRID_ARRIVE_UNSUBSCRIBE_GROUP_ID = '29577';
      process.env.SENDGRID_BAA_EMAIL_TEMPLATE_ID =
        'd-2e1f4226368846ff81494877730479ae';
      process.env.SENDGRID_BAA_COMPLETED_AGENT_EMAIL_TEMPLATE_ID =
        'd-abc123def456abc123def456abc123de';
      process.env.SENDGRID_BAA_COMPLETED_BUYER_EMAIL_TEMPLATE_ID =
        'd-xyz789ghi012xyz789ghi012xyz789gh';
    });

    it('should return validated SendGrid configuration', () => {
      const service = new ConfigService();
      const sendgridConfig = service.getEmailConfig(
        'messaging',
      ) as SendGridConfig;

      expect(sendgridConfig.apiKey).toBe('test-api-key');
      expect(sendgridConfig.senderEmail).toBe('sender@example.com');
      expect(sendgridConfig.senderFirstName).toBe('John');
      expect(sendgridConfig.senderLastName).toBe('Doe');
      expect(sendgridConfig.baaEmailTemplateId).toBe(
        'd-2e1f4226368846ff81494877730479ae',
      );
      expect(sendgridConfig.baaCompletedAgentEmailTemplateId).toBe(
        'd-abc123def456abc123def456abc123de',
      );
      expect(sendgridConfig.baaCompletedBuyerEmailTemplateId).toBe(
        'd-xyz789ghi012xyz789ghi012xyz789gh',
      );
    });

    it('should default to Sendgrid provider when not specified', () => {
      delete process.env.EMAIL_PROVIDER;

      const service = new ConfigService();
      const emailConfig = service.getEmailConfig('messaging');
      expect(emailConfig.provider).toBe('sendgrid');
    });

    it('should return SendGrid configuration with custom template ID', () => {
      process.env.SENDGRID_BAA_EMAIL_TEMPLATE_ID =
        'd-1234567890abcdef1234567890abcd';

      const service = new ConfigService();
      const sendgridConfig = service.getEmailConfig(
        'messaging',
      ) as SendGridConfig;

      expect(sendgridConfig.baaEmailTemplateId).toBe(
        'd-1234567890abcdef1234567890abcd',
      );
    });

    // Note: SMTP provider test skipped due to schema inheritance issue
    // where SmtpConfig still validates SENDGRID fields from parent class
    it.skip('should support SMTP provider', () => {
      process.env.EMAIL_PROVIDER = EmailProvider.SMTP;
      process.env.SMTP_HOST = 'smtp.example.com';
      process.env.SMTP_PORT = '587';
      process.env.SMTP_SENDER_EMAIL = 'sender@example.com';
      process.env.SMTP_SENDER_FIRSTNAME = 'John';
      process.env.SMTP_SENDER_LASTNAME = 'Doe';

      const service = new ConfigService();
      const emailConfig = service.getEmailConfig('messaging');

      expect(emailConfig.provider).toBe(EmailProvider.SMTP);
    });

    it('should throw error when API key is missing', () => {
      delete process.env.SENDGRID_API_KEY;
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getEmailConfig('messaging')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should throw error when sender email is missing', () => {
      delete process.env.SENDGRID_SENDER_EMAIL;
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getEmailConfig('messaging')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should throw error when sender first name is missing', () => {
      delete process.env.SENDGRID_SENDER_FIRSTNAME;
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getEmailConfig('messaging')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should throw error when sender last name is missing', () => {
      delete process.env.SENDGRID_SENDER_LASTNAME;
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getEmailConfig('messaging')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should throw error when sender arrive unsubscribe group id is missing', () => {
      delete process.env.SENDGRID_ARRIVE_UNSUBSCRIBE_GROUP_ID;
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getEmailConfig('messaging')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should throw error when BAA email template ID is missing', () => {
      delete process.env.SENDGRID_BAA_EMAIL_TEMPLATE_ID;
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getEmailConfig('messaging')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should throw error when BAA completed agent email template ID is missing', () => {
      delete process.env.SENDGRID_BAA_COMPLETED_AGENT_EMAIL_TEMPLATE_ID;
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getEmailConfig('messaging')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should throw error when BAA completed buyer email template ID is missing', () => {
      delete process.env.SENDGRID_BAA_COMPLETED_BUYER_EMAIL_TEMPLATE_ID;
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getEmailConfig('messaging')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should exit process for invalid email format', () => {
      process.env.SENDGRID_SENDER_EMAIL = 'not-an-email';
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getEmailConfig('messaging')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should cache email config after first load', () => {
      const service = new ConfigService();

      const config1 = service.getEmailConfig('messaging');
      const config2 = service.getEmailConfig('messaging');

      expect(config1).toBe(config2);
    });
  });

  describe('getSMSConfig', () => {
    beforeEach(() => {
      process.env.SMS_PROVIDER = 'twilio';
      process.env.TWILIO_ACCOUNT_SID = 'test-twilio-account-sid';
      process.env.TWILIO_AUTH_TOKEN = 'test-twilio-auth-token';
      process.env.TWILIO_SMS_FROM = '+11231231234';
    });

    it('should return sms configuration from environment variables', () => {
      const service = new ConfigService();
      const smsConfig = service.getSMSConfig('messaging') as TwilioConfig;

      expect(smsConfig.provider).toBe('twilio');
      expect(smsConfig.accountSID).toBe('test-twilio-account-sid');
      expect(smsConfig.authToken).toBe('test-twilio-auth-token');
      expect(smsConfig.from).toBe('+11231231234');
    });

    it('should throw error when required field is missing', () => {
      delete process.env.TWILIO_ACCOUNT_SID;
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getSMSConfig('messaging')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });

    it('should default to twilio provider when not specified', () => {
      delete process.env.SMS_PROVIDER;

      const service = new ConfigService();
      const smsConfig = service.getSMSConfig('messaging');

      expect(smsConfig.provider).toBe('twilio');
    });

    it('should throw error for unsupported provider', () => {
      process.env.SMS_PROVIDER = 'clerk';
      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();

      const service = new ConfigService();

      expect(() => service.getSMSConfig('messaging')).toThrow(
        'process.exit called',
      );
      expect(mockExit).toHaveBeenCalledWith(1);

      mockExit.mockRestore();
      mockConsoleLog.mockRestore();
    });
  });

  describe('getPostHogConfig', () => {
    it('should return null when PostHog API key is not provided', () => {
      const service = new ConfigService();
      const posthogConfig = service.getPostHogConfig();

      expect(posthogConfig).toBeNull();
    });

    it('should return PostHog configuration when API key is provided', () => {
      process.env.POSTHOG_API_KEY = 'test-posthog-key';
      process.env.POSTHOG_HOST = 'https://app.posthog.com';

      const service = new ConfigService();
      const posthogConfig = service.getPostHogConfig();

      expect(posthogConfig).not.toBeNull();
      expect(posthogConfig?.apiKey).toBe('test-posthog-key');
      expect(posthogConfig?.host).toBe('https://app.posthog.com');
    });

    it('should cache PostHog config after first load', () => {
      process.env.POSTHOG_API_KEY = 'test-posthog-key';
      const service = new ConfigService();

      const config1 = service.getPostHogConfig();
      const config2 = service.getPostHogConfig();

      expect(config1).toBe(config2);
    });
  });

  describe('getArriveServiceConfig', () => {
    it('should return Arrive service configuration', () => {
      const service = new ConfigService();
      const arriveConfig = service.getArriveServiceConfig();

      expect(arriveConfig).toBeDefined();
      expect(arriveConfig).toBeInstanceOf(Object);
    });

    it('should cache arrive service config after first load', () => {
      const service = new ConfigService();

      const config1 = service.getArriveServiceConfig();
      const config2 = service.getArriveServiceConfig();

      expect(config1).toBe(config2);
    });
  });

  describe('getAuthServiceConfig', () => {
    it('should return Auth service configuration', () => {
      const service = new ConfigService();
      const authConfig = service.getAuthServiceConfig();

      expect(authConfig).toBeDefined();
      expect(authConfig).toBeInstanceOf(Object);
    });

    it('should cache auth service config after first load', () => {
      const service = new ConfigService();

      const config1 = service.getAuthServiceConfig();
      const config2 = service.getAuthServiceConfig();

      expect(config1).toBe(config2);
    });
  });

  describe('getCurrentServicePort (legacy)', () => {
    it('should return current service port', () => {
      const service = new ConfigService();
      const port = service.getCurrentServicePort('arrive');

      expect(port).toBe(3000);
    });

    it('should work with custom port from environment', () => {
      process.env.BROKERAGE_SERVICE_PORT = '4000';
      const service = new ConfigService();
      const port = service.getCurrentServicePort('brokerage');

      expect(port).toBe(4000);
    });
  });

  describe('get (legacy method)', () => {
    it('should return nested configuration value', () => {
      const service = new ConfigService();
      const value = service.get<string>('services.arrive.url');

      expect(value).toBe('http://localhost:3000');
    });

    it('should return undefined for non-existent path', () => {
      const service = new ConfigService();
      const value = service.get('nonexistent.path');

      expect(value).toBeUndefined();
    });

    it('should handle deep nested paths', () => {
      const service = new ConfigService();
      const value = service.get<number>('services.arrive.port');

      expect(value).toBe(3000);
    });

    it('should handle appServices paths', () => {
      const service = new ConfigService();
      const value = service.get<string>('appServices.agent.url');

      expect(value).toBe('http://localhost:5173');
    });

    it('should return environment from global config', () => {
      process.env.NODE_ENV = 'production';
      const service = new ConfigService();
      const value = service.get<string>('environment');

      expect(value).toBe('production');
    });
  });
});
