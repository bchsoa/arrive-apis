import { Module } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { BrokerageTransactionEntity } from './entities/transaction.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BrokerageTransactionAgreementEntity } from './entities/transaction-agreement.entity';
import { BrokerageTransactionDocumentEntity } from './entities/transaction-document.entity';
import { PartyEntity } from '../parties/entities/party.entity';
import { AgentEntity } from '../agents/entities/agent.entity';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BrokerageTransactionEntity,
      BrokerageTransactionAgreementEntity,
      BrokerageTransactionDocumentEntity,
      PartyEntity,
      AgentEntity,
    ]),
    AuthApiModule,
  ],
  controllers: [TransactionsController],
  providers: [TransactionsService],
})
export class TransactionsModule {}
