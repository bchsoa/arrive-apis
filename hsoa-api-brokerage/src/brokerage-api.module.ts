import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { CompanyClient } from './http/company.client';
import { CompanyOperations } from './api/company.operations';

@Module({
  imports: [HttpModule],
  controllers: [],
  providers: [],
  exports: [CompanyClient, CompanyOperations],
})
export class BrokerageApiModule {}
