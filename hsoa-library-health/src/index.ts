// Module
export { HealthModule } from './health/health.module';
export type { HealthCheckModuleAsyncOptions } from './health/health.module';

// Controller
export { HealthController } from './health/health.controller';

// Interfaces
export type {
  HealthCheckModuleOptions,
  HttpHealthCheckConfig,
  MemoryHealthCheckConfig,
  DiskHealthCheckConfig,
  DatabaseHealthCheckConfig,
} from './interfaces/health-check-config.interface';

export { VersionService } from './services/version.service';
export { VersionInfo } from './interfaces/version-info';
