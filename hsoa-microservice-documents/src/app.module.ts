import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@hsoa/hsoa-library-config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthModule } from '@hsoa/hsoa-library-health';
import {
  LoggingModule,
  CorrelationIdMiddleware,
  HttpLoggingMiddleware,
} from '@hsoa/hsoa-library-logging';
import { StorageModule } from '@hsoa/hsoa-library-storage';
import { WebhookModule } from './modules/webhooks/webhook.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { DocumentSignersModule } from './modules/document-signers/document-signers.module';
import { DocumentStorageModule } from './modules/document-storage/document-storage.module';
import { DocumentTemplatesModule } from './modules/document-templates/document-templates.module';
import { DocumentTypesModule } from './modules/document-types/document-types.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { EsignDocumentsModule } from './modules/esign-documents/esign-documents.module';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';

@Module({
  imports: [
    ConfigModule,
    StorageModule,
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const dbConfig = configService.getDatabaseConfig('documents');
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
        database: true, // Check PostgreSQL connection
        memory: {
          heapUsedThreshold: 150 * 1024 * 1024, // 150MB
          rssThreshold: 300 * 1024 * 1024, // 300MB
        },
      }),
    }),
    LoggingModule,
    AuditLogsModule,
    DocumentSignersModule,
    DocumentStorageModule,
    DocumentTemplatesModule,
    DocumentTypesModule,
    DocumentsModule,
    EsignDocumentsModule,
    WebhookModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, HttpLoggingMiddleware)
      .forRoutes('*');
  }
}
