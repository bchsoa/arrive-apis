import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { BrokerageModule } from './modules/brokerage/brokerage.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompaniesModule } from './modules/companies/companies-module';
import { OfficesModule } from './modules/offices/offices-module';
import { ConfigModule, ConfigService } from '@hsoa/hsoa-library-config';
import { HealthModule } from '@hsoa/hsoa-library-health';
import {
  LoggingModule,
  CorrelationIdMiddleware,
  HttpLoggingMiddleware,
} from '@hsoa/hsoa-library-logging';
import { TransactionsModule } from './modules/transactions/transactions.module';
import { AgentsModule } from './modules/agents/agents.module';
import { PartiesModule } from './modules/parties/parties.module';
import { TransactionDocumentsModule } from './modules/transaction-documents/transaction-documents.module';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const dbConfig = configService.getDatabaseConfig('brokerage');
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
      }),
    }),
    LoggingModule,
    BrokerageModule,
    CompaniesModule,
    OfficesModule,
    TransactionsModule,
    AgentsModule,
    PartiesModule,
    TransactionDocumentsModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, HttpLoggingMiddleware)
      .forRoutes('*');
  }
}
