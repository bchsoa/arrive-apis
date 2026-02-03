import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { CompanyClient } from './http/company.client';
import { OfficeClient } from './http/office.client';
import { PartyClient } from './http/party.client';
import { BrokerageTransactionClient } from './http/brokerage-transaction.client';
import { BrokerageTransactionDocumentClient } from './http/brokerage-transaction-document.client';
import { AgentClient } from './http/agent.client';
import { ConfigModule } from '@hsoa/hsoa-library-config';

@Module({
  imports: [HttpModule, ConfigModule],
  controllers: [],
  providers: [
    CompanyClient,
    OfficeClient,
    PartyClient,
    BrokerageTransactionClient,
    BrokerageTransactionDocumentClient,
    AgentClient,
  ],
  exports: [
    CompanyClient,
    OfficeClient,
    PartyClient,
    BrokerageTransactionClient,
    BrokerageTransactionDocumentClient,
    AgentClient,
  ],
})
export class BrokerageApiModule {}
