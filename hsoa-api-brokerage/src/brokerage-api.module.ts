import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { CompanyClient } from './http/company.client';
import { PartyClient } from './http/party.client';
import { BrokerageTransactionClient } from './http/brokerage-transaction.client';
import { ConfigModule } from '@hsoa/hsoa-library-config';

@Module({
  imports: [HttpModule, ConfigModule],
  controllers: [],
  providers: [CompanyClient, PartyClient, BrokerageTransactionClient],
  exports: [CompanyClient, PartyClient, BrokerageTransactionClient],
})
export class BrokerageApiModule {}
