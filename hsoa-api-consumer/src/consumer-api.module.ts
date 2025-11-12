import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ClientClient } from './http/client.client';
import { ClientClientTransaction } from './http/client.client-transaction';
import { ClientOperations } from './api/clients/client.operations';
import { ClientTransactionOperations } from './api/client-transactions/client-transaction.operations';

@Module({
  imports: [HttpModule],
  controllers: [],
  providers: [],
  exports: [
    ClientClient,
    ClientOperations,
    ClientClientTransaction,
    ClientTransactionOperations,
  ],
})
export class ConsumerApiModule {}
