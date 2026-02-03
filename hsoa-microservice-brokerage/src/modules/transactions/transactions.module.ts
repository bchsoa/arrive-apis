import { Module } from '@nestjs/common';
import { PartiesService } from '../parties/parties.service';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { BrokerageTransactionEntity } from './entities/transaction.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BrokerageTransactionAgreementEntity } from './entities/transaction-agreement.entity';
import { PartyEntity } from '../parties/entities/party.entity';
import { AgentEntity } from '../agents/entities/agent.entity';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';
import { DocumentsApiModule } from '@hsoa/hsoa-api-documents';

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
  ],
  controllers: [TransactionsController],
  providers: [TransactionsService, PartiesService],
})
export class TransactionsModule {}
