import { Module } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { BrokerageTransactionConverter } from './converters/brokerage-transaction.converter';
import { BrokerageTransactionAgreementConverter } from './converters/brokerage-transaction-agreement.converter';
import { BrokerageTransactionEntity } from './entities/transaction.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BrokerageTransactionAgreementEntity } from './entities/transaction-agreement.entity';
import { PartyEntity } from '../parties/entities/party.entity';
import { AgentEntity } from '../agents/entities/agent.entity';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';
import { DocumentsApiModule } from '@hsoa/hsoa-api-documents';
import { PartiesModule } from '../parties/parties.module';
import { AgentsModule } from '../agents/agents.module';
import { OfficesModule } from '../offices/offices-module';
import { TransactionDocumentsModule } from '../transaction-documents/transaction-documents.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BrokerageTransactionEntity,
      BrokerageTransactionAgreementEntity,
      PartyEntity,
      AgentEntity,
    ]),
    AuthApiModule,
    DocumentsApiModule,
    PartiesModule,
    AgentsModule,
    OfficesModule,
    TransactionDocumentsModule,
  ],
  controllers: [TransactionsController],
  providers: [
    TransactionsService,
    BrokerageTransactionConverter,
    BrokerageTransactionAgreementConverter,
  ],
})
export class TransactionsModule {}
