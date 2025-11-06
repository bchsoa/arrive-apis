import { Module } from '@nestjs/common';
import { BrokerageModule } from './modules/brokerage/brokerage.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppDataSource } from './db/data-source';
import { CompaniesModule } from './modules/companies/companies-module';
import { ConfigModule } from '@nestjs/config';
import { TransactionsModule } from './modules/transactions/transactions.module';
import { AgentsModule } from './modules/agents/agents.module';
import { PartiesModule } from './modules/parties/parties.module';
import configuration from './config/configuration';

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [configuration],
      isGlobal: true,
    }),
    TypeOrmModule.forRoot(AppDataSource.options),
    BrokerageModule,
    CompaniesModule,
    TransactionsModule,
    AgentsModule,
    PartiesModule,
  ],
})
export class AppModule {}
