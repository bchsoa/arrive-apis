import { Module } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { BrokerageTransactionEntity } from './entities/transaction.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BrokerageTransactionAgreementEntity } from './entities/transaction-agreement.entity';
import { BrokerageTransactionDocumentEntity } from './entities/transaction-document.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BrokerageTransactionEntity,
      BrokerageTransactionAgreementEntity,
      BrokerageTransactionDocumentEntity,
    ]),
  ],
  controllers: [TransactionsController],
  providers: [TransactionsService],
})
export class TransactionsModule {}
