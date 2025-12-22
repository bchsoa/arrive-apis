import { getLokiConfig } from './loki-config';
import { ConfigService } from '@hsoa/hsoa-library-config';

describe('getLokiConfig', () => {
  let configService: jest.Mocked<ConfigService>;

  beforeEach(() => {
    // Create a mock ConfigService instead of instantiating it
    configService = {
      getLokiConfig: jest.fn(),
    } as any;
  });

  describe('delegation to ConfigService', () => {
    it('should call ConfigService.getLokiConfig with serviceName', () => {
      configService.getLokiConfig.mockReturnValue(null);

      getLokiConfig(configService, 'test-service');

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(configService.getLokiConfig).toHaveBeenCalledWith('test-service');
    });

    it('should return the result from ConfigService.getLokiConfig', () => {
      const mockConfig = {
        host: 'http://loki:3100',
        userName: 'user',
        password: 'pass',
        appName: 'test-app',
        logLevel: 'info',
        isConfigured: true,
      };

      configService.getLokiConfig.mockReturnValue(mockConfig);

      const result = getLokiConfig(configService, 'test-service');

      expect(result).toEqual(mockConfig);
    });

    it('should return null when ConfigService returns null', () => {
      configService.getLokiConfig.mockReturnValue(null);

      const result = getLokiConfig(configService, 'test-service');

      expect(result).toBeNull();
    });

    it('should handle different service names', () => {
      const serviceNames = ['service-a', 'service-b', 'my-microservice'];

      serviceNames.forEach((serviceName) => {
        configService.getLokiConfig.mockReturnValue(null);
        getLokiConfig(configService, serviceName);
        // eslint-disable-next-line @typescript-eslint/unbound-method
        expect(configService.getLokiConfig).toHaveBeenCalledWith(serviceName);
      });
    });
  });
});
