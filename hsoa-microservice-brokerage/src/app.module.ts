import { Module } from '@nestjs/common';
import { BrokerageModule } from './brokerage/brokerage.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppDataSource } from './db/data-source';
import { CompanyModule } from './companies/company.module';

@Module({
  imports: [
    TypeOrmModule.forRoot(AppDataSource.options),
    BrokerageModule,
    CompanyModule,
  ],
})
export class AppModule {}
