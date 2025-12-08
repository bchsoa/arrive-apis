import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { ConfigService } from '@hsoa/hsoa-library-config';

describe('AppModule Bootstrap Integration Tests', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    // Save original environment
    originalEnv = { ...process.env };

    // Set required environment variables for bootstrap
    process.env.COGNITO_USER_POOL_ID = 'test-pool-id';
    process.env.COGNITO_APP_CLIENT_ID = 'test-client-id';
    process.env.COGNITO_REGION = 'us-east-1';
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_SCHEMA = 'brokerage';
  });

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv;
  });

  describe('Successful Bootstrap', () => {
    let app: INestApplication;

    afterEach(async () => {
      if (app) {
        await app.close();
      }
    });

    it('should bootstrap with valid environment variables', async () => {
      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      app = moduleFixture.createNestApplication();
      await app.init();

      expect(app).toBeDefined();
    });

    it('should provide ConfigService', async () => {
      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      app = moduleFixture.createNestApplication();
      await app.init();

      const configService = app.get(ConfigService);
      expect(configService).toBeDefined();
      expect(configService.getEnvironment()).toBe('test');
    });

    it('should load database configuration', async () => {
      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      app = moduleFixture.createNestApplication();
      await app.init();

      const configService = app.get(ConfigService);
      const dbConfig = configService.getDatabaseConfig('brokerage');

      expect(dbConfig).toBeDefined();
      expect(dbConfig.schema).toBe('brokerage');
      expect(dbConfig.host).toBe('localhost');
      expect(dbConfig.port).toBe(5432);
    });

    it('should load Cognito configuration', async () => {
      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      app = moduleFixture.createNestApplication();
      await app.init();

      const configService = app.get(ConfigService);
      const cognito = configService.getCognito();

      expect(cognito).toBeDefined();
      expect(cognito.userPoolId).toBe('test-pool-id');
      expect(cognito.clientId).toBe('test-client-id');
      expect(cognito.region).toBe('us-east-1');
      expect(cognito.authority).toContain(
        'cognito-idp.us-east-1.amazonaws.com',
      );
    });

    it('should load service URLs and ports', async () => {
      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      app = moduleFixture.createNestApplication();
      await app.init();

      const configService = app.get(ConfigService);

      expect(configService.getServiceUrl('brokerage')).toBe(
        'http://localhost:3100',
      );
      expect(configService.getServicePort('brokerage')).toBe(3100);
    });
  });

  describe('Bootstrap Failures', () => {
    it('should fail when COGNITO_USER_POOL_ID is missing', async () => {
      delete process.env.COGNITO_USER_POOL_ID;

      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleError = jest
        .spyOn(console, 'error')
        .mockImplementation();

      await expect(
        Test.createTestingModule({
          imports: [AppModule],
        }).compile(),
      ).rejects.toThrow();

      mockExit.mockRestore();
      mockConsoleError.mockRestore();
    });

    it('should fail when DATABASE_SCHEMA is missing', async () => {
      delete process.env.DATABASE_SCHEMA;

      await expect(
        Test.createTestingModule({
          imports: [AppModule],
        }).compile(),
      ).rejects.toThrow('Environment variable DATABASE_SCHEMA is required');
    });

    it('should fail when BROKERAGE_SERVICE_PORT has invalid format', async () => {
      process.env.BROKERAGE_SERVICE_PORT = 'not-a-number';

      const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('process.exit called');
      });
      const mockConsoleError = jest
        .spyOn(console, 'error')
        .mockImplementation();

      await expect(
        Test.createTestingModule({
          imports: [AppModule],
        }).compile(),
      ).rejects.toThrow();

      mockExit.mockRestore();
      mockConsoleError.mockRestore();
    });
  });

  describe('Configuration Validation', () => {
    let app: INestApplication;

    afterEach(async () => {
      if (app) {
        await app.close();
      }
    });

    it('should validate database port is within valid range', async () => {
      process.env.DATABASE_PORT = '5432';

      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      app = moduleFixture.createNestApplication();
      await app.init();

      const configService = app.get(ConfigService);
      const dbConfig = configService.getDatabaseConfig('brokerage');

      expect(dbConfig.port).toBeGreaterThanOrEqual(1);
      expect(dbConfig.port).toBeLessThanOrEqual(65535);
    });

    it('should parse boolean values correctly', async () => {
      process.env.DATABASE_SSL = 'true';
      process.env.DATABASE_SYNCHRONIZE = 'false';
      process.env.DATABASE_LOGGING = 'true';

      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      app = moduleFixture.createNestApplication();
      await app.init();

      const configService = app.get(ConfigService);
      const dbConfig = configService.getDatabaseConfig('brokerage');

      expect(dbConfig.ssl).toBe(true);
      expect(dbConfig.synchronize).toBe(false);
      expect(dbConfig.logging).toBe(true);
    });
  });
});
