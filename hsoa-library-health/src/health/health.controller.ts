import { Controller, Get, Inject, Optional } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  HttpHealthIndicator,
  MemoryHealthIndicator,
  DiskHealthIndicator,
  HealthCheckResult,
  HealthIndicatorFunction,
} from '@nestjs/terminus';
import type { TypeOrmHealthIndicator } from '@nestjs/terminus';
import type { HealthCheckModuleOptions } from '../interfaces/health-check-config.interface';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly http: HttpHealthIndicator,
    private readonly memory: MemoryHealthIndicator,
    private readonly disk: DiskHealthIndicator,
    @Optional()
    @Inject('TypeOrmHealthIndicator')
    private readonly db: TypeOrmHealthIndicator | undefined,
    @Inject('HEALTH_CHECK_OPTIONS')
    private readonly options: HealthCheckModuleOptions | undefined,
  ) {}

  @Get()
  @HealthCheck()
  check(): Promise<HealthCheckResult> {
    const checks: HealthIndicatorFunction[] = [];

    // Database health check
    if (this.options?.database && this.db) {
      const dbInstance = this.db;
      const dbConfig = this.options.database;
      const dbOptions =
        typeof dbConfig === 'object' && dbConfig.timeout
          ? { timeout: dbConfig.timeout }
          : undefined;
      checks.push(() => dbInstance.pingCheck('database', dbOptions));
    }

    // HTTP health checks
    if (this.options?.http && this.options.http.length > 0) {
      for (const httpCheck of this.options.http) {
        checks.push(() =>
          this.http.pingCheck(
            httpCheck.name,
            httpCheck.url,
            httpCheck.timeout ? { timeout: httpCheck.timeout } : undefined,
          ),
        );
      }
    }

    // Memory health check
    if (this.options?.memory) {
      const memoryConfig = this.options.memory;
      checks.push(() =>
        this.memory.checkHeap('memory_heap', memoryConfig.heapUsedThreshold),
      );
      checks.push(() =>
        this.memory.checkRSS('memory_rss', memoryConfig.rssThreshold),
      );
    }

    // Disk health check
    if (this.options?.disk) {
      const diskConfig = this.options.disk;
      checks.push(() =>
        this.disk.checkStorage('disk', {
          path: diskConfig.path,
          threshold: diskConfig.threshold,
        }),
      );
    }

    // If no checks are configured, just return a basic health check
    if (checks.length === 0) {
      checks.push(async () => ({ basic: { status: 'up' } }));
    }

    return this.health.check(checks);
  }
}
