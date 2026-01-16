import { Controller, Get, Inject, Optional } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  HttpHealthIndicator,
  MemoryHealthIndicator,
  DiskHealthIndicator,
  HealthCheckResult,
  HealthIndicatorFunction,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { HttpService } from '@nestjs/axios';
import type { HealthCheckModuleOptions } from '../interfaces/health-check-config.interface';
import { VersionService } from '../services/version.service';
import { VersionInfo } from '../interfaces/version-info';

interface ServiceStatus extends HealthCheckResult {
  version: VersionInfo;
}

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly versionService: VersionService,
    private readonly http: HttpHealthIndicator,
    private readonly httpService: HttpService,
    private readonly memory: MemoryHealthIndicator,
    private readonly disk: DiskHealthIndicator,
    @Optional()
    private readonly db: TypeOrmHealthIndicator | undefined,
    @Inject('HEALTH_CHECK_OPTIONS')
    private readonly options: HealthCheckModuleOptions | undefined,
  ) {}

  @Get()
  @HealthCheck()
  async check(): Promise<ServiceStatus> {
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
        checks.push(async () => {
          const key = httpCheck.name;
          const baseUrl = httpCheck.url.replace(/\/$/, '');
          const timeout = httpCheck.timeout ?? 3000;

          try {
            const status = await this.http.pingCheck(
              httpCheck.name,
              httpCheck.url,
              httpCheck.timeout ? { timeout: httpCheck.timeout } : undefined,
            );

            let versionInfo: VersionInfo | undefined;
            try {
              const resp = await this.httpService.axiosRef.get(`${baseUrl}/version`, { timeout });
              versionInfo = resp.data;
            } catch {
              versionInfo = undefined;
            }

            const result = { status: status[key].status, message: status[key].message, version: '' };
            if (versionInfo !== undefined) result.version = versionInfo.version;
            return { [key]: result };
          } catch (err) {
            return { [key]: { status: 'down', message: err?.message } };
          }
        });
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

    const healthResult = await this.health.check(checks);

    return {
      ...healthResult,
      version: this.versionService.getVersionInfo(),
    };
  }

  @Get('version')
  getVersion(): VersionInfo {
    return this.versionService.getVersionInfo();
  }
}
