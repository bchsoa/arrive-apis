import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { EmailModule } from './modules/email/email.module';
import { SmsModule } from './modules/sms/sms.module';
import { ConfigModule } from '@hsoa/hsoa-library-config';
import { HealthModule } from '@hsoa/hsoa-library-health';
import { HttpModule } from '@nestjs/axios';
import {
  LoggingModule,
  CorrelationIdMiddleware,
  HttpLoggingMiddleware,
} from '@hsoa/hsoa-library-logging';

@Module({
  imports: [
    ConfigModule,
    // Health check endpoint at /health
    HealthModule.forRootAsync({
      imports: [],
      inject: [],
      useFactory: () => ({
        memory: {
          heapUsedThreshold: 150 * 1024 * 1024, // 150MB
          rssThreshold: 300 * 1024 * 1024, // 300MB
        },
      }),
    }),
    LoggingModule,
    EmailModule,
    SmsModule,
    HttpModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, HttpLoggingMiddleware)
      .forRoutes('*');
  }
}
