import { ConfigService, LokiConfig } from '@hsoa/hsoa-library-config';

/**
 * Get Loki configuration using the validated schema from ConfigService
 * @param configService - The configuration service instance
 * @param serviceName - The name of the service (used for error messages)
 * @returns LokiConfig with isEnabled field (never null)
 */
export const getLokiConfig = (
  configService: ConfigService,
  serviceName?: string,
): LokiConfig => {
  return configService.getLokiConfig(serviceName);
};
