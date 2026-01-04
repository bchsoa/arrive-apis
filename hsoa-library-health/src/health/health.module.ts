import { DynamicModule, Module, Provider, Type, InjectionToken, OptionalFactoryDependency } from '@nestjs/common';
import { TerminusModule, TypeOrmHealthIndicator } from '@nestjs/terminus';
import { HttpModule } from '@nestjs/axios';
import { HealthController } from './health.controller';
import type { HealthCheckModuleOptions } from '../interfaces/health-check-config.interface';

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
      {
        provide: 'HEALTH_CHECK_OPTIONS',
        useValue: options || {},
      },
    ];

    // Conditionally provide TypeOrmHealthIndicator if database check is enabled
    if (options?.database) {
      providers.push({
        provide: 'TypeOrmHealthIndicator',
        useClass: TypeOrmHealthIndicator,
      });
    }

    return {
      module: HealthModule,
      imports: [TerminusModule, HttpModule],
      controllers: [HealthController],
      providers,
    };
  }

  /**
   * Register health check module with async configuration
   * Useful when you need to inject ConfigService or other dependencies
   */
  static forRootAsync(options: HealthCheckModuleAsyncOptions): DynamicModule {
    const providers: Provider[] = [
      {
        provide: 'HEALTH_CHECK_OPTIONS',
        useFactory: options.useFactory,
        inject: options.inject || [],
      },
    ];

    // Provide TypeOrmHealthIndicator for async configurations
    // The controller will decide whether to use it based on options.database
    providers.push({
      provide: 'TypeOrmHealthIndicator',
      useClass: TypeOrmHealthIndicator,
    });

    return {
      module: HealthModule,
      imports: [
        TerminusModule,
        HttpModule,
        ...(options.imports || []),
      ],
      controllers: [HealthController],
      providers,
    };
  }
}
