import { DynamicModule, Module, Provider, Type, InjectionToken, OptionalFactoryDependency } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HttpModule } from '@nestjs/axios';
import { HealthController } from './health.controller';
import type { HealthCheckModuleOptions } from '../interfaces/health-check-config.interface';
import { VersionService } from '../services/version.service';

export interface HealthCheckModuleAsyncOptions {
  imports?: any[];
  useFactory: (
    ...args: any[]
  ) => Promise<HealthCheckModuleOptions> | HealthCheckModuleOptions;
  inject?: any[];
}

@Module({})
export class HealthModule {
  /**
   * Register health check module with configuration
   */
  static forRoot(options?: HealthCheckModuleOptions): DynamicModule {
    const providers: any[] = [
      VersionService,
      {
        provide: 'HEALTH_CHECK_OPTIONS',
        useValue: options || {},
      },
    ];

    return {
      module: HealthModule,
      imports: [TerminusModule, HttpModule],
      controllers: [HealthController],
      providers,
      exports: [VersionService],
    };
  }

  /**
   * Register health check module with async configuration
   * Useful when you need to inject ConfigService or other dependencies
   */
  static forRootAsync(options: HealthCheckModuleAsyncOptions): DynamicModule {
    const providers: Provider[] = [
      VersionService,
      {
        provide: 'HEALTH_CHECK_OPTIONS',
        useFactory: options.useFactory,
        inject: options.inject || [],
      },
    ];

    return {
      module: HealthModule,
      imports: [
        TerminusModule,
        HttpModule,
        ...(options.imports || []),
      ],
      controllers: [HealthController],
      providers,
      exports: [VersionService],
    };
  }
}
