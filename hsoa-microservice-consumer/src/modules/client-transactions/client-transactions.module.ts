import { Module } from '@nestjs/common';
import { ClientTransactionsService } from './client-transactions.service';
import { ClientTransactionsController } from './client-transactions.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientTransactionEntity } from './entities/client-transaction.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ClientTransactionEntity])],
  controllers: [ClientTransactionsController],
  providers: [ClientTransactionsService],
})
export class ClientTransactionsModule {}
