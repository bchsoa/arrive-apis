import { Module } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { BrokerageTransactionEntity } from './entities/transaction.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BrokerageTransactionAgreementEntity } from './entities/transaction-agreement.entity';
import { PartyEntity } from '../parties/entities/party.entity';
import { AgentEntity } from '../agents/entities/agent.entity';
import { AuthApiModule } from '@hsoa/hsoa-api-auth';
import { DocumentsApiModule } from '@hsoa/hsoa-api-documents';
import { PartiesModule } from '../parties/parties.module';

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
  ],
  controllers: [TransactionsController],
  providers: [TransactionsService],
})
export class TransactionsModule {}
