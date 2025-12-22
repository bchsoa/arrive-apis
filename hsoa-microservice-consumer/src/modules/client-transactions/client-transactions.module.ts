import { Module } from '@nestjs/common';
import { ClientTransactionsService } from './client-transactions.service';
import { ClientTransactionsController } from './client-transactions.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientTransactionEntity } from './entities/client-transaction.entity';
import { AuthModule } from '@hsoa/hsoa-library-auth';

@Module({
  imports: [TypeOrmModule.forFeature([ClientTransactionEntity]), AuthModule],
  controllers: [ClientTransactionsController],
  providers: [ClientTransactionsService],
})
export class ClientTransactionsModule {}
