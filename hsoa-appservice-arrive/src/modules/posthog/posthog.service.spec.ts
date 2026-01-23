/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { PostHogService } from './posthog.service';
import { LoggerService } from '@hsoa/hsoa-library-logging';
import { ConfigService } from '@hsoa/hsoa-library-config';

describe('PostHogService', () => {
  let service: PostHogService;
  let mockLogger: jest.Mocked<LoggerService>;
  let mockConfigService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    // Mock LoggerService
    mockLogger = {
      logWithMeta: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      log: jest.fn(),
      debug: jest.fn(),
      verbose: jest.fn(),
      formatLogObject: jest.fn(),
    } as any;

    // Mock ConfigService
    mockConfigService = {
      getPostHogConfig: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostHogService,
        {
          provide: LoggerService,
          useValue: mockLogger,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<PostHogService>(PostHogService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('onModuleInit', () => {
    it('should initialize PostHog client when API key is provided', () => {
      mockConfigService.getPostHogConfig.mockReturnValue({
        enabled: true,
        apiKey: 'test-api-key',
        host: 'https://test.posthog.com',
        flushAt: 20,
        flushInterval: 10000,
      });

      service.onModuleInit();

      expect(mockLogger.logWithMeta).toHaveBeenCalledWith(
        'info',
        'PostHog client initialized',
        {
          host: 'https://test.posthog.com',
          flushAt: 20,
          flushInterval: 10000,
        },
      );
    });

    it('should warn when API key is not configured', () => {
      mockConfigService.getPostHogConfig.mockReturnValue({
        enabled: true,
        apiKey: '',
        host: 'https://us.i.posthog.com',
        flushAt: 20,
        flushInterval: 10000,
      });

      service.onModuleInit();

      expect(mockLogger.warn).toHaveBeenCalledWith(
        'PostHog API key not configured, feature flags disabled',
      );
    });

    it('should use default host when POSTHOG_HOST is not set', () => {
      mockConfigService.getPostHogConfig.mockReturnValue({
        enabled: true,
        apiKey: 'test-api-key',
        host: 'https://us.i.posthog.com',
        flushAt: 20,
        flushInterval: 10000,
      });

      service.onModuleInit();

      expect(mockLogger.logWithMeta).toHaveBeenCalledWith(
        'info',
        'PostHog client initialized',
        {
          host: 'https://us.i.posthog.com',
          flushAt: 20,
          flushInterval: 10000,
        },
      );
    });
  });

  describe('getFeatureFlag', () => {
    it('should return default value when PostHog is not enabled', async () => {
      delete process.env.POSTHOG_API_KEY;
      service.onModuleInit();

      const result = await service.getFeatureFlag(
        'test-flag',
        'user-123',
        false,
      );

      expect(result).toBe(false);
      expect(mockLogger.logWithMeta).toHaveBeenCalledWith(
        'debug',
        'PostHog not enabled, returning default value',
        expect.objectContaining({
          flagKey: 'test-flag',
          defaultValue: false,
        }),
      );
    });
  });

  describe('isFeatureEnabled', () => {
    it('should return false when PostHog is not enabled', async () => {
      delete process.env.POSTHOG_API_KEY;
      service.onModuleInit();

      const result = await service.isFeatureEnabled('test-flag', 'user-123');

      expect(result).toBe(false);
    });
  });

  describe('testFlag', () => {
    it('should return detailed flag information when called', async () => {
      delete process.env.POSTHOG_API_KEY;
      service.onModuleInit();

      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      const result = await service.testFlag('test', 'user-123');

      expect(result).toMatchObject({
        userId: 'user-123',
        flagKey: 'test',
        flagValue: false,
        isEnabled: false,
      });
      expect(result.timestamp).toBeDefined();
      expect(mockLogger.logWithMeta).toHaveBeenCalledWith(
        'info',
        'PostHog test flag check',
        expect.objectContaining({
          userId: 'user-123',
          flagKey: 'test',
          flagValue: false,
        }),
      );
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[PostHog Test]'),
      );

      consoleSpy.mockRestore();
    });

    it('should include timestamp in ISO format', async () => {
      delete process.env.POSTHOG_API_KEY;
      service.onModuleInit();

      const result = await service.testFlag('test', 'user-456');

      expect(result.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });
  });

  describe('onModuleDestroy', () => {
    it('should shutdown PostHog client if initialized', async () => {
      process.env.POSTHOG_API_KEY = 'test-api-key';
      service.onModuleInit();

      // Mock the shutdown method
      const mockShutdown = jest.fn().mockResolvedValue(undefined);
      (service as any).client = { shutdown: mockShutdown };

      await service.onModuleDestroy();

      expect(mockShutdown).toHaveBeenCalled();
    });

    it('should not error when client is not initialized', async () => {
      delete process.env.POSTHOG_API_KEY;
      service.onModuleInit();

      await expect(service.onModuleDestroy()).resolves.not.toThrow();
    });
  });
});
