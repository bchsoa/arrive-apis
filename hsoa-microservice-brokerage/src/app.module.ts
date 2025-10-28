import { Module } from '@nestjs/common';
import { BrokerageModule } from './brokerage/brokerage.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppDataSource } from './db/data-source';

@Module({
  imports: [BrokerageModule, TypeOrmModule.forRoot(AppDataSource.options)],
})
export class AppModule {}
