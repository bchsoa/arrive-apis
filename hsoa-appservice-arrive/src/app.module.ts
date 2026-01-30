import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@hsoa/hsoa-library-config';
import { AuthModule } from '@hsoa/hsoa-library-auth';
import { HealthModule } from '@hsoa/hsoa-library-health';
import {
  LoggingModule,
  CorrelationIdMiddleware,
  HttpLoggingMiddleware,
} from '@hsoa/hsoa-library-logging';
import { AppService } from './app.service';
import { AgreementsModule } from './modules/agreements/agreements.module';
import { EsignModule } from './modules/esign/esign.module';
import { ProfileModule } from './modules/profile/profile.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { PostHogModule } from './modules/posthog/posthog.module';

@Module({
  imports: [
    ConfigModule,
    AuthModule,
    // Health check endpoint at /health with dynamic configuration
    HealthModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        memory: {
          heapUsedThreshold: 200 * 1024 * 1024, // 200MB
          rssThreshold: 400 * 1024 * 1024, // 400MB
        },
        /*disk: {
          path: '/',
          threshold: 0.95, // Alert if disk is 90% full
        },*/
        // HTTP health checks for dependent microservices using ConfigService
        http: [
          {
            name: 'auth-service',
            url: `${configService.getServiceUrl('auth')}/health`,
            timeout: 3000,
          },
          {
            name: 'brokerage-service',
            url: `${configService.getServiceUrl('brokerage')}/health`,
            timeout: 3000,
          },
          {
            name: 'messaging-service',
            url: `${configService.getServiceUrl('messaging')}/health`,
            timeout: 3000,
          },
          {
            name: 'documents-service',
            url: `${configService.getServiceUrl('documents')}/health`,
            timeout: 3000,
          },
        ],
      }),
    }),
    LoggingModule,
    AgreementsModule,
    EsignModule,
    ProfileModule,
    DocumentsModule,
    PostHogModule,
  ],
  controllers: [],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, HttpLoggingMiddleware)
      .forRoutes('*');
  }
}
