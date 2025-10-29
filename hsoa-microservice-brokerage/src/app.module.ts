import { Module } from '@nestjs/common';
import { BrokerageModule } from './brokerage/brokerage.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppDataSource } from './db/data-source';
import { CompanyModule } from './companies/company.module';
import { ConfigModule } from '@nestjs/config';
import configuration from './config/configuration';

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [configuration],
      isGlobal: true,
    }),
    TypeOrmModule.forRoot(AppDataSource.options),
    BrokerageModule,
    CompanyModule,
  ],
})
export class AppModule {}
