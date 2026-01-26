import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ApplicationsModule } from './modules/applications/applications.module';
import { CommunicationConsentsModule } from './modules/communication-consents/communication-consents.module';
import { ConfigModule, ConfigService } from '@hsoa/hsoa-library-config';
import { HealthModule } from '@hsoa/hsoa-library-health';
import {
  LoggingModule,
  CorrelationIdMiddleware,
  HttpLoggingMiddleware,
} from '@hsoa/hsoa-library-logging';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const dbConfig = configService.getDatabaseConfig('auth');
        return {
          type: 'postgres' as const,
          host: dbConfig.host,
          port: dbConfig.port,
          username: dbConfig.user,
          password: dbConfig.password,
          database: dbConfig.name,
          schema: dbConfig.schema,
          ssl: dbConfig.ssl ? { rejectUnauthorized: false } : false,
          synchronize: dbConfig.synchronize,
          logging: dbConfig.logging,
          entities: [__dirname + '/modules/**/*.entity.{ts,js}'],
          namingStrategy: new SnakeNamingStrategy(),
          migrations: [__dirname + '/db/migrations/*.{ts,js}'],
        };
      },
    }),
    // Health check endpoint at /health with database monitoring
    HealthModule.forRootAsync({
      imports: [],
      inject: [],
      useFactory: () => ({
        database: { timeout: 5000 },
        memory: {
          heapUsedThreshold: 150 * 1024 * 1024, // 150MB
          rssThreshold: 300 * 1024 * 1024, // 300MB
        },
        /*disk: {
          path: '/',
          threshold: 0.95, // Alert if disk is 90% full
        },*/
      }),
    }),
    LoggingModule,
    AuthModule,
    UsersModule,
    ApplicationsModule,
    CommunicationConsentsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, HttpLoggingMiddleware)
      .forRoutes('*');
  }
}
