import { Module } from '@nestjs/common';
import { BrokerageModule } from './modules/brokerage/brokerage.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompaniesModule } from './modules/companies/companies-module';
import { ConfigModule, ConfigService } from '@hsoa/hsoa-library-config';
import { TransactionsModule } from './modules/transactions/transactions.module';
import { AgentsModule } from './modules/agents/agents.module';
import { PartiesModule } from './modules/parties/parties.module';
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
    BrokerageModule,
    CompaniesModule,
    TransactionsModule,
    AgentsModule,
    PartiesModule,
  ],
})
export class AppModule {}
