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
} from './interfaces/health-check-config.interface';
